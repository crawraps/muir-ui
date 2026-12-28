import { describe, expect, it, jest } from '@jest/globals'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { mergeTheme, type Theme, ThemeProvider } from '../../index'
import { defaultTheme } from '../config/default-theme'
import { createTokens } from '../lib/create-tokens'

interface Probe {
  color: string
  size: number
}

type UseProbe = (overrides?: Partial<Probe>, ...args: unknown[]) => Probe

/** `ComponentTokens` has no entry for tests, so the name and types are cast. */
function createProbe(defaults: (theme: Theme, ...args: never[]) => Partial<Probe>, derive?: (tokens: Probe) => Partial<Probe>) {
  return createTokens('probe' as never, defaults as never, derive as never) as unknown as UseProbe
}

function withComponents(components: object) {
  const theme = { components }
  const themes = { light: theme, dark: theme }
  return ({ children }: { children: ReactNode }) => <ThemeProvider themes={themes}>{children}</ThemeProvider>
}

const wrapper = withComponents({ probe: (theme: Theme) => ({ color: theme.palette.primary, size: 2 }) })

describe('createTokens', () => {
  it('theme.components wins over defaults, the prop over both, and undefined never replaces a value', async () => {
    const useProbe = createProbe(() => ({ color: 'a', size: 1 }))
    const { result, rerender } = await renderHook((overrides: Partial<Probe> | undefined) => useProbe(overrides), { wrapper, initialProps: { size: 3 } })
    expect(result.current).toEqual({ color: '#ffdf5f', size: 3 })

    await rerender({ size: undefined })
    expect(result.current).toEqual({ color: '#ffdf5f', size: 2 })
  })

  it('takes an object in theme.components, and ignores undefined there too', async () => {
    const useProbe = createProbe(() => ({ color: 'a', size: 1 }))
    const { result } = await renderHook(() => useProbe(), { wrapper: withComponents({ probe: { color: undefined, size: 2 } }) })

    expect(result.current).toEqual({ color: 'a', size: 2 })
  })

  it('passes the arguments to the defaults', async () => {
    const useProbe = createProbe((theme, variant: string, size: number) => ({ color: `${variant} ${theme.palette.primary}`, size }))
    const { result, rerender } = await renderHook(({ size }: { size: number }) => useProbe(undefined, 'filled', size), { wrapper: withComponents({}), initialProps: { size: 7 } })
    expect(result.current).toEqual({ color: 'filled #ffdf5f', size: 7 })

    await rerender({ size: 8 })
    expect(result.current.size).toBe(8)
  })

  it('a derived token follows the final value of another, unless it is set itself', async () => {
    const useProbe = createProbe(
      () => ({ size: 1 }),
      ({ size }) => ({ color: `size ${size}` }),
    )
    const { result, rerender } = await renderHook((overrides: Partial<Probe>) => useProbe(overrides), {
      wrapper: withComponents({ probe: { size: 2 } }),
      initialProps: {},
    })
    expect(result.current).toEqual({ color: 'size 2', size: 2 })

    await rerender({ size: 3 })
    expect(result.current).toEqual({ color: 'size 3', size: 3 })

    await rerender({ size: 3, color: 'b' })
    expect(result.current).toEqual({ color: 'b', size: 3 })
  })

  it('returns the same object until a value changes', async () => {
    const defaults = jest.fn(() => ({ color: 'a', size: 1 }))
    const useProbe = createProbe(defaults)
    const { result, rerender } = await renderHook((overrides: Partial<Probe>) => useProbe(overrides, 'filled'), { wrapper, initialProps: { size: 3 } })
    const first = result.current

    await rerender({ size: 3 })
    expect(result.current).toBe(first)
    expect(defaults).toHaveBeenCalledTimes(1)

    await rerender({ size: 3, color: 'b' })
    expect(result.current).toEqual({ color: 'b', size: 3 })

    await rerender({ color: 'b' })
    expect(result.current).toEqual({ color: 'b', size: 2 })
  })
})

describe('mergeTheme', () => {
  it('keeps the functions in components', () => {
    const probe = () => ({ size: 2 })

    expect(mergeTheme(defaultTheme, { components: { probe } as never }).components).toEqual({ probe })
  })
})
