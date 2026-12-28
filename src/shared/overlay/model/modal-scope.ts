import { createContext, createElement, type ReactNode, useCallback, useContext } from 'react'
import type { OpenChangeReason } from './properties'

type CloseModal = (reason: OpenChangeReason) => void

const ModalScopeContext = createContext<CloseModal | null>(null)

interface ModalScopeProps {
  close: CloseModal
  children: ReactNode
}

/** Lets what is inside a modal close it. */
export function ModalScope({ close, children }: ModalScopeProps): ReactNode {
  return createElement(ModalScopeContext, { value: close }, children)
}

/** Closes the nearest modal, whatever its `allowDismissing` says. The reason defaults to `close`. */
export function useCloseModal(): (reason?: OpenChangeReason) => void {
  const close = useContext(ModalScopeContext)
  if (!close) throw new Error('There is no modal to close here: use this inside a Dialog, BottomSheet or DynamicModal')
  return useCallback((reason = 'close') => close(reason), [close])
}
