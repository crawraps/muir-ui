export type GroupOrientation = 'horizontal' | 'vertical'

/** The radius of each corner. It can be spread into a style. */
export interface Corners {
  borderTopStartRadius: number
  borderTopEndRadius: number
  borderBottomStartRadius: number
  borderBottomEndRadius: number
}

interface GroupCornersInput {
  index: number
  count: number
  orientation: GroupOrientation
  /** The radius at the group's ends. */
  outer: number
  /** The radius between children. */
  inner: number
}

export function sameCorners(radius: number): Corners {
  return { borderTopStartRadius: radius, borderTopEndRadius: radius, borderBottomStartRadius: radius, borderBottomEndRadius: radius }
}

export function groupCorners({ index, count, orientation, outer, inner }: GroupCornersInput): Corners {
  const horizontal = orientation === 'horizontal'
  const start = index === 0 ? outer : inner
  const end = index === count - 1 ? outer : inner

  return {
    borderTopStartRadius: start,
    borderTopEndRadius: horizontal ? end : start,
    borderBottomStartRadius: horizontal ? start : end,
    borderBottomEndRadius: end,
  }
}
