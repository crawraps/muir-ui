import type { ReactNode, Ref } from 'react'
import type { PressableProps, StyleProp, ViewInstance, ViewStyle } from 'react-native'

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text'

export interface ButtonTokens {
  /** Background. */
  containerColor: string
  /** The label, and whatever inside the button reads `useLabelColor`. */
  labelColor: string
  /** The border, which every variant has: it is transparent in all but `outlined`. */
  outlineColor: string
  /** Width of the border. */
  outlineWidth: number
  /** Corner radius outside a `Group`, which gives its own. */
  shape: number
  /** Space at the start and end of the label. */
  paddingInline: number
  /** Height with a label that fits in it. */
  minHeight: number
  /** The hover tint and the ripple. Defaults to `labelColor`. */
  stateLayerColor: string
  /** Opacity of the hover tint. */
  hoverOpacity: number
  /** Opacity of the ripple. */
  pressedOpacity: number
  /** Opacity of the whole button while it is disabled. */
  disabledOpacity: number
}

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children' | 'disabled'> {
  /** `filled` is the view's one main action. Defaults to `outlined`. */
  variant?: ButtonVariant
  /** The action is running: a spinner takes the place of the label, and presses are ignored. */
  pending?: boolean
  /** Fades the button and ignores presses. */
  disabled?: boolean
  /** Shown while pending, in place of the default `Spinner`. It mounts when the button starts pending and stays until it has faded out. Pass it `paused` while the button is not pending, to hold it still as it fades. */
  spinner?: ReactNode
  /** How far around the button a touch still counts. By default what `minHeight` lacks to 48, half above and half below, so a smaller height in `style` stays below 48. On Android not outside its parent. */
  hitSlop?: PressableProps['hitSlop']
  /** Restyles this button only. */
  tokens?: Partial<ButtonTokens>
  /** For layout, such as margin and width. */
  style?: StyleProp<ViewStyle>
  /**
   * Strings and numbers get the label's text style, also in arrays and fragments. Other nodes render as they are, so text that a custom component renders by itself needs its own `Text`.
   *
   * A pending button is named by the text in here. Text that a custom component renders by itself cannot be read, so such a button needs an `accessibilityLabel`.
   */
  children?: ReactNode
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}
