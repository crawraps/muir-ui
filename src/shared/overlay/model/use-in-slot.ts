import { createContext, type RefObject, useContext, useEffect, useState } from 'react'
import type { ViewInstance } from 'react-native'
import { useScrimEffects } from './scrim-effects'

/** The `left` of a portal until its content is moved, in dp: further out than any window is wide. */
export const IN_PLACE = -10_000

/**
 * Whether the content of a portal is in its slot; `view` is in that portal, which has `left: IN_PLACE`. On the app's first
 * frame teleport moves it a moment after it mounts, and tells nothing of that here. Until then a toast is inside the
 * `target` that it blurs, and would draw itself without end. Teleport measures from the slot only after the move, so a
 * position that far out means that it is yet to come. The size does not tell, as it is the slot's beforehand.
 */
export function useInSlot(view: RefObject<ViewInstance | null>, waits: boolean): boolean {
  const [moved, setMoved] = useState(false)

  useEffect(() => {
    if (!waits || moved) return
    let frame = requestAnimationFrame(measure)
    function measure() {
      frame = requestAnimationFrame(measure)
      view.current?.measureInWindow((x, _, width) => {
        // To either side: in right-to-left apps React Native turns `left` around
        if (width > 0 && Math.abs(x) < Math.abs(IN_PLACE) / 2) setMoved(true)
      })
    }
    return () => cancelAnimationFrame(frame)
  }, [view, waits, moved])

  return moved || !waits
}

export const InSlotContext = createContext(false)

/** Whether what is in a toast's portal can blur just what is behind it now. */
export function useFills(): boolean {
  const inSlot = useContext(InSlotContext)
  return useScrimEffects().fills && inSlot
}
