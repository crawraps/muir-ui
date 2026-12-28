import { createContext, use } from 'react'
import { useTheme } from '../../../theming'

export const LabelColorContext = createContext<string | null>(null)

/** The label colour of the button around this, so an icon can match it. Outside a button it is `on-surface`. */
export function useLabelColor(): string {
  const { theme } = useTheme()
  return use(LabelColorContext) ?? theme.palette['on-surface']
}
