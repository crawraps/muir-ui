import { useLayoutEffect, useRef } from 'react'
import { type ModalBackPreview, pushModal } from '../model/modal-stack'

export interface ModalEntryProps {
  /** Whether the modal is on the stack. A closing modal is still drawn, but no longer open. */
  open: boolean
  close(): void
  dismissible: boolean
  /** Follows Android's predictive back gesture; without it the modal closes only once the gesture ends. */
  preview?(): ModalBackPreview | null
  /** Takes back instead of closing the modal. */
  back?(): void
}

/**
 * Keeps the modal it is rendered in on the stack while that is open. Renders nothing. It goes before the modal's content,
 * so a modal in there that opens at the same time comes later on the stack.
 */
export function ModalEntry({ open, ...props }: ModalEntryProps): null {
  const latest = useRef(props)
  useLayoutEffect(() => {
    latest.current = props
  })
  useLayoutEffect(() => {
    if (!open) return undefined
    return pushModal({
      close: () => latest.current.close(),
      dismissible: () => latest.current.dismissible,
      preview: () => latest.current.preview?.() ?? null,
      // Read when back arrives, so a modal can start or stop taking it while open
      get back() {
        const handler = latest.current.back
        return handler && (() => handler())
      },
    })
  }, [open])
  return null
}
