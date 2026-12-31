import { useMemo, useState } from 'react'
import { useDerivedValue } from 'react-native-reanimated'
import { blurBehind } from '../lib/blur-behind'
import { emptySlots, placeModal, releaseSlot } from '../lib/modal-slots'
import type { ModalHost, PlacedScrim } from './overlay-context'

let hosts = 0

/** Slots for modals, with a `name` that starts all of theirs. */
export function useModalHost(): ModalHost & { name: string } {
  // The native side looks slots up by name across the whole process, so `useId` is not unique enough
  const [name] = useState(() => {
    hosts += 1
    return `native-ui-${hosts}`
  })
  const [slots, setSlots] = useState(emptySlots)
  const [scrims, setScrims] = useState<readonly (PlacedScrim | null)[]>([])
  const uncovered = useDerivedValue(() => {
    let left = 1
    return scrims
      .map(scrim => scrim?.progress.value ?? 0)
      .reverse()
      .map(progress => {
        const own = left
        left *= 1 - progress
        return own
      })
      .reverse()
  })
  const behind = useDerivedValue(() => blurBehind(scrims.map((scrim, index) => ({ blur: scrim?.blur ?? 0, shown: (scrim?.progress.value ?? 0) * (uncovered.value[index] ?? 0) }))))
  const places = useMemo(
    () => ({
      modalSlot: (index: number) => `${name}-modal-${index}`,
      placeModal: (modal: string, open: boolean, drawn: boolean) => setSlots(current => placeModal(current, modal, open, drawn)),
      releaseModal: (modal: string) => setSlots(current => releaseSlot(current, modal)),
      addScrim(slot: number, scrim: PlacedScrim) {
        setScrims(current => Array.from({ length: Math.max(current.length, slot + 1) }, (_, index) => (index === slot ? scrim : (current[index] ?? null))))
        return () => setScrims(current => current.map(other => (other === scrim ? null : other)))
      },
      uncovered,
      behind,
    }),
    [name, uncovered, behind],
  )
  return { name, slots, places }
}
