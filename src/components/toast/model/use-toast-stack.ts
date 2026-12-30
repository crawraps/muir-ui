import { useCallback, useRef } from 'react'
import { type SharedValue, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { useTheme } from '../../../theming'
import { LIMIT } from '../config/layout'
import { stackToasts } from '../lib/stack-toasts'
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

/** The place of each toast that is not leaving, by its key. One that was not measured yet has none, and the others make no room for it. */
export function useToastStack(items: readonly DrawnToast[], spread: boolean) {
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

  /** Takes the height of a toast's content, or forgets it. Not on unmount: `Activity` runs that too as it hides a screen, and no layout follows. */
  const measure = useCallback(
    (key: number, height: number | undefined) => {
      const { [key]: _, ...others } = sizes.current
      sizes.current = height === undefined ? others : { ...others, [key]: height }
      heights.value = sizes.current
    },
    [heights],
  )

  return { places, measure }
}
