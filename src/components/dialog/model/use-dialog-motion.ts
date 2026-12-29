import { useEffect } from 'react'
import { useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { springTo, timingTo, useEffects, useSpatial } from '../../../shared/motion'
import { SHIFT } from '../config/layout'

interface DialogMotionOptions {
  open: boolean
  finishOpening(): void
  finishClosing(): void
}

/** Moves with a spring, whose end is the end of the opening, and fades with a timing, whose end is the end of the closing. */
export function useDialogMotion({ open, finishOpening, finishClosing }: DialogMotionOptions) {
  const spatial = useSpatial('expressive', 'default', 'decoration')
  const effects = useEffects('expressive', 'default', 'decoration')
  const shift = useSharedValue(-SHIFT)
  const opacity = useSharedValue(0)
  /** Whether it got to be open or closed; `null` on the way. */
  const arrived = useSharedValue<boolean | null>(null)

  // Also runs when an `Activity` shows the screen again: hiding it stopped the animations
  useEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      if (arrived.value === open) {
        // The end of a closing does not count while the screen is hidden
        if (!open) scheduleOnRN(finishClosing)
        return
      }
      const arrive = (finished: boolean) => {
        'worklet'
        if (!finished) return
        arrived.value = open
        scheduleOnRN(open ? finishOpening : finishClosing)
      }
      arrived.value = null
      shift.value = springTo(open ? 0 : SHIFT, spatial, open ? arrive : undefined)
      opacity.value = timingTo(open ? 1 : 0, effects, open ? undefined : arrive)
    })
  }, [open, spatial, effects, shift, opacity, arrived, finishOpening, finishClosing])

  return { shift, opacity }
}
