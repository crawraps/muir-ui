import { type ReactNode, type Ref, useContext, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import { Portal } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { slotOf, topSlot } from '../lib/modal-slots'
import { type ModalHost, ModalSlotContext, ModalSlotsContext, useOverlay } from '../model/overlay-context'
import { useScrimEffects } from '../model/scrim-effects'
import { IN_PLACE, InSlotContext, useInSlot } from '../model/use-in-slot'

interface ModalPortalProps {
  layer: 'modal'
  /** Whether the modal is open. Turn it off as the closing starts, and screen readers reach what is below at once. */
  open: boolean
  /** Draws the modal in this host's slots instead of the `OverlayHost`'s. */
  host?: ModalHost
  /**
   * For a modal that may move between `host` and the `OverlayHost` while it is open: whether it is in the latter now.
   * It holds a slot in both, so it stays below the modals that opened after it.
   */
  overPage?: boolean
  children: ReactNode
}

interface ToastPortalProps {
  layer: 'toast'
  children: ReactNode
}

/**
 * Draws its children over the whole `OverlayHost`, where they keep the context they were written in. Touches beside them
 * reach what is below. While a `modal` is open, screen readers reach only the newest one, and the toasts.
 *
 * A modal's children mount one render after it, once it has a slot, so their refs are empty in its own first effects.
 */
export function OverlayPortal(props: ModalPortalProps | ToastPortalProps): ReactNode {
  return props.layer === 'modal' ? <ModalPortal {...props} /> : <ToastPortal {...props} />
}

function ToastPortal({ children }: ToastPortalProps) {
  const { toastSlot } = useOverlay()
  const waits = useScrimEffects().target !== null
  const view = useRef<ViewInstance>(null)
  const inSlot = useInSlot(view, waits)

  return (
    <Slotted hidden={false} ref={view} slot={toastSlot} waits={waits}>
      <InSlotContext value={inSlot}>{children}</InSlotContext>
    </Slotted>
  )
}

function ModalPortal({ open, host, overPage, children }: ModalPortalProps) {
  const overlay = useOverlay()
  const overlaySlots = useContext(ModalSlotsContext)
  const inHost = host && !overPage
  const places = inHost ? host.places : overlay
  const slots = inHost ? host.slots : overlaySlots
  const modal = useId()
  const current = slotOf(slots, modal)
  // Without a slot for a moment, as when a Suspense boundary hides it, the content keeps its state in the last one
  const [last, setLast] = useState(current)
  if (current !== -1 && current !== last) setLast(current)
  const index = current === -1 ? last : current
  const newest = index === topSlot(slots)
  const slot = useMemo(() => ({ index, newest, places }), [index, newest, places])

  return (
    <>
      {host && <ModalPlace drawn={!overPage} modal={modal} open={open} places={host.places} />}
      {(!host || overPage !== undefined) && <ModalPlace drawn={!inHost} modal={modal} open={open} places={overlay} />}
      {index !== -1 && (
        <Slotted hidden={!newest} slot={places.modalSlot(index)}>
          <ModalSlotContext value={slot}>{children}</ModalSlotContext>
        </Slotted>
      )}
    </>
  )
}

interface ModalPlaceProps {
  modal: string
  open: boolean
  /** Whether it is drawn in these places. */
  drawn: boolean
  places: Pick<ModalHost['places'], 'placeModal' | 'releaseModal'>
}

/** Goes before the content: effects run in that order, so a modal takes its slot before one inside it that opens with it. */
function ModalPlace({ modal, open, drawn, places: { placeModal, releaseModal } }: ModalPlaceProps) {
  useLayoutEffect(() => placeModal(modal, open, drawn), [placeModal, modal, open, drawn])
  useLayoutEffect(() => () => releaseModal(modal), [releaseModal, modal])
  return null
}

interface SlottedProps {
  slot: string
  hidden: boolean
  /** Whether `useInSlot` watches the view. */
  waits?: boolean
  ref?: Ref<ViewInstance>
  children: ReactNode
}

function Slotted({ slot, hidden, waits, ref, children }: SlottedProps) {
  return (
    <Portal hostName={slot} style={waits ? styles.farInPlace : styles.inPlace}>
      <View {...hideFromScreenReaders(hidden)} collapsable={false} pointerEvents='box-none' ref={ref} style={StyleSheet.absoluteFill}>
        {children}
      </View>
    </Portal>
  )
}

const styles = StyleSheet.create({
  // Only seen until the content is moved: in its slot it is no longer inside this view
  inPlace: { opacity: 0 },
  farInPlace: { opacity: 0, left: IN_PLACE },
})
