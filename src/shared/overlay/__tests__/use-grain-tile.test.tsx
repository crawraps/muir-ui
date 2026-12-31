import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import { defaultTheme, type Grain } from '../../../theming'
import { useGrainTile } from '../model/use-grain-tile'

type Idle = Parameters<typeof requestIdleCallback>[0]

const queue = new Map<number, Idle>()
let requests = 0

/** Runs what waits for the app to be idle, and what that asks for. */
const idle = () =>
  act(async () => {
    for (const [id, callback] of queue) {
      queue.delete(id)
      callback({ didTimeout: false, timeRemaining: () => 50 })
    }
  })

// Small and different in each test, since a tile is kept between them
const grain = (change: Partial<Grain> = {}): Grain => ({ ...defaultTheme.grain, tileSize: 8, ...change })

const show = (first: Grain, enabled = true) =>
  renderHook((props: { grain: Grain; enabled: boolean }) => useGrainTile(props.grain, props.enabled), { initialProps: { grain: first, enabled } })

const original = { request: globalThis.requestIdleCallback, cancel: globalThis.cancelIdleCallback }

beforeEach(() => {
  queue.clear()
  requests = 0
  globalThis.requestIdleCallback = callback => {
    requests += 1
    queue.set(requests, callback)
    return requests
  }
  globalThis.cancelIdleCallback = handle => void queue.delete(handle as number)
})

afterEach(() => {
  globalThis.requestIdleCallback = original.request
  globalThis.cancelIdleCallback = original.cancel
  jest.restoreAllMocks()
})

describe('useGrainTile', () => {
  it('is null until its steps ran while idle', async () => {
    const { result } = await show(grain({ opacity: 0.11 }))
    expect(result.current).toBeNull()

    await idle()
    expect(result.current).toEqual({ uri: expect.stringMatching(/^data:image\/png;base64,/), size: 8 })
    // A step at a time, so the app can answer in between
    expect(requests).toBeGreaterThan(4)
  })

  it('asks for no time while not enabled', async () => {
    const { result, rerender } = await show(grain({ opacity: 0.12 }), false)
    expect(queue.size).toBe(0)
    expect(result.current).toBeNull()

    await rerender({ grain: grain({ opacity: 0.12 }), enabled: true })
    await idle()
    expect(result.current).not.toBeNull()
  })

  it('keeps the tile for a new object with the same values, and makes another for others', async () => {
    const { result, rerender } = await show(grain({ opacity: 0.13 }))
    await idle()
    const first = result.current
    const before = requests

    await rerender({ grain: grain({ opacity: 0.13 }), enabled: true })
    expect(result.current).toBe(first)
    expect(requests).toBe(before)

    await rerender({ grain: grain({ opacity: 0.9 }), enabled: true })
    await idle()
    expect(result.current?.uri).toMatch(/^data:image/)
    expect(result.current?.uri).not.toBe(first?.uri)
  })

  it('has the tile at once after it mounts again', async () => {
    const { result, unmount } = await show(grain({ opacity: 0.14 }))
    await idle()
    const first = result.current
    await unmount()

    const again = await show(grain({ opacity: 0.14 }))
    expect(again.result.current).toBe(first)
  })

  it('stays null where there is nothing to draw', async () => {
    const { result } = await show(grain({ opacity: 0 }))
    await idle()

    expect(result.current).toBeNull()
    expect(queue.size).toBe(0)
  })

  it('stays null where idle callbacks are missing, as in the Jest preset of React Native', async () => {
    Reflect.deleteProperty(globalThis, 'requestIdleCallback')
    Reflect.deleteProperty(globalThis, 'cancelIdleCallback')
    const { result, unmount } = await show(grain({ opacity: 0.16 }))

    expect(result.current).toBeNull()
    await unmount()
  })

  it('stops when it unmounts', async () => {
    const { unmount } = await show(grain({ opacity: 0.15 }))
    expect(queue.size).toBe(1)

    await unmount()
    expect(queue.size).toBe(0)
  })
})
