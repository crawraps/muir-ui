import { describe, expect, it } from '@jest/globals'
import { revealField } from '../reveal-field'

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
