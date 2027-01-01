import type { ComponentType, ReactElement, ReactNode, Ref, RefObject } from 'react'
import type { StyleProp, ViewInstance, ViewStyle } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'

export interface BlurBackdropProps {
  /** How much to blur, in dp. It changes as what it belongs to opens, is dragged and closes. */
  radius: SharedValue<number>
  /** What to blur, on Android only: the view of the component's `Target`. */
  target?: RefObject<ViewInstance | null>
}

export interface BlurTargetProps {
  ref: Ref<ViewInstance>
  style: StyleProp<ViewStyle>
  children: ReactNode
}

/** What draws a blur for an `OverlayHost`. */
export type BlurComponent = ComponentType<BlurBackdropProps> & {
  /** The view that it can blur on Android. The host puts it around the app, its sheets and its dialogs. Without it toasts do not blur there. */
  Target?: ComponentType<BlurTargetProps>
}

export interface OverlayHostProps {
  /** Names the close buttons of sheets, dialogs and toasts for screen readers, such as 'Close'. */
  closeLabel: string
  /** Who answers Android's back button: the library, or a navigator reading `modalStack`. Defaults to `internal`. */
  back?: 'internal' | 'external'
  /**
   * Blurs what is behind toasts, and on iOS what is behind sheets and dialogs, with high effects: `BlurBackdrop` from
   * `@uilim/native-ui/blur`, or a component of your own that fills its parent and blurs what is below it. Without it they
   * are only a colour there. Sheets and dialogs on Android do not use it: from version 12 on they blur by themselves.
   * Keep it the same between renders.
   */
  blur?: BlurComponent
  /** The app. */
  children?: ReactNode
}

/**
 * What opened or closed a modal: its trigger, a button in it, a press on the scrim, Android's back, or a drag. `close` is
 * any button, such as a dialog's close button, a sheet's handle and `DialogClose`, so it does not mean that changes were saved.
 */
export type OpenChangeReason = 'trigger' | 'close' | 'scrim' | 'back' | 'drag'

/** What a dialog and a bottom sheet share. */
export interface ModalProps {
  /** The element that opens the modal, usually a `Button`. It keeps its own `onPress`. Leave it out to control the modal with `open`. */
  trigger?: ReactElement<{ onPress?: (...args: never[]) => void }>
  /** The modal's title. A dialog shows it; a bottom sheet uses it as its accessible name only. */
  label?: string
  /** Whether the scrim, back, dragging and the close button close it. Defaults to `true`. */
  allowDismissing?: boolean
  /** Controls the modal. It stays open until this turns `false`, whatever `onOpenChange` was told. Pass `false`, not `undefined`, to close it. */
  open?: boolean
  /** Whether an uncontrolled modal starts open. */
  defaultOpen?: boolean
  /** Runs when the modal opens or closes, or asks a parent that controls it to. Dismissals blocked by `allowDismissing` do not reach it. */
  onOpenChange?(open: boolean, reason: OpenChangeReason): void
  /** Takes back instead of closing the modal, even while dismissing is not allowed. The modal stays open until `open` closes it. */
  onBack?(): void
  /** Runs after the opening or closing animation ends. */
  onOpenChangeComplete?(open: boolean): void
  /** Names the close button for screen readers. Defaults to the `OverlayHost`'s. */
  closeLabel?: string
  /** What the modal holds. A `Dialog` gives strings and numbers a text style. In a `BottomSheet` they need a `Text`, or React Native does not draw them. */
  children?: ReactNode
  /** For layout, such as margin and width. */
  style?: StyleProp<ViewStyle>
  /** Reaches the sheet or the dialog itself, not the scrim or the room around it. */
  testID?: string
  /** Reaches the same view as `testID`. Empty while the modal is closed. */
  ref?: Ref<ViewInstance>
}
