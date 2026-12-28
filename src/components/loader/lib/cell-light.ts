export const CELLS = 8

/** How lit a cell is, from 0 to 1: the one at `step` fully, and each of the `trail` behind it less. */
export function cellLight(step: number, index: number, trail: number): number {
  'worklet'
  const behind = (step - index + CELLS) % CELLS
  return Math.max(0, (trail - behind) / trail)
}
