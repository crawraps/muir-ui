import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, List, ListButton } from '@uilim/native-ui'
import { ScrollView, View } from 'react-native'

const LONG_LABEL = 'A label with more words than one line of a phone can hold, so it wraps'
const LONG_DESCRIPTION =
  'A description that goes on for longer than it should. It keeps to three lines, and what does not fit in them is cut off with an ellipsis, so one row never pushes the rest of the list out of view, however much there is to say about it.'

const meta: Meta<typeof ListButton> = {
  title: 'List/ListButton',
  component: ListButton,
  args: { label: 'Label', description: 'Description', disabled: false },
  argTypes: {
    prefix: { control: 'text' },
    label: { control: 'text' },
    description: { control: 'text' },
    postfix: { control: 'text' },
    disabled: { control: 'boolean' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <ScrollView contentContainerStyle={styles.story}>
        <List>
          <ListButton {...args} />
          <ListButton {...args} description={undefined} />
          <ListButton {...args} />
        </List>
      </ScrollView>
    )
  },
}

export default meta

export const Default: StoryObj<typeof ListButton> = {}

export const LongLabel: StoryObj<typeof ListButton> = { args: { label: LONG_LABEL, postfix: 'Value' } }

export const LongDescription: StoryObj<typeof ListButton> = { args: { description: LONG_DESCRIPTION } }

export const TextSides: StoryObj<typeof ListButton> = { args: { prefix: '01', postfix: '12:30' } }

export const WithIcons: StoryObj<typeof ListButton> = { args: { prefix: <Dot />, postfix: <Dot /> } }

export const Disabled: StoryObj<typeof ListButton> = { args: { disabled: true, prefix: <Dot />, postfix: 'Value' } }

/** The list is taller than its rows need: all of each tile can be pressed, and the ripple fills it. */
export const Stretched: StoryObj<typeof ListButton> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <List style={styles.tall}>
          <ListButton {...args} />
          <ListButton {...args} />
        </List>
      </View>
    )
  },
}

export const Tokens: StoryObj<typeof ListButton> = { args: { tokens: { containerColor: '#ffdad6', labelColor: '#410002', descriptionColor: '#93000a', paddingBlock: 8 } } }

function Dot() {
  return <View style={useStyles().dot} />
}

const useStyles = createStyles(theme => ({
  story: { padding: theme.spacing.s },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.palette.primary },
  tall: { height: 400 },
}))
