import { describe, expect, it, jest } from '@jest/globals'
import { Platform } from 'react-native'
import { alpha } from '../alpha'

describe('alpha', () => {
  it('puts a colour at an opacity', () => {
    expect(alpha('#000000', 0.36)).toBe('rgba(0, 0, 0, 0.36)')
    expect(alpha('#ffdf5f', 1)).toBe('rgba(255, 223, 95, 1)')
  })

  it('multiplies an opacity the colour already has', () => {
    expect(alpha('rgba(255, 0, 0, 0.5)', 0.5)).toBe('rgba(255, 0, 0, 0.25)')
    expect(alpha('transparent', 0.5)).toBe('rgba(0, 0, 0, 0)')
  })

  it('reads the signed colours of Android', () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android')

    expect(alpha('#ffdf5f', 0.5)).toBe('rgba(255, 223, 95, 0.5)')
    platform.restore()
  })
})
