import { type ReactNode, useContext, useId, useLayoutEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Portal } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { slotOf, topSlot } from '../lib/modal-slots'
import { ModalSlotsContext, useOverlay } from '../model/overlay-context'

interface ModalPortalProps {
  layer: 'modal'
  /** Whether the modal is open. Turn it off as the closing starts, and screen readers reach what is below at once. */
  open: boolean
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
  const { toastSlot } = useOverlay()
  if (props.layer === 'modal') return <ModalPortal {...props} />
  return (
    <Slotted hidden={false} slot={toastSlot}>
      {props.children}
    </Slotted>
  )
}

function ModalPortal({ open, children }: ModalPortalProps) {
  const { modalSlot } = useOverlay()
  const slots = useContext(ModalSlotsContext)
  const modal = useId()
  const current = slotOf(slots, modal)
  // Without a slot for a moment, as when a Suspense boundary hides it, the content keeps its state in the last one
  const [last, setLast] = useState(current)
  if (current !== -1 && current !== last) setLast(current)
  const index = current === -1 ? last : current

  return (
    <>
      <ModalPlace modal={modal} open={open} />
      {index !== -1 && (
        <Slotted hidden={index !== topSlot(slots)} slot={modalSlot(index)}>
          {children}
        </Slotted>
      )}
    </>
  )
}

/** Goes before the content: effects run in that order, so a modal takes its slot before one inside it that opens with it. */
function ModalPlace({ modal, open }: { modal: string; open: boolean }) {
  const { placeModal, releaseModal } = useOverlay()
  useLayoutEffect(() => placeModal(modal, open), [placeModal, modal, open])
  useLayoutEffect(() => () => releaseModal(modal), [releaseModal, modal])
  return null
}

function Slotted({ slot, hidden, children }: { slot: string; hidden: boolean; children: ReactNode }) {
  return (
    <Portal hostName={slot} style={styles.inPlace}>
      <View {...hideFromScreenReaders(hidden)} collapsable={false} pointerEvents='box-none' style={StyleSheet.absoluteFill}>
        {children}
      </View>
    </Portal>
  )
}

const styles = StyleSheet.create({
  // Only seen until the content is moved: in its slot it is no longer inside this view
  inPlace: { opacity: 0 },
})
