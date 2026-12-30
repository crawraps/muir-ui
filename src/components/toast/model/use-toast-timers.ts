import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'
import { closeToast, recordOf } from '../lib/create-toast-manager'
import type { Toast, ToastManager } from './properties'

interface Timer {
  toast: Toast
  timeout: number
  left: number
  /** While it runs. */
  running?: { since: number; handle: ReturnType<typeof setTimeout> }
}

function stop(timer: Timer) {
  if (!timer.running) return
  clearTimeout(timer.running.handle)
  timer.left -= Date.now() - timer.running.since
  timer.running = undefined
}

function subscribeToApp(listener: () => void) {
  const subscription = AppState.addEventListener('change', listener)
  return () => subscription.remove()
}
const isInBackground = () => AppState.currentState === 'background'

interface ToastTimersOptions {
  manager: ToastManager
  toasts: readonly Toast[]
  paused: boolean
  timeoutOf(toast: Toast): number
}

/** Closes each toast after its time. All of them stop while `paused` or in the background, and go on with what was left. */
export function useToastTimers({ manager, toasts, paused, timeoutOf }: ToastTimersOptions): void {
  const timers = useRef(new Map<number, Timer>()).current
  const stopped = useSyncExternalStore(subscribeToApp, isInBackground, isInBackground) || paused

  // After every render, as `timeoutOf` may give something else: a timer whose toast and timeout are the same is left alone
  useEffect(() => {
    const live = new Set(toasts.map(toast => recordOf(toast).key))
    for (const [key, timer] of timers) {
      if (live.has(key)) continue
      stop(timer)
      timers.delete(key)
    }
    for (const toast of toasts) {
      const { key } = recordOf(toast)
      const timeout = timeoutOf(toast)
      let timer = timers.get(key)
      if (timer?.toast !== toast || timer.timeout !== timeout) {
        if (timer) stop(timer)
        timer = { toast, timeout, left: timeout }
        timers.set(key, timer)
      }
      if (stopped) stop(timer)
      else if (!timer.running && timeout > 0 && timeout < Number.POSITIVE_INFINITY) {
        timer.running = { since: Date.now(), handle: setTimeout(() => closeToast(manager, toast), timer.left) }
      }
    }
  })

  useEffect(
    () => () => {
      for (const timer of timers.values()) stop(timer)
    },
    [timers],
  )
}
