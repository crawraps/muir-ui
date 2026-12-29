/** The space kept between the focused input and the keyboard. */
export const INPUT_MARGIN = 16

interface FieldInput {
  /** The field's ends in the content. */
  top: number
  bottom: number
  /** How far the content is scrolled, and how far it can be. */
  offset: number
  furthest: number
  /** How much of the content shows at each point. */
  shown: number[]
  /** The point the modal is at. A dialog has only one. */
  index: number
}

/** The lowest point, from the current one up, that can show a field, and how far the content is scrolled there. */
export function revealField({ top, bottom, offset, furthest, shown, index }: FieldInput): { index: number; offset: number } {
  'worklet'
  const last = shown.length - 1
  let next = index
  while (next < last && (bottom - top > shown[next]! || bottom - shown[next]! > furthest)) next++
  // A field that does not fit shows its start
  const least = Math.min(top, bottom - shown[next]!)
  return { index: next, offset: Math.max(0, Math.min(furthest, top, Math.max(least, offset))) }
}
