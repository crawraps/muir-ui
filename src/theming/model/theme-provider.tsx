import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Appearance, Platform, useColorScheme } from 'react-native'
import { resolveThemes } from '../lib/merge-theme'
import { ThemeContext } from './theme-context'
import type { EffectsQuality, HapticKind, MotionStrength, ThemeContextValue, ThemeProviderProps } from './types'
import { usePreference } from './use-preference'
import { usePrefersReducedMotion, usePrefersReducedTransparency } from './use-system-preferences'

const SCHEMES = ['light', 'dark', 'system'] as const
const MOTION_STRENGTHS = ['full', 'reduced', 'none'] as const
const EFFECTS_QUALITIES = ['high', 'low'] as const
const SWITCH = ['on', 'off'] as const

const ANDROID_12 = 31
const platformEffectsQuality: EffectsQuality = Platform.OS === 'android' && Platform.Version < ANDROID_12 ? 'low' : 'high'

function lowerMotion(strength: MotionStrength): MotionStrength {
  return strength === 'full' ? 'reduced' : strength
}

export function ThemeProvider({ children, themes, bind, defaultMotionStrength = 'full', defaultEffectsQuality = platformEffectsQuality, storage, haptics }: ThemeProviderProps) {
  const [selectedScheme, selectScheme] = usePreference(storage, 'color-scheme', SCHEMES)
  const [selectedMotion, selectMotion] = usePreference(storage, 'motion-strength', MOTION_STRENGTHS)
  const [selectedEffects, selectEffects] = usePreference(storage, 'effects-quality', EFFECTS_QUALITIES)
  const [selectedHaptics, selectHaptics] = usePreference(storage, 'haptics', SWITCH)

  const systemScheme = useColorScheme()
  const prefersReducedMotion = usePrefersReducedMotion()
  const prefersReducedTransparency = usePrefersReducedTransparency()

  const resolved = useMemo(() => resolveThemes(themes, bind), [themes, bind])
  const scheme = selectedScheme ?? 'system'
  const mode = scheme === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : scheme
  const theme = resolved[mode]
  const motionStrength = selectedMotion ?? (prefersReducedMotion ? lowerMotion(defaultMotionStrength) : defaultMotionStrength)
  const effectsQuality = selectedEffects ?? (prefersReducedTransparency ? 'low' : defaultEffectsQuality)
  const hapticsEnabled = selectedHaptics !== 'off'
  const hapticsAvailable = haptics !== undefined

  // Keyboards, dialogs and other native controls follow the scheme in use
  useEffect(() => {
    Appearance.setColorScheme(scheme === 'system' ? 'auto' : scheme)
  }, [scheme])

  // Stable, so new `haptics` or turning them off does not render every component again
  const play = useRef(haptics)
  useLayoutEffect(() => {
    play.current = hapticsEnabled ? haptics : undefined
  })
  const haptic = useCallback((kind: HapticKind) => play.current?.(kind), [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      mode,
      scheme,
      setScheme: selectScheme,
      motionStrength,
      setMotionStrength: selectMotion,
      effectsQuality,
      setEffectsQuality: selectEffects,
      haptic,
      hapticsAvailable,
      hapticsEnabled,
      setHapticsEnabled: enabled => selectHaptics(enabled ? 'on' : 'off'),
      resetPreferences() {
        for (const reset of [selectScheme, selectMotion, selectEffects, selectHaptics]) reset(null)
      },
    }),
    [theme, mode, scheme, selectScheme, motionStrength, selectMotion, effectsQuality, selectEffects, haptic, hapticsAvailable, hapticsEnabled, selectHaptics],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}
