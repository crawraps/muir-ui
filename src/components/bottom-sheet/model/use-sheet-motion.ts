import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { type LayoutChangeEvent, Platform, type ScrollViewProps } from 'react-native'
import { GestureStateManager, type GestureTouchEvent, type PanGestureActiveEvent, useExclusiveGestures, useNativeGesture, usePanGesture } from 'react-native-gesture-handler'
import {
  type SharedValue,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type WithSpringConfig,
} from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import type { ModalBackPreview } from '../../../shared/modal-stack'
import { springTo, useSpatial } from '../../../shared/motion'
import { INPUT_MARGIN, revealField, useKeyboardHeight } from '../../../shared/overlay'
import type { TextTouch } from '../../../shared/text-scroll'
import { useTheme } from '../../../theming'
import { BACK_PREVIEW_SHARE, BACK_WAIT, FLICK_DISTANCE, FLICK_VELOCITY, PULL, SIDEWAYS, STILL } from '../config/sensitivity'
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
  padding: number
  handleHeight: number
  dismissible: boolean
  /** Whether a dragged sheet waits at the bottom for its parent's answer. Turned off when that refused to close it. */
  asking: SharedValue<boolean>
  /** Runs when a drag lets go of the sheet at the bottom. */
  onDragClose(): void
  scrollTo(offset: number, animated: boolean): void
  finishOpening(): void
  finishClosing(): void
}

/**
 * Where a sheet is. Its one moving value is a position among its resting points, 0 being closed, and all pixels follow
 * from it: a new layout, room or keyboard height moves the sheet without disturbing an animation or a drag.
 */
export function useSheetMotion({
  open,
  slot,
  host,
  safeArea,
  snapPoints,
  gap,
  padding,
  handleHeight,
  dismissible,
  asking,
  onDragClose,
  scrollTo,
  finishOpening,
  finishClosing,
}: SheetMotionOptions) {
  const { haptic, motionStrength } = useTheme()
  const feedback = useSpatial('expressive', 'default', 'feedback')
  const decoration = useSpatial('expressive', 'default', 'decoration')
  const keyboard = useKeyboardHeight()

  const position = useSharedValue(0)
  /** The point it rests at or moves to. */
  const target = useSharedValue(0)
  /** Whether it is on its way down after a drag. */
  const dropping = useSharedValue(false)
  const closing = useSharedValue(false)
  /** The drag or `back` gesture that holds it: the point and pixels it started from. */
  const held = useSharedValue<{ index: number; pixels: number; back: boolean } | null>(null)
  const movedAt = useSharedValue(0)
  const scrolling = useSharedValue(false)
  /** Whether a finger moved the sheet or its content since the keyboard last started to move. */
  const taken = useSharedValue(false)

  const textTouch = useSharedValue<TextTouch>('none')

  const screenHeight = useSharedValue(0)
  const contentHeight = useSharedValue<number | null>(null)
  const offset = useSharedValue(0)
  const areaHeight = host?.height ?? screenHeight
  // Over the page the surface reaches below its room, to the bottom of the screen
  const below = host ? host.insets.bottom : safeArea.bottom
  const top = host ? 0 : safeArea.top
  const tail = host ? 0 : below
  // What moves with the surface: the gap above it, or its end below the room
  const space = host ? gap : tail

  const room = useDerivedValue(() => roomAbove({ height: Math.max(0, areaHeight.value - top - tail), keyboard: keyboard.value, below }))
  const surface = useDerivedValue(() => surfaceHeight(snapPoints, room.value) ?? Math.min(handleHeight + (contentHeight.value ?? 0), room.value))
  /** How far the content scrolls. */
  const furthest = useDerivedValue(() => Math.max(0, (contentHeight.value ?? 0) - (surface.value - handleHeight)))
  const points = useDerivedValue(() => sheetPoints({ snapPoints, room: room.value, gap: space, height: surface.value }))
  const ready = useDerivedValue(() => areaHeight.value > 0 && (Boolean(snapPoints?.length) || contentHeight.value !== null))
  const pixels = useDerivedValue(() => Math.max(0, toPixels(position.value, points.value)))
  const progress = useDerivedValue(() => Math.min(1, pixels.value / (points.value[1] || 1)))
  const raised = useDerivedValue(() => (Math.max(0, areaHeight.value - top - tail) - room.value) * progress.value)

  // It outlives the sheet in a `DynamicModal`, and one left waiting would keep the next sheet from rising
  useLayoutEffect(() => {
    asking.value = false
  }, [asking])

  const addSheet = host?.addSheet
  useLayoutEffect(() => addSheet?.(slot, { pixels, raised }), [addSheet, slot, pixels, raised])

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

    const grab = (back = false) => {
      'worklet'
      if (closing.value || !ready.value) return
      dropping.value = false
      taken.value = true
      held.value = { index: target.value, pixels: pixels.value, back }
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
  }, [position, target, dropping, closing, held, taken, movedAt, points, pixels, ready, asking, dismissible, feedback, haptic, onDragClose, finishOpening, finishClosing])

  // Hiding a screen with `Activity` stops its animations, so they end as it shows again
  // biome-ignore lint/correctness/useExhaustiveDependencies: only then, not in the middle of an animation
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      if (held.value || position.value !== target.value) move(target.value, null)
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
  const surfaceStyle = useAnimatedStyle(() => {
    const { lift, tops } = stack?.value ?? { lift: pixels.value, tops: [] }
    return {
      opacity: ready.value ? 1 : 0,
      // Past its highest point it grows, so that nothing shows below it
      height: surface.value + tail + Math.max(0, pixels.value - points.value.at(-1)!),
      transform: [{ translateY: top + room.value + space + (stack ? (tops[slot] ?? lift) : 0) - lift }],
    }
  })

  const onScroll = useAnimatedScrollHandler({
    onScroll: ({ contentOffset }) => {
      offset.value = contentOffset.y
    },
    onBeginDrag: () => {
      scrolling.value = true
      taken.value = true
    },
    onEndDrag: () => {
      scrolling.value = false
    },
  })
  // The platform's effect at the end of the content. At its start the sheet follows the finger instead
  const scrollProps = useAnimatedProps<Pick<ScrollViewProps, 'bounces' | 'overScrollMode'>>(() => {
    const nearEnd = furthest.value > 0 && offset.value > furthest.value / 2
    return { bounces: nearEnd, overScrollMode: nearEnd ? 'auto' : 'never' }
  })

  const onKeyboardStart = useCallback(() => {
    'worklet'
    taken.value = scrolling.value || held.value !== null
  }, [taken, scrolling, held])

  const reveal = useCallback(
    (top: number, height: number) => {
      scheduleOnUI(() => {
        'worklet'
        if (taken.value || closing.value || asking.value || target.value === 0 || !ready.value) return
        const next = revealField({
          top,
          bottom: Math.min(top + height + INPUT_MARGIN, contentHeight.value ?? 0),
          offset: offset.value,
          furthest: furthest.value,
          shown: points.value.map(point => point - space - handleHeight),
          index: target.value,
        })
        if (next.index !== target.value) move(next.index, feedback)
        if (next.offset !== offset.value) scheduleOnRN(scrollTo, next.offset, feedback !== null)
      })
    },
    [taken, closing, asking, target, ready, contentHeight, offset, furthest, points, space, handleHeight, move, feedback, scrollTo],
  )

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
          if (offset.value > 0 || textTouch.value === 'scrolled') GestureStateManager.fail(handlerTag)
        },
        // On iOS the text may hear of the touch only after the sheet
        onTouchesMove: ({ handlerTag }: GestureTouchEvent) => {
          'worklet'
          if (textTouch.value === 'scrolled' && !held.value) GestureStateManager.fail(handlerTag)
        },
      }),
      [touches, open, offset, textTouch, held],
    ),
  )
  // The scrolling starts only once the touch turns out to be no pull, so the content stays at its top during one
  const contentScroll = useNativeGesture(
    useMemo(
      () =>
        Platform.OS === 'android'
          ? {
              // The gesture would take every drag of a tall content. Android itself leaves one to a text that can scroll
              onTouchesDown: ({ handlerTag }: GestureTouchEvent) => {
                'worklet'
                if (textTouch.value !== 'none') GestureStateManager.fail(handlerTag)
              },
            }
          : {},
      [textTouch],
    ),
  )
  const contentGesture = useExclusiveGestures(contentPan, contentScroll)

  const returning = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(returning.current), [])

  const startPreview = useCallback((): ModalBackPreview => {
    let ended = false
    const letGo = () => {
      scheduleOnUI(() => {
        'worklet'
        if (held.value?.back) release()
      })
    }
    clearTimeout(returning.current)
    scheduleOnUI(() => {
      'worklet'
      // Not from a finger
      if (target.value > 0 && (!held.value || held.value.back)) grab(true)
    })
    return {
      progress(value) {
        if (ended) return
        scheduleOnUI(() => {
          'worklet'
          if (held.value?.back) pull(Math.min(1, Math.max(0, value)) * surface.value * BACK_PREVIEW_SHARE)
        })
      },
      commit() {
        if (ended) return
        ended = true
        // The modal closes next, from where the finger left it, unless that is refused
        returning.current = setTimeout(letGo, BACK_WAIT)
      },
      cancel() {
        if (ended) return
        ended = true
        letGo()
      },
    }
  }, [grab, pull, release, held, target, surface])

  return {
    surfaceStyle,
    progress,
    onScroll,
    scrollProps,
    onKeyboardStart,
    reveal,
    handlePan,
    contentGesture,
    textTouch,
    /** The preview is decoration: only with full motion. */
    preview: motionStrength === 'full' ? startPreview : undefined,
    onScreenLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      // Android lays the slot out once before it has a size
      if (layout.height > 0) screenHeight.value = layout.height
    },
    onContentLayout: ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      // Android lays it out before it has a size, and then it is as wide as its padding, give or take a pixel
      if (layout.width > padding * 2 + 1) contentHeight.value = layout.height
    },
  }
}
