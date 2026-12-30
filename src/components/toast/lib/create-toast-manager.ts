import type { Toast, ToastManager, ToastOptions } from '../model/properties'

/** What there is to know about a toast apart from its options. It outlives updates, and the Toaster. */
interface ToastRecord {
  /** Tells it from every other toast, also from a later one with the same id. Newer toasts have higher ones. */
  readonly key: number
  /** Whether its haptic was played. */
  played: boolean
  /** The text that screen readers were last given. */
  announced: string
}

const records = new WeakMap<Toast, ToastRecord>()
let keys = 0

/** The record of a toast from a manager's `toasts`. */
export function recordOf(toast: Toast): ToastRecord {
  let record = records.get(toast)
  if (!record) {
    keys += 1
    record = { key: keys, played: false, announced: '' }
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

/** Holds toasts for a `Toaster` to show. It works outside React too, and before the `Toaster` mounts: that shows them once it does. */
export function createToastManager(): ToastManager {
  let toasts: readonly Toast[] = []
  const listeners = new Set<() => void>()

  function change(next: readonly Toast[], after: (() => void)[] = []) {
    toasts = next
    // A copy, since listeners may come and go meanwhile
    callAll([...listeners, ...after])
  }

  const find = (id: string) => toasts.find(toast => toast.id === id)
  const replace = (old: Toast, next: Toast) => change(toasts.map(toast => (toast === old ? next : toast)))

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
      const toast = { ...options, id: options.id ?? freeId() }
      const old = find(toast.id)
      if (old) {
        records.set(toast, { key: recordOf(old).key, played: false, announced: '' })
        replace(old, toast)
      } else {
        recordOf(toast)
        change([toast, ...toasts])
      }
      return toast.id
    },
    update(id, options) {
      const old = find(id)
      if (!old) return
      const given = Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined))
      const toast = { ...old, ...given, id }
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

/** Closes this very toast, and not a later one with its id. */
export function closeToast(manager: ToastManager, toast: Toast): void {
  if (isLive(manager, toast)) manager.close(toast.id)
}

export function isLive({ toasts }: ToastManager, toast: Toast): boolean {
  return toasts.some(other => recordOf(other).key === recordOf(toast).key)
}
