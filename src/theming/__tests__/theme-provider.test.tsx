import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { AccessibilityInfo, Appearance, Text, useColorScheme } from 'react-native'
import { defaultTheme, type ThemeContextValue, ThemeProvider, type ThemeProviderProps, type ThemeStorage, useTheme } from '../../index'

const themes = { light: { palette: { primary: '#111111' } }, dark: { palette: { primary: '#222222' } } }

function createStorage(values: Record<string, string> = {}) {
  return {
    get: (key: string) => values[key] ?? null,
    set: jest.fn((key: string, value: string | null) => {
      if (value === null) delete values[key]
      else values[key] = value
    }),
  } satisfies ThemeStorage
}

/** Every value `useTheme` returned, in order, so a test can see the first frame. */
async function renderTheme(props: Omit<ThemeProviderProps, 'children'> = {}) {
  const frames: ThemeContextValue[] = []
  await renderHook(() => frames.push(useTheme()), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ThemeProvider themes={themes} {...props}>
        {children}
        <Text>content</Text>
      </ThemeProvider>
    ),
  })
  return { frames, current: () => frames.at(-1) as ThemeContextValue }
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    jest.mocked(useColorScheme).mockReturnValue('light')
    jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {})
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(false)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('follows the system', async () => {
    jest.mocked(useColorScheme).mockReturnValue('dark')
    const { current } = await renderTheme()

    expect(current()).toMatchObject({ scheme: 'system', mode: 'dark' })
    expect(current().theme.palette.primary).toBe('#222222')
  })

  it('keeps a choice', async () => {
    const storage = createStorage()
    const first = await renderTheme({ storage })
    await act(() => first.current().setScheme('dark'))

    expect(first.current().mode).toBe('dark')
    expect(storage.set).toHaveBeenCalledWith('color-scheme', 'dark')

    const second = await renderTheme({ storage })
    expect(second.frames[0]).toMatchObject({ scheme: 'dark', mode: 'dark' })
  })

  it('works without storage', async () => {
    const { current } = await renderTheme()
    await act(() => current().setScheme('dark'))

    expect(current().mode).toBe('dark')
  })

  it('survives bad storage', async () => {
    const storage = createStorage({ 'color-scheme': 'purple', 'motion-strength': 'fast', 'effects-quality': '', haptics: '1' })
    const { current } = await renderTheme({ storage })

    expect(current()).toMatchObject({ scheme: 'system', mode: 'light', motionStrength: 'full', effectsQuality: 'high', hapticsEnabled: true })
  })

  it('puts native controls in the chosen scheme, and gives them back to the system', async () => {
    const { current } = await renderTheme()

    await act(() => current().setScheme('dark'))
    expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('dark')

    await act(() => current().setScheme('system'))
    expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('auto')
  })

  it('uses other themes through bind', async () => {
    const { current } = await renderTheme({ themes: { day: { palette: { primary: '#333333' } } }, bind: { light: 'day' } })

    expect(current().theme.palette.primary).toBe('#333333')
    expect(current().theme.palette.secondary).toBe(defaultTheme.palette.secondary)
  })

  it('reduces motion when the system asks for it, unless the person chose otherwise', async () => {
    jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true)
    const { current } = await renderTheme()
    expect(current().motionStrength).toBe('reduced')

    await act(() => current().setMotionStrength('full'))
    expect(current().motionStrength).toBe('full')
  })

  it('plays haptics only while they are on', async () => {
    const haptics = jest.fn()
    const { current } = await renderTheme({ haptics })

    current().haptic('tick')
    await act(() => current().setHapticsEnabled(false))
    current().haptic('select')

    expect(haptics.mock.calls).toEqual([['tick']])
    expect(current().hapticsAvailable).toBe(true)
  })

  it('resets every preference', async () => {
    const storage = createStorage({ 'color-scheme': 'dark', 'motion-strength': 'none', 'effects-quality': 'low', haptics: 'off' })
    const { current } = await renderTheme({ storage })
    expect(current()).toMatchObject({ scheme: 'dark', motionStrength: 'none', effectsQuality: 'low', hapticsEnabled: false })

    await act(() => current().resetPreferences())

    expect(current()).toMatchObject({ scheme: 'system', motionStrength: 'full', effectsQuality: 'high', hapticsEnabled: true })
    expect(['color-scheme', 'motion-strength', 'effects-quality', 'haptics'].map(storage.get)).toEqual([null, null, null, null])
  })
})

describe('useTheme', () => {
  it('says what is missing outside a ThemeProvider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})

    await expect(renderHook(() => useTheme())).rejects.toThrow('useTheme must be used within a ThemeProvider')
  })
})
