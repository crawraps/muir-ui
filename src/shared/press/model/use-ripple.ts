import { useMemo } from 'react'
import type { LayoutChangeEvent, PressableProps } from 'react-native'
import { type GestureTouchEvent, type ManualGestureConfig, useManualGesture } from 'react-native-gesture-handler'
import { Easing, ReduceMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnUI } from 'react-native-worklets'
import { useTheme } from '../../../theming'
import { useEffects, useSpatial } from '../../motion'
import { rippleRadius } from '../lib/ripple'

/** Android's tap timeout: a touch shows its ripple only after it, so a press that turns into a scroll shows none. */
const TAP_TIMEOUT = 100

const INSTANT = { duration: 0, reduceMotion: ReduceMotion.Never }

type Phase = 'hidden' | 'waiting' | 'appearing' | 'shown'

/** A wave that spreads from a touch and fades once it ends. Its gesture only watches: it never activates, so presses and scrolls go on as without it. */
export function useRipple(disabled: boolean, hitSlop?: PressableProps['hitSlop']) {
  const { duration } = useTheme().theme.motion.standard.fast.effects
  const spread = useSpatial('standard', 'default', 'feedback')
  const appear = useEffects('standard', 'fast', 'feedback')
  const fade = useEffects('standard', 'slow', 'feedback')

  const phase = useSharedValue<Phase>('hidden')
  const touch = useSharedValue({ id: 0, x: 0, y: 0, held: false })
  const layer = useSharedValue({ x: 0, y: 0, width: 0, height: 0 })
  const timer = useSharedValue(0)
  const wave = useSharedValue({ x: 0, y: 0, radius: 0 })
  const scale = useSharedValue(1)
  const opacity = useSharedValue(0)

  const { touches, cancel } = useMemo(() => {
    // Without motion the wave shows at once, for as long as it would take to appear
    const appearing = appear ?? { duration, easing: Easing.steps(1), reduceMotion: ReduceMotion.Never }

    const hide = () => {
      'worklet'
      opacity.value = withTiming(0, fade ?? INSTANT)
    }

    const show = () => {
      'worklet'
      const { width, height } = layer.value
      const x = touch.value.x - layer.value.x
      const y = touch.value.y - layer.value.y
      phase.value = 'appearing'
      wave.value = { x, y, radius: rippleRadius(x, y, width, height) }
      scale.value = spread ? 0.1 : 1
      if (spread) scale.value = withSpring(1, spread)
      opacity.value = 0
      opacity.value = withTiming(1, appearing, finished => {
        if (!finished) return
        // A new touch may already be waiting to replace this wave
        if (phase.value === 'appearing') phase.value = touch.value.held ? 'shown' : 'hidden'
        if (phase.value !== 'shown') hide()
      })
    }

    const release = (cancelled: boolean) => {
      'worklet'
      if (!touch.value.held) return
      touch.value = { ...touch.value, held: false }
      if (phase.value === 'shown') {
        phase.value = 'hidden'
        hide()
      } else if (phase.value === 'waiting') {
        phase.value = 'hidden'
        // Stops the timer
        timer.value = 0
        if (!cancelled) show()
      }
    }

    const press = (event: GestureTouchEvent) => {
      'worklet'
      const [first] = event.changedTouches
      if (disabled || !first || event.numberOfTouches > 1) return
      touch.value = { id: first.id, x: first.x, y: first.y, held: true }
      if (phase.value === 'shown') hide()
      phase.value = 'waiting'
      timer.value = 0
      timer.value = withDelay(
        TAP_TIMEOUT,
        withTiming(1, INSTANT, finished => {
          if (finished) show()
        }),
        ReduceMotion.Never,
      )
    }

    const lift = (event: GestureTouchEvent) => {
      'worklet'
      if (event.changedTouches.some(({ id }) => id === touch.value.id)) release(false)
    }

    const drop = () => {
      'worklet'
      release(true)
    }

    return { touches: { onTouchesDown: press, onTouchesUp: lift, onTouchesCancel: drop }, cancel: () => scheduleOnUI(drop) }
  }, [disabled, duration, spread, appear, fade, phase, touch, layer, timer, wave, scale, opacity])
  // `null` clears an earlier value, while `undefined` would keep it
  const config = useMemo(() => ({ ...touches, hitSlop: (hitSlop ?? null) as ManualGestureConfig['hitSlop'] }), [touches, hitSlop])

  return {
    gesture: useManualGesture(config),
    /** For a scroll that takes the touch: Android tells React Native's responder, not the gesture. */
    cancel,
    onLayout: (event: LayoutChangeEvent) => {
      const { x, y, width, height } = event.nativeEvent.layout
      layer.value = { x, y, width, height }
    },
    wave,
    scale,
    opacity,
  }
}
