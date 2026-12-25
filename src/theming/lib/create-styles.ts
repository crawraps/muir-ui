import { type ImageStyle, StyleSheet, type TextStyle, type ViewStyle } from 'react-native'
import { useTheme } from '../model/theme-context'
import type { Theme } from '../model/types'

type NamedStyles<T> = { [Name in keyof T]: ViewStyle | TextStyle | ImageStyle }

/** A hook with styles made from the theme. They are built once per theme, however many components use the hook. */
export function createStyles<T extends NamedStyles<T>>(build: (theme: Theme) => T): () => T {
  const built = new WeakMap<Theme, T>()

  // biome-ignore lint/correctness/noComponentHookFactories: Called once at module level, like StyleSheet.create
  return function useStyles() {
    const { theme } = useTheme()

    let styles = built.get(theme)
    if (!styles) {
      styles = StyleSheet.create(build(theme))
      built.set(theme, styles)
    }
    return styles
  }
}
