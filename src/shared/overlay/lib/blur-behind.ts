interface BlurringScrim {
  /** Its strength once it shows fully. */
  blur: number
  /** How much of it shows, 0–1. */
  shown: number
}

/**
 * How blurred things are by the scrims above them, bottom to top: first what is behind all scrims, then what lies
 * between each and the next, and last what is above all. As one scrim takes over from another their shares add up to a
 * whole, so what is behind both stays as it is.
 */
export function blurBehind(scrims: readonly BlurringScrim[]): number[] {
  'worklet'
  const blurs = [0]
  for (let index = scrims.length - 1; index >= 0; index--) {
    const { blur, shown } = scrims[index]!
    blurs.unshift(blurs[0]! + Math.max(0, blur) * shown)
  }
  return blurs
}
