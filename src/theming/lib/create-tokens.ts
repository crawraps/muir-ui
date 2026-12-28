import { useRef } from 'react'
import type { ComponentTokens } from '../model/component-tokens'
import { useTheme } from '../model/theme-context'
import type { Theme } from '../model/types'

/** Whether both hold the same values. A key set to `undefined` is the same as one left out. */
function isSame(a: object = {}, b: object = {}): boolean {
  const [before, after] = [a, b] as Record<string, unknown>[]
  return Object.keys({ ...a, ...b }).every(key => Object.is(before?.[key], after?.[key]))
}

function withoutUndefined<T extends object>(tokens: T | undefined): Partial<T> {
  return Object.fromEntries(Object.entries(tokens ?? {}).filter(([, value]) => value !== undefined)) as Partial<T>
}

/**
 * A hook with a component's tokens: its defaults, then the theme's `components`, then the `tokens` prop.
 * The result stays the same object until the theme, an override or an argument changes.
 * `derive` gives the tokens that follow the final value of the ones in `defaults`, unless they are set themselves.
 */
export function createTokens<K extends keyof ComponentTokens, Args extends unknown[] = [], Derived extends Partial<ComponentTokens[K]> = Record<never, never>>(
  name: K,
  defaults: (theme: Theme, ...args: Args) => Omit<ComponentTokens[K], keyof Derived>,
  derive?: (tokens: ComponentTokens[K]) => Derived,
): (overrides: Partial<ComponentTokens[K]> | undefined, ...args: Args) => ComponentTokens[K] {
  type Tokens = ComponentTokens[K]

  // biome-ignore lint/correctness/noComponentHookFactories: Called once at module level, like createStyles
  return function useTokens(overrides, ...args) {
    const { theme } = useTheme()
    const last = useRef<{ theme: Theme; overrides: Partial<Tokens> | undefined; args: Args; tokens: Tokens } | null>(null)

    if (!last.current || last.current.theme !== theme || !isSame(last.current.overrides, overrides) || !isSame(last.current.args, args)) {
      const component = theme.components?.[name] as Partial<Tokens> | ((theme: Theme) => Partial<Tokens>) | undefined
      const tokens = {
        ...(defaults(theme, ...args) as object),
        ...withoutUndefined(typeof component === 'function' ? component(theme) : component),
        ...withoutUndefined(overrides),
      } as Tokens
      last.current = { theme, overrides, args, tokens: { ...derive?.(tokens), ...tokens } }
    }
    return last.current.tokens
  }
}
