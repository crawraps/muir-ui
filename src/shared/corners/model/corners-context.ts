import { createContext, createElement, type ReactNode, useContext } from 'react'
import type { ViewStyle } from 'react-native'
import { type Corners, sameCorners } from '../lib/corners'

/** What a `Group` hands to one of its children. */
interface GroupPlace {
  corners: Corners
  share: ViewStyle | undefined
}

/** `null` outside a group. */
export const CornersContext = createContext<GroupPlace | null>(null)

/** The corners the nearest `Group` gives, or `shape` on every corner outside one. For an app's own children of a group. */
export function useCorners(shape: number): Corners {
  return useContext(CornersContext)?.corners ?? sameCorners(shape)
}

/** Style for a child's even share of its Group: `flex: 1` in a horizontal one, `flexGrow: 1` in a vertical one, nothing in an uneven one or outside. */
export function useGroupShare(): ViewStyle | undefined {
  return useContext(CornersContext)?.share
}

/** Hides a `Group`'s corners and share from what is inside its child. */
export function CornersReset({ children }: { children: ReactNode }): ReactNode {
  return createElement(CornersContext, { value: null }, children)
}
