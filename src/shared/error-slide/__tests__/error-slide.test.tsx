import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { ThemeProvider } from '../../../index'
import { ErrorSlide, useRetainedError } from '..'

function wrapper({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView>
      <ThemeProvider defaultMotionStrength='none'>{children}</ThemeProvider>
    </GestureHandlerRootView>
  )
}

function row() {
  return screen.getByText(/^Wrong/, { includeHiddenElements: true }).parent!.parent!
}

describe('useRetainedError', () => {
  it('keeps the last error', async () => {
    const { result, rerender } = await renderHook(({ error }: { error?: string | null }) => useRetainedError(error), { initialProps: {} })
    expect(result.current).toBe('')

    await rerender({ error: 'Wrong' })
    expect(result.current).toBe('Wrong')

    await rerender({ error: null })
    expect(result.current).toBe('Wrong')

    await rerender({ error: '' })
    expect(result.current).toBe('Wrong')

    await rerender({ error: 'Too long' })
    expect(result.current).toBe('Too long')
  })
})

describe('ErrorSlide', () => {
  it('is as tall as its content when it starts open', async () => {
    await render(
      <ErrorSlide open>
        <Text>Wrong</Text>
      </ErrorSlide>,
      { wrapper },
    )

    expect(StyleSheet.flatten(row().props.style)).toMatchObject({ height: 'auto' })
    expect(row().props.accessibilityLiveRegion).toBe('polite')
  })

  it('has no height and is hidden from screen readers while closed', async () => {
    await render(
      <ErrorSlide open={false}>
        <Text>Wrong</Text>
      </ErrorSlide>,
      { wrapper },
    )
    await fireEvent(row().children[0] as never, 'layout', { nativeEvent: { layout: { height: 32 } } })
    await act(() => undefined)

    expect(StyleSheet.flatten(row().props.style)).toMatchObject({ height: 0 })
    expect(screen.queryByText('Wrong')).toBeNull()
  })
})

describe('ErrorSlide with motion', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  const at = (open: boolean, text = 'Wrong') => (
    <GestureHandlerRootView>
      <ThemeProvider defaultMotionStrength='full'>
        <ErrorSlide open={open}>
          <Text>{text}</Text>
        </ErrorSlide>
      </ThemeProvider>
    </GestureHandlerRootView>
  )
  const height = () => row().props.jestAnimatedStyle.value.height as number | 'auto'
  const wait = (time: number) => act(async () => jest.advanceTimersByTime(time))
  const measure = (value: number) => fireEvent(row().children[0] as never, 'layout', { nativeEvent: { layout: { height: value } } })

  /** The heights of the next frames. */
  async function frames(count: number) {
    const heights: (number | 'auto')[] = []
    for (let frame = 0; frame < count; frame++) {
      await wait(16)
      heights.push(height())
    }
    return heights
  }

  it.each([
    [true, 'auto'],
    [false, 0],
  ])('does not move on mount when open is %s', async (open, still) => {
    await render(at(open))
    await measure(32)
    expect(await frames(10)).toEqual(Array(10).fill(still))
  })

  it('opens to the height of its content', async () => {
    const { rerender } = await render(at(false))
    await measure(32)
    await rerender(at(true))

    const heights = await frames(4)
    expect(heights).toEqual([...heights].sort((a, b) => Number(a) - Number(b)))
    expect(heights[0]).toBeLessThan(32)
    expect(heights[3]).toBeGreaterThan(0)
    await wait(3000)
    expect(height()).toBe('auto')
  })

  it('turns back midway from where it is', async () => {
    const { rerender } = await render(at(false))
    await measure(32)
    await rerender(at(true))
    const before = (await frames(5)).at(-1) as number
    expect(before).toBeGreaterThan(0)

    await rerender(at(false))
    const [next] = await frames(1)
    expect(Math.abs((next as number) - before)).toBeLessThan(16)
    await wait(3000)
    expect(height()).toBe(0)
  })

  it('follows a new text, midway and at rest', async () => {
    const { rerender } = await render(at(false))
    await measure(32)
    await rerender(at(true))
    const before = (await frames(5)).at(-1) as number
    await rerender(at(true, 'Wrong, in more words'))
    await measure(64)
    const [next] = await frames(1)
    expect(next).toBeGreaterThan(before * 1.5)

    await wait(3000)
    await measure(96)
    expect(await frames(3)).toEqual(['auto', 'auto', 'auto'])
  })
})
