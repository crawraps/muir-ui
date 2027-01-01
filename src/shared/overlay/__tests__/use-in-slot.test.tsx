import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, configure, render, renderHook, resetToDefaults, screen } from '@testing-library/react-native'
import { StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { OverlayPortal, useFills } from '..'
import { OverlayContext } from '../model/overlay-context'
import { type ScrimEffects, ScrimEffectsContext } from '../model/scrim-effects'
import { IN_PLACE, useInSlot } from '../model/use-in-slot'

type Box = [x: number, y: number, width: number, height: number]
const inPlace: Box = [IN_PLACE, 0, 400, 800]
const inSlot: Box = [0, 0, 400, 800]

let box: Box
const measureInWindow = jest.fn((callback: (...box: Box) => void) => callback(...box))
const view = { current: { measureInWindow } as unknown as ViewInstance }

function Fills() {
  return <Text>{String(useFills())}</Text>
}

const frames = (count: number) =>
  act(async () => {
    for (let frame = 0; frame < count; frame++) jest.advanceTimersByTime(17)
  })

beforeEach(() => {
  jest.useFakeTimers()
  box = inPlace
  measureInWindow.mockClear()
})
afterEach(() => {
  jest.useRealTimers()
})

describe('useInSlot', () => {
  const show = (waits = true) => renderHook(() => useInSlot(view, waits))

  it('is false while the view is measured in place, and true once it is in its slot', async () => {
    const { result } = await show()
    await frames(3)
    expect(result.current).toBe(false)

    box = inSlot
    await frames(1)
    expect(result.current).toBe(true)
  })

  it('waits in a right-to-left app too, where `left` counts from the right', async () => {
    box = [-IN_PLACE, 0, 400, 800]
    const { result } = await show()
    await frames(3)
    expect(result.current).toBe(false)

    box = inSlot
    await frames(1)
    expect(result.current).toBe(true)
  })

  it('a view without a size is not there yet', async () => {
    box = [0, 0, 0, 0]
    const { result } = await show()
    await frames(3)

    expect(result.current).toBe(false)
  })

  it('stops measuring once it is there', async () => {
    box = inSlot
    await show()
    await frames(2)
    const before = measureInWindow.mock.calls.length
    await frames(5)

    expect(measureInWindow).toHaveBeenCalledTimes(before)
  })

  it('stops measuring as it unmounts', async () => {
    const { unmount } = await show()
    await frames(2)
    await unmount()
    const before = measureInWindow.mock.calls.length
    await frames(5)

    expect(measureInWindow).toHaveBeenCalledTimes(before)
  })

  it('does not wait where it need not', async () => {
    const { result } = await show(false)
    expect(result.current).toBe(true)
    await frames(3)

    expect(measureInWindow).not.toHaveBeenCalled()
  })
})

describe('useFills', () => {
  const overlay = { closeLabel: 'Close', toastSlot: 'toast' } as never
  const toast = (effects: Partial<ScrimEffects>) => (
    <OverlayContext value={overlay}>
      <ScrimEffectsContext value={{ blurs: null, grain: null, Backdrop: null, fills: true, target: null, ...effects }}>
        <OverlayPortal layer='toast'>
          <Fills />
        </OverlayPortal>
      </ScrimEffectsContext>
    </OverlayContext>
  )
  const portal = () => screen.container.queryAll(node => node.type === 'Portal')[0]!

  beforeEach(() => {
    configure({ defaultIncludeHiddenElements: true })
  })
  afterEach(() => {
    resetToDefaults()
  })

  it('in a toast that would be drawn in its own blur, is false until it is in its slot', async () => {
    const measure = jest.spyOn((View as unknown as { prototype: ViewInstance }).prototype, 'measureInWindow')
    measure.mockImplementation(callback => callback(...box))
    await render(toast({ target: { current: null } }))
    await frames(3)
    expect(screen.getByText('false')).toBeTruthy()
    // So far away that its position tells whether it was moved
    expect(portal()).toHaveStyle({ opacity: 0, left: IN_PLACE })

    box = inSlot
    await frames(1)
    expect(screen.getByText('true')).toBeTruthy()
    measure.mockRestore()
  })

  it('needs no wait without a view around the app', async () => {
    await render(toast({}))

    expect(screen.getByText('true')).toBeTruthy()
    expect(StyleSheet.flatten(portal().props.style)).not.toHaveProperty('left')
  })

  it('is false where nothing small can blur', async () => {
    await render(toast({ fills: false }))

    expect(screen.getByText('false')).toBeTruthy()
  })
})
