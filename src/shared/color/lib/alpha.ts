import { processColor } from 'react-native'

/** `color` at `opacity`, 0–1, multiplied with the opacity it already has. */
export function alpha(color: string, opacity: number): string {
  const argb = processColor(color)
  if (typeof argb !== 'number') return color

  const [a, r, g, b] = [24, 16, 8, 0].map(shift => (argb >>> shift) & 0xff) as [number, number, number, number]
  // The colour's own opacity comes in steps of 1/255, so rounding gives back the number it was written with
  const combined = Math.round((a / 255) * opacity * 100) / 100
  return `rgba(${r}, ${g}, ${b}, ${combined})`
}
