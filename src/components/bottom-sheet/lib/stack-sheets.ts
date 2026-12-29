/** Where the sheets of a host go by the pixels each shows, oldest first: how far all move up, and where each hangs below the room. */
export function stackSheets(shown: number[]): { lift: number; tops: number[] } {
  'worklet'
  let lift = 0
  const tops = shown.map(pixels => {
    const top = lift
    lift += pixels
    return top
  })
  return { lift, tops }
}
