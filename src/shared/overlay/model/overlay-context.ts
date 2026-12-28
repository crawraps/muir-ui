import { createContext, useContext } from 'react'
import { emptySlots, type ModalSlots } from '../lib/modal-slots'

interface OverlayContextValue {
  /** The default name of close buttons. */
  closeLabel: string
  /** The name of the slot for toasts. */
  toastSlot: string
  /** The name of a slot for modals, by its place from the bottom. */
  modalSlot(index: number): string
  /** Gives a modal that opens the slot above all others, or notes that it started closing. */
  placeModal(modal: string, open: boolean): void
  releaseModal(modal: string): void
}

export const OverlayContext = createContext<OverlayContextValue | null>(null)

/** Apart from the rest, as it changes with every modal. */
export const ModalSlotsContext = createContext<ModalSlots>(emptySlots)

/** The nearest `OverlayHost`. */
export function useOverlay(): OverlayContextValue {
  const context = useContext(OverlayContext)
  if (!context) throw new Error('Sheets, dialogs and toasts need an OverlayHost around the app')
  return context
}
