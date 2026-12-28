import type { Ref } from 'react'
import type { StyleProp, ViewInstance, ViewProps, ViewStyle } from 'react-native'

export interface PaneTokens {
  /** Background of a `surface` pane. */
  containerColor: string
  /** Corner radius of a `surface` pane outside a `Group`, which gives its own. */
  shape: number
  /** Space between the pane's edges and its content. */
  padding: number
}

export interface PaneProps extends Omit<ViewProps, 'style'> {
  /**
   * Defaults to `surface`. `list` is for pages of lists: it has no background,
   * and its lists reach its edges, past the padding the rest of the content keeps.
   */
  variant?: 'surface' | 'list'
  /** Scrolls content taller than the pane. */
  scroll?: boolean
  /** Restyles this pane only. */
  tokens?: Partial<PaneTokens>
  /** For layout, such as margin and width. */
  style?: StyleProp<ViewStyle>
  /** Reaches the root view, which is a `ScrollView` with `scroll`. */
  ref?: Ref<ViewInstance>
}
