import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import type { GestureTouchEvent } from 'react-native-gesture-handler'
import { type MotionStrength, ThemeProvider } from '../../../index'
import { useRipple } from '../model/use-ripple'

const touchOf = (id: number, numberOfTouches = 1) => ({ numberOfTouches, changedTouches: [{ id, x: 11, y: 21 }] }) as unknown as GestureTouchEvent

async function renderRipple({ disabled = false, motion = 'full' as MotionStrength } = {}) {
  const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider defaultMotionStrength={motion}>{children}</ThemeProvider>
  const { result } = await renderHook(() => useRipple(disabled), { wrapper })
  result.current.onLayout({ nativeEvent: { layout: { x: 1, y: 1, width: 40, height: 60 } } } as never)
  const { onTouchesDown, onTouchesUp, onTouchesCancel } = result.current.gesture.config
  return {
    down: (id = 0, count = 1) => onTouchesDown?.(touchOf(id, count)),
    up: (id = 0) => onTouchesUp?.(touchOf(id)),
    cancel: (id = 0) => onTouchesCancel?.(touchOf(id)),
    scroll: () => result.current.cancel(),
    wait: (time: number) => act(async () => jest.advanceTimersByTime(time)),
    opacity: () => result.current.opacity.value,
    wave: () => result.current.wave.value,
  }
}

describe('useRipple', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })
  afterEach(() => {
    jest.useRealTimers()
  })

  it('shows a held touch after the tap timeout and keeps it until the touch ends', async () => {
    const { down, up, wait, opacity, wave } = await renderRipple()
    down()
    await wait(80)
    expect(opacity()).toBe(0)

    await wait(1000)
    expect(opacity()).toBe(1)
    expect(wave()).toEqual({ x: 10, y: 20, radius: 50 })

    up()
    await wait(1000)
    expect(opacity()).toBe(0)
  })

  it.each<MotionStrength>(['full', 'none'])('shows a quick tap fully before it fades, with motion %s', async motion => {
    const { down, up, wait, opacity } = await renderRipple({ motion })
    down()
    await wait(20)
    up()
    await wait(130)
    expect(opacity()).toBeGreaterThan(0.8)

    await wait(1000)
    expect(opacity()).toBe(0)
  })

  it('shows nothing when a scroll takes the touch before the tap timeout', async () => {
    const byGesture = await renderRipple()
    byGesture.down()
    byGesture.cancel()
    await byGesture.wait(60)
    expect(byGesture.opacity()).toBe(0)
    await byGesture.wait(100)
    expect(byGesture.opacity()).toBe(0)

    const byResponder = await renderRipple()
    byResponder.down()
    byResponder.scroll()
    await byResponder.wait(160)
    expect(byResponder.opacity()).toBe(0)
  })

  it('fades when a scroll takes the touch later', async () => {
    const { down, scroll, wait, opacity } = await renderRipple()
    down()
    await wait(1000)
    scroll()
    await wait(1000)

    expect(opacity()).toBe(0)
  })

  it('shows nothing more when a scroll takes a second touch while the first wave still appears', async () => {
    const { down, up, scroll, wait, opacity } = await renderRipple()
    down(0)
    up(0)
    await wait(100)
    down(1)
    await wait(70)
    scroll()
    await wait(400)
    expect(opacity()).toBe(0)

    await wait(80)
    expect(opacity()).toBe(0)
  })

  it('follows the first finger only', async () => {
    const { down, up, wait, opacity } = await renderRipple()
    down(0)
    down(1, 2)
    await wait(1000)
    up(1)
    await wait(1000)
    expect(opacity()).toBe(1)

    up(0)
    await wait(1000)
    expect(opacity()).toBe(0)
  })

  it('shows nothing while disabled', async () => {
    const { down, wait, opacity } = await renderRipple({ disabled: true })
    down()
    await wait(200)

    expect(opacity()).toBe(0)
  })
})
