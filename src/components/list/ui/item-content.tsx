import type { ReactNode } from 'react'
import { StyleSheet, Text, type TextStyle, View } from 'react-native'
import { typeStyle, useTheme } from '../../../theming'
import type { ListItemContentProps, ListItemTokens } from '../model/properties'

export interface ItemContentProps extends ListItemContentProps {
  tokens: ListItemTokens
  /** Under the description, such as an error that slides in. */
  footer?: ReactNode
  /** After the postfix: a mark the row draws itself, such as an option's check. */
  indicator?: ReactNode
}

/** The layout of a row: the prefix, the label over its description, and the postfix. */
export function ItemContent({ prefix, label, description, postfix, disabled = false, tokens, footer, indicator }: ItemContentProps) {
  const { theme } = useTheme()
  const { labelColor, descriptionColor, textColor, minHeight, paddingInline, paddingBlock, gap, disabledOpacity } = tokens
  const sideTextStyle = [typeStyle(theme, 'label', 'small'), styles.sideText, { color: textColor }]

  return (
    <View style={[styles.root, { minHeight, paddingHorizontal: paddingInline, paddingVertical: paddingBlock, gap }, disabled && { opacity: disabledOpacity }]}>
      {isShown(prefix) && <View style={[styles.side, { gap: theme.spacing.xs }]}>{withText(prefix, sideTextStyle)}</View>}
      <View style={styles.text}>
        {withText(label, [typeStyle(theme, 'body', 'large'), { color: labelColor }])}
        {isShown(description) && withText(description, [typeStyle(theme, 'body', 'medium'), { color: descriptionColor }], 3)}
        {footer}
      </View>
      {isShown(postfix) && <View style={[styles.side, { gap: theme.spacing.xs }]}>{withText(postfix, sideTextStyle)}</View>}
      {indicator}
    </View>
  )
}

function isShown(node: ReactNode): boolean {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== ''
}

function withText(node: ReactNode, style: TextStyle[], numberOfLines?: number): ReactNode {
  if (typeof node !== 'string' && typeof node !== 'number') return node
  return (
    <Text numberOfLines={numberOfLines} style={style}>
      {node}
    </Text>
  )
}

const styles = StyleSheet.create({
  // As tall as the tile, which a list with a height of its own stretches
  root: { flexGrow: 1, flexDirection: 'row', alignItems: 'center' },
  side: { flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  sideText: { fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
})
