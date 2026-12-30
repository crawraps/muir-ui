/** A back gesture previewing a modal closing: `progress` from 0 to 1, then the close or a return to where it was. */
export interface ModalBackPreview {
  /** Follows the gesture, from 0 to 1. */
  progress(progress: number): void
  /** The gesture went through: closes the modal, or gives it back if it takes that itself. */
  commit(): void
  /** The gesture was given up: the modal returns to where it was. */
  cancel(): void
}

/** The open modals, latest last, for a back button that closes them before it navigates. */
export interface ModalStack {
  /** How many modals are open. */
  readonly size: number
  /** Runs on every open and close. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void
  /** Closes the most recently opened modal, unless it does not allow dismissing; a modal that takes back itself gets it. */
  closeTop(): void
  /**
   * Starts a back gesture on the most recently opened modal; its `commit` closes it. `null` when the modal shows no preview,
   * and the gesture's end should call `closeTop()`.
   */
  previewTop(): ModalBackPreview | null
}

export interface ModalEntry {
  close(): void
  dismissible(): boolean
  /** Takes back instead of closing, even while not dismissible. */
  back?(): void
  /** Follows a back gesture until it ends; `null` when it cannot right now. */
  preview?(): ModalBackPreview | null
}

const entries: ModalEntry[] = []
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

export const modalStack: ModalStack = {
  get size() {
    return entries.length
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  closeTop() {
    const top = entries.at(-1)
    if (top?.back) top.back()
    else if (top?.dismissible()) top.close()
  },
  previewTop() {
    const top = entries.at(-1)
    if (!top?.dismissible()) return null
    const preview = top.preview?.()
    if (!preview) return null
    return {
      progress: progress => preview.progress(progress),
      commit() {
        preview.commit()
        // It may have closed while the finger was down
        if (!entries.includes(top)) return
        if (top.back) top.back()
        else top.close()
      },
      cancel: () => preview.cancel(),
    }
  },
}

/** Puts an open modal on the stack. Returns the function that takes it off. */
export function pushModal(entry: ModalEntry): () => void {
  entries.push(entry)
  notify()
  return () => {
    const index = entries.indexOf(entry)
    if (index === -1) return
    entries.splice(index, 1)
    notify()
  }
}
