import type { ReactElement, ReactNode } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import type { ModalProps } from '../../../shared/overlay'

export interface DialogTokens {
  /** Background. */
  containerColor: string
  /** Corner radius. */
  shape: number
  /** Width where the screen has the room for it. */
  width: number
  /** Space around the content. */
  padding: number
  /** The title. */
  titleColor: string
  /** The icon of the close button. */
  dismissColor: string
  /** Drawn over what is behind the dialog, at `scrimOpacity`. */
  scrimColor: string
  /** How strongly it dims, 0–1. By default more where scrims do not blur: with low effects, below Android 12, and on iOS without the `OverlayHost`'s `blur`. */
  scrimOpacity: number
  /** How much what is behind the dialog blurs, in dp. It counts only where scrims blur. */
  scrimBlur: number
  /** How strong the noise over the blur is, 0–1. It counts only where scrims blur. */
  scrimGrainOpacity: number
}

export interface DialogProps extends ModalProps {
  /** Takes the place of the close button's icon, unless it draws nothing. The button keeps its size and name. */
  dismissButton?: ReactNode
  /** Restyles this dialog only. */
  tokens?: Partial<DialogTokens>
  /** Scrolls when it does not fit. Strings and numbers get the body text style; text that a component renders by itself needs its own `Text`. */
  children?: ReactNode
  /**
   * For layout, such as margin and width. The dialog stays in its room above the keyboard: vertical margins and a smaller
   * `maxHeight` count when they are in dp, not in percent. Those of an animated style are ignored.
   */
  style?: StyleProp<ViewStyle>
}

export interface DialogCloseProps {
  /** The element that closes the modal, usually a `Button`. Its own `onPress` runs first. */
  children: ReactElement<{ onPress?: (...args: never[]) => void }>
}

export interface ConfirmDialogProps extends Omit<DialogProps, 'children'> {
  /** What is being confirmed. Scrolls when it does not fit, while the buttons stay in place. */
  description?: ReactNode
  /** The label of the button that confirms. */
  confirmLabel: ReactNode
  /** The label of the button that cancels. */
  cancelLabel: ReactNode
  /** Runs after `onOpenChange` when the confirm button is pressed, also if the parent keeps the dialog open: then it runs again with the next press. */
  onConfirm(): void
  /** Runs after `onOpenChange` on any other way of closing, but not when the parent closes the dialog with `open`. */
  onCancel?(): void
}
