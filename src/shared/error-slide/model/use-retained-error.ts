import { useState } from 'react'

/** The last non-empty error, so it stays while it slides out. */
export function useRetainedError(error: string | null | undefined): string {
  const [retained, setRetained] = useState(error ?? '')
  if (error && error !== retained) setRetained(error)
  return error || retained
}
