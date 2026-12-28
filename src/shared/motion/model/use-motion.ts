import { useMemo } from 'react'
import type { WithSpringConfig, WithTimingConfig } from 'react-native-reanimated'
import { type Motion, useTheme } from '../../../theming'
import { type MotionTier, moves, springFrom, timingFrom } from '../lib/transitions'

type Scheme = keyof Motion
type Speed = keyof Motion[Scheme]

/** The spring for movement, or `null` when the tier does not move at the current motion strength. */
export function useSpatial(scheme: Scheme, speed: Speed, tier: MotionTier): WithSpringConfig | null {
  const { theme, motionStrength } = useTheme()
  const transition = theme.motion[scheme][speed].spatial
  const moving = moves(motionStrength, tier)
  return useMemo(() => (moving ? springFrom(transition) : null), [moving, transition])
}

/** The timing for effects such as colour and opacity, or `null` when the tier does not move at the current motion strength. */
export function useEffects(scheme: Scheme, speed: Speed, tier: MotionTier): WithTimingConfig | null {
  const { theme, motionStrength } = useTheme()
  const transition = theme.motion[scheme][speed].effects
  const moving = moves(motionStrength, tier)
  return useMemo(() => (moving ? timingFrom(transition) : null), [moving, transition])
}
