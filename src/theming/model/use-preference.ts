import { useCallback, useState } from 'react'
import type { ThemeStorage } from './types'

/** A choice kept in `storage`; `null` until the person makes one, or when what is stored is not one of `options`. */
export function usePreference<T extends string>(storage: ThemeStorage | undefined, key: string, options: readonly T[]) {
  const [selected, setSelected] = useState<T | null>(() => {
    const stored = storage?.get(key)
    return options.find(option => option === stored) ?? null
  })

  const select = useCallback(
    (value: T | null) => {
      setSelected(value)
      storage?.set(key, value)
    },
    [storage, key],
  )

  return [selected, select] as const
}
