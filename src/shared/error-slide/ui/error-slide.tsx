import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { springTo, useSpatial } from '../../motion'

interface ErrorSlideProps {
  open: boolean
  /** Has to stay while it slides out, for which there is `useRetainedError`. */
  children: ReactNode
}

/** Lets an error slide out from under what is above it. Android announces what appears in it; iOS has no live regions. */
export function ErrorSlide({ open, children }: ErrorSlideProps): ReactNode {
  const spatial = useSpatial('expressive', 'default', 'decoration')
  const progress = useDerivedValue(() => springTo(open ? 1 : 0, spatial))
  const contentHeight = useSharedValue(0)
  // At rest the content sets the height itself, so a new text or a larger font is never cut off
  const rowStyle = useAnimatedStyle(() => ({ height: progress.value === 1 ? 'auto' : Math.max(0, progress.value) * contentHeight.value }))

  return (
    <Animated.View accessibilityLiveRegion='polite' aria-hidden={!open} style={[styles.row, rowStyle]}>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          contentHeight.value = layout.height
        }}
        style={styles.content}
      >
        {children}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The content keeps its height and stands at the bottom, so it moves down as the row grows
  row: { flexShrink: 0, justifyContent: 'flex-end', overflow: 'hidden' },
  content: { flexShrink: 0 },
})
