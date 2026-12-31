import { BlurView } from 'expo-blur'
import { StyleSheet } from 'react-native'
import Animated, { useAnimatedProps } from 'react-native-reanimated'
import { useTheme } from '../../../theming'
import type { BlurBackdropProps } from '../model/properties'

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView)

/** The radius of the system's material at its full strength, in dp. Apple does not document it: this is a guess, to be corrected on a device. */
const FULL_RADIUS = 22.5

/** Blurs what is behind the sheets and dialogs of an `OverlayHost` on iOS, with `expo-blur`. Pass it to the host's `blur`. */
export function BlurBackdrop({ radius }: BlurBackdropProps) {
  const { mode } = useTheme()
  const animatedProps = useAnimatedProps(() => ({ intensity: Math.min(100, (radius.get() / FULL_RADIUS) * 100) }))

  return (
    <AnimatedBlurView
      animatedProps={animatedProps}
      pointerEvents='none'
      style={StyleSheet.absoluteFill}
      // Of the system's materials these tint the least
      tint={mode === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
    />
  )
}
