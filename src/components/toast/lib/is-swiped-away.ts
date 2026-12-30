import { FLICK_DISTANCE, FLICK_VELOCITY, SWIPE_DISTANCE } from '../config/sensitivity'

interface Swipe {
  /** How far the finger went towards the edge, in dp. */
  distance: number
  /** How fast it went there as it lifted, in dp per second. */
  velocity: number
  /** Whether it rested before it lifted. */
  rested: boolean
}

/** Worklet. Whether a swipe that ends like this closes the toast. */
export function isSwipedAway({ distance, velocity, rested }: Swipe): boolean {
  'worklet'
  const flicked = !rested && Math.abs(velocity) >= FLICK_VELOCITY
  if (flicked && velocity < 0) return false
  return distance > SWIPE_DISTANCE || (flicked && distance >= FLICK_DISTANCE)
}
