import type { ReactNode } from 'react'
import type { HapticKind } from '../../../theming'

export interface ToastTokens {
  /** Background. */
  containerColor: string
  /** The title. */
  titleColor: string
  /** The description. */
  descriptionColor: string
  /** The icon of the close button. */
  closeColor: string
  /** The label of the action. */
  actionColor: string
  /** Corner radius. */
  shape: number
  /** Space around the content. */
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
  /** A button. It runs `onPress` and closes the toast, whatever `onPress` did to it: a toast that is to follow gets another id. */
  action?: { label: string; onPress(): void }
  /**
   * Runs once, after the toast is closed: by its time, a button, a swipe or `close`. It does not run when `add` replaces
   * the toast with another of the same id: from then on the new one's counts.
   */
  onClose?(): void
}

export type Toast = ToastOptions & { id: string }

export interface ToastManager {
  /**
   * Shows a toast and returns its id. One with the id of a toast that is open replaces it in place, options and all, and
   * counts as new: its time starts, its haptic plays and it is announced.
   */
  add(options: ToastOptions): string
  /** Changes the given options of an open toast and starts its time again. Options that are `undefined` stay as they are; `null` empties a text. */
  update(id: string, options: Partial<ToastOptions>): void
  /** Closes a toast, or all of them without an id. */
  close(id?: string): void
  /** Runs `listener` on every change. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** The open toasts, newest first. The list never changes; every change makes a new one. */
  readonly toasts: readonly Toast[]
}

/** What toasts of one `type` share. Each of them beats the Toaster's own, and an option of the toast beats both. */
export interface ToastPreset {
  /** How long they stay, in milliseconds; 0 keeps them. */
  timeout?: number
  /** With `high`, iOS reads them out at once. Defaults to `low`. */
  priority?: 'low' | 'high'
  /** Whether the close button and a swipe close them. */
  dismissible?: boolean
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
   * How long toasts stay, in milliseconds; 0 keeps them. Defaults to 5000. The time also runs for toasts beyond the three
   * that show. It stops for all while a press has the stack spread, while a finger is on a toast and while the app is in
   * the background.
   */
  timeout?: number
  /** Whether the close button and a swipe close toasts. Defaults to `true`. */
  dismissible?: boolean
  /** Gets the manager from `useToastManager`. */
  children?: ReactNode
}
