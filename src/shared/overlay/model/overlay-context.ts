import { createContext, useContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import { emptySlots, type ModalSlots } from '../lib/modal-slots'

/** A scrim as its host knows it. */
export interface PlacedScrim {
  progress: SharedValue<number>
  /** How much it blurs the layers below it once it shows fully, in dp. */
  blur: number
}

/** All of it stays the same between renders. */
interface ModalPlaces {
  /** The name of a slot for modals, by its place from the bottom. */
  modalSlot(index: number): string
  /** Gives a modal that opens the slot above all others, or notes that it started closing. One not `drawn` here only keeps its slot. */
  placeModal(modal: string, open: boolean, drawn: boolean): void
  releaseModal(modal: string): void
  /** Adds the scrim in a slot. Returns the function that takes it out. */
  addScrim(index: number, scrim: PlacedScrim): () => void
  /** How much the scrims of newer modals leave to the one in each slot, 0–1. */
  uncovered: SharedValue<number[]>
  /** How much the scrims blur what is below each slot, in dp. */
  behind: SharedValue<number[]>
}

/** What draws modals in slots: the `OverlayHost`, or a part of a screen with sheets of its own. */
export interface ModalHost {
  slots: ModalSlots
  places: ModalPlaces
}

interface OverlayContextValue extends ModalPlaces {
  /** The default name of close buttons. */
  closeLabel: string
  /** The name of the slot for toasts. */
  toastSlot: string
}

export const OverlayContext = createContext<OverlayContextValue | null>(null)

/** Apart from the rest, as it changes with every modal. */
export const ModalSlotsContext = createContext<ModalSlots>(emptySlots)

interface ModalSlot {
  /** Its place from the bottom. */
  index: number
  /** Whether the modal in it is the newest open one. */
  newest: boolean
  /** What draws it. */
  places?: Pick<ModalPlaces, 'addScrim' | 'uncovered'>
}

export const ModalSlotContext = createContext<ModalSlot>({ index: 0, newest: false })

/** The slot of the modal this is in. */
export function useModalSlot(): ModalSlot {
  return useContext(ModalSlotContext)
}

/** The nearest `OverlayHost`. */
export function useOverlay(): OverlayContextValue {
  const context = useContext(OverlayContext)
  if (!context) throw new Error('Sheets, dialogs and toasts need an OverlayHost around the app')
  return context
}
