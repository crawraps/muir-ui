import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { PixelRatio, Platform, StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { BlurBackdropProps } from '../model/properties'
import { type ScrimEffects, ScrimEffectsContext } from '../model/scrim-effects'
import { Scrim, type ScrimProps } from '../ui/scrim'

let progress: SharedValue<number>

const plain: ScrimEffects = { blurs: null, grain: null, Backdrop: null, fills: false, target: null }
const rich: ScrimEffects = { blurs: 'layers', grain: { uri: 'data:tile', size: 160 }, Backdrop: null, fills: false, target: null }

const Backdrop = ({ radius }: BlurBackdropProps) => <Animated.View style={useAnimatedStyle(() => ({ width: radius.get() }))} testID='backdrop' />

function Example({ effects = plain, ...props }: Partial<ScrimProps> & { effects?: ScrimEffects }) {
  progress = useSharedValue(0.5)
  return (
    <ScrimEffectsContext value={effects}>
      <Scrim color='#102030' progress={progress} visible {...props} />
    </ScrimEffectsContext>
  )
}

const root = () => screen.root!
const tint = () => screen.container.queryAll(node => StyleSheet.flatten(node.props.style)?.backgroundColor !== undefined)[0]!
const noises = () => screen.container.queryAll(node => node.type === 'Image')

describe('Scrim', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('is a tint that follows its progress', async () => {
    await render(<Example />)
    expect(tint()).toHaveStyle({ backgroundColor: '#102030' })
    expect(tint().props.jestAnimatedStyle.value).toMatchObject({ opacity: 0.5 })

    await act(async () => {
      progress.set(1)
      jest.advanceTimersByTime(100)
    })
    expect(tint().props.jestAnimatedStyle.value).toMatchObject({ opacity: 1 })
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

  it('keeps presses and gestures from what is below', async () => {
    await render(<Example />)

    // React Native would leave out a root that only positions, and nothing would take the press
    expect(root().props.collapsable).toBe(false)
    // On Android, Gesture Handler looks for a view with a background that takes touches
    expect(tint().props.pointerEvents ?? 'auto').toBe('auto')
  })

  it('while not visible takes no touches and is no button', async () => {
    await render(<Example label='Close' onPress={jest.fn()} visible={false} />)

    expect(root().props.pointerEvents).toBe('none')
    expect(screen.queryByRole('button')).toBeNull()
  })

  describe('with a component that blurs', () => {
    const backdrop: ScrimEffects = { ...rich, blurs: 'backdrop', Backdrop }

    it('draws it under the tint and apart from it, with a radius that follows the progress', async () => {
      await render(<Example blur={16} effects={backdrop} grainOpacity={0.1} />)
      expect(screen.getByTestId('backdrop').props.jestAnimatedStyle.value.width).toBe(8)
      // The system's blur does not work in a view that is partly transparent
      expect(tint()).not.toContainElement(screen.getByTestId('backdrop'))
      expect(root().children[0]).toBe(screen.getByTestId('backdrop'))
      expect(noises()).toHaveLength(1)

      await act(async () => {
        progress.set(1)
        jest.advanceTimersByTime(100)
      })
      expect(screen.getByTestId('backdrop').props.jestAnimatedStyle.value.width).toBe(16)
    })

    it.each<[string, Partial<ScrimProps>, ScrimEffects]>([
      ['without a blur', { blur: 0 }, backdrop],
      ['where the layers blur', { blur: 16 }, { ...backdrop, blurs: 'layers' }],
      ['with low effects', { blur: 16 }, { ...backdrop, blurs: null }],
    ])('does not draw it %s', async (_, props, effects) => {
      await render(<Example {...props} effects={effects} />)

      expect(screen.queryByTestId('backdrop')).toBeNull()
    })
  })

  it('draws noise where it blurs, which fades with the tint', async () => {
    await render(<Example effects={rich} grainOpacity={0.1} />)
    const [noise, ...others] = noises()

    expect(others).toHaveLength(0)
    expect(noise!.props).toMatchObject({ resizeMode: 'repeat', source: { uri: 'data:tile', width: 160, height: 160 } })
    expect(noise).toHaveStyle({ opacity: 0.1 })
    expect(tint()).toContainElement(noise!)
  })

  it.each<['android' | 'ios', object]>([
    ['ios', { width: '100%', height: '100%', transform: [{ scale: 1 }] }],
    // Android repeats a picture by pixels, not dp
    ['android', { width: '40%', height: '40%', transform: [{ scale: 2.5 }] }],
  ])('covers the scrim with specks of the same size on %s', async (os, style) => {
    const platform = jest.replaceProperty(Platform, 'OS', os)
    const density = jest.spyOn(PixelRatio, 'get').mockReturnValue(2.5)
    await render(<Example effects={rich} grainOpacity={0.1} />)

    expect(noises()[0]).toHaveStyle(style)
    platform.restore()
    density.mockRestore()
  })

  it.each<[string, Partial<ScrimEffects>, number | undefined]>([
    ['without blur', { blurs: null }, 0.1],
    ['before its tile is ready', { grain: null }, 0.1],
    ['at an opacity of 0', {}, 0],
    ['without an opacity', {}, undefined],
  ])('draws no noise %s', async (_, effects, grainOpacity) => {
    await render(<Example effects={{ ...rich, ...effects }} grainOpacity={grainOpacity} />)

    expect(noises()).toHaveLength(0)
  })
})
