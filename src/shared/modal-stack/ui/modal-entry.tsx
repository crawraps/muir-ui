import { type RefObject, useLayoutEffect, useRef } from 'react'
import { type ModalBackPreview, pushModal } from '../model/modal-stack'

interface EntryHandlers {
  close(): void
  dismissible: boolean
  /** Follows Android's predictive back gesture; without it the modal closes only once the gesture ends. */
  preview?(): ModalBackPreview | null
  /** Takes back instead of closing the modal. */
  back?(): void
}

/** For a `HeldEntry`: what the modal that is drawn does with back. */
export type EntryHolder = RefObject<EntryHandlers | null>

export interface ModalEntryProps extends EntryHandlers {
  /** Whether the modal is on the stack. A closing modal is still drawn, but no longer open. */
  open: boolean
  /** Of a `HeldEntry`, which is on the stack in place of this one. */
  holder?: EntryHolder
}

function useEntry(open: boolean, latest: EntryHolder) {
  useLayoutEffect(() => {
    if (!open) return undefined
    return pushModal({
      close: () => latest.current?.close(),
      dismissible: () => latest.current?.dismissible ?? false,
      preview: () => latest.current?.preview?.() ?? null,
      // Read when back arrives, so a modal can start or stop taking it while open
      get back() {
        const handler = latest.current?.back
        return handler && (() => handler())
      },
    })
  }, [open, latest])
}

/**
 * Keeps the modal it is rendered in on the stack while that is open. Renders nothing. It goes before the modal's content,
 * so a modal in there that opens at the same time comes later on the stack.
 */
export function ModalEntry({ open, holder, ...props }: ModalEntryProps): null {
  const own = useRef<EntryHandlers | null>(props)
  const latest = holder ?? own
  useLayoutEffect(() => {
    latest.current = props
  })
  useEntry(open && !holder, latest)
  return null
}

/**
 * The entry of a modal that may be drawn by another component while it is open. It stays on the stack where it is, and does
 * what the `ModalEntry` with the same `holder` says. It goes before that one.
 */
export function HeldEntry({ open, holder }: Required<Pick<ModalEntryProps, 'open' | 'holder'>>): null {
  useEntry(open, holder)
  return null
}
