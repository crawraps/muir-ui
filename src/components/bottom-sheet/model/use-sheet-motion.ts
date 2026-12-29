import { useCallback, useEffect, useLayoutEffect, useMemo } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import { GestureStateManager, type GestureTouchEvent, type PanGestureActiveEvent, useExclusiveGestures, useNativeGesture, usePanGesture } from 'react-native-gesture-handler'
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller'
import { type SharedValue, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, type WithSpringConfig } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import type { ModalBackPreview } from '../../../shared/modal-stack'
import { springTo, useSpatial } from '../../../shared/motion'
import { useTheme } from '../../../theming'
import { BACK_PREVIEW_SHARE, FLICK_DISTANCE, FLICK_VELOCITY, PULL, SIDEWAYS, STILL } from '../config/sensitivity'
import { resolveTarget, stretch } from '../lib/resolve-target'
import { roomAbove, sheetPoints, surfaceHeight, toPixels, toPoint } from '../lib/sheet-points'
import type { SheetHost } from './sheet-host-context'

interface SheetMotionOptions {
  open: boolean
  /** Its slot in the `host`, if it has one. */
  slot: number
  host: SheetHost | null
  /** The safe areas, for a sheet without a host. */
  safeArea: { top: number; bottom: number }
  snapPoints: number[] | undefined
  gap: number
  handleHeight: number
  dismissible: boolean
  /** Whether a dragged sheet waits at the bottom for its parent's answer. Turned off when that refused to close it. */
  asking: SharedValue<boolean>
  /** Runs when a drag lets go of the sheet at the bottom. */
  onDragClose(): void
  finishOpening(): void
  finishClosing(): void
}

/**
 * Where a sheet is. Its one moving value is a position among its resting points, 0 being closed, and all pixels follow
 * from it: a new layout, room or keyboard height moves the sheet without disturbing an animation or a drag.
 */
export function useSheetMotion({ open, slot, host, safeArea, snapPoints, gap, handleHeight, dismissible, asking, onDragClose, finishOpening, finishClosing }: SheetMotionOptions) {
  const { haptic, motionStrength } = useTheme()
  const feedback = useSpatial('expressive', 'default', 'feedback')
  const decoration = useSpatial('expressive', 'default', 'decoration')
  const keyboard = useReanimatedKeyboardAnimation().height

  const position = useSharedValue(0)
  /** The point it rests at or moves to. */
  const target = useSharedValue(0)
  /** Whether it is on its way down after a drag. */
  const dropping = useSharedValue(false)
  const closing = useSharedValue(false)
  /** The drag or back gesture that holds it: the point and pixels it started from. */
  const held = useSharedValue<{ index: number; pixels: number } | null>(null)
  const movedAt = useSharedValue(0)

  const screenHeight = useSharedValue(0)
  const contentHeight = useSharedValue(0)
  const areaHeight = host?.height ?? screenHeight
  // Over the page the surface reaches below its room, to the bottom of the screen
  const below = host ? host.insets.bottom : safeArea.bottom
  const top = host ? 0 : safeArea.top
  const tail = host ? 0 : below
  // What moves with the surface: the gap above it, or its end below the room
  const space = host ? gap : tail

  const room = useDerivedValue(() => roomAbove({ height: Math.max(0, areaHeight.value - top - tail), keyboard: -keyboard.value, below }))
  const surface = useDerivedValue(() => surfaceHeight(snapPoints, room.value) ?? Math.min(handleHeight + contentHeight.value, room.value))
  const points = useDerivedValue(() => sheetPoints({ snapPoints, room: room.value, gap: space, height: surface.value }))
  const ready = useDerivedValue(() => areaHeight.value > 0 && (Boolean(snapPoints?.length) || contentHeight.value > 0))
  const pixels = useDerivedValue(() => Math.max(0, toPixels(position.value, points.value)))
  const progress = useDerivedValue(() => Math.min(1, pixels.value / (points.value[1] || 1)))
  const raised = useDerivedValue(() => (Math.max(0, areaHeight.value - top - tail) - room.value) * progress.value)

  const addSheet = host?.addSheet
  useLayoutEffect(() => addSheet?.(slot, { pixels, progress, raised }), [addSheet, slot, pixels, progress, raised])

  const { move, grab, pull, release, touches } = useMemo(() => {
    const arrive = () => {
      'worklet'
      dropping.value = false
      if (closing.value) scheduleOnRN(finishClosing)
      else if (target.value > 0) scheduleOnRN(finishOpening)
    }

    const move = (index: number, config: WithSpringConfig | null) => {
      'worklet'
      held.value = null
      target.value = index
      if (config) {
        position.value = springTo(index, config, finished => {
          if (finished) arrive()
        })
      } else {
        position.value = index
        arrive()
      }
    }

    const grab = () => {
      'worklet'
      if (closing.value || !ready.value) return
      dropping.value = false
      held.value = { index: target.value, pixels: pixels.value }
      // Stops the animation
      position.value = toPoint(pixels.value, points.value)
    }

    const pull = (distance: number) => {
      'worklet'
      if (!held.value) return
      const lowest = dismissible ? 0 : points.value[1]!
      const highest = points.value.at(-1)!
      const wanted = held.value.pixels - distance
      const reached = Math.min(highest, Math.max(lowest, wanted))
      position.value = toPoint(reached + stretch(wanted - reached, Math.max(1, highest)), points.value)
    }

    /** Lets go of the sheet, which moves on to `index` or back to where it was. */
    const release = (index?: number) => {
      'worklet'
      if (!held.value) return
      const start = held.value.index
      const next = index ?? start
      dropping.value = next === 0
      if (next !== start) {
        scheduleOnRN(haptic, 'select')
        if (next === 0) {
          asking.value = true
          scheduleOnRN(onDragClose)
        }
      }
      move(next, feedback)
    }

    const touches = {
      onActivate: () => {
        'worklet'
        movedAt.value = Date.now()
        grab()
      },
      onUpdate: ({ translationY }: PanGestureActiveEvent) => {
        'worklet'
        movedAt.value = Date.now()
        pull(translationY)
      },
      onDeactivate: ({ translationY, velocityY, canceled }: PanGestureActiveEvent & { canceled: boolean }) => {
        'worklet'
        if (!held.value) return
        const flicked = !canceled && Date.now() - movedAt.value <= STILL && Math.abs(velocityY) >= FLICK_VELOCITY && Math.abs(translationY) >= FLICK_DISTANCE
        const flick = flicked ? (velocityY > 0 ? -1 : 1) : 0
        release(resolveTarget({ position: position.value, start: held.value.index, flick, count: points.value.length, floor: dismissible ? 0 : 1 }))
      },
    }

    return { move, grab, pull, release, touches }
  }, [position, target, dropping, closing, held, movedAt, points, pixels, ready, asking, dismissible, feedback, haptic, onDragClose, finishOpening, finishClosing])

  // Hiding a screen with `Activity` stops its animations, so they end as it shows again
  // biome-ignore lint/correctness/useExhaustiveDependencies: only then, not in the middle of an animation
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      if (position.value !== target.value) move(target.value, null)
    })
  }, [])

  useAnimatedReaction(
    () => {
      if (!open) return 'close'
      // Also after a drag to the bottom, once it is down there and the parent did not close it
      return ready.value && target.value === 0 && !dropping.value && !asking.value && !held.value ? 'rise' : 'stay'
    },
    goal => {
      if (goal !== 'close') {
        closing.value = false
        if (goal === 'rise') move(1, decoration)
      } else if (!closing.value) {
        closing.value = true
        asking.value = false
        // A drag already sends it down
        if (!dropping.value) move(0, decoration && { ...decoration, overshootClamping: true })
      }
    },
  )

  useAnimatedReaction(
    () => points.value.length - 1,
    last => {
      if (target.value > last) move(last, null)
    },
  )

  const stack = host?.stack
  const uncovered = host?.uncovered
  const surfaceStyle = useAnimatedStyle(() => {
    const { lift, tops } = stack?.value ?? { lift: pixels.value, tops: [] }
    return {
      opacity: ready.value ? 1 : 0,
      // Past its highest point it grows, so that nothing shows below it
      height: surface.value + tail + Math.max(0, pixels.value - points.value.at(-1)!),
      transform: [{ translateY: top + room.value + space + (stack ? (tops[slot] ?? lift) : 0) - lift }],
    }
  })
  const scrimProgress = useDerivedValue(() => progress.value * (uncovered?.value[slot] ?? 1))

  const offset = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    offset.value = contentOffset.y
  })
  const handlePan = usePanGesture(useMemo(() => ({ ...touches, enabled: open, activeOffsetY: [-PULL, PULL] as [number, number], maxPointers: 1 }), [touches, open]))
  const contentPan = usePanGesture(
    useMemo(
      () => ({
        ...touches,
        enabled: open,
        activeOffsetY: PULL,
        failOffsetY: -PULL,
        failOffsetX: [-SIDEWAYS, SIDEWAYS] as [number, number],
        maxPointers: 1,
        onTouchesDown: ({ handlerTag }: GestureTouchEvent) => {
          'worklet'
          if (offset.value > 0) GestureStateManager.fail(handlerTag)
        },
      }),
      [touches, open, offset],
    ),
  )
  // The scrolling starts only once the touch turns out to be no pull, so the content stays at its top during one
  const contentGesture = useExclusiveGestures(contentPan, useNativeGesture())

  const startPreview = useCallback((): ModalBackPreview => {
    let ended = false
    const end = () => {
      if (ended) return
      ended = true
      scheduleOnUI(release)
    }
    scheduleOnUI(() => {
      'worklet'
      if (target.value > 0) grab()
    })
    return {
      progress(value) {
        if (ended) return
        scheduleOnUI(() => {
          'worklet'
          pull(Math.min(1, Math.max(0, value)) * surface.value * BACK_PREVIEW_SHARE)
        })
      },
      // The modal closes it next, from where the finger left it
      commit: end,
      cancel: end,
    }
  }, [grab, pull, release, target, surface])

  return {
    surfaceStyle,
    scrimProgress,
    onScroll,
    handlePan,
    contentGesture,
    /** The preview is decoration: only with full motion. */
    preview: motionStrength === 'full' ? startPreview : undefined,
    onScreenLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      // Android lays the slot out once before it has a size
      if (layout.height > 0) screenHeight.value = layout.height
    },
    onContentLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      contentHeight.value = layout.height
    },
  }
}
