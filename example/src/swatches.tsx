import { createStyles, typeStyle } from '@uilim/native-ui'
import { ScrollView, Text, View, type ViewStyle } from 'react-native'

interface SwatchesProps {
  /** The style that shows each token, by the token's name. */
  samples: Record<string, ViewStyle>
}

/** A named sample of every token in a part of the theme. */
export function Swatches({ samples }: SwatchesProps) {
  const styles = useStyles()

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {Object.entries(samples).map(([name, sample]) => (
        <View key={name} style={styles.swatch}>
          <View style={[styles.sample, sample]} />
          <Text style={styles.caption}>{name}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const useStyles = createStyles(theme => ({
  content: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, padding: theme.spacing.s },
  swatch: { width: 96, alignItems: 'center', gap: theme.spacing.xxs },
  sample: { width: 96, height: 64 },
  caption: { ...typeStyle(theme, 'label', 'small'), color: theme.palette['on-surface-variant'], textAlign: 'center' },
}))
