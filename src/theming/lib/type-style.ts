import { Platform, type TextStyle } from 'react-native'
import type { FontFamily, FontWeight, Theme, TypeScale, TypeScaleSize } from '../model/types'

const systemMonospace = Platform.select({ ios: 'Menlo', default: 'monospace' })

function nearestFont(fonts: Partial<Record<FontWeight, string>>, weight: FontWeight): string | undefined {
  const [nearest] = Object.entries(fonts).sort(([a], [b]) => Math.abs(Number(a) - weight) - Math.abs(Number(b) - weight))
  return nearest?.[1]
}

/** The text style of a step in the type scale, in one of the theme's families. */
export function typeStyle(theme: Theme, scale: TypeScale, size: TypeScaleSize, family: FontFamily = 'plain'): TextStyle {
  const { size: fontSize, lineHeight, weight } = theme.typeface.typeScale[scale][size]
  const fontFamily = nearestFont(theme.typeface.fonts[family], weight)

  // A named font already has its weight; asking for one too makes Android embolden it
  if (fontFamily) return { fontSize, lineHeight, fontFamily }

  const fontWeight = String(weight) as TextStyle['fontWeight']
  return family === 'monospace' ? { fontSize, lineHeight, fontFamily: systemMonospace, fontWeight } : { fontSize, lineHeight, fontWeight }
}
