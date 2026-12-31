import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render, screen } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { BlurBackdrop } from '../../../blur'
import { ThemeProvider } from '../../../index'

jest.mock('expo-blur', () => {
  const { Component, createElement, createRef } = jest.requireActual<typeof import('react')>('react')
  const { View } = jest.requireActual<typeof import('react-native')>('react-native')
  return {
    BlurView: class BlurView extends Component {
      view = createRef<never>()
      /** As Expo's: Reanimated moves what this returns. */
      getAnimatableRef() {
        return this.view.current
      }
      override render() {
        return createElement(View, { ...this.props, ref: this.view, testID: 'blur' })
      }
    },
  }
})

const blur = () => screen.getByTestId('blur')
const strength = () => blur().props.jestAnimatedProps?.value.intensity ?? blur().props.intensity

describe('BlurBackdrop', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it.each([
    [0, 0],
    [9, 40],
    [22.5, 100],
    [64, 100],
  ])('a radius of %d is a strength of %d', async (radius, intensity) => {
    await render(<BlurBackdrop radius={makeMutable(radius)} />, { wrapper: ThemeProvider })

    expect(strength()).toBeCloseTo(intensity)
  })

  it('follows its radius', async () => {
    const radius = makeMutable(0)
    await render(<BlurBackdrop radius={radius} />, { wrapper: ThemeProvider })
    await act(() => radius.set(9))
    await act(async () => jest.advanceTimersByTime(100))

    expect(strength()).toBeCloseTo(40)
  })

  it('fills its parent and takes no touches', async () => {
    await render(<BlurBackdrop radius={makeMutable(9)} />, { wrapper: ThemeProvider })

    expect(blur()).toHaveStyle({ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 })
    expect(blur().props.pointerEvents).toBe('none')
  })

  it.each([
    ['light', 'systemUltraThinMaterialLight'],
    ['dark', 'systemUltraThinMaterialDark'],
  ])('is %s with the theme, not with the system', async (scheme, tint) => {
    const storage = { get: (key: string) => (key.endsWith('color-scheme') ? scheme : null), set: () => undefined }
    await render(
      <ThemeProvider storage={storage}>
        <BlurBackdrop radius={makeMutable(9)} />
      </ThemeProvider>,
    )

    expect(blur().props.tint).toBe(tint)
  })
})
