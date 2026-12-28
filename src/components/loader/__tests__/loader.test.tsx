import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react-native'
import { createRef, type ReactNode } from 'react'
import type { ViewInstance } from 'react-native'
import type { TestInstance } from 'test-renderer'
import { Flame, Spinner, ThemeProvider } from '../../../index'
import { cellLight } from '../lib/cell-light'

describe('cellLight', () => {
  it('lights the cell of the step fully, and the trail behind it less and less', () => {
    expect([0, 7, 6, 5].map(index => cellLight(0, index, 3))).toEqual([1, 2 / 3, 1 / 3, 0])
  })

  it('follows the step around', () => {
    expect([2, 1, 0, 7].map(index => cellLight(2, index, 3))).toEqual([1, 2 / 3, 1 / 3, 0])
  })
})

describe('Spinner', () => {
  it('is a labelled progress bar of eight cells', async () => {
    await render(<Spinner label='Loading' testID='spinner' />, { wrapper: ThemeProvider })

    expect(screen.getByRole('progressbar').props.accessibilityLabel).toBe('Loading')
    expect(screen.getByTestId('spinner').children).toHaveLength(8)
  })

  it('takes its colours from the theme and rests on the first cell without motion', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider defaultMotionStrength='none'>{children}</ThemeProvider>
    await render(<Spinner testID='spinner' tokens={{ activeColor: '#ff0000', color: '#000000' }} />, { wrapper })
    const [first, second] = screen.getByTestId('spinner').children as TestInstance[]

    expect(first).toHaveStyle({ backgroundColor: 'rgba(255, 0, 0, 1)' })
    expect(second).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 1)' })
  })

  it('its gap and corners follow its size', async () => {
    const { rerender } = await render(<Spinner testID='spinner' />, { wrapper: ThemeProvider })
    const cell = () => screen.getByTestId('spinner').children[1] as TestInstance
    expect(screen.getByTestId('spinner')).toHaveStyle({ width: 24, height: 24 })
    expect(cell()).toHaveStyle({ width: 6, height: 6, start: 9, top: 0, borderRadius: 1.5 })

    await rerender(<Spinner testID='spinner' tokens={{ size: 48 }} />)
    expect(cell()).toHaveStyle({ width: 12, height: 12, start: 18, top: 0, borderRadius: 3 })

    await rerender(<Spinner testID='spinner' tokens={{ size: 48, gap: 0, shape: 1 }} />)
    expect(cell()).toHaveStyle({ width: 16, height: 16, start: 16, top: 0, borderRadius: 1 })
  })

  it('passes style, testID and ref to its root', async () => {
    const ref = createRef<ViewInstance>()
    await render(<Spinner ref={ref} style={{ margin: 5 }} testID='spinner' />, { wrapper: ThemeProvider })

    expect(screen.getByTestId('spinner')).toHaveStyle({ margin: 5 })
    expect(ref.current).toBeTruthy()
  })
})

describe('Flame', () => {
  it('is a labelled progress bar with the shape of one frame', async () => {
    const ref = createRef<ViewInstance>()
    await render(<Flame label='Loading' ref={ref} style={{ margin: 5 }} testID='flame' tokens={{ size: 366 }} />, { wrapper: ThemeProvider })

    expect(screen.getByRole('progressbar').props.accessibilityLabel).toBe('Loading')
    expect(screen.getByTestId('flame')).toHaveStyle({ width: 296, height: 366, overflow: 'hidden', margin: 5 })
    expect(ref.current).toBeTruthy()
  })

  it('takes its size from the theme', async () => {
    const theme = { components: { flame: { size: 183 } } }
    await render(
      <ThemeProvider themes={{ light: theme, dark: theme }}>
        <Flame testID='flame' />
      </ThemeProvider>,
    )

    expect(screen.getByTestId('flame')).toHaveStyle({ width: 148, height: 183 })
  })
})
