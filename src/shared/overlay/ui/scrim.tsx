import type { ReactNode } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { useTheme } from '../../../theming'
import { alpha } from '../../color'

export interface ScrimProps {
  /** How far what it belongs to is open, 0–1. */
  progress: SharedValue<number>
  /** Whether it stops touches. Turn it off as the closing starts, and the app answers at once. */
  visible: boolean
  /** Defaults to the theme's `scrim` at `opacity.s`. */
  color?: string
  /** Makes it a button. Without it a press does nothing, and still does not reach what is below. */
  onPress?(): void
  /** Names the button for screen readers. */
  label?: string
}

/** Dims what is under a modal. */
export function Scrim({ progress, visible, color, onPress, label }: ScrimProps): ReactNode {
  const { theme } = useTheme()
  const faded = useAnimatedStyle(() => ({ opacity: progress.get() }))

  return (
    <Animated.View pointerEvents={visible ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { backgroundColor: color ?? alpha(theme.palette.scrim, theme.opacity.s) }, faded]}>
      {visible && onPress && <Pressable accessibilityLabel={label} accessibilityRole='button' onPress={() => onPress()} style={StyleSheet.absoluteFill} />}
    </Animated.View>
  )
}
