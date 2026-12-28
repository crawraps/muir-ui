import { useListItemTokens } from '../config/tokens'
import type { ListButtonProps } from '../model/properties'
import { Item } from './item'
import { ItemAction } from './item-action'

/** A row that is one button. */
export function ListButton({ tokens, style, testID, ref, ...action }: ListButtonProps) {
  const itemTokens = useListItemTokens(tokens)

  return (
    <Item ref={ref} style={style} testID={testID} tokens={itemTokens}>
      <ItemAction accessibilityRole='button' {...action} tokens={itemTokens} />
    </Item>
  )
}
