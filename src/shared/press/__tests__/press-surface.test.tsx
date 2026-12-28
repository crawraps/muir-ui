import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { GestureHandlerRootView, type HoverGestureActiveEvent, PointerType, useHoverGesture, useManualGesture } from 'react-native-gesture-handler'
import { ThemeProvider } from '../../../index'
import { PressSurface, type PressSurfaceProps } from '../ui/press-surface'

jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual<typeof import('react-native-gesture-handler')>('react-native-gesture-handler')
  // A spread would read every export, deprecated ones included
  return Object.create(actual, { useHoverGesture: { value: jest.fn(actual.useHoverGesture) }, useManualGesture: { value: jest.fn(actual.useManualGesture) } })
})

const surface = (props: Partial<PressSurfaceProps> = {}): ReactElement => (
  <GestureHandlerRootView>
    <ThemeProvider>
      <PressSurface hoverOpacity={0.08} pressedOpacity={0.1} stateLayerColor='red' testID='surface' {...props} />
    </ThemeProvider>
  </GestureHandlerRootView>
)

const hoverConfig = () => jest.mocked(useHoverGesture).mock.lastCall?.[0]
const eventOf = (pointerType: PointerType) => ({ pointerType }) as HoverGestureActiveEvent
const settle = () => act(async () => jest.advanceTimersByTime(1000))

async function enter(pointerType = PointerType.MOUSE) {
  hoverConfig()?.onActivate?.(eventOf(pointerType))
  await settle()
}

async function leave() {
  hoverConfig()?.onFinalize?.({ ...eventOf(PointerType.MOUSE), canceled: false })
  await settle()
}

function tint() {
  const [layer] = screen.getByTestId('surface').children
  const first = typeof layer === 'object' ? layer.children[0] : undefined
  if (typeof first !== 'object') throw new Error('No tint')
  // Reanimated keeps the current style here in Jest, and in `style` the one of the last render
  return first.props.jestAnimatedStyle.value.opacity
}

describe('PressSurface', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.mocked(useHoverGesture).mockClear()
    jest.mocked(useManualGesture).mockClear()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('tints while a pointer is over it', async () => {
    await render(surface())
    expect(tint()).toBe(0)

    await enter()
    expect(tint()).toBe(0.08)

    await leave()
    expect(tint()).toBe(0)
  })

  it('a finger that explores the screen does not tint it', async () => {
    await render(surface())
    await enter(PointerType.TOUCH)

    expect(tint()).toBe(0)
  })

  it('never tints while disabled', async () => {
    const { rerender } = await render(surface({ disabled: true }))
    await enter()
    expect(tint()).toBe(0)

    await rerender(surface())
    await settle()
    expect(tint()).toBe(0.08)

    await rerender(surface({ disabled: true }))
    await settle()
    expect(tint()).toBe(0)
  })

  it('a hover leaves the press to React Native', async () => {
    await render(surface())

    expect(hoverConfig()).toMatchObject({ cancelsJSResponder: false, cancelsTouchesInView: false })
  })

  it.each([12, { top: 4, left: 8 }])('ripples from its hit slop %j too', async hitSlop => {
    const { rerender } = await render(surface({ hitSlop }))
    expect(jest.mocked(useManualGesture).mock.lastCall?.[0]).toMatchObject({ hitSlop })
    expect(screen.getByTestId('surface').props.hitSlop).toEqual(hitSlop)

    // Gesture Handler keeps the last value when it gets `undefined`
    await rerender(surface())
    expect(jest.mocked(useManualGesture).mock.lastCall?.[0]).toMatchObject({ hitSlop: null })
  })
})
