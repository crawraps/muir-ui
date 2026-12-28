import type { Ref } from 'react'
import type { StyleProp, ViewInstance, ViewStyle } from 'react-native'

export interface SpinnerTokens {
  /** The leading square. */
  activeColor: string
  /** Unlit squares. */
  color: string
  /** Width and height of the grid. */
  size: number
  /** Space between squares. Defaults to an eighth of `size`. */
  gap: number
  /** Corner radius of each square. Defaults to a sixteenth of `size`. */
  shape: number
}

export interface SpinnerProps {
  /** Lit squares, counting the active one. Each one behind it fades further. Defaults to 3. */
  trail?: number
  /** Holds the squares still, such as while the spinner is hidden. */
  paused?: boolean
  /** What screen readers call it, such as "Loading". */
  label?: string
  /** Restyles this spinner only. */
  tokens?: Partial<SpinnerTokens>
  /** For layout, such as margin and position. */
  style?: StyleProp<ViewStyle>
  /** Reaches the root view. */
  testID?: string
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}

export interface FlameTokens {
  /** Height of the flame. The width follows its proportions. */
  size: number
}

export interface FlameProps {
  /** Holds the flame still, such as while it is hidden. */
  paused?: boolean
  /** What screen readers call it, such as "Loading". */
  label?: string
  /** Restyles this flame only. */
  tokens?: Partial<FlameTokens>
  /** For layout, such as margin and position. */
  style?: StyleProp<ViewStyle>
  /** Reaches the root view. */
  testID?: string
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}
