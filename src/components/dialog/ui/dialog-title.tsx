import type { ReactNode } from 'react'
import { Text, type TextProps } from 'react-native'
import { typeStyle, useTheme } from '../../../theming'
import { useDialogTokens } from '../config/tokens'
import type { DialogTokens } from '../model/properties'

/** The title of a dialog, and of the sheet that takes its place on a compact window. */
export function DialogTitle({ tokens, ...props }: Omit<TextProps, 'style'> & { tokens?: Partial<DialogTokens> }): ReactNode {
  const { theme } = useTheme()
  const { titleColor } = useDialogTokens(tokens)
  return <Text {...props} style={[typeStyle(theme, 'headline', 'small', 'brand'), { color: titleColor }]} />
}
