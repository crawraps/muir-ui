import type { ViewProps } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import type { ModalHost } from '../model/overlay-context'

type Behind = Pick<ModalHost['places'], 'behind'>

/** How much the scrims from a slot up blur what is below that slot, in dp. */
export function useBlurBelow({ behind }: Behind, slot: number): SharedValue<number> {
  return useDerivedValue(() => behind.get()[slot] ?? 0)
}

interface BlurredLayerProps extends ViewProps {
  places: Behind
  /** The slot right above it. */
  below: number
}

/**
 * Something that modals are drawn over. It is never collapsed, or blurring or hiding it would insert a native view and
 * move all of it there.
 */
export function BlurredLayer({ places, below, style, ...props }: BlurredLayerProps) {
  const blur = useBlurBelow(places, below)
  const blurred = useAnimatedStyle(() => ({ filter: blur.get() > 0 ? [{ blur: blur.get() }] : [] }))
  return <Animated.View {...props} collapsable={false} style={[style, blurred]} />
}
