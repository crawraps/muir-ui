import { cloneElement } from 'react'
import type { ModalProps } from '../model/properties'

/** The trigger, which also runs `open` after its own `onPress`. */
export function openOnPress(trigger: ModalProps['trigger'], open: () => void): ModalProps['trigger'] {
  return (
    trigger &&
    cloneElement(trigger, {
      onPress(...args) {
        trigger.props.onPress?.(...args)
        open()
      },
    })
  )
}
