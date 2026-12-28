import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import { Easing, ReduceMotion, useSharedValue } from 'react-native-reanimated'
import { moves, springFrom, springTo, timingFrom, timingTo } from '../transitions'

const transition = { duration: 500, curve: [0, 0, 1, 1], bounce: 0.2 } as const

describe('moves', () => {
  it('keeps feedback at a reduced strength, and nothing at none', () => {
    expect([moves('full', 'decoration'), moves('reduced', 'decoration'), moves('reduced', 'feedback'), moves('none', 'feedback')]).toEqual([true, false, true, false])
  })
})

describe('springFrom', () => {
  it('turns bounce into damping', () => {
    expect(springFrom(transition)).toEqual({ duration: 500, dampingRatio: 0.8, reduceMotion: ReduceMotion.Never })
  })
})

describe('timingFrom', () => {
  it('follows the curve', () => {
    const bezier = jest.spyOn(Easing, 'bezier')

    expect(timingFrom(transition)).toEqual({ duration: 500, easing: bezier.mock.results[0]?.value, reduceMotion: ReduceMotion.Never })
    expect(bezier).toHaveBeenCalledWith(0, 0, 1, 1)
    bezier.mockRestore()
  })
})

describe.each([
  ['springTo', (onEnd: (finished: boolean) => void) => springTo(5, springFrom(transition), onEnd), (onEnd?: (finished: boolean) => void) => springTo(5, null, onEnd)],
  ['timingTo', (onEnd: (finished: boolean) => void) => timingTo(5, timingFrom(transition), onEnd), (onEnd?: (finished: boolean) => void) => timingTo(5, null, onEnd)],
])('%s', (_name, animate, jump) => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('jumps without a config, and ends at once', () => {
    const onEnd = jest.fn()

    expect(jump(onEnd)).toBe(5)
    expect(onEnd.mock.calls).toEqual([[true]])
    expect(jump()).toBe(5)
  })

  it('moves to the value, then ends', async () => {
    const onEnd = jest.fn()
    const { result } = await renderHook(() => useSharedValue(0))

    await act(() => {
      result.current.set(animate(onEnd))
      jest.advanceTimersByTime(100)
    })
    expect(result.current.get()).toBeGreaterThan(0)
    expect(result.current.get()).toBeLessThan(5)
    expect(onEnd).not.toHaveBeenCalled()

    await act(() => {
      jest.advanceTimersByTime(3000)
    })
    expect(result.current.get()).toBe(5)
    expect(onEnd.mock.calls).toEqual([[true]])
  })
})
