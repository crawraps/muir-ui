import { useEffect } from 'react'
import { Easing, ReduceMotion, type SharedValue, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { scheduleOnUI } from 'react-native-worklets'
import { type MotionTier, moves } from '../../../shared/motion'
import { useTheme } from '../../../theming'

const TURN = { duration: 1000, easing: Easing.linear, reduceMotion: ReduceMotion.Never }

/** Goes from 0 to 1 every second. While paused it holds, and when its tier does not move it rests at 0. */
export function useClock(paused: boolean, tier: MotionTier): SharedValue<number> {
  const moving = moves(useTheme().motionStrength, tier)
  const turns = useSharedValue(0)

  useEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      if (!moving) turns.value = 0
      else if (!paused) turns.value = withRepeat(withTiming(turns.value + 1, TURN), -1, false, undefined, ReduceMotion.Never)
    })
    return () =>
      scheduleOnUI(() => {
        'worklet'
        // Holds the turn where it is, so the next one goes on from there
        turns.value %= 1
      })
  }, [moving, paused, turns])

  return useDerivedValue(() => turns.value % 1)
}
