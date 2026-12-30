import { openOnPress, useCloseModal } from '../../../shared/overlay'
import type { DialogCloseProps } from '../model/properties'

/**
 * Closes the modal it is in when its child is pressed, whatever `allowDismissing` says: a `Dialog`, but also a `BottomSheet`
 * or a `DynamicModal`.
 */
export function DialogClose({ children }: DialogCloseProps) {
  const close = useCloseModal()
  return openOnPress(children, () => close())
}
