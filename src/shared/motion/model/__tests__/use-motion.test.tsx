import { describe, expect, it } from '@jest/globals'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { defaultTheme, type MotionStrength, ThemeProvider } from '../../../../theming'
import { springFrom } from '../../lib/transitions'
import { useEffects, useSpatial } from '../use-motion'

async function renderMotion<T>(useMotion: () => T, strength: MotionStrength) {
  return renderHook(useMotion, {
    wrapper: ({ children }: { children: ReactNode }) => <ThemeProvider defaultMotionStrength={strength}>{children}</ThemeProvider>,
  })
}

describe('useSpatial', () => {
  it("is the theme's spring, the same between renders", async () => {
    const { result, rerender } = await renderMotion(() => useSpatial('expressive', 'fast', 'decoration'), 'full')
    const first = result.current
    expect(first).toEqual(springFrom(defaultTheme.motion.expressive.fast.spatial))

    await rerender(undefined)
    expect(result.current).toBe(first)
  })

  it('is null when the tier does not move', async () => {
    const { result } = await renderMotion(() => [useSpatial('standard', 'slow', 'decoration'), useSpatial('standard', 'slow', 'feedback')], 'reduced')

    expect(result.current).toEqual([null, springFrom(defaultTheme.motion.standard.slow.spatial)])
  })
})

describe('useEffects', () => {
  it("is the theme's timing, the same between renders", async () => {
    const { result, rerender } = await renderMotion(() => useEffects('standard', 'slow', 'feedback'), 'reduced')
    const first = result.current
    expect(first).toMatchObject({ duration: 300, easing: { bezier: defaultTheme.motion.standard.slow.effects.curve } })

    await rerender(undefined)
    expect(result.current).toBe(first)
  })

  it('is null when nothing moves', async () => {
    const { result } = await renderMotion(() => useEffects('standard', 'default', 'feedback'), 'none')

    expect(result.current).toBeNull()
  })
})
