import { createContext, useContext } from 'react'

export const PaneBleedContext = createContext(0)

/** The space a `List` widens itself by to reach a list pane's edges; 0 elsewhere. */
export function usePaneBleed(): number {
  return useContext(PaneBleedContext)
}
