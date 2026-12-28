import type { ReactNode, Ref } from 'react'
import type { PressableProps, StyleProp, ViewInstance, ViewStyle } from 'react-native'
import type { GroupProps } from '../../group'

export interface ListItemTokens {
  /** Background. */
  containerColor: string
  /** The label. */
  labelColor: string
  /** The description. */
  descriptionColor: string
  /** Text in the prefix and postfix. */
  textColor: string
  /** Height with content that fits in it. */
  minHeight: number
  /** Space at the start and end of the content. */
  paddingInline: number
  /** Space above and below the content. */
  paddingBlock: number
  /** Space between the prefix, the text and the postfix. */
  gap: number
  /** The hover tint and the ripple. */
  stateLayerColor: string
  /** Opacity of the hover tint. */
  hoverOpacity: number
  /** Opacity of the ripple. */
  pressedOpacity: number
  /** Opacity of the content while the row is disabled. */
  disabledOpacity: number
}

/**
 * What every row shows: the prefix, the label over its description, and the postfix.
 *
 * Strings and numbers in them get a text style, also in arrays and fragments. Other nodes render as they are, so text that a custom component renders by itself needs its own `Text`.
 */
export interface ListItemContentProps {
  /**
   * Before the label, such as an icon or an avatar. Text in it is small, and wraps at half the row.
   *
   * A row that can be pressed is one element to a screen reader, and VoiceOver cannot reach a control inside it. Such a control belongs in a `ListItem`.
   */
  prefix?: ReactNode
  /** What the row is about. */
  label: ReactNode
  /** Under the label. Text in it keeps to three lines. */
  description?: ReactNode
  /** After the label, such as a value or an icon. Text in it is small, and wraps at half the row. For a control, see `prefix`. */
  postfix?: ReactNode
  /** Fades the content, and ignores presses on a row that takes them. */
  disabled?: boolean
}

export interface ListItemProps extends ListItemContentProps {
  /** Restyles this row only. */
  tokens?: Partial<ListItemTokens>
  /** For layout, such as margin and height. */
  style?: StyleProp<ViewStyle>
  /** Reaches the root view. */
  testID?: string
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}

export interface ListButtonProps extends ListItemProps {
  /** Runs when the row is pressed. */
  onPress?: PressableProps['onPress']
  /** Runs when the row is held, in place of `onPress`. */
  onLongPress?: PressableProps['onLongPress']
  /** What a screen reader calls the row, in place of the text in it. */
  accessibilityLabel?: string
  /** What a screen reader says a press will do. */
  accessibilityHint?: string
}

export interface ListLinkProps extends ListButtonProps {}

export interface ListProps extends Omit<GroupProps, 'orientation' | 'uneven'> {}
