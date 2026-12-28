import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { Dimensions } from 'react-native'
import { isCompactWindow, ThemeProvider, useWindowClass } from '../../index'

const themes = { light: { layout: { breakpoints: { medium: 500 } } }, dark: { layout: { breakpoints: { medium: 500 } } } }

async function windowClassAt(width: number, props = {}) {
  dimensions = jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height: 800, scale: 1, fontScale: 1 })
  const { result } = await renderHook(() => useWindowClass(), {
    wrapper: ({ children }: { children: ReactNode }) => <ThemeProvider {...props}>{children}</ThemeProvider>,
  })
  return result.current
}

let dimensions: { mockRestore(): void } | undefined

describe('useWindowClass', () => {
  afterEach(() => dimensions?.mockRestore())

  it.each([
    [399, 'smallCompact'],
    [400, 'compact'],
    [600, 'medium'],
    [840, 'expanded'],
    [1200, 'large'],
    [1600, 'extraLarge'],
  ])('is at %i the class %s', async (width, windowClass) => {
    expect(await windowClassAt(width)).toBe(windowClass)
  })

  it("uses the theme's breakpoints", async () => {
    expect(await windowClassAt(500, { themes })).toBe('medium')
  })
})

describe('isCompactWindow', () => {
  it('is true for phones only', () => {
    const classes = ['smallCompact', 'compact', 'medium', 'expanded', 'large', 'extraLarge'] as const

    expect(classes.filter(isCompactWindow)).toEqual(['smallCompact', 'compact'])
  })
})
