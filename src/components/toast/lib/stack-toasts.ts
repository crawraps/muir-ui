interface StackInput {
  heights: number[]
  expanded: boolean
  /** The space between the toasts of an expanded stack. */
  gap: number
  /** How far each toast of a collapsed one looks out from under the one before it. */
  peek: number
}

/** How much smaller each toast of a collapsed stack is than the one before it. */
const SHRINK = 0.1

/** Worklet. Where each toast sits, newest first, before `direction` turns it for the bottom edge. */
export function stackToasts({ heights, expanded, gap, peek }: StackInput): { offset: number; scale: number }[] {
  'worklet'
  let below = 0
  return heights.map((height, index) => {
    if (!expanded) {
      const scale = Math.max(0, 1 - index * SHRINK)
      return { offset: index * peek + (1 - scale) * heights[0]!, scale }
    }
    const offset = below
    below += height + gap
    return { offset, scale: 1 }
  })
}
