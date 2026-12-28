import { StyleSheet } from 'react-native'
import { PressSurface, type PressSurfaceProps } from '../../../shared/press'
import { ItemContent, type ItemContentProps } from './item-content'

interface ItemActionProps
  extends ItemContentProps,
    Omit<PressSurfaceProps, keyof ItemContentProps | 'stateLayerColor' | 'hoverOpacity' | 'pressedOpacity' | 'style' | 'children'> {}

/** A row the whole of which is pressable. */
export function ItemAction({ prefix, label, description, postfix, disabled = false, tokens, footer, indicator, ...props }: ItemActionProps) {
  const { stateLayerColor, hoverOpacity, pressedOpacity } = tokens

  return (
    <PressSurface {...props} disabled={disabled} hoverOpacity={hoverOpacity} pressedOpacity={pressedOpacity} stateLayerColor={stateLayerColor} style={styles.root}>
      <ItemContent description={description} disabled={disabled} footer={footer} indicator={indicator} label={label} postfix={postfix} prefix={prefix} tokens={tokens} />
    </PressSurface>
  )
}

const styles = StyleSheet.create({
  // As tall as the tile, so all of it can be pressed
  root: { flexGrow: 1 },
})
