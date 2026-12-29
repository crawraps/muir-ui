import { describe, expect, it } from '@jest/globals'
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
  return screen.getByText('Wrong', { includeHiddenElements: true }).parent!.parent!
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
