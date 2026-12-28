import type { Ref } from 'react'
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from 'react-native'
import { CornersReset, useCorners, useGroupShare } from '../../../shared/corners'
import { usePaneTokens } from '../config/tokens'
import { PaneBleedContext } from '../model/pane-bleed'
import type { PaneProps } from '../model/properties'

/** A padded area of a screen. */
export function Pane({ variant = 'surface', scroll = false, tokens, style, children, ref, ...props }: PaneProps) {
  const { containerColor, shape, padding } = usePaneTokens(tokens)
  const corners = useCorners(shape)
  const share = useGroupShare()
  const surface = variant === 'surface' && [styles.surface, { backgroundColor: containerColor }, corners]
  const content = (
    <CornersReset>
      <PaneBleedContext value={variant === 'list' ? padding : 0}>{children}</PaneBleedContext>
    </CornersReset>
  )

  if (scroll) {
    // A ScrollView grows by default, and its `flexGrow` would win over a `flex` given here
    const flex = StyleSheet.flatten([share, style])?.flex ?? 0
    return (
      <ScrollView {...props} contentContainerStyle={{ padding }} ref={ref as Ref<ScrollViewInstance>} style={[surface, { flexGrow: Math.max(flex, 0) }, share, style]}>
        {content}
      </ScrollView>
    )
  }
  return (
    <View {...props} ref={ref} style={[surface, { padding }, share, style]}>
      {content}
    </View>
  )
}

const styles = StyleSheet.create({
  surface: { overflow: 'hidden' },
})
