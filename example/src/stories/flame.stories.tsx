import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, Flame } from '@uilim/native-ui'
import { View } from 'react-native'

const meta: Meta<typeof Flame> = {
  title: 'Feedback/Flame',
  component: Flame,
  args: { paused: false, label: 'Loading' },
  argTypes: {
    paused: { control: 'boolean' },
    label: { control: 'text' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Flame {...args} />
      </View>
    )
  },
}

export default meta

export const Burning: StoryObj<typeof Flame> = {}

export const Paused: StoryObj<typeof Flame> = { args: { paused: true } }

export const Tokens: StoryObj<typeof Flame> = { args: { tokens: { size: 120 } } }

const useStyles = createStyles(theme => ({
  story: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.s },
}))
