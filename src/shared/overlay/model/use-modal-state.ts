import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { ModalProps, OpenChangeReason } from './properties'

export interface ModalStateOptions extends Pick<ModalProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'onOpenChangeComplete'> {
  /** Runs when a parent that controls the modal was asked to close it and rendered it still open. */
  onCloseRefused?(): void
}

interface ModalState {
  open: boolean
  /** Stays true until `finishClosing`, so a closing overlay is drawn to the end. */
  mounted: boolean
  /** Does nothing when the modal is already going that way. */
  setOpen(open: boolean, reason: OpenChangeReason): void
  /** The opening animation ended. Ignored when the modal is closing by now. */
  finishOpening(): void
  /** The closing animation ended. Ignored when the modal is open again by now. */
  finishClosing(): void
}

/** Whether a modal is open, held here when uncontrolled. Its functions stay the same between renders. */
export function useModalState({ defaultOpen = false, ...props }: ModalStateOptions): ModalState {
  const [own, setOwn] = useState(defaultOpen)
  const open = props.open ?? own
  // So it stays as it is when the parent stops controlling it
  if (own !== open) setOwn(open)
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  const latest = useRef({ ...props, open, mounted, controlled: props.open !== undefined })
  useLayoutEffect(() => {
    latest.current = { ...props, open, mounted, controlled: props.open !== undefined }
  })

  // A request is state too, so it renders together with the parent's answer: still open after that means refused
  const [request, setRequest] = useState<{ open: boolean } | null>(null)
  const pending = useRef<{ open: boolean } | null>(null)
  useLayoutEffect(() => {
    if (!request || pending.current !== request) return
    pending.current = null
    if (open && !request.open) latest.current.onCloseRefused?.()
  }, [request, open])

  const setOpen = useCallback((next: boolean, reason: OpenChangeReason) => {
    if (next === (pending.current ?? latest.current).open) return
    pending.current = { open: next }
    setRequest(pending.current)
    if (!latest.current.controlled) setOwn(next)
    latest.current.onOpenChange?.(next, reason)
  }, [])

  // The `open` whose animation was last reported to have ended, until it changes
  const reported = useRef<boolean | null>(null)
  const active = useRef(false)
  useLayoutEffect(() => {
    // An `Activity` that shows an open modal again runs this too, and that is no new opening
    if (!open || !reported.current) reported.current = null
    active.current = true
    return () => {
      active.current = false
    }
  }, [open])

  const complete = useCallback((next: boolean) => {
    if (!active.current || reported.current === next || latest.current.open !== next || !latest.current.mounted) return
    reported.current = next
    if (!next) setMounted(false)
    latest.current.onOpenChangeComplete?.(next)
  }, [])
  const finishOpening = useCallback(() => complete(true), [complete])
  const finishClosing = useCallback(() => complete(false), [complete])

  return { open, mounted, setOpen, finishOpening, finishClosing }
}
