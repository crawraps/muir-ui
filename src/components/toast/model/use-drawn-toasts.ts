import { useCallback, useState, useSyncExternalStore } from 'react'
import { LIMIT } from '../config/layout'
import { recordOf } from '../lib/create-toast-manager'
import type { ToastEntry, ToastManager } from './properties'

export interface DrawnToast {
  key: number
  /** As last shown, once it leaves. */
  toast: ToastEntry
  /** Its place in the stack, or the last one it had. */
  index: number
  leaving: boolean
}

/** What to draw after a change, newest first: the toasts that show, the next one, which waits out of sight, and those on their way out. */
function drawn(before: readonly DrawnToast[], toasts: readonly ToastEntry[]): DrawnToast[] {
  const keys = new Set(toasts.map(toast => recordOf(toast).key))
  const live = toasts.slice(0, LIMIT + 1).map((toast, index) => ({ key: recordOf(toast).key, toast, index, leaving: false }))
  const leaving = before.filter(({ key, index }) => !keys.has(key) && index < LIMIT).map(item => (item.leaving ? item : { ...item, leaving: true }))
  return [...live, ...leaving].sort((a, b) => b.key - a.key)
}

/** The toasts of a manager, and which of them to draw. A closed one is drawn until `forget`. */
export function useDrawnToasts(manager: ToastManager) {
  const snapshot = () => manager.toasts
  const toasts = useSyncExternalStore(manager.subscribe, snapshot, snapshot)
  const [state, setState] = useState(() => ({ toasts, items: drawn([], toasts) }))
  if (state.toasts !== toasts) setState({ toasts, items: drawn(state.items, toasts) })

  const forget = useCallback((key: number) => setState(({ items, ...rest }) => ({ ...rest, items: items.filter(item => item.key !== key || !item.leaving) })), [])

  return { toasts, items: state.items, forget }
}
