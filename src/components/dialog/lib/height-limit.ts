import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'

const inDp = (value: unknown) => (typeof value === 'number' ? value : undefined)

/** What a dialog's `style` takes off its room with vertical margins, and the height it allows. Only lengths in dp count. */
export function heightLimit(style: StyleProp<ViewStyle>): { margins: number; maxHeight: number } {
  const { margin, marginVertical, marginBlock, marginTop, marginBottom, marginBlockStart, marginBlockEnd, maxHeight } = StyleSheet.flatten(style) ?? {}
  // The order in which React Native picks them
  const both = marginBlock ?? marginVertical ?? margin
  const margins = (inDp(marginTop ?? marginBlockStart ?? both) ?? 0) + (inDp(marginBottom ?? marginBlockEnd ?? both) ?? 0)
  return { margins: Math.max(0, margins), maxHeight: inDp(maxHeight) ?? Number.POSITIVE_INFINITY }
}
