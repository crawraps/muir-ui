import { createContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'
import type { ModalHost } from '../../../shared/overlay'

export interface HostedSheet {
  /** How much of the sheet and its gap shows. */
  pixels: SharedValue<number>
  /** How far it is open, 0–1. */
  progress: SharedValue<number>
  /** How far the keyboard moves everything up. */
  raised: SharedValue<number>
}

export interface SheetHost {
  modals: ModalHost
  /** The height between the insets; 0 before the first layout. */
  height: SharedValue<number>
  insets: { top: number; bottom: number; start: number; end: number }
  /** From `stackSheets`, by slot. */
  stack: SharedValue<{ lift: number; tops: number[] }>
  /** How much the scrims of newer sheets leave to the one in each slot, 0–1. */
  uncovered: SharedValue<number[]>
  /** Adds the sheet in a slot. Returns the function that takes it out. */
  addSheet(slot: number, sheet: HostedSheet): () => void
}

/** The `BottomSheetHost` that sheets open in; `null` where they open over the page. */
export const SheetHostContext = createContext<SheetHost | null>(null)
