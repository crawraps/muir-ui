import { Easing, ReduceMotion, type WithSpringConfig, type WithTimingConfig, withSpring, withTiming } from 'react-native-reanimated'
import type { MotionStrength, Transition } from '../../../theming'

/** `feedback` answers a touch; `decoration` is everything else. */
export type MotionTier = 'feedback' | 'decoration'

export function moves(strength: MotionStrength, tier: MotionTier): boolean {
  return strength === 'full' || (strength === 'reduced' && tier === 'feedback')
}

// `motionStrength` already accounts for the system's reduced motion setting, and the person can overrule it
const reduceMotion = ReduceMotion.Never

export function springFrom({ duration, bounce }: Transition): WithSpringConfig {
  return { duration, dampingRatio: 1 - bounce, reduceMotion }
}

export function timingFrom({ duration, curve }: Transition): WithTimingConfig {
  return { duration, easing: Easing.bezier(...curve), reduceMotion }
}

/**
 * A spring to `value`. `onEnd` is a worklet. With a `null` config the value jumps and `onEnd(true)` runs at once, before
 * the caller assigns the value: do not read or write the same shared value in it.
 */
export function springTo(value: number, config: WithSpringConfig | null, onEnd?: (finished: boolean) => void): number {
  'worklet'
  if (config) return withSpring(value, config, finished => onEnd?.(finished === true))
  onEnd?.(true)
  return value
}

/**
 * A timed change to `value`. `onEnd` is a worklet. With a `null` config the value jumps and `onEnd(true)` runs at once,
 * before the caller assigns the value: do not read or write the same shared value in it.
 */
export function timingTo(value: number, config: WithTimingConfig | null, onEnd?: (finished: boolean) => void): number {
  'worklet'
  if (config) return withTiming(value, config, finished => onEnd?.(finished === true))
  onEnd?.(true)
  return value
}
