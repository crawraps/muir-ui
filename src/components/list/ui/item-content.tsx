import { Fragment, type ReactNode } from 'react'
import { StyleSheet, Text, type TextStyle, View } from 'react-native'
import { type ChildItem, joinText } from '../../../shared/children'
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

  return (
    <View style={[styles.root, { minHeight, paddingHorizontal: paddingInline, paddingVertical: paddingBlock, gap }, disabled && { opacity: disabledOpacity }]}>
      <Side color={textColor}>{prefix}</Side>
      <View style={styles.text}>
        {withText(joinText(label), [typeStyle(theme, 'body', 'large'), { color: labelColor }])}
        {withText(joinText(description), [typeStyle(theme, 'body', 'medium'), { color: descriptionColor }], 3)}
        {footer}
      </View>
      <Side color={textColor}>{postfix}</Side>
      {indicator}
    </View>
  )
}

/** The prefix or the postfix, left out while it is empty. */
function Side({ color, children }: { color: string; children: ReactNode }) {
  const { theme } = useTheme()
  const items = joinText(children)
  if (items.length === 0) return null
  const holdsText = items.some(({ node }) => typeof node === 'string')

  return (
    <View style={[styles.side, holdsText && styles.textSide, { gap: theme.spacing.xs }]}>{withText(items, [typeStyle(theme, 'label', 'small'), styles.sideText, { color }])}</View>
  )
}

function withText(items: ChildItem[], style: TextStyle[], numberOfLines?: number): ReactNode {
  return items.map(({ key, node }) => (
    <Fragment key={key}>
      {typeof node === 'string' ? (
        <Text numberOfLines={numberOfLines} style={style}>
          {node}
        </Text>
      ) : (
        node
      )}
    </Fragment>
  ))
}

const styles = StyleSheet.create({
  // As tall as the tile, which a list with a height of its own stretches
  root: { flexGrow: 1, flexDirection: 'row', alignItems: 'center' },
  side: { flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  // Half of the row inside its padding, so long text leaves room for the label
  textSide: { flexShrink: 1, maxWidth: '50%' },
  sideText: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
})
