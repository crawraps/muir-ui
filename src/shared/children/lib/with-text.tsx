import { Fragment, type ReactNode } from 'react'
import { Text, type TextStyle } from 'react-native'
import type { ChildItem } from './child-items'

/** The items with each string in a `Text` of this style, since React Native draws none outside one. */
export function withText(items: ChildItem[], style: TextStyle[], numberOfLines?: number): ReactNode {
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
