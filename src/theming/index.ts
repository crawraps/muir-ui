export { defaultTheme } from './config/default-theme'
export { createStyles } from './lib/create-styles'
export { mergeTheme } from './lib/merge-theme'
export { typeStyle } from './lib/type-style'
export type { ComponentOverrides, ComponentTokens } from './model/component-tokens'
export { useTheme } from './model/theme-context'
export { ThemeProvider } from './model/theme-provider'
export type {
  ColorPalette,
  ColorScheme,
  Curve,
  DeepPartial,
  EffectsQuality,
  FontFamily,
  FontWeight,
  GlassLevel,
  Grain,
  HapticKind,
  Haptics,
  Layout,
  Motion,
  MotionStrength,
  Shape,
  Size,
  Spacing,
  Theme,
  ThemeBinding,
  ThemeContextValue,
  ThemeMode,
  ThemeProviderProps,
  ThemeStorage,
  Transition,
  Typeface,
  TypeScale,
  TypeScaleSize,
  TypeStyle,
  WindowClass,
} from './model/types'
export { isCompactWindow, useWindowClass } from './model/use-window-class'
