import { describe, expect, it } from '@jest/globals'
import { rippleRadius } from '../lib/ripple'

describe('rippleRadius', () => {
  it('reaches the farthest corner', () => {
    expect(rippleRadius(0, 0, 30, 40)).toBe(50)
    expect(rippleRadius(30, 20, 30, 40)).toBeCloseTo(Math.hypot(30, 20))
  })
})
