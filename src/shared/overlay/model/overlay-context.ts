import { createContext, useContext } from 'react'

export type OverlayLayer = 'modal' | 'toast'

interface OverlayContextValue {
  /** The default name of close buttons. */
  closeLabel: string
  /** The name of each layer's slot. */
  slots: Record<OverlayLayer, string>
  /** Hides the app, and the modals with a lower `order`, from screen readers. Returns the function that shows them again. */
  cover(order: number): () => void
}

export const OverlayContext = createContext<OverlayContextValue | null>(null)

/** The `order` of the newest modal drawn, or `null` without one. Apart from the rest, as it changes with every modal. */
export const TopModalContext = createContext<number | null>(null)

/** The nearest `OverlayHost`. */
export function useOverlay(): OverlayContextValue {
  const context = useContext(OverlayContext)
  if (!context) throw new Error('Sheets, dialogs and toasts need an OverlayHost around the app')
  return context
}
