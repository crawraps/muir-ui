import { StyleSheet } from 'react-native'
import { PortalHost } from 'react-native-teleport'
import type { ModalHost } from '../model/overlay-context'
import { BlurredLayer } from './blurred-layer'

/** The slots themselves, over the whole parent. Each blurs with the scrims of the modals above it. */
export function ModalSlotHosts({ slots, places }: ModalHost) {
  return slots.map((_, index) => {
    const slot = places.modalSlot(index)
    return (
      <BlurredLayer below={index + 1} key={slot} places={places} pointerEvents='box-none' style={StyleSheet.absoluteFill}>
        <PortalHost name={slot} style={StyleSheet.absoluteFill} />
      </BlurredLayer>
    )
  })
}
