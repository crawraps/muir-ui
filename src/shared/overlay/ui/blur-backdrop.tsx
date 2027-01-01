import { BlurTargetView, BlurView } from 'expo-blur'
import { PixelRatio, Platform, StyleSheet } from 'react-native'
import Animated, { useAnimatedProps } from 'react-native-reanimated'
import { useTheme } from '../../../theming'
import type { BlurBackdropProps } from '../model/properties'

const AnimatedBlurView = Animated.createAnimatedComponent(BlurView)

/** The radius of the system's material at its full strength, in dp. Apple does not document it: this is a guess, to be corrected on a device. */
const FULL_RADIUS = 22.5

/** On Android Expo draws a tint as strong as the blur before this divides it. So low, next to nothing is left of the tint. */
const REDUCTION = 0.1
/** What Expo multiplies the radius by there. */
const EXPO_SCALE = 4

/** Worklet. The strength on Android that blurs as much as React Native's `filter` with that radius, which scrims use. */
function androidStrength(radius: number, density: number): number {
  'worklet'
  // React Native's own conversion from a sigma to Android's radius
  const sigma = radius * density
  const pixels = sigma > 0.5 ? (sigma - 0.5) / 0.57735 : 0
  return (pixels / EXPO_SCALE) * REDUCTION
}

/**
 * Blurs with `expo-blur` what is behind toasts, and on iOS what is behind sheets and dialogs too. Pass it to the `blur` of
 * an `OverlayHost`.
 */
export function BlurBackdrop({ radius, target }: BlurBackdropProps) {
  const { mode } = useTheme()
  const android = Platform.OS === 'android'
  const density = PixelRatio.get()
  const animatedProps = useAnimatedProps(() => ({
    intensity: android ? androidStrength(radius.get(), density) : Math.min(100, (radius.get() / FULL_RADIUS) * 100),
  }))

  return (
    <AnimatedBlurView
      {...(android && { blurMethod: 'dimezisBlurViewSdk31Plus', blurReductionFactor: REDUCTION, blurTarget: target })}
      animatedProps={animatedProps}
      pointerEvents='none'
      style={StyleSheet.absoluteFill}
      // Of the system's materials these tint the least
      tint={mode === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
    />
  )
}

/** What it can blur on Android. The `OverlayHost` puts it around the app. */
BlurBackdrop.Target = BlurTargetView
