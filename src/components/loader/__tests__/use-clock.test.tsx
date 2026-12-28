import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { type MotionStrength, ThemeProvider } from '../../../index'
import type { MotionTier } from '../../../shared/motion'
import { useClock } from '../model/use-clock'

const wait = (time: number) => act(async () => jest.advanceTimersByTime(time))

function renderClock(motion: MotionStrength, tier: MotionTier) {
  const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider defaultMotionStrength={motion}>{children}</ThemeProvider>
  return renderHook((paused: boolean) => useClock(paused, tier), { wrapper, initialProps: false })
}

describe('useClock', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('turns once a second, holds while paused and goes on from there', async () => {
    const { result, rerender } = await renderClock('full', 'feedback')
    await wait(1500)
    const held = result.current.value
    expect(held).toBeGreaterThan(0.4)
    expect(held).toBeLessThan(0.55)

    await rerender(true)
    await wait(300)
    expect(result.current.value).toBeCloseTo(held, 1)

    await rerender(false)
    await wait(200)
    expect(result.current.value).toBeGreaterThan(held + 0.1)
    expect(result.current.value).toBeLessThan(held + 0.25)
  })

  it('rests at 0 when its tier does not move', async () => {
    const { result } = await renderClock('reduced', 'decoration')
    await wait(500)

    expect(result.current.value).toBe(0)
  })
})
