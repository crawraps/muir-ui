import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render, screen } from '@testing-library/react-native'
import { PixelRatio, Platform, type ViewInstance } from 'react-native'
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
    BlurTargetView: 'BlurTargetView',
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

  it('on iOS has nothing of what Android needs', async () => {
    await render(<BlurBackdrop radius={makeMutable(9)} target={{ current: null }} />, { wrapper: ThemeProvider })

    expect(blur().props).not.toHaveProperty('blurTarget')
    expect(blur().props).not.toHaveProperty('blurMethod')
  })

  describe('on Android', () => {
    let restore: (() => void)[] = []
    const density = (value: number) => {
      const ratio = jest.spyOn(PixelRatio, 'get').mockReturnValue(value)
      restore.push(() => ratio.mockRestore())
    }
    beforeEach(() => {
      const platform = jest.replaceProperty(Platform, 'OS', 'android')
      restore = [() => platform.restore()]
    })
    afterEach(() => {
      for (const undo of restore) undo()
    })

    // Android's radius, as React Native's `filter` has it: (16 * 3 - 0.5) / 0.57735 is 82.27, and a strength of 2.057 / 0.1 * 4 is too
    it.each([
      [16, 3, 2.057],
      [16, 1, 0.671],
      [0, 3, 0],
      [0.1, 1, 0],
    ])('a radius of %d at a density of %d is as strong as the blur of a scrim', async (radius, ratio, intensity) => {
      density(ratio)
      await render(<BlurBackdrop radius={makeMutable(radius)} target={{ current: null }} />, { wrapper: ThemeProvider })

      expect(blur().props.blurReductionFactor).toBe(0.1)
      expect(strength()).toBeCloseTo(intensity, 2)
    })

    it('blurs its target', async () => {
      const target = { current: {} as ViewInstance }
      await render(<BlurBackdrop radius={makeMutable(9)} target={target} />, { wrapper: ThemeProvider })

      expect(blur().props.blurTarget).toBe(target)
      expect(blur().props.blurMethod).toBe('dimezisBlurViewSdk31Plus')
    })

    it('brings the view that it can blur', () => {
      expect(BlurBackdrop.Target).toBe(jest.requireMock<{ BlurTargetView: unknown }>('expo-blur').BlurTargetView)
    })
  })
})
