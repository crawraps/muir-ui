import { useCallback, useEffect, useRef } from 'react'
import { type SharedValue, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { useTheme } from '../../../theming'
import { LIMIT } from '../config/layout'
import { recordOf } from '../lib/create-toast-manager'
import { stackToasts } from '../lib/stack-toasts'
import type { ToastEntry } from './properties'
import type { DrawnToast } from './use-drawn-toasts'

export interface ToastPlace {
  /** From the edge the stack hangs from. */
  offset: number
  scale: number
  height: number
  front: boolean
  /** Whether its content shows. */
  open: boolean
  /** Whether it is one of those that show. */
  shown: boolean
}

export type ToastPlaces = SharedValue<Record<number, ToastPlace>>

interface ToastStackOptions {
  /** Those that are drawn. */
  items: readonly DrawnToast[]
  /** Those that are open, drawn or not. */
  toasts: readonly ToastEntry[]
  spread: boolean
}

/** The place of each toast that is not leaving, by its key. One that was not measured yet has none, and the others make no room for it. */
export function useToastStack({ items, toasts, spread }: ToastStackOptions) {
  const { xs: gap } = useTheme().theme.spacing
  const sizes = useRef<Record<number, number>>({})
  const heights = useSharedValue<Record<number, number>>({})
  const keys = items.filter(({ leaving }) => !leaving).map(({ key }) => key)

  const places: ToastPlaces = useDerivedValue(() => {
    const measured = keys.filter(key => heights.value[key] !== undefined)
    const own = measured.map(key => heights.value[key]!)
    return Object.fromEntries(
      stackToasts({ heights: own, expanded: spread, gap, peek: gap }).map((place, index) => [
        measured[index]!,
        { ...place, height: spread ? own[index]! : own[0]!, front: index === 0, open: spread || index === 0, shown: index < LIMIT },
      ]),
    )
  })

  /** Takes the height of a toast's content. */
  const measure = useCallback(
    (key: number, height: number) => {
      sizes.current = { ...sizes.current, [key]: height }
      heights.value = sizes.current
    },
    [heights],
  )

  // Not as a toast unmounts: `Activity` runs that too as it hides a screen, and no layout follows
  useEffect(() => {
    const kept = new Set([...items.map(({ key }) => key), ...toasts.map(toast => recordOf(toast).key)])
    const measured = Object.entries(sizes.current)
    const left = measured.filter(([key]) => kept.has(Number(key)))
    if (left.length === measured.length) return
    sizes.current = Object.fromEntries(left)
    heights.value = sizes.current
  }, [items, toasts, heights])

  return { places, measure }
}
