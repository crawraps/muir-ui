import { createContext, useContext } from 'react'
import type { ToastManager } from './properties'

export const ToastManagerContext = createContext<ToastManager | null>(null)

/** The manager of the `Toaster` around this. It stays the same as toasts come and go, so it renders nothing anew. */
export function useToastManager(): ToastManager {
  const manager = useContext(ToastManagerContext)
  if (!manager) throw new Error('There is no toast manager here: use this inside a Toaster')
  return manager
}
