import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, Spinner } from '@uilim/native-ui'
import { View } from 'react-native'

const meta: Meta<typeof Spinner> = {
  title: 'Feedback/Spinner',
  component: Spinner,
  args: { trail: 3, paused: false, label: 'Loading' },
  argTypes: {
    trail: { control: { type: 'range', min: 1, max: 8, step: 1 } },
    paused: { control: 'boolean' },
    label: { control: 'text' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Spinner {...args} />
      </View>
    )
  },
}

export default meta

export const Turning: StoryObj<typeof Spinner> = {}

export const Paused: StoryObj<typeof Spinner> = { args: { paused: true } }

export const Tokens: StoryObj<typeof Spinner> = { args: { tokens: { size: 64, gap: 2, shape: 8, activeColor: '#6750a4', color: '#d0bcff' } } }

const useStyles = createStyles(theme => ({
  story: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.s },
}))
