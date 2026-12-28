import { Image, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import sheet from '../assets/flame-sheet.webp'
import { useFlameTokens } from '../config/tokens'
import type { FlameProps } from '../model/properties'
import { useClock } from '../model/use-clock'

/** Width of a frame to its height. */
const PROPORTION = 296 / 366
/** The sheet holds 16 frames in a square, read row by row. */
const COLUMNS = 4
const FRAMES = COLUMNS * COLUMNS

/** A burning flame. */
export function Flame({ paused = false, label, tokens, style, ...props }: FlameProps) {
  const { size: height } = useFlameTokens(tokens)
  const width = height * PROPORTION
  const clock = useClock(paused, 'decoration')
  const frame = useDerivedValue(() => Math.floor(clock.value * FRAMES))
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(frame.value % COLUMNS) * width }, { translateY: -Math.floor(frame.value / COLUMNS) * height }],
  }))

  return (
    <View {...props} accessibilityLabel={label} accessibilityRole='progressbar' accessible style={[styles.root, { width, height }, style]}>
      <Animated.View style={sheetStyle}>
        <Image fadeDuration={0} source={sheet} style={{ width: width * COLUMNS, height: height * COLUMNS }} />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  // The sheet starts at the left in every language
  root: { direction: 'ltr', overflow: 'hidden' },
})
