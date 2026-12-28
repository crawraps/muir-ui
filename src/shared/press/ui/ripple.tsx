import { type LayoutChangeEvent, StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { timingTo, useEffects } from '../../motion'

interface RippleProps {
  color: string
  hovered: SharedValue<boolean>
  hoverOpacity: number
  pressedOpacity: number
  wave: SharedValue<{ x: number; y: number; radius: number }>
  scale: SharedValue<number>
  opacity: SharedValue<number>
  onLayout(event: LayoutChangeEvent): void
}

/** The tint of a hover and the wave of a press, behind the content of a surface that clips them. */
export function Ripple({ color, hovered, hoverOpacity, pressedOpacity, wave, scale, opacity, onLayout }: RippleProps) {
  const effects = useEffects('standard', 'fast', 'feedback')
  const tintStyle = useAnimatedStyle(() => ({ opacity: timingTo(hovered.value ? hoverOpacity : 0, effects) }))
  const waveStyle = useAnimatedStyle(() => {
    const { x, y, radius } = wave.value
    return {
      width: radius * 2,
      height: radius * 2,
      borderRadius: radius,
      opacity: opacity.value * pressedOpacity,
      transform: [{ translateX: x - radius }, { translateY: y - radius }, { scale: scale.value }],
    }
  })

  return (
    <View onLayout={onLayout} style={styles.layer}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, tintStyle]} />
      <Animated.View style={[styles.wave, { backgroundColor: color }, waveStyle]} />
    </View>
  )
}

const styles = StyleSheet.create({
  // Touches are measured from the left, so the wave is too
  layer: { ...StyleSheet.absoluteFill, direction: 'ltr', pointerEvents: 'none' },
  wave: { position: 'absolute', top: 0, start: 0 },
})
