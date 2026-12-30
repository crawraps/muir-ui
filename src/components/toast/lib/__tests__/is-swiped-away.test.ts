import { expect, it } from '@jest/globals'
import { isSwipedAway } from '../is-swiped-away'

it.each([
  ['far enough', { distance: 41, velocity: 0, rested: false }, true],
  ['not far enough', { distance: 40, velocity: 0, rested: false }, false],
  ['a flick', { distance: 12, velocity: 300, rested: false }, true],
  ['a flick too short to be meant', { distance: 5, velocity: 300, rested: false }, false],
  ['fast, but at rest before it lifts', { distance: 12, velocity: 300, rested: true }, false],
  ['far, then flicked back', { distance: 80, velocity: -300, rested: false }, false],
  ['far, and at rest there', { distance: 80, velocity: -300, rested: true }, true],
  ['the other way', { distance: -80, velocity: -300, rested: false }, false],
])('%s', (_, swipe, away) => {
  expect(isSwipedAway(swipe)).toBe(away)
})
