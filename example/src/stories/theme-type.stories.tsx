import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, type FontFamily, type TypeScale, type TypeScaleSize, typeStyle, useTheme } from '@uilim/native-ui'
import { ScrollView, Text } from 'react-native'

const SIZES: readonly TypeScaleSize[] = ['large', 'medium', 'small']
const FAMILIES: readonly FontFamily[] = ['brand', 'plain', 'monospace']

const meta: Meta = { title: 'Theme/Type' }

export default meta

export const Scale: StoryObj = {
  render: function Scale() {
    const styles = useStyles()
    const { theme } = useTheme()

    return (
      <ScrollView contentContainerStyle={styles.content}>
        {(Object.keys(theme.typeface.typeScale) as TypeScale[]).flatMap(scale =>
          SIZES.map(size => (
            <Text key={`${scale}-${size}`} style={[typeStyle(theme, scale, size), styles.text]}>
              {`${scale} ${size}`}
            </Text>
          )),
        )}
      </ScrollView>
    )
  },
}

export const Families: StoryObj = {
  render: function Families() {
    const styles = useStyles()
    const { theme } = useTheme()

    return (
      <ScrollView contentContainerStyle={styles.content}>
        {FAMILIES.map(family => (
          <Text key={family} style={[typeStyle(theme, 'body', 'large', family), styles.text]}>
            {family}
          </Text>
        ))}
      </ScrollView>
    )
  },
}

const useStyles = createStyles(theme => ({
  content: { padding: theme.spacing.s, gap: theme.spacing.xs },
  text: { color: theme.palette['on-background'] },
}))
