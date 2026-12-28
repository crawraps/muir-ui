import type { Ref } from 'react'
import type { StyleProp, ViewInstance, ViewProps, ViewStyle } from 'react-native'
import type { GroupOrientation } from '../../../shared/corners'

export interface GroupTokens {
  /** Radius of the corners at the group's ends. */
  outerShape: number
  /** Radius of the corners between children. */
  innerShape: number
  /** Space between children. */
  gap: number
}

export interface GroupProps extends Omit<ViewProps, 'style'> {
  /** Defaults to `horizontal`. A vertical group stacks its children and rounds the top and bottom ends. */
  orientation?: GroupOrientation
  /** The children keep their own sizes instead of sharing the group evenly. One with `flex: 1` takes what is left of a row. */
  uneven?: boolean
  /** Restyles this group only. */
  tokens?: Partial<GroupTokens>
  /** For layout, such as margin and width. */
  style?: StyleProp<ViewStyle>
  /** Reaches the root view. */
  ref?: Ref<ViewInstance>
}
