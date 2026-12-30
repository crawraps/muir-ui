import { expect, it } from '@jest/globals'
import { stackToasts } from '../stack-toasts'

const heights = [50, 60, 70]

it('spreads out by the heights and gaps', () => {
  expect(stackToasts({ heights, expanded: true, gap: 8, peek: 8 })).toEqual([
    { offset: 0, scale: 1 },
    { offset: 58, scale: 1 },
    { offset: 126, scale: 1 },
  ])
})

it('collapsed, each looks out from under the one before it, whatever its own height', () => {
  const places = stackToasts({ heights, expanded: false, gap: 8, peek: 8 })
  const offsets = [0, 13, 26]
  const scales = [1, 0.9, 0.8]
  expect(places).toHaveLength(3)
  places.forEach(({ offset, scale }, index) => {
    expect(offset).toBeCloseTo(offsets[index]!)
    expect(scale).toBeCloseTo(scales[index]!)
  })
})

it('never turns a toast far behind inside out', () => {
  const places = stackToasts({ heights: Array(14).fill(50), expanded: false, gap: 8, peek: 8 })
  expect(places.every(({ scale }) => scale >= 0)).toBe(true)
})

it('has no places without toasts', () => {
  expect(stackToasts({ heights: [], expanded: false, gap: 8, peek: 8 })).toEqual([])
})
