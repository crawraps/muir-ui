import type { ReactNode } from 'react'
import type { ComponentOverrides } from './component-tokens'

/** Corner radii. `full` is larger than any control, so it always makes a pill. */
export interface Shape {
  none: number
  'extra-small': number
  small: number
  medium: number
  large: number
  'extra-large': number
  full: number
}

export type TypeScale = 'display' | 'headline' | 'title' | 'body' | 'label'
export type TypeScaleSize = 'small' | 'medium' | 'large'
export type FontFamily = 'brand' | 'plain' | 'monospace'
export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900

export interface TypeStyle {
  size: number
  lineHeight: number
  weight: FontWeight
}

export interface Typeface {
  /** The loaded font's name for each weight of a family. A family without any uses the system's font. */
  fonts: Record<FontFamily, Partial<Record<FontWeight, string>>>
  typeScale: Record<TypeScale, Record<TypeScaleSize, TypeStyle>>
}

/** The two control points of a cubic Bézier: `[x1, y1, x2, y2]`. */
export type Curve = readonly [number, number, number, number]

export interface Transition {
  /** In milliseconds. */
  duration: number
  /** For effects, such as colour and opacity. */
  curve: Curve
  /** For movement, which runs on a spring: 0 stops without overshoot, and more swings for longer. It has to stay below 1. */
  bounce: number
}

export type Motion = Record<'expressive' | 'standard', Record<'fast' | 'default' | 'slow', Record<'effects' | 'spatial', Transition>>>

export type Spacing = Record<'xxs' | 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl', number>

export type Size = 'xs' | 's' | 'm' | 'l' | 'xl'

export interface GlassLevel {
  blur: Size
  opacity: Size
}

/** Noise drawn over blurred things, such as what is behind a scrim. Never laid over text or crisp edges. */
export interface Grain {
  /** The strongest a speck gets, 0–1. */
  opacity: number
  /** Higher is finer. */
  frequency: number
  /** 1 is even film grain, 2–3 clump it. */
  octaves: number
  /** Size of the repeating tile. */
  tileSize: number
}

export type WindowClass = 'smallCompact' | 'compact' | 'medium' | 'expanded' | 'large' | 'extraLarge'

/** Material 3's window size classes, with one more for the smallest phones, and its panes. */
export interface Layout {
  /** The narrowest window of each class; `smallCompact` is everything below `compact`. */
  breakpoints: Record<Exclude<WindowClass, 'smallCompact'>, number>
  margin: { compact: number; wide: number }
  /** The most panes shown side by side. */
  maxPanes: Record<WindowClass, number>
  /** Gap between panes. */
  spacer: number
  /** Width of a fixed pane, such as the list beside its details. */
  paneFixed: { expanded: number; large: number }
  paneMin: number
  rail: { collapsed: number; expanded: number }
  paneShape: keyof Shape
}

/** Every length is in density-independent pixels. */
export interface Theme {
  palette: ColorPalette
  shape: Shape
  typeface: Typeface
  motion: Motion
  spacing: Spacing
  /** Blur radii. */
  blur: Record<Size, number>
  /** 0–1. */
  opacity: Record<Size, number>
  /** Translucent containers, each made of a blur and an opacity. */
  glass: Record<Size, GlassLevel>
  grain: Grain
  layout: Layout
  /** Restyles components everywhere. A component's `tokens` prop wins over it. */
  components?: ComponentOverrides
}

export interface ColorPalette {
  primary: string
  'on-primary': string
  'on-primary-fixed': string
  'on-primary-fixed-variant': string
  background: string
  'on-background': string
  'primary-container': string
  'on-primary-container': string
  secondary: string
  'on-secondary': string
  'on-secondary-fixed': string
  'on-secondary-fixed-variant': string
  'secondary-container': string
  'on-secondary-container': string
  tertiary: string
  'on-tertiary': string
  'on-tertiary-fixed': string
  'on-tertiary-fixed-variant': string
  'tertiary-container': string
  'on-tertiary-container': string
  error: string
  'on-error': string
  'error-container': string
  'on-error-container': string
  surface: string
  'on-surface': string
  'surface-variant': string
  'on-surface-variant': string
  outline: string
  'outline-variant': string
  shadow: string
  scrim: string
  'inverse-surface': string
  'inverse-on-surface': string
  'inverse-primary': string
  'surface-dim': string
  'surface-bright': string
  'surface-container-lowest': string
  'surface-container-low': string
  'surface-container': string
  'surface-container-high': string
  'surface-container-highest': string
  'primary-fixed': string
  'primary-fixed-dim': string
  'secondary-fixed': string
  'secondary-fixed-dim': string
  'surface-tint': string
  'tertiary-fixed': string
  'tertiary-fixed-dim': string
}

export type DeepPartial<T> = T extends readonly unknown[] | ((...args: never[]) => unknown) ? T : T extends object ? { [P in keyof T]?: DeepPartial<T[P]> } : T

export type ThemeMode = 'light' | 'dark'

export type ColorScheme = ThemeMode | 'system'

export type ThemeBinding = Record<ThemeMode, string>

/**
 * How much things move:
 * - `full`: every animation runs
 * - `reduced`: only feedback to a touch runs
 * - `none`: nothing moves
 */
export type MotionStrength = 'full' | 'reduced' | 'none'

/**
 * How rich decorations are:
 * - `high`: scrims blur what is behind them, under fine noise, on Android 12 and later and on iOS with the `OverlayHost`'s `blur`
 * - `low`: they only tint it, a little more opaquely
 */
export type EffectsQuality = 'high' | 'low'

/**
 * A touch the device plays:
 * - `tick`: a fine step passed while dragging, such as a slider's
 * - `select`: a discrete choice landed, such as a tab
 * - `reject`: something failed
 */
export type HapticKind = 'tick' | 'select' | 'reject'

export type Haptics = (kind: HapticKind) => void

/** Synchronous, so the first frame already has the person's choices. */
export interface ThemeStorage {
  get(key: string): string | null
  /** `null` removes the key. */
  set(key: string, value: string | null): void
}

export interface ThemeProviderProps {
  /** The app, with its `OverlayHost`. */
  children?: ReactNode
  /** Partial themes merged over the built-in one. Keep the object the same between renders, or every style is built again. */
  themes?: Record<string, DeepPartial<Theme>>
  /** Which theme each mode uses. Defaults to `light` and `dark`. */
  bind?: Partial<ThemeBinding>
  /** Used until the person picks a strength. The system's reduced motion setting can only lower it. Defaults to `full`. */
  defaultMotionStrength?: MotionStrength
  /**
   * Used until the person picks a quality. The system's reduced transparency setting can only lower it.
   * Defaults to `low` below Android 12, where live blur is slow, and `high` elsewhere.
   */
  defaultEffectsQuality?: EffectsQuality
  /** Keeps the person's choices between launches. Without it they last until the app closes. Read once, on mount. */
  storage?: ThemeStorage
  /** Plays feedback on the device. Without it components play none. */
  haptics?: Haptics
}

export interface ThemeContextValue {
  theme: Theme
  mode: ThemeMode
  scheme: ColorScheme
  setScheme(scheme: ColorScheme): void
  motionStrength: MotionStrength
  setMotionStrength(strength: MotionStrength): void
  effectsQuality: EffectsQuality
  setEffectsQuality(quality: EffectsQuality): void
  /** Plays nothing while haptics are off. */
  haptic: Haptics
  /** Whether the provider got `haptics`, so turning them off means anything. */
  hapticsAvailable: boolean
  hapticsEnabled: boolean
  setHapticsEnabled(enabled: boolean): void
  /** Puts the scheme, motion strength, effects quality and haptics back to their defaults. */
  resetPreferences(): void
}
