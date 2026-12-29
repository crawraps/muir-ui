import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { springTo, timingTo, useEffects, useSpatial } from '../../../shared/motion'
import { useTheme } from '../../../theming'

/** Marks the focused field, at the end of the view it is in and over its middle. It takes no room there. */
export function FocusDot({ visible }: { visible: boolean }) {
  const { theme } = useTheme()
  const size = theme.spacing.xxs
  const spatial = useSpatial('expressive', 'default', 'feedback')
  const effects = useEffects('expressive', 'default', 'feedback')
  const scale = useDerivedValue(() => springTo(visible ? 1 : 0, spatial))
  const opacity = useDerivedValue(() => timingTo(visible ? 1 : 0, effects))
  const dotStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: Math.max(0, scale.value) }] }))

  return (
    <View pointerEvents='none' style={[styles.place, { end: theme.spacing.s }]}>
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.palette.secondary }, dotStyle]} />
    </View>
  )
}

const styles = StyleSheet.create({
  place: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
})
