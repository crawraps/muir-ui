import { useMemo, useState } from 'react'
import { type SharedValue, useDerivedValue } from 'react-native-reanimated'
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
  const [scrims, setScrims] = useState<readonly (SharedValue<number> | null)[]>([])
  const uncovered = useDerivedValue(() => {
    let left = 1
    return scrims
      .map(progress => progress?.value ?? 0)
      .reverse()
      .map(progress => {
        const own = left
        left *= 1 - progress
        return own
      })
      .reverse()
  })
  const places = useMemo(
    () => ({
      modalSlot: (index: number) => `${name}-modal-${index}`,
      placeModal: (modal: string, open: boolean, drawn: boolean) => setSlots(current => placeModal(current, modal, open, drawn)),
      releaseModal: (modal: string) => setSlots(current => releaseSlot(current, modal)),
      addScrim(slot: number, progress: SharedValue<number>) {
        setScrims(current => Array.from({ length: Math.max(current.length, slot + 1) }, (_, index) => (index === slot ? progress : (current[index] ?? null))))
        return () => setScrims(current => current.map(other => (other === progress ? null : other)))
      },
      uncovered,
    }),
    [name, uncovered],
  )
  return { name, slots, places }
}
