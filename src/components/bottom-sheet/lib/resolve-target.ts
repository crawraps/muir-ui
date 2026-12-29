import { STRETCH } from '../config/sensitivity'

interface ReleaseInput {
  position: number
  /** Where the drag started. */
  start: number
  /** Up is 1, down is -1. */
  flick: -1 | 0 | 1
  count: number
  /** The lowest point it may rest at. */
  floor: number
}

/** The point a released sheet goes to: the next one with a flick, else the nearest. */
export function resolveTarget({ position, start, flick, count, floor }: ReleaseInput): number {
  'worklet'
  const origin = Math.round(start)
  const travel = position - origin
  const target = origin + (flick === 0 ? Math.sign(travel) * Math.floor(Math.abs(travel) + 0.5) : flick)
  return Math.min(count - 1, Math.max(floor, target))
}

/** How far a sheet follows a pull of `distance` past its ends. */
export function stretch(distance: number, dimension: number): number {
  'worklet'
  return (distance * dimension * STRETCH) / (dimension + STRETCH * Math.abs(distance))
}
