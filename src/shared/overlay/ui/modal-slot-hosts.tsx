import { StyleSheet } from 'react-native'
import { PortalHost } from 'react-native-teleport'
import type { ModalHost } from '../model/overlay-context'

/** The slots themselves, over the whole parent. */
export function ModalSlotHosts({ slots, places }: ModalHost) {
  return slots.map((_, index) => {
    const slot = places.modalSlot(index)
    return <PortalHost key={slot} name={slot} style={StyleSheet.absoluteFill} />
  })
}
