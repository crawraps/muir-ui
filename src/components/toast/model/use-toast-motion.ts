import { useCallback, useEffect, useMemo } from 'react'
import { type PanGestureActiveEvent, usePanGesture } from 'react-native-gesture-handler'
import { type SharedValue, useAnimatedReaction, useAnimatedStyle, useSharedValue, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { springTo, timingTo, useEffects, useSpatial } from '../../../shared/motion'
import { STILL, SWIPE_START } from '../config/sensitivity'
import { isSwipedAway } from '../lib/is-swiped-away'
import type { ToastPlace, ToastPlaces } from './use-toast-stack'

interface ToastMotionOptions {
  /** Its key in the `places`. */
  id: number
  places: ToastPlaces
  /** From the edge of the screen to the stack. */
  inset: SharedValue<number>
  placement: 'top' | 'bottom'
  leaving: boolean
  allowDismissing: boolean
  /** Runs as a finger starts and stops moving it. */
  onDrag(dragged: boolean): void
  /** Closes it. Returns whether it is still open, which `add` may have made it again. */
  onSwipeAway(): boolean
  /** Runs once it is out of sight. */
  onLeft(): void
}

/** Moves a toast to its place, in and out through its edge, and with a finger. */
export function useToastMotion({ id, places, inset, placement, leaving, allowDismissing, onDrag, onSwipeAway, onLeft }: ToastMotionOptions) {
  const spatial = useSpatial('expressive', 'default', 'decoration')
  const feedback = useSpatial('expressive', 'default', 'feedback')
  const effects = useEffects('standard', 'fast', 'decoration')
  /** Down from the top edge, up from the bottom one. */
  const direction = placement === 'top' ? 1 : -1

  /** Where it is or moves to; `null` until it is measured. */
  const place = useSharedValue<ToastPlace | null>(null)
  const offset = useSharedValue(0)
  const scale = useSharedValue(1)
  const height = useSharedValue(0)
  /** From 0, out through the edge, to 1. */
  const presence = useSharedValue(0)
  /** That of its parts. The toast itself stays opaque, or nothing in it could blur on iOS. */
  const opacity = useSharedValue(0)
  const contentOpacity = useSharedValue(0)
  /** How far a finger moved it towards the edge. */
  const drag = useSharedValue(0)
  const gone = useSharedValue(false)

  const move = useMemo(
    () => (next: ToastPlace, spring: WithSpringConfig | null, timing: WithTimingConfig | null) => {
      'worklet'
      offset.value = springTo(next.offset, spring)
      scale.value = springTo(next.scale, spring)
      height.value = springTo(next.height, spring)
      contentOpacity.value = timingTo(next.open ? 1 : 0, timing)
    },
    [offset, scale, height, contentOpacity],
  )

  useAnimatedReaction(
    () => places.value[id],
    next => {
      const last = place.value
      if (!next || gone.value) return
      if (last && (Object.keys(next) as (keyof ToastPlace)[]).every(name => next[name] === last[name])) return
      place.value = next
      move(next, last && spatial, last && effects)
      if (last || !next.front) {
        // One that comes up behind others fades in at its place
        if (!last) presence.value = 1
        opacity.value = timingTo(next.shown ? 1 : 0, effects)
      } else {
        opacity.value = 1
        presence.value = springTo(1, spatial)
      }
    },
  )

  useEffect(() => {
    if (!leaving) return
    scheduleOnUI(() => {
      'worklet'
      gone.value = true
      presence.value = springTo(0, spatial && { ...spatial, overshootClamping: true }, finished => {
        'worklet'
        if (finished) scheduleOnRN(onLeft)
      })
    })
  }, [leaving, spatial, gone, presence, onLeft])

  // Hiding a screen with `Activity` stops its animations, so they end as it shows again
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      if (!place.value || gone.value) return
      move(place.value, null, null)
      presence.value = 1
      opacity.value = place.value.shown ? 1 : 0
      drag.value = 0
    })
  }, [place, gone, move, presence, opacity, drag])

  const swipeAway = useCallback(() => {
    // `add` may just have made it a new toast, which stays. One that was closed just then leaves from where it is
    if (onSwipeAway()) drag.value = springTo(0, feedback)
  }, [onSwipeAway, drag, feedback])

  const start = useSharedValue(0)
  const movedAt = useSharedValue(0)
  const swipe = usePanGesture(
    useMemo(
      () => ({
        enabled: allowDismissing,
        activeOffsetY: [-SWIPE_START, SWIPE_START] as [number, number],
        maxPointers: 1,
        onActivate: () => {
          'worklet'
          scheduleOnRN(onDrag, true)
          if (gone.value) return
          movedAt.value = Date.now()
          start.value = Math.max(0, drag.value)
          // Stops the animation
          drag.value = start.value
        },
        onUpdate: ({ translationY }: PanGestureActiveEvent) => {
          'worklet'
          // It leaves from where it is
          if (gone.value) return
          movedAt.value = Date.now()
          const distance = start.value - direction * translationY
          drag.value = distance > 0 ? distance : -Math.sqrt(-distance)
        },
        onDeactivate: ({ translationY, velocityY, canceled }: PanGestureActiveEvent & { canceled: boolean }) => {
          'worklet'
          scheduleOnRN(onDrag, false)
          if (gone.value) return
          const distance = start.value - direction * translationY
          if (!canceled && isSwipedAway({ distance, velocity: -direction * velocityY, rested: Date.now() - movedAt.value > STILL })) scheduleOnRN(swipeAway)
          else drag.value = springTo(0, feedback)
        },
      }),
      [allowDismissing, direction, feedback, gone, drag, start, movedAt, onDrag, swipeAway],
    ),
  )

  const toastStyle = useAnimatedStyle(() => {
    const rest = inset.value + offset.value
    const out = (1 - presence.value) * (rest + height.value)
    return {
      height: height.value,
      transform: [{ translateY: direction * (rest - out - drag.value) }, { scale: scale.value }],
    }
  })
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value * opacity.value }))

  return { toastStyle, contentStyle, opacity, swipe }
}
