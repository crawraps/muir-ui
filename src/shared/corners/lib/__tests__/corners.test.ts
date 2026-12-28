import { describe, expect, it } from '@jest/globals'
import { groupCorners } from '../corners'

const radii = { outer: 12, inner: 4 }

describe('groupCorners', () => {
  it('rounds the start of the first child in a row', () => {
    expect(groupCorners({ index: 0, count: 3, orientation: 'horizontal', ...radii })).toEqual({
      borderTopStartRadius: 12,
      borderBottomStartRadius: 12,
      borderTopEndRadius: 4,
      borderBottomEndRadius: 4,
    })
  })

  it('rounds the bottom of the last child in a column', () => {
    expect(groupCorners({ index: 2, count: 3, orientation: 'vertical', ...radii })).toEqual({
      borderTopStartRadius: 4,
      borderTopEndRadius: 4,
      borderBottomStartRadius: 12,
      borderBottomEndRadius: 12,
    })
  })

  it('rounds nothing in the middle', () => {
    expect(Object.values(groupCorners({ index: 1, count: 3, orientation: 'horizontal', ...radii }))).toEqual([4, 4, 4, 4])
  })

  it('rounds every corner of an only child', () => {
    expect(Object.values(groupCorners({ index: 0, count: 1, orientation: 'vertical', ...radii }))).toEqual([12, 12, 12, 12])
  })
})
