import { describe, expect, it } from '@jest/globals'
import { defaultTheme, mergeTheme, typeStyle } from '../../index'

describe('mergeTheme', () => {
  it('merges a partial theme', () => {
    const before = structuredClone(defaultTheme)

    const merged = mergeTheme(defaultTheme, { shape: { small: 9 } })

    expect(merged).toEqual({ ...before, shape: { ...before.shape, small: 9 } })
    expect(defaultTheme).toEqual(before)
  })

  it('replaces a curve as a whole', () => {
    const merged = mergeTheme(defaultTheme, { motion: { standard: { fast: { effects: { curve: [0, 0, 1, 1] } } } } })

    expect(merged.motion.standard.fast.effects).toEqual({ ...defaultTheme.motion.standard.fast.effects, curve: [0, 0, 1, 1] })
  })
})

describe('typeStyle', () => {
  const fonts = { brand: {}, plain: { 400: 'Plain-Regular', 600: 'Plain-SemiBold' }, monospace: {} }

  it('uses the system font at the wanted weight when the family has no fonts', () => {
    const { size, lineHeight, weight } = defaultTheme.typeface.typeScale.title.large

    expect(typeStyle(defaultTheme, 'title', 'large')).toEqual({ fontSize: size, lineHeight, fontWeight: String(weight) })
  })

  it('names the font of the weight, and leaves the weight out so it is not made bolder', () => {
    const theme = mergeTheme(defaultTheme, { typeface: { fonts } })

    expect(typeStyle(theme, 'title', 'medium')).toEqual({ fontSize: 16, lineHeight: 24, fontFamily: 'Plain-SemiBold' })
  })

  it('takes the nearest weight the family has', () => {
    const theme = mergeTheme(defaultTheme, { typeface: { fonts, typeScale: { body: { large: { weight: 700 } } } } })

    expect(typeStyle(theme, 'body', 'large')).toMatchObject({ fontFamily: 'Plain-SemiBold' })
  })

  it('uses the system monospace font for a monospace family without fonts', () => {
    expect(typeStyle(defaultTheme, 'body', 'large', 'monospace')).toMatchObject({ fontFamily: 'Menlo', fontWeight: '400' })
  })
})
