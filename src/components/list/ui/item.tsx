import type { ReactNode, Ref } from 'react'
import { type StyleProp, StyleSheet, View, type ViewInstance, type ViewStyle } from 'react-native'
import { CornersReset, useCorners, useGroupShare } from '../../../shared/corners'
import { useTheme } from '../../../theming'
import { PaneBleedContext } from '../../pane'
import type { ListItemTokens } from '../model/properties'

interface ItemProps {
  tokens: ListItemTokens
  style?: StyleProp<ViewStyle>
  testID?: string
  ref?: Ref<ViewInstance>
  children: ReactNode
}

/** The tile of a row, which clips what is in it to its corners. */
export function Item({ tokens, style, children, ...props }: ItemProps) {
  const { theme } = useTheme()
  const corners = useCorners(theme.shape.medium)
  const share = useGroupShare()

  return (
    <View {...props} style={[styles.root, { backgroundColor: tokens.containerColor }, corners, share, style]}>
      <CornersReset>
        <PaneBleedContext value={0}>{children}</PaneBleedContext>
      </CornersReset>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
})
