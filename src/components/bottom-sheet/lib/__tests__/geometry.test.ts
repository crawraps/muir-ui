import { describe, expect, it } from '@jest/globals'
import { resolveTarget, stretch } from '../resolve-target'
import { revealField } from '../reveal-field'
import { roomAbove, sheetPoints, surfaceHeight, toPixels, toPoint } from '../sheet-points'
import { stackSheets } from '../stack-sheets'

describe('roomAbove', () => {
  it('shrinks the room by what the keyboard covers above the space below it', () => {
    expect(roomAbove({ height: 800, keyboard: 300, below: 34 })).toBe(534)
    expect(roomAbove({ height: 800, keyboard: 0, below: 34 })).toBe(800)
    expect(roomAbove({ height: 200, keyboard: 300, below: 0 })).toBe(0)
  })
})

describe('sheetPoints', () => {
  it('rests at the height of the content, and no higher than the room', () => {
    expect(sheetPoints({ room: 800, gap: 24, height: 300 })).toEqual([0, 324])
    expect(sheetPoints({ room: 800, gap: 24, height: 1000 })).toEqual([0, 824])
  })

  it('rests at its snap points, in percent of the room', () => {
    expect(sheetPoints({ snapPoints: [40, 100], room: 800, gap: 24, height: 0 })).toEqual([0, 344, 824])
    expect(sheetPoints({ snapPoints: [], room: 800, gap: 24, height: 300 })).toEqual([0, 324])
  })
})

describe('surfaceHeight', () => {
  it('is the highest snap point, or up to the content', () => {
    expect(surfaceHeight([40, 100], 800)).toBe(800)
    expect(surfaceHeight(undefined, 800)).toBeNull()
    expect(surfaceHeight([], 800)).toBeNull()
  })
})

describe('toPoint and toPixels', () => {
  const points = [0, 344, 824]

  it('measure in snap points, also past the last one', () => {
    expect([toPoint(172, points), toPoint(584, points), toPoint(1064, points)]).toEqual([0.5, 1.5, 2.5])
    expect(toPoint(-172, points)).toBe(-0.5)
    expect(toPoint(50, [0, 0])).toBe(0)
  })

  it.each([-172, 0, 172, 344, 584, 824, 1064])('turn %d into a position and back', pixels => {
    expect(toPixels(toPoint(pixels, points), points)).toBeCloseTo(pixels)
  })
})

describe('resolveTarget', () => {
  it('goes to the nearest point, and to the next one from halfway', () => {
    expect(resolveTarget({ position: 1.4, start: 1, flick: 0, count: 3, floor: 0 })).toBe(1)
    expect(resolveTarget({ position: 1.5, start: 1, flick: 0, count: 3, floor: 0 })).toBe(2)
    expect(resolveTarget({ position: 0.5, start: 1, flick: 0, count: 3, floor: 0 })).toBe(0)
  })

  it('goes one point on with a flick, and not below the floor', () => {
    expect(resolveTarget({ position: 0.8, start: 1, flick: -1, count: 3, floor: 0 })).toBe(0)
    expect(resolveTarget({ position: 0.8, start: 1, flick: -1, count: 3, floor: 1 })).toBe(1)
    expect(resolveTarget({ position: 2.1, start: 2, flick: 1, count: 3, floor: 0 })).toBe(2)
  })
})

describe('stretch', () => {
  it('follows less and less the further it is pulled', () => {
    expect(stretch(100, 400)).toBeCloseTo(14.46, 2)
    expect(stretch(-100, 400)).toBeCloseTo(-14.46, 2)
  })
})

describe('stackSheets', () => {
  it('lifts by every sheet and hangs each one under those before it', () => {
    expect(stackSheets([324, 200])).toEqual({ lift: 524, tops: [0, 324] })
    expect(stackSheets([])).toEqual({ lift: 0, tops: [] })
  })
})

describe('revealField', () => {
  const shown = [-52, 100, 300]
  it('stays at a point that shows the field, scrolled no further than it needs', () => {
    expect(revealField({ top: 20, bottom: 60, offset: 0, furthest: 200, shown, index: 1 })).toEqual({ index: 1, offset: 0 })
    expect(revealField({ top: 150, bottom: 190, offset: 0, furthest: 200, shown, index: 1 })).toEqual({ index: 1, offset: 90 })
    expect(revealField({ top: 150, bottom: 190, offset: 100, furthest: 200, shown, index: 1 })).toEqual({ index: 1, offset: 100 })
  })

  it('scrolls back to a field above', () => {
    expect(revealField({ top: 20, bottom: 60, offset: 90, furthest: 200, shown, index: 1 })).toEqual({ index: 1, offset: 20 })
  })

  it('goes up when the content cannot scroll that far, or the field does not fit', () => {
    expect(revealField({ top: 250, bottom: 290, offset: 0, furthest: 50, shown, index: 1 })).toEqual({ index: 2, offset: 0 })
    expect(revealField({ top: 0, bottom: 120, offset: 0, furthest: 200, shown, index: 1 })).toEqual({ index: 2, offset: 0 })
  })

  it('never goes down', () => {
    expect(revealField({ top: 20, bottom: 60, offset: 0, furthest: 200, shown, index: 2 })).toEqual({ index: 2, offset: 0 })
  })

  it('shows the start of a field higher than all points', () => {
    expect(revealField({ top: 80, bottom: 600, offset: 0, furthest: 400, shown, index: 1 })).toEqual({ index: 2, offset: 80 })
  })
})
