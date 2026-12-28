import { useListItemTokens } from '../config/tokens'
import type { ListItemProps } from '../model/properties'
import { Item } from './item'
import { ItemContent } from './item-content'

/** A row with nothing to press but the controls put in it. */
export function ListItem({ tokens, style, testID, ref, ...content }: ListItemProps) {
  const itemTokens = useListItemTokens(tokens)

  return (
    <Item ref={ref} style={style} testID={testID} tokens={itemTokens}>
      <ItemContent {...content} tokens={itemTokens} />
    </Item>
  )
}
