import { useListItemTokens } from '../config/tokens'
import type { ListLinkProps } from '../model/properties'
import { Item } from './item'
import { ItemAction } from './item-action'

/** A row that leads somewhere, which screen readers call a link. The app navigates in `onPress`. */
export function ListLink({ tokens, style, testID, ref, ...action }: ListLinkProps) {
  const itemTokens = useListItemTokens(tokens)

  return (
    <Item ref={ref} style={style} testID={testID} tokens={itemTokens}>
      <ItemAction accessibilityRole='link' {...action} tokens={itemTokens} />
    </Item>
  )
}
