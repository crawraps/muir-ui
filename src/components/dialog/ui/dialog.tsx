import type { DialogProps } from '../model/properties'
import { DialogFrame } from './dialog-frame'

/** A window over the page, centred above the keyboard. Its body scrolls when it does not fit. */
export function Dialog(props: DialogProps) {
  return <DialogFrame {...props} />
}
