import { useWindowDimensions } from 'react-native'
import { useTheme } from './theme-context'
import type { WindowClass } from './types'

const WIDEST_FIRST = ['extraLarge', 'large', 'expanded', 'medium', 'compact'] as const

/** The size class of the window, by the theme's breakpoints. */
export function useWindowClass(): WindowClass {
  const { breakpoints } = useTheme().theme.layout
  const { width } = useWindowDimensions()
  return WIDEST_FIRST.find(windowClass => width >= breakpoints[windowClass]) ?? 'smallCompact'
}

/** Whether the window is a phone's: compact or smaller. */
export function isCompactWindow(windowClass: WindowClass): boolean {
  return windowClass === 'compact' || windowClass === 'smallCompact'
}
