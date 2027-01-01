import { createStyles, typeStyle } from '@uilim/native-ui'
import type { ReactNode } from 'react'
import { Text, View } from 'react-native'

const ROWS = Array.from({ length: 12 }, (_, index) => `Row ${index + 1} has text and colours to judge a blur by`)
const TONES = ['primary', 'secondary', 'tertiary', 'error'] as const

/** A page full of colours and small text, down to its edges. */
export function ColourfulPage({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return (
    <View style={styles.page}>
      {children}
      <ColourfulRows />
    </View>
  )
}

/** The rows alone, to fill a page that scrolls. */
export function ColourfulRows() {
  const styles = useStyles()

  return ROWS.map((row, index) => (
    <View key={row} style={[styles.row, styles[TONES[index % TONES.length]!]]}>
      <Text style={styles.text}>{row}</Text>
    </View>
  ))
}

const useStyles = createStyles(theme => ({
  page: { flex: 1, overflow: 'hidden' },
  row: { padding: theme.spacing.s },
  text: { ...typeStyle(theme, 'body', 'medium'), color: theme.palette.background },
  primary: { backgroundColor: theme.palette.primary },
  secondary: { backgroundColor: theme.palette.secondary },
  tertiary: { backgroundColor: theme.palette.tertiary },
  error: { backgroundColor: theme.palette.error },
}))
