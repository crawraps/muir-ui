import { useMemo, useState } from 'react'
import { emptySlots, placeModal, releaseSlot } from '../lib/modal-slots'
import type { ModalHost } from './overlay-context'

let hosts = 0

/** Slots for modals, with a `name` that starts all of theirs. */
export function useModalHost(): ModalHost & { name: string } {
  // The native side looks slots up by name across the whole process, so `useId` is not unique enough
  const [name] = useState(() => {
    hosts += 1
    return `native-ui-${hosts}`
  })
  const [slots, setSlots] = useState(emptySlots)
  const places = useMemo(
    () => ({
      modalSlot: (index: number) => `${name}-modal-${index}`,
      placeModal: (modal: string, open: boolean) => setSlots(current => placeModal(current, modal, open)),
      releaseModal: (modal: string) => setSlots(current => releaseSlot(current, modal)),
    }),
    [name],
  )
  return { name, slots, places }
}
