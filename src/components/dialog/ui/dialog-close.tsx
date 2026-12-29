import { openOnPress, useCloseModal } from '../../../shared/overlay'
import type { DialogCloseProps } from '../model/properties'

/** Closes the dialog or sheet it is in when its child is pressed, whatever `allowDismissing` says. */
export function DialogClose({ children }: DialogCloseProps) {
  const close = useCloseModal()
  return openOnPress(children, () => close())
}
