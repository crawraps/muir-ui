import { StyleSheet } from 'react-native'
import { Group } from '../../group'
import { usePaneBleed } from '../../pane'
import type { ListProps } from '../model/properties'

/** Rows stacked as tiles a small gap apart, with round outer corners. In a `list` pane it reaches the pane's edges. */
export function List({ style, ...props }: ListProps) {
  const bleed = usePaneBleed()
  // `marginHorizontal` would beat a `margin` given here
  const ownMargin = StyleSheet.flatten(style)?.margin !== undefined

  // It has no `role`: Android would then name the list by the text of its rows that cannot be pressed, which TalkBack is expected to read first
  return <Group {...props} orientation='vertical' style={[!ownMargin && { marginHorizontal: 0 - bleed }, style]} />
}
