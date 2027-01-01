import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { useScrimEffects } from '../model/scrim-effects'
import { useFills } from '../model/use-in-slot'
import { Noise } from './noise'

export interface BlurredFillProps {
  color: string
  /** How much it blurs what is behind it, in dp, where something small can. */
  blur: number
  /** How strong the noise is, 0–1. It is drawn only where there can be a blur. */
  grainOpacity: number
  opacity: SharedValue<number>
}

/** Fills its parent, in an `OverlayPortal` for toasts, and blurs what is behind it. The parent cuts it to its shape, and is not partly transparent itself. */
export function BlurredFill({ color, blur, grainOpacity, opacity }: BlurredFillProps) {
  const { grain, Backdrop, target } = useScrimEffects()
  const fills = useFills()
  const radius = useDerivedValue(() => blur * opacity.get())
  const faded = useAnimatedStyle(() => ({ opacity: opacity.get() }))

  return (
    <>
      {/* Beside the colour, as the system's blur does not work in a view that is partly transparent */}
      {fills && Backdrop && blur > 0 && <Backdrop radius={radius} target={target ?? undefined} />}
      {/* It has to take touches: on Android, only a view with a background stops the gestures of what is below */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, faded]}>
        {fills && grain && grainOpacity > 0 && <Noise grain={grain} opacity={grainOpacity} />}
      </Animated.View>
    </>
  )
}
