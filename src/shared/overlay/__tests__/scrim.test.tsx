import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { ThemeProvider } from '../../../index'
import { Scrim, type ScrimProps } from '../ui/scrim'

let progress: SharedValue<number>

function Example(props: Partial<ScrimProps>) {
  progress = useSharedValue(0.5)
  return (
    <ThemeProvider>
      <Scrim progress={progress} visible {...props} />
    </ThemeProvider>
  )
}

const root = () => screen.root!

describe('Scrim', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it("is the theme's scrim colour, and follows its progress", async () => {
    await render(<Example />)
    expect(root()).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.36)' })
    expect(root().props.jestAnimatedStyle.value).toMatchObject({ opacity: 0.5 })

    await act(async () => {
      progress.set(1)
      jest.advanceTimersByTime(100)
    })
    expect(root().props.jestAnimatedStyle.value).toMatchObject({ opacity: 1 })
  })

  it('takes another colour', async () => {
    await render(<Example color='red' />)

    expect(root()).toHaveStyle({ backgroundColor: 'red' })
  })

  it('is a button named by its label when it can be pressed', async () => {
    const onPress = jest.fn()
    await render(<Example label='Close' onPress={onPress} />)
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('without `onPress` stops touches and is no button', async () => {
    await render(<Example label='Close' />)

    expect(root().props.pointerEvents).toBe('auto')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('while not visible takes no touches and is no button', async () => {
    await render(<Example label='Close' onPress={jest.fn()} visible={false} />)

    expect(root().props.pointerEvents).toBe('none')
    expect(screen.queryByRole('button')).toBeNull()
  })
})
