import type { ViewProps } from 'react-native'

/** Props that hide a view and all it holds from screen readers: the first is for iOS, the second for Android. */
export function hideFromScreenReaders(hidden: boolean): Pick<ViewProps, 'accessibilityElementsHidden' | 'importantForAccessibility'> {
  return { accessibilityElementsHidden: hidden, importantForAccessibility: hidden ? 'no-hide-descendants' : 'auto' }
}
