import type { ToastEntry, ToastManager, ToastOptions } from '../model/properties'

/** What there is to know about a toast apart from its options. It outlives updates, and the Toaster; `add` makes a new one. */
interface ToastRecord {
  /** Its place among the toasts: newer ones have higher keys. One that `add` makes new keeps it, while one added after it closed gets another. */
  readonly key: number
  /** Whether it was ever among those that show, which starts its time. */
  shown: boolean
  /** Whether its haptic was played. */
  played: boolean
  /** The text that screen readers were last given. */
  announced: string
}

const records = new WeakMap<ToastEntry, ToastRecord>()
let keys = 0

const newRecord = (key: number): ToastRecord => ({ key, shown: false, played: false, announced: '' })

/** The record of a toast from a manager's `toasts`. */
export function recordOf(toast: ToastEntry): ToastRecord {
  let record = records.get(toast)
  if (!record) {
    keys += 1
    record = newRecord(keys)
    records.set(toast, record)
  }
  return record
}

/** Calls all of them, also when one throws, and only then throws its error. */
function callAll(functions: Iterable<(() => void) | undefined>) {
  const errors: unknown[] = []
  for (const call of functions) {
    try {
      call?.()
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length > 0) throw errors[0]
}

/** The toast with the options that are given. */
function merge(toast: ToastEntry, options: Partial<ToastOptions>): ToastEntry {
  const given = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined))
  return { ...toast, ...given, id: toast.id }
}

/** Holds toasts for a `Toaster` to show. It works outside React too, and before the `Toaster` mounts: that shows them once it does. */
export function createToastManager(): ToastManager {
  let toasts: readonly ToastEntry[] = []
  const listeners = new Set<() => void>()

  function change(next: readonly ToastEntry[], after: (() => void)[] = []) {
    toasts = next
    // A copy, since listeners may come and go meanwhile
    callAll([...listeners, ...after])
  }

  const find = (id: string) => toasts.find(toast => toast.id === id)
  const replace = (old: ToastEntry, next: ToastEntry) => change(toasts.map(toast => (toast === old ? next : toast)))

  function freeId() {
    let id: string
    do {
      keys += 1
      id = `toast-${keys}`
    } while (find(id))
    return id
  }

  return {
    get toasts() {
      return toasts
    },
    add(options: ToastOptions) {
      const id = options.id ?? freeId()
      const old = find(id)
      if (old) {
        const toast = merge(old, options)
        records.set(toast, newRecord(recordOf(old).key))
        replace(old, toast)
      } else {
        const toast = { ...options, id }
        recordOf(toast)
        change([toast, ...toasts])
      }
      return id
    },
    update(id, options) {
      const old = find(id)
      if (!old) return
      const toast = merge(old, options)
      records.set(toast, recordOf(old))
      replace(old, toast)
    },
    close(id) {
      const closed = id === undefined ? toasts : toasts.filter(toast => toast.id === id)
      if (closed.length === 0) return
      change(
        toasts.filter(toast => !closed.includes(toast)),
        closed.map(toast => () => toast.onClose?.()),
      )
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/** Closes this very toast, and not one that `add` made of it or a later one with its id. Returns whether it was open. */
export function closeToast(manager: ToastManager, toast: ToastEntry): boolean {
  const live = isLive(manager, toast)
  if (live) manager.close(toast.id)
  return live
}

/** Whether the toast is open, updated or not. */
export function isLive({ toasts }: ToastManager, toast: ToastEntry): boolean {
  return toasts.some(other => recordOf(other) === recordOf(toast))
}
