/** The distance from a touch to the farthest corner of the surface, so the wave covers all of it. */
export function rippleRadius(x: number, y: number, width: number, height: number): number {
  'worklet'
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y))
}
