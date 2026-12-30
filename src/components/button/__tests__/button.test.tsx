import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { createElement, createRef, Fragment, type ReactNode } from 'react'
import { Text, View, type ViewInstance } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Button, type ButtonTokens, type ButtonVariant, defaultTheme, Group, type MotionStrength, ThemeProvider, useCorners, useLabelColor } from '../../../index'

const { palette } = defaultTheme

function wrapper({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView>
      <ThemeProvider>{children}</ThemeProvider>
    </GestureHandlerRootView>
  )
}

function withButton(button: Partial<ButtonTokens>) {
  const theme = { components: { button } }
  return ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <ThemeProvider themes={{ light: theme, dark: theme }}>{children}</ThemeProvider>
    </GestureHandlerRootView>
  )
}

function Icon() {
  return <View style={[{ backgroundColor: useLabelColor() }, useCorners(99)]} testID='icon' />
}

/** What `<>Save {count}</>` compiles to. */
function fragment(...children: ReactNode[]) {
  return createElement(Fragment, null, ...children)
}

describe('Button', () => {
  it('presses', async () => {
    const onPress = jest.fn()
    await render(<Button onPress={onPress}>Save</Button>, { wrapper })
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  it('ignores presses while pending', async () => {
    const onPress = jest.fn()
    await render(
      <Button onPress={onPress} pending>
        Save
      </Button>,
      { wrapper },
    )
    const button = screen.getByRole('button', { name: 'Save' })
    await fireEvent.press(button)

    expect(onPress).not.toHaveBeenCalled()
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true })
  })

  it.each<[string, ReactNode, string]>([
    ['an icon and text', [<Icon key='icon' />, 'Save'], 'Save'],
    ['a number', 3, '3'],
    ['text around a number', ['Save ', 3, ' files'], 'Save 3 files'],
    [
      'nested text',
      <View key='view'>
        <Text>
          Sa<Text>ve</Text> {3}
        </Text>
        <Text>files</Text>
      </View>,
      'Save 3 files',
    ],
  ])('is named by its content while pending: %s', async (_, children, name) => {
    await render(<Button pending>{children}</Button>, { wrapper })

    expect(screen.getByRole('button').props.accessibilityLabel).toBe(name)
  })

  it('keeps its own name while pending', async () => {
    await render(
      <>
        <Button accessibilityLabel='Own' pending testID='label'>
          Save
        </Button>
        <Button aria-label='Own' pending testID='aria'>
          Save
        </Button>
      </>,
      { wrapper },
    )

    expect(screen.getByTestId('label').props.accessibilityLabel).toBe('Own')
    expect(screen.getByTestId('aria').props.accessibilityLabel).toBe('Own')
  })

  it('has no name of its own while pending without text to read', async () => {
    await render(
      <Button pending>
        <Icon />
      </Button>,
      { wrapper },
    )

    expect(screen.getByRole('button').props.accessibilityLabel).toBeUndefined()
  })

  it('ignores presses while disabled', async () => {
    const onPress = jest.fn()
    await render(
      <Button disabled onPress={onPress}>
        Save
      </Button>,
      { wrapper },
    )
    const button = screen.getByRole('button')
    await fireEvent.press(button)

    expect(onPress).not.toHaveBeenCalled()
    expect(button).toHaveStyle({ opacity: 0.36 })
  })

  it('pending keeps full opacity', async () => {
    const { rerender } = await render(<Button pending>Save</Button>, { wrapper })
    expect(screen.getByRole('button')).toHaveStyle({ opacity: 1 })

    await rerender(
      <Button disabled pending>
        Save
      </Button>,
    )
    expect(screen.getByRole('button')).toHaveStyle({ opacity: 1 })
  })

  it('takes its corners and share from a group and hides them from its content', async () => {
    await render(
      <Group>
        <Button testID='first'>
          <Icon />
        </Button>
        <Button>Second</Button>
      </Group>,
      { wrapper },
    )

    expect(screen.getByTestId('first')).toHaveStyle({ flex: 1, borderTopStartRadius: 12, borderTopEndRadius: 4 })
    expect(screen.getByTestId('icon')).toHaveStyle({ borderTopStartRadius: 99, borderTopEndRadius: 99 })
  })

  it('takes tokens from the theme, and its own over them', async () => {
    await render(
      <>
        <Button testID='theme'>Save</Button>
        <Button testID='own' tokens={{ shape: 5 }}>
          Save
        </Button>
      </>,
      { wrapper: withButton({ shape: 2 }) },
    )

    expect(screen.getByTestId('theme')).toHaveStyle({ borderTopStartRadius: 2 })
    expect(screen.getByTestId('own')).toHaveStyle({ borderTopStartRadius: 5 })
  })

  it.each<[ButtonVariant | undefined, string, string, string]>([
    [undefined, 'transparent', palette['on-surface'], palette.outline],
    ['outlined', 'transparent', palette['on-surface'], palette.outline],
    ['filled', palette.primary, palette['on-primary'], 'transparent'],
    ['tonal', palette['secondary-container'], palette['on-secondary-container'], 'transparent'],
    ['text', 'transparent', palette['on-surface'], 'transparent'],
  ])('variant %s has its colours', async (variant, backgroundColor, color, borderColor) => {
    await render(<Button variant={variant}>Save</Button>, { wrapper })

    expect(screen.getByRole('button')).toHaveStyle({ backgroundColor, borderColor, borderWidth: 1, minHeight: 44 })
    expect(screen.getByText('Save')).toHaveStyle({ color })
  })

  it('joins strings and numbers into one text, and renders other nodes as they are', async () => {
    const count = 3
    await render(
      <Button>
        <Icon />
        Save {count} files
        <Text>now</Text>
      </Button>,
      { wrapper },
    )

    expect(screen.getByText('Save 3 files')).toHaveStyle({ color: palette['on-surface'], fontSize: 13 })
    expect(screen.getByText('now')).not.toHaveStyle({ fontSize: 13 })
  })

  it('joins text in fragments, and names itself by it while pending', async () => {
    const label = fragment(fragment(<Icon />, 'Save'), fragment('d ', 3), <Text>now</Text>)
    const { rerender } = await render(<Button>{label}</Button>, { wrapper })

    expect(screen.getByText('Saved 3')).toHaveStyle({ color: palette['on-surface'], fontSize: 13 })
    expect(screen.getByText('now')).not.toHaveStyle({ fontSize: 13 })
    expect(screen.getByTestId('icon')).toBeTruthy()

    await rerender(<Button pending>{label}</Button>)
    expect(screen.getByRole('button', { name: 'Saved 3 now' })).toBeTruthy()
  })

  it('gives its label colour to its content', async () => {
    await render(
      <Button tokens={{ labelColor: '#123456' }}>
        <Icon />
      </Button>,
      { wrapper },
    )
    expect(screen.getByTestId('icon')).toHaveStyle({ backgroundColor: '#123456' })
  })

  it('outside a button the label colour is the one text has on a surface', async () => {
    await render(<Icon />, { wrapper })

    expect(screen.getByTestId('icon')).toHaveStyle({ backgroundColor: palette['on-surface'] })
  })

  it('shows its own spinner in place of the default one', async () => {
    await render(
      <Button pending spinner={<View testID='own' />}>
        Save
      </Button>,
      { wrapper },
    )

    expect(screen.getByTestId('own', { includeHiddenElements: true })).toBeTruthy()
    expect(screen.queryByRole('progressbar', { includeHiddenElements: true })).toBeNull()
  })

  it.each<[string, Partial<ButtonTokens> | undefined, object | undefined]>([
    ['44 high', undefined, { top: 2, bottom: 2 }],
    ['a small one', { minHeight: 32 }, { top: 8, bottom: 8 }],
    ['48 high', { minHeight: 48 }, undefined],
    ['a tall one', { minHeight: 64 }, undefined],
  ])('has 48 to touch: %s', async (_, tokens, hitSlop) => {
    const { rerender } = await render(<Button tokens={tokens}>Save</Button>, { wrapper })
    const slop = screen.getByRole('button').props.hitSlop
    expect(slop).toEqual(hitSlop)

    // The ripple's gesture is made anew with another object
    await rerender(<Button tokens={tokens}>Saved</Button>)
    expect(screen.getByRole('button').props.hitSlop).toBe(slop)
  })

  it.each([0, 10, { top: 1 }])('takes a touch area of its own: %j', async hitSlop => {
    await render(<Button hitSlop={hitSlop}>Save</Button>, { wrapper })
    expect(screen.getByRole('button').props.hitSlop).toEqual(hitSlop)
  })

  it('passes style, testID and ref to its root', async () => {
    const ref = createRef<ViewInstance>()
    await render(
      <Button ref={ref} style={{ margin: 5 }} testID='button'>
        Save
      </Button>,
      { wrapper },
    )

    expect(screen.getByTestId('button')).toHaveStyle({ margin: 5, minHeight: 44 })
    expect(ref.current).toBeTruthy()
  })
})

describe('the spinner', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  const spinners = () => screen.queryAllByTestId('spinner', { includeHiddenElements: true })
  const button = (pending: boolean, motion: MotionStrength = 'full') => (
    <GestureHandlerRootView>
      <ThemeProvider defaultMotionStrength={motion}>
        <Button pending={pending} spinner={<View testID='spinner' />}>
          Save
        </Button>
      </ThemeProvider>
    </GestureHandlerRootView>
  )
  async function wait(time: number) {
    for (const step of [time, 1, 1, 1]) {
      await act(async () => {
        jest.advanceTimersByTime(step)
        ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
      })
    }
  }

  it('is not there in a button that was never pending', async () => {
    await render(<Button>Save</Button>, { wrapper })
    await wait(1000)
    expect(screen.queryByRole('progressbar', { includeHiddenElements: true })).toBeNull()

    await render(<Button pending>Save</Button>, { wrapper })
    expect(screen.getByRole('progressbar', { includeHiddenElements: true })).toBeTruthy()
  })

  it('stays until it has faded out', async () => {
    const { rerender } = await render(button(false))
    await wait(1000)
    expect(spinners()).toHaveLength(0)

    await rerender(button(true))
    expect(spinners()).toHaveLength(1)
    await wait(1000)
    expect(spinners()).toHaveLength(1)

    await rerender(button(false))
    await wait(30)
    expect(spinners()).toHaveLength(1)
    await wait(1000)
    expect(spinners()).toHaveLength(0)
  })

  it('follows quick changes', async () => {
    const { rerender } = await render(button(true))
    await wait(1000)
    for (const pending of [false, true, false, true]) {
      await rerender(button(pending))
      await wait(30)
      expect(spinners()).toHaveLength(1)
    }
    await wait(1000)
    expect(spinners()).toHaveLength(1)

    await rerender(button(false))
    await wait(1000)
    expect(spinners()).toHaveLength(0)
  })

  it.each<MotionStrength>(['reduced', 'none'])('comes and goes with %s motion', async motion => {
    const { rerender } = await render(button(true, motion))
    await wait(1000)
    expect(spinners()).toHaveLength(1)
    await rerender(button(false, motion))
    await wait(1000)
    expect(spinners()).toHaveLength(0)
    await rerender(button(true, motion))
    await wait(1000)
    expect(spinners()).toHaveLength(1)
  })
})
