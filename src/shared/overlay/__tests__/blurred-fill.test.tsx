import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, render, screen } from '@testing-library/react-native'
import { StyleSheet, View } from 'react-native'
import Animated, { makeMutable, useAnimatedStyle } from 'react-native-reanimated'
import type { BlurBackdropProps } from '../model/properties'
import { type ScrimEffects, ScrimEffectsContext } from '../model/scrim-effects'
import { InSlotContext } from '../model/use-in-slot'
import { BlurredFill, type BlurredFillProps } from '../ui/blurred-fill'

const seen = jest.fn()
function Backdrop({ radius, target }: BlurBackdropProps) {
  seen(target)
  return <Animated.View style={useAnimatedStyle(() => ({ width: radius.get() }))} testID='blur' />
}

const target = { current: null }
const effects: ScrimEffects = { blurs: 'layers', grain: { uri: 'data:tile', size: 160 }, Backdrop, fills: true, target }

const show = ({ opacity = makeMutable(1), ...props }: Partial<BlurredFillProps> = {}, change: Partial<ScrimEffects> = {}) =>
  render(
    <ScrimEffectsContext value={{ ...effects, ...change }}>
      <InSlotContext value>
        <View testID='parent'>
          <BlurredFill blur={16} color='#102030' grainOpacity={0.15} opacity={opacity} {...props} />
        </View>
      </InSlotContext>
    </ScrimEffectsContext>,
  )

const parts = () => screen.getByTestId('parent').children
const colour = () => screen.container.queryAll(node => StyleSheet.flatten(node.props.style)?.backgroundColor !== undefined)[0]!
const noises = () => screen.container.queryAll(node => node.type === 'Image')
const radius = () => screen.getByTestId('blur').props.jestAnimatedStyle.value.width

describe('BlurredFill', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    seen.mockClear()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('is a blur, and over it a colour with noise', async () => {
    await show()

    // Apart from the colour, as the system's blur does not work in a view that is partly transparent
    expect(parts()).toEqual([screen.getByTestId('blur'), colour()])
    expect(colour()).toHaveStyle({ backgroundColor: '#102030', position: 'absolute', top: 0, bottom: 0 })
    expect(radius()).toBe(16)
    expect(noises()).toHaveLength(1)
    expect(noises()[0]).toHaveStyle({ opacity: 0.15 })
    expect(colour()).toContainElement(noises()[0]!)
    expect(seen).toHaveBeenLastCalledWith(target)
  })

  it('on Android stops the gestures of what is below, as only a view with a background that takes touches does', async () => {
    await show()

    expect(colour().props.pointerEvents ?? 'auto').toBe('auto')
  })

  it('fades with its opacity, the blur by its radius', async () => {
    const opacity = makeMutable(0.5)
    await show({ opacity })
    expect(radius()).toBe(8)
    expect(colour().props.jestAnimatedStyle.value).toMatchObject({ opacity: 0.5 })

    await act(async () => {
      opacity.set(0)
      jest.advanceTimersByTime(100)
    })
    expect(radius()).toBe(0)
    expect(colour().props.jestAnimatedStyle.value).toMatchObject({ opacity: 0 })
  })

  it.each([0, -4])('has no blur for %d, and keeps the noise', async blur => {
    await show({ blur })

    expect(screen.queryByTestId('blur')).toBeNull()
    expect(noises()).toHaveLength(1)
  })

  it('has no noise for 0, and keeps the blur', async () => {
    await show({ grainOpacity: 0 })

    expect(noises()).toHaveLength(0)
    expect(screen.getByTestId('blur')).toBeTruthy()
  })

  it('is only the colour where nothing small can blur, even if scrims do', async () => {
    await show({}, { fills: false })

    expect(parts()).toEqual([colour()])
    expect(noises()).toHaveLength(0)
  })
})
