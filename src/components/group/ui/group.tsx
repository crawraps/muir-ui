import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { childItems } from '../../../shared/children'
import { CornersContext, groupCorners, useGroupShare } from '../../../shared/corners'
import { useGroupTokens } from '../config/tokens'
import type { GroupProps } from '../model/properties'

/**
 * Joins controls into one shape: only the corners at its ends are fully round.
 * An app's own child takes its corners from `useCorners` and its even share from `useGroupShare`, or sets `flex` itself.
 * To leave a child out, put the condition in the group: one that renders `null` itself still counts, and its neighbour keeps small corners.
 */
export function Group({ orientation = 'horizontal', uneven = false, tokens, style, children, ...props }: GroupProps) {
  const { outerShape, innerShape, gap } = useGroupTokens(tokens)
  const share = useGroupShare()
  const items = childItems(children)
  const count = items.length
  const places = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => ({
        corners: groupCorners({ index, count, orientation, outer: outerShape, inner: innerShape }),
        share: uneven ? undefined : SHARES[orientation],
      })),
    [count, orientation, uneven, outerShape, innerShape],
  )

  return (
    <View {...props} style={[styles[orientation], { gap }, share, style]}>
      {items.map(({ key, node }, index) => (
        <CornersContext key={key} value={places[index]!}>
          {node}
        </CornersContext>
      ))}
    </View>
  )
}

const SHARES = { horizontal: { flex: 1 }, vertical: { flexGrow: 1 } }

const styles = StyleSheet.create({
  horizontal: { flexDirection: 'row', alignItems: 'stretch' },
  vertical: { flexDirection: 'column' },
})
