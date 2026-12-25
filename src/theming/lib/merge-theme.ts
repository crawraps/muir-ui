import { defaultTheme } from '../config/default-theme'
import type { DeepPartial, Theme, ThemeBinding, ThemeMode } from '../model/types'

type Tokens = Record<string, unknown>

function isTokens(value: unknown): value is Tokens {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeDeep(target: Tokens, source: Tokens): Tokens {
  const result = { ...target }

  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) continue
    const current = result[key]
    result[key] = isTokens(value) && isTokens(current) ? mergeDeep(current, value) : value
  }

  return result
}

/** A new theme with the tokens of `partial` over those of `base`. */
export function mergeTheme(base: Theme, partial?: DeepPartial<Theme>): Theme {
  if (!partial) return base
  return mergeDeep(base as unknown as Tokens, partial as Tokens) as unknown as Theme
}

export function resolveThemes(themes: Record<string, DeepPartial<Theme>> = {}, bind: Partial<ThemeBinding> = {}): Record<ThemeMode, Theme> {
  return {
    light: mergeTheme(defaultTheme, themes[bind.light ?? 'light']),
    dark: mergeTheme(defaultTheme, themes[bind.dark ?? 'dark']),
  }
}
