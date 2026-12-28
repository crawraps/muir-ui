import type { Meta, StoryObj } from '@storybook/react-native'
import { Button, createStyles, List, ListItem, Pane } from '@uilim/native-ui'
import { ScrollView, View } from 'react-native'

const LONG_LABEL = 'A label with more words than one line of a phone can hold, so it wraps'
const LONG_DESCRIPTION =
  'A description that goes on for longer than it should. It keeps to three lines, and what does not fit in them is cut off with an ellipsis, so one row never pushes the rest of the list out of view, however much there is to say about it.'

const meta: Meta<typeof ListItem> = {
  title: 'List/ListItem',
  component: ListItem,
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
          <ListItem {...args} />
          <ListItem {...args} description={undefined} />
          <ListItem {...args} />
        </List>
      </ScrollView>
    )
  },
}

export default meta

export const Default: StoryObj<typeof ListItem> = {}

export const LongLabel: StoryObj<typeof ListItem> = { args: { label: LONG_LABEL, postfix: 'Value' } }

export const LongDescription: StoryObj<typeof ListItem> = { args: { description: LONG_DESCRIPTION } }

export const TextSides: StoryObj<typeof ListItem> = { args: { prefix: '01', postfix: '12:30' } }

export const WithIcons: StoryObj<typeof ListItem> = { args: { prefix: <Dot />, postfix: <Dot /> } }

export const Disabled: StoryObj<typeof ListItem> = { args: { disabled: true, prefix: <Dot />, postfix: 'Value' } }

/** A screen reader reaches the button, since the row itself is not pressable. */
export const WithControl: StoryObj<typeof ListItem> = { args: { postfix: <Button>Change</Button> } }

/** The list reaches the edges of the pane, and the button keeps its padding. */
export const InListPane: StoryObj<typeof ListItem> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <Pane scroll variant='list'>
        <View style={styles.pane}>
          <Button>Above the list</Button>
          <List>
            <ListItem {...args} />
            <ListItem {...args} />
          </List>
        </View>
      </Pane>
    )
  },
}

/** On its own a row has the corners of a list of one. */
export const Alone: StoryObj<typeof ListItem> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <ListItem {...args} />
      </View>
    )
  },
}

export const Tokens: StoryObj<typeof ListItem> = { args: { tokens: { containerColor: '#ffdad6', labelColor: '#410002', descriptionColor: '#93000a', paddingBlock: 8 } } }

function Dot() {
  return <View style={useStyles().dot} />
}

const useStyles = createStyles(theme => ({
  story: { padding: theme.spacing.s },
  dot: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.palette.primary },
  pane: { gap: theme.spacing.s },
}))
