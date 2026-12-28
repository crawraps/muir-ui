import { type ReactNode, useContext, useLayoutEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Portal } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { type OverlayLayer, TopModalContext, useOverlay } from '../model/overlay-context'

interface OverlayPortalProps {
  layer: OverlayLayer
  children: ReactNode
}

/**
 * Draws its children over the whole `OverlayHost`, where they keep the context they were written in. Touches beside them
 * reach what is below. While a `modal` is drawn, screen readers reach only the newest one, and the toasts.
 */
export function OverlayPortal({ layer, children }: OverlayPortalProps): ReactNode {
  const { slots } = useOverlay()
  const content = layer === 'modal' ? <ModalLayer>{children}</ModalLayer> : <Layer hidden={false}>{children}</Layer>
  return <Portal hostName={slots[layer]}>{content}</Portal>
}

let modals = 0

function ModalLayer({ children }: { children: ReactNode }) {
  const { cover } = useOverlay()
  const top = useContext(TopModalContext)
  // Counted while rendering, which reaches a modal before the ones inside it. Effects run the other way round
  const [order] = useState(() => {
    modals += 1
    return modals
  })
  useLayoutEffect(() => cover(order), [cover, order])

  return <Layer hidden={top !== null && order < top}>{children}</Layer>
}

function Layer({ hidden, children }: { hidden: boolean; children: ReactNode }) {
  return (
    <View {...hideFromScreenReaders(hidden)} collapsable={false} pointerEvents='box-none' style={StyleSheet.absoluteFill}>
      {children}
    </View>
  )
}
