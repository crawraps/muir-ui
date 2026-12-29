import type { ReactNode, Ref } from 'react'
import type { StyleProp, TextInputInstance, TextInputProps, ViewStyle } from 'react-native'

export interface TextFieldTokens {
  /** Background around the input: behind the floated label, the description and the error. */
  containerColor: string
  /** Background of the input and of `end`. */
  inputColor: string
  /** The value. */
  textColor: string
  /** The label while it rests on the input, the placeholder and the description. */
  labelColor: string
  /** The label once it floats. */
  activeLabelColor: string
  /** Background around the input while there is an `error`. */
  errorContainerColor: string
  /** The error, and the floated label above it. */
  errorColor: string
  /** Corner radius outside a `Group`, which gives its own. */
  shape: number
  /** Height of the input with one line that fits in it. */
  minHeight: number
}

/**
 * The other props of React Native's `TextInput` reach the input, `testID` and the accessibility props among them.
 * `allowFontScaling` and `maxFontSizeMultiplier` also apply to the label.
 */
export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'editable' | 'onChangeText' | 'numberOfLines'> {
  /** Rests on the input, and floats above it while the field has focus or a value. It names the input for screen readers unless there is an `accessibilityLabel`. Keeps to one line. */
  label?: string
  /** Beside the input, such as a button or an icon. Presses on it do not focus the input. */
  end?: ReactNode
  /**
   * Under the input. Strings and numbers get a text style, also in arrays and fragments, and are read as the input's hint. Other nodes render as they are, so text that a custom component renders by itself needs its own `Text`.
   */
  description?: ReactNode
  /** Slides out under the input and colours the field. It is also read as the input's hint. Android announces it as it appears, iOS does not. */
  error?: string | null
  /**
   * Adds an asterisk to the label, which screen readers skip. React Native cannot mark an input as required and the library has no texts of its own, so say it in the `description` or the `accessibilityHint`.
   */
  required?: boolean
  /** Fades the input and `end`, and keeps the input from being edited. Controls in `end` have to be disabled by themselves. */
  disabled?: boolean
  /** The lines a `multiline` field shows; longer text scrolls. Defaults to 2. */
  rows?: number
  /** Makes the field controlled. Without it the field starts with `defaultValue` and keeps the value itself. */
  value?: string
  /** Shows while the field is empty. Under a label it waits for focus. */
  placeholder?: string
  /** Runs with every change the person makes. */
  onValueChange?(value: string): void
  /** Restyles this field only. */
  tokens?: Partial<TextFieldTokens>
  /** For layout, such as margin and height. It reaches the root view, and the input fills a height given here. */
  style?: StyleProp<ViewStyle>
  /**
   * Reaches the input, not the root view, for `focus()`, `blur()` and `clear()`.
   *
   * React Native does not report `clear()` or `setNativeProps`. Without a `value` the label then follows once the field loses focus, and stays up when it had none. A controlled field is cleared through its `value`.
   */
  ref?: Ref<TextInputInstance>
}
