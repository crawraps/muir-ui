import type { Meta, StoryObj } from '@storybook/react-native'
import { Button, createStyles, Flame, Group, useLabelColor } from '@uilim/native-ui'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'

const VARIANTS = ['filled', 'tonal', 'outlined', 'text'] as const

const meta: Meta<typeof Button> = {
  title: 'Actions/Button',
  component: Button,
  args: { children: 'Save', variant: 'outlined', pending: false, disabled: false },
  argTypes: {
    children: { control: 'text' },
    variant: { control: 'select', options: VARIANTS },
    pending: { control: 'boolean' },
    disabled: { control: 'boolean' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Button {...args} />
      </View>
    )
  },
}

export default meta

export const Outlined: StoryObj<typeof Button> = {}

export const Filled: StoryObj<typeof Button> = { args: { variant: 'filled' } }

export const Tonal: StoryObj<typeof Button> = { args: { variant: 'tonal' } }

export const Text: StoryObj<typeof Button> = { args: { variant: 'text' } }

export const Pending: StoryObj<typeof Button> = {
  render: function Render(args) {
    const styles = useStyles()
    const [pending, setPending] = useState(true)

    return (
      <View style={styles.story}>
        {VARIANTS.map(variant => (
          <Button {...args} key={variant} pending={pending} variant={variant} />
        ))}
        <Button {...args} pending={pending} spinner={<Flame paused={!pending} />} />
        <Button onPress={() => setPending(!pending)} variant='text'>
          {pending ? 'Finish' : 'Start'}
        </Button>
      </View>
    )
  },
}

export const Disabled: StoryObj<typeof Button> = { args: { disabled: true, variant: 'filled' } }

export const WithIcon: StoryObj<typeof Button> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        {VARIANTS.map(variant => (
          <Button {...args} key={variant} variant={variant}>
            <Dot />
            Save
          </Button>
        ))}
      </View>
    )
  },
}

export const InGroup: StoryObj<typeof Button> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Group>
          <Button {...args} variant='tonal'>
            Cancel
          </Button>
          <Button {...args} variant='filled' />
        </Group>
      </View>
    )
  },
}

/** A scroll that starts on a button still scrolls, and its ripple goes away. */
export const Scrolling: StoryObj<typeof Button> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <ScrollView contentContainerStyle={styles.story}>
        {Array.from({ length: 30 }, (_, index) => `Button ${index + 1}`).map(label => (
          <Button {...args} key={label}>
            {label}
          </Button>
        ))}
      </ScrollView>
    )
  },
}

export const Tokens: StoryObj<typeof Button> = { args: { tokens: { shape: 22, minHeight: 64, labelColor: '#b3261e', outlineColor: '#b3261e' } } }

function Dot() {
  const styles = useStyles()
  return <View style={[styles.dot, { backgroundColor: useLabelColor() }]} />
}

const useStyles = createStyles(theme => ({
  story: { gap: theme.spacing.s, padding: theme.spacing.s },
  dot: { width: 8, height: 8, borderRadius: 4 },
}))
