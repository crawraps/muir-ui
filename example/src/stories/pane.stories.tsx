import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, Pane, typeStyle } from '@uilim/native-ui'
import { Text, View } from 'react-native'

const LINES = Array.from({ length: 40 }, (_, index) => `Line ${index + 1}`)

const meta: Meta<typeof Pane> = {
  title: 'Layout/Pane',
  component: Pane,
  args: { variant: 'surface', scroll: false },
  argTypes: {
    variant: { control: 'select', options: ['surface', 'list'] },
    scroll: { control: 'boolean' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Pane {...args}>
          {(args.scroll ? LINES : LINES.slice(0, 3)).map(line => (
            <Text key={line} style={styles.line}>
              {line}
            </Text>
          ))}
        </Pane>
      </View>
    )
  },
}

export default meta

export const Surface: StoryObj<typeof Pane> = {}

export const List: StoryObj<typeof Pane> = { args: { variant: 'list' } }

export const Scrolling: StoryObj<typeof Pane> = { args: { scroll: true } }

export const Tokens: StoryObj<typeof Pane> = { args: { tokens: { shape: 4, padding: 40 } } }

const useStyles = createStyles(theme => ({
  story: { flex: 1, padding: theme.spacing.s },
  line: { ...typeStyle(theme, 'body', 'large'), color: theme.palette['on-surface'] },
}))
