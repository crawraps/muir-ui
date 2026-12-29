import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { createRef, type ReactNode, type RefObject, useState } from 'react'
import { processColor, StyleSheet, Text, type TextInputInstance, View, type ViewStyle } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Button, defaultTheme, Group, TextField, type TextFieldProps, type TextFieldTokens, ThemeProvider, useCorners } from '../../../index'

const { palette } = defaultTheme

function withField(textField: Partial<TextFieldTokens> = {}) {
  const theme = { components: { textField } }
  return ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <ThemeProvider defaultMotionStrength='none' themes={{ light: theme, dark: theme }}>
        {children}
      </ThemeProvider>
    </GestureHandlerRootView>
  )
}

const wrapper = withField()

type Host = ReturnType<typeof screen.getByTestId>

function styleOf(element: Host): ViewStyle {
  return StyleSheet.flatten([element.props.style, element.props.jestAnimatedStyle?.value])
}

function input() {
  return screen.getByTestId('input')
}

function drawn(text: string) {
  return screen.getByText(text, { includeHiddenElements: true })
}

function above(element: Host, matches: (style: ViewStyle, props: Host['props']) => boolean): Host {
  let current: Host | null = element
  while (current && !matches(styleOf(current) ?? {}, current.props)) current = current.parent
  if (!current) throw new Error('Nothing above it matches')
  return current
}

/** How far the label is on its way up: its size there is 12/16 of the one it rests at. */
function floats(label: string) {
  const { transform } = styleOf(above(drawn(label), style => Array.isArray(style.transform)))
  return (transform as { scale?: number }[]).some(({ scale }) => scale === 0.75)
}

function root() {
  return above(input(), (_, { jestAnimatedStyle }) => jestAnimatedStyle?.value.backgroundColor)
}

function spyOnFocus(ref: RefObject<TextInputInstance | null>) {
  // React Native's mock shares one function between all inputs
  return jest.spyOn(ref.current!, 'focus').mockClear()
}

function Field(props: TextFieldProps) {
  return <TextField label='Name' testID='input' {...props} />
}

function Icon() {
  return <View style={useCorners(99)} testID='icon' />
}

function Changing({ ref }: Pick<TextFieldProps, 'ref'>) {
  const [error, setError] = useState<string>()
  return <Field error={error} onValueChange={() => setError('Too short')} placeholder='Ada' ref={ref} />
}

/** Reanimated writes its styles in a frame. */
function settle() {
  return act(async () => jest.advanceTimersByTime(100))
}

describe('TextField', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('reports the value', async () => {
    const onValueChange = jest.fn()
    await render(<Field onValueChange={onValueChange} />, { wrapper })
    await fireEvent.changeText(input(), 'abc')

    expect(onValueChange).toHaveBeenCalledTimes(1)
    expect(onValueChange).toHaveBeenCalledWith('abc')
  })

  it('works uncontrolled', async () => {
    await render(<Field defaultValue='Ada' />, { wrapper })
    expect(floats('Name')).toBe(true)

    await fireEvent(input(), 'focus')
    await fireEvent.changeText(input(), '')
    await settle()
    expect(floats('Name')).toBe(true)

    await fireEvent(input(), 'blur')
    await settle()
    expect(floats('Name')).toBe(false)
  })

  it('gives the input what was typed, whatever changes around it', async () => {
    const { rerender } = await render(<Field defaultValue='Ada' />, { wrapper })
    expect(input().props).toMatchObject({ value: 'Ada' })
    expect(input().props.defaultValue).toBeUndefined()

    await fireEvent.changeText(input(), 'Grace')
    await rerender(<Field defaultValue='Ada' disabled />)
    expect(input().props.value).toBe('Grace')

    await rerender(<Field defaultValue='Ada' tokens={{ textColor: '#111111' }} />)
    expect(styleOf(input())).toMatchObject({ color: '#111111' })
    expect(input().props.value).toBe('Grace')
  })

  it('keeps what was typed when the theme changes', async () => {
    const at = (textColor: string) => {
      const theme = { components: { textField: { textColor } } }
      return (
        <GestureHandlerRootView>
          <ThemeProvider defaultMotionStrength='none' themes={{ light: theme, dark: theme }}>
            <Field defaultValue='Ada' />
          </ThemeProvider>
        </GestureHandlerRootView>
      )
    }
    const { rerender } = await render(at('#111111'))
    await fireEvent.changeText(input(), 'Grace')
    await rerender(at('#222222'))

    expect(styleOf(input())).toMatchObject({ color: '#222222' })
    expect(input().props.value).toBe('Grace')
  })

  it('ignores a later change of defaultValue', async () => {
    const { rerender } = await render(<Field />, { wrapper })
    await rerender(<Field defaultValue='Ada' />)
    await settle()

    expect(input().props.value).toBe('')
    expect(floats('Name')).toBe(false)
  })

  it('goes on from the last value when its parent starts or stops controlling it', async () => {
    const { rerender } = await render(<Field defaultValue='Ada' />, { wrapper })
    await rerender(<Field value='Grace' />)
    expect(input().props.value).toBe('Grace')

    await rerender(<Field />)
    await settle()
    expect(input().props.value).toBe('Grace')
    expect(floats('Name')).toBe(true)

    await fireEvent.changeText(input(), 'Grace H')
    expect(input().props.value).toBe('Grace H')
  })

  it('is cleared by its ref without focus, and stays cleared', async () => {
    const ref = createRef<TextInputInstance>()
    const onValueChange = jest.fn()
    const { rerender } = await render(<Field defaultValue='Ada' onValueChange={onValueChange} ref={ref} />, { wrapper })
    const nativeClear = jest.mocked((Object.getPrototypeOf(ref.current) as TextInputInstance).clear).mockClear()
    await act(async () => ref.current!.clear())
    await settle()
    expect(nativeClear).toHaveBeenCalledTimes(1)
    expect(input().props.value).toBe('')
    expect(floats('Name')).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()

    await rerender(<Field defaultValue='Ada' disabled ref={ref} />)
    expect(input().props.value).toBe('')

    await fireEvent.changeText(input(), 'Grace')
    await act(async () => ref.current!.clear())
    expect(input().props.value).toBe('')
  })

  it('stays cleared when the end of the editing still tells of the text before', async () => {
    const ref = createRef<TextInputInstance>()
    const onEndEditing = jest.fn()
    await render(<Field defaultValue='Ada' onEndEditing={onEndEditing} onSubmitEditing={() => ref.current!.clear()} ref={ref} />, { wrapper })
    await fireEvent(input(), 'submitEditing', { nativeEvent: { text: 'Ada' } })
    await fireEvent(input(), 'endEditing', { nativeEvent: { text: 'Ada' } })

    expect(input().props.value).toBe('')
    expect(onEndEditing).toHaveBeenCalledTimes(1)
  })

  it('keeps the value of its parent when its ref clears it', async () => {
    const ref = createRef<TextInputInstance>()
    await render(<Field ref={ref} value='Ada' />, { wrapper })
    await act(async () => ref.current!.clear())
    await settle()

    expect(input().props.value).toBe('Ada')
    expect(floats('Name')).toBe(true)
  })

  it('follows the value when it is controlled, also when the parent refuses a change', async () => {
    const { rerender } = await render(<Field value='' />, { wrapper })
    await fireEvent.changeText(input(), 'abc')
    await settle()
    expect(floats('Name')).toBe(false)

    await rerender(<Field value='Ada' />)
    await settle()
    expect(floats('Name')).toBe(true)
  })

  it('floats the label while it has focus, and passes the events on', async () => {
    const onFocus = jest.fn()
    const onBlur = jest.fn()
    await render(<Field onBlur={onBlur} onFocus={onFocus} />, { wrapper })
    expect(floats('Name')).toBe(false)

    await fireEvent(input(), 'focus')
    await settle()
    expect(floats('Name')).toBe(true)

    await fireEvent(input(), 'blur')
    await settle()
    expect(floats('Name')).toBe(false)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onBlur).toHaveBeenCalledTimes(1)
  })

  it('is named by its label', async () => {
    await render(<Field />, { wrapper })
    expect(screen.getByLabelText('Name')).toBe(input())
  })

  it('is named by accessibilityLabel first', async () => {
    const { rerender } = await render(<Field accessibilityLabel='Search' label={undefined} />, { wrapper })
    expect(screen.getByLabelText('Search')).toBe(input())

    await rerender(<Field accessibilityLabel='Search' />)
    expect(input().props.accessibilityLabel).toBe('Search')
  })

  it('points at its label only while that names it', async () => {
    const { rerender } = await render(<Field />, { wrapper })
    const labelId = above(drawn('Name'), (_, { nativeID }) => nativeID).props.nativeID
    expect(input().props.accessibilityLabelledBy).toBe(labelId)

    await rerender(<Field accessibilityLabel='Search' />)
    expect(input().props.accessibilityLabelledBy).toBeUndefined()

    await rerender(<Field aria-label='Search' />)
    expect(input().props.accessibilityLabelledBy).toBeUndefined()
    expect(input().props['aria-label']).toBe('Search')
  })

  it('ends a required label in an asterisk that is not read out', async () => {
    await render(<Field required />, { wrapper })

    expect(input().props.accessibilityLabel).toBe('Name')
    expect(drawn('Name*')).toBeTruthy()
    expect(screen.queryByText('Name*')).toBeNull()
  })

  it('shows the placeholder on focus under a label, and always without one', async () => {
    const { rerender } = await render(<Field placeholder='Ada' />, { wrapper })
    expect(input().props).toMatchObject({ placeholder: 'Ada', placeholderTextColor: 'transparent' })

    await fireEvent(input(), 'focus')
    expect(input().props.placeholderTextColor).toBe(palette['on-surface-variant'])

    await fireEvent(input(), 'blur')
    await rerender(<Field label={undefined} placeholder='Ada' />)
    expect(input().props.placeholderTextColor).toBe(palette['on-surface-variant'])
  })

  it('announces an error, and keeps it drawn while it leaves', async () => {
    const { rerender } = await render(<Field error='Too short' />, { wrapper })
    expect(screen.getByText('Too short')).toBeTruthy()
    expect(above(drawn('Too short'), (_, props) => props.accessibilityLiveRegion === 'polite')).toBeTruthy()
    expect(processColor(styleOf(root()).backgroundColor)).toBe(processColor(palette['error-container']))

    await rerender(<Field error={null} />)
    expect(drawn('Too short')).toBeTruthy()
    expect(screen.queryByText('Too short')).toBeNull()
    expect(input().props.accessibilityHint).toBeUndefined()
    await settle()
    expect(processColor(styleOf(root()).backgroundColor)).toBe(processColor(palette['surface-container-lowest']))
  })

  it('tells the description and the error on the input too', async () => {
    await render(<Field accessibilityHint='Hint' description={['At least ', 3]} error='Too short' />, { wrapper })

    expect(input().props.accessibilityHint).toBe('Hint, At least 3, Too short')
    expect(screen.getByText('At least 3')).toBeTruthy()
  })

  it.each<[string, ReactNode]>([
    ['false', false],
    ['an empty string', ''],
    ['null', null],
  ])('draws no description for %s', async (_, description) => {
    await render(<Field description={description} testID='input' />, { wrapper })
    expect(input().props.accessibilityHint).toBeUndefined()
  })

  it('draws a description of other nodes as it is', async () => {
    await render(<Field description={<Text>Rules</Text>} />, { wrapper })
    expect(screen.getByText('Rules')).toBeTruthy()
  })

  it.each([false, true])('cannot be edited while disabled, with multiline %s', async multiline => {
    await render(<Field disabled end={<View testID='end' />} multiline={multiline} readOnly={false} />, { wrapper })

    expect(input().props).toMatchObject({ editable: false, accessibilityState: { disabled: true } })
    // Android would draw an opacity of the input itself on its text once more
    expect(styleOf(input()).opacity).toBeUndefined()
    const faded = above(input(), style => style.opacity === 0.36)
    expect(faded.children).toEqual([input()])
    expect(styleOf(faded)).toMatchObject(multiline ? { flex: 1 } : { flexGrow: 1 })
    expect(() => above(drawn('Name'), style => style.opacity === 0.36)).toThrow()
    expect(above(screen.getByTestId('end'), style => style.opacity === 0.36)).toBeTruthy()
  })

  it('cannot be edited while read only, but is not dimmed', async () => {
    await render(<Field readOnly />, { wrapper })

    expect(input().props.editable).toBe(false)
    expect(() => above(input(), style => typeof style.opacity === 'number' && style.opacity < 1)).toThrow()
  })

  it('gives its ref the input', async () => {
    const ref = createRef<TextInputInstance>()
    await render(<Field ref={ref} />, { wrapper })

    expect(typeof ref.current?.focus).toBe('function')
    expect(typeof ref.current?.clear).toBe('function')
  })

  it('gives a callback ref the input once, and runs its cleanup', async () => {
    const cleanup = jest.fn<() => void>()
    const ref = jest.fn((_: TextInputInstance | null) => cleanup)
    const { unmount } = await render(<Field ref={ref} />, { wrapper })
    await fireEvent.changeText(input(), 'a')
    await fireEvent.changeText(input(), 'ab')
    expect(ref).toHaveBeenCalledTimes(1)
    expect(typeof ref.mock.calls[0]![0]?.clear).toBe('function')

    await unmount()
    expect(ref).toHaveBeenCalledTimes(1)
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('focuses the input when it is pressed anywhere but on the end', async () => {
    const ref = createRef<TextInputInstance>()
    const onPress = jest.fn()
    await render(<Field description='Rules' end={<Button onPress={onPress}>Clear</Button>} error='Too short' ref={ref} />, { wrapper })
    const focus = spyOnFocus(ref)

    await fireEvent.press(screen.getByText('Rules'))
    await fireEvent.press(screen.getByText('Too short'))
    expect(focus).toHaveBeenCalledTimes(2)

    await fireEvent.press(screen.getByRole('button', { name: 'Clear' }))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(focus).toHaveBeenCalledTimes(2)
  })

  it('keeps presses on an end without controls from the field', async () => {
    await render(<Field end='kg' />, { wrapper })
    const responder = above(screen.getByText('kg'), (_, { onStartShouldSetResponder }) => onStartShouldSetResponder?.())

    expect(responder).not.toBe(root())
  })

  it.each<[string, Partial<TextFieldProps>]>([
    ['disabled', { disabled: true }],
    ['read only', { readOnly: true }],
  ])('does not take focus while %s', async (_, props) => {
    const ref = createRef<TextInputInstance>()
    await render(<Field description='Rules' ref={ref} {...props} />, { wrapper })
    const focus = spyOnFocus(ref)
    await fireEvent.press(screen.getByText('Rules'))

    expect(focus).not.toHaveBeenCalled()
  })

  it('is as tall as its rows, two without any', async () => {
    const { rerender } = await render(<Field allowFontScaling={false} multiline />, { wrapper })
    const height = () => styleOf(above(input(), style => typeof style.height === 'number')).height
    expect(height()).toBe(68)
    expect(styleOf(input())).toMatchObject({ textAlignVertical: 'top', lineHeight: 24 })

    await rerender(<Field allowFontScaling={false} multiline rows={4} />)
    expect(height()).toBe(116)
  })

  it('makes room for a larger font, up to the largest it is allowed', async () => {
    // Jest's window has a font scale of 2
    const { rerender } = await render(<Field multiline rows={1} />, { wrapper })
    const height = () => styleOf(above(input(), style => typeof style.height === 'number')).height
    expect(height()).toBe(68)

    await rerender(<Field maxFontSizeMultiplier={1.5} multiline rows={1} />)
    expect(height()).toBe(56)
  })

  it('takes its corners and share from a group, and keeps them from its end', async () => {
    await render(
      <Group>
        <Field end={<Icon />} style={{ margin: 3 }} />
        <View />
      </Group>,
      { wrapper },
    )

    expect(styleOf(root())).toMatchObject({ flex: 1, margin: 3, borderTopStartRadius: 12, borderTopEndRadius: 4 })
    expect(styleOf(input())).toMatchObject({ borderTopStartRadius: 12, borderTopEndRadius: 0 })
    expect(styleOf(screen.getByTestId('icon')).borderTopStartRadius).toBe(99)
  })

  it('is restyled by the theme, then by its tokens', async () => {
    await render(<Field tokens={{ inputColor: '#111111' }} />, { wrapper: withField({ inputColor: '#222222', textColor: '#333333', minHeight: 60 }) })
    expect(styleOf(input())).toMatchObject({ backgroundColor: '#111111', color: '#333333', minHeight: 60 })
  })

  it('stays mounted as its label, error and placeholder change', async () => {
    const ref = createRef<TextInputInstance>()
    await render(<Changing ref={ref} />, { wrapper })
    const before = ref.current
    await fireEvent(input(), 'focus')
    await fireEvent.changeText(input(), 'a')

    expect(screen.getByText('Too short')).toBeTruthy()
    expect(ref.current).toBe(before)
  })

  it('does not move its label on mount, and moves it from there with motion', async () => {
    const moving = ({ children }: { children: ReactNode }) => (
      <GestureHandlerRootView>
        <ThemeProvider defaultMotionStrength='full'>{children}</ThemeProvider>
      </GestureHandlerRootView>
    )
    const scale = (label: string) => {
      const { transform } = styleOf(above(drawn(label), style => Array.isArray(style.transform)))
      return (transform as { scale?: number }[]).find(step => step.scale !== undefined)!.scale!
    }
    await render(
      <>
        <Field />
        <TextField defaultValue='Ada' label='Filled' />
      </>,
      { wrapper: moving },
    )
    const seen = [[scale('Name'), scale('Filled')]]
    for (let frame = 0; frame < 5; frame++) {
      await act(async () => jest.advanceTimersByTime(16))
      seen.push([scale('Name'), scale('Filled')])
    }
    expect(seen).toEqual(seen.map(() => [1, 0.75]))

    await fireEvent(input(), 'focus')
    await act(async () => jest.advanceTimersByTime(60))
    expect(scale('Name')).toBeLessThan(1)
    expect(scale('Name')).toBeGreaterThan(0.75)
    await act(async () => jest.advanceTimersByTime(3000))
    expect(scale('Name')).toBe(0.75)
  })
})
