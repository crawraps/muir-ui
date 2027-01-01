import type { ReactNode } from 'react'
import type { HapticKind } from '../../../theming'

export interface ToastTokens {
  /** Background. By default what is behind it shows through more where toasts blur. */
  containerColor: string
  /** How much what is behind the toast blurs, in dp. It counts only where toasts blur: with high effects and the `blur` of the `OverlayHost`, on iOS and from Android 12 on. */
  containerBlur: number
  /** How strong the noise over the background is, 0–1. It is drawn only where toasts blur, also on a `containerColor` of your own. */
  containerGrainOpacity: number
  /** The title. */
  titleColor: string
  /** The description. */
  descriptionColor: string
  /** The icon of the close button. */
  dismissColor: string
  /** The label of the action. */
  actionColor: string
  /** Corner radius. */
  shape: number
  /** Space around the content. With less than 14, a toast of one line is less than 48 tall, and so is what answers a touch for its buttons. */
  padding: number
}

export interface ToastOptions {
  /** Names the toast for `update` and `close`. The manager makes one up when it is left out. */
  id?: string
  /** The name of its preset in the Toaster's `presets`. */
  type?: string
  /** Strings and numbers get the title's text style; text that a component renders by itself needs its own `Text`, and is not announced. */
  title?: ReactNode
  /** Goes below the title. Strings and numbers get the description's text style, and long ones are cut to fit on the screen. */
  description?: ReactNode
  /** How long it stays, in milliseconds; 0 keeps it. Defaults to its preset's, then the Toaster's. */
  timeout?: number
  /** With `high`, iOS reads it out at once instead of after what it is reading. Defaults to its preset's, then `low`. */
  priority?: 'low' | 'high'
  /** A button. It runs `onPress` and closes the toast, unless `onPress` used `add` with its id, which makes it a new one. */
  action?: { label: string; onPress(): void }
  /**
   * Runs once, after the toast is closed: by its time, a button, a swipe or `close`. `add` with the id of the open toast
   * does not close it, so this stays, or never runs if that `add` gives another.
   */
  onClose?(): void
}

/** An open toast, as `toasts` of its manager lists it. */
export type ToastEntry = ToastOptions & { id: string }

export interface ToastManager {
  /**
   * Shows a toast and returns its id. With the id of an open toast it changes the given options of that one, in place, as
   * `update` does, but the toast counts as new: its haptic plays again, and it is announced again.
   */
  add(options: ToastOptions): string
  /** Changes the given options of an open toast and starts its time again. Options that are `undefined` stay as they are; `null` empties a text. */
  update(id: string, options: Partial<ToastOptions>): void
  /** Closes a toast, or all of them without an id. */
  close(id?: string): void
  /** Runs `listener` on every change. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** The open toasts, newest first. The list never changes; every change makes a new one. */
  readonly toasts: readonly ToastEntry[]
}

/** What toasts of one `type` share. Each of them beats the Toaster's own, and an option of the toast beats both. */
export interface ToastPreset {
  /** How long they stay, in milliseconds; 0 keeps them. */
  timeout?: number
  /** With `high`, iOS reads them out at once. Defaults to `low`. */
  priority?: 'low' | 'high'
  /** Whether the close button and a swipe close them. */
  allowDismissing?: boolean
  /** Plays once per toast, as it first shows with a preset that has one. */
  haptic?: HapticKind
  /** Restyles them. */
  tokens?: Partial<ToastTokens>
}

export interface ToasterProps {
  /** What holds the toasts, from `createToastManager`. Give each manager one Toaster only: two would both show, time and announce its toasts. */
  manager: ToastManager
  /** The edge of the screen that the toasts hang from. At the bottom they stay above the keyboard. Defaults to `top`. */
  placement?: 'top' | 'bottom'
  /** Names the close button for screen readers. Defaults to the `OverlayHost`'s. */
  closeLabel?: string
  /** What toasts of each `type` share. */
  presets?: Record<string, ToastPreset>
  /**
   * How long toasts stay, in milliseconds; 0 keeps them. Defaults to 5000. The time of each starts once it is among the
   * three that show, and goes on if newer ones push it back. It stops for all while a press has the stack spread, while a
   * finger is on a toast and while the app is in the background.
   */
  timeout?: number
  /** Whether the close button and a swipe close toasts. Defaults to `true`. */
  allowDismissing?: boolean
  /** Gets the manager from `useToastManager`. */
  children?: ReactNode
}
