import type { Meta, StoryObj } from '@storybook/react-native'
import { BottomSheet, Button, createStyles, Group, TextField, typeStyle } from '@uilim/native-ui'
import { type ReactNode, useRef, useState } from 'react'
import { ScrollView, Text, type TextInputInstance, View } from 'react-native'

const LONG = 'A long text that takes more than one line on most phones, and with a large system font on all of them'

const meta: Meta<typeof TextField> = {
  title: 'Input/TextField',
  component: TextField,
  args: { label: 'Name', placeholder: 'Ada Lovelace', required: false, disabled: false, readOnly: false, multiline: false },
  argTypes: {
    label: { control: 'text' },
    placeholder: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    required: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    multiline: { control: 'boolean' },
    rows: { control: 'number' },
    tokens: { control: 'object' },
    onValueChange: { action: 'valueChange' },
  },
  render: args => (
    <Page>
      <TextField {...args} />
    </Page>
  ),
}

export default meta

export const WithLabel: StoryObj<typeof TextField> = {}

export const WithoutLabel: StoryObj<typeof TextField> = { args: { label: undefined, accessibilityLabel: 'Name' } }

/** Starts with its label up, without moving there. */
export const Filled: StoryObj<typeof TextField> = { args: { defaultValue: 'Ada', required: true } }

/** Stays on one line, both on the input and above it. */
export const LongLabel: StoryObj<typeof TextField> = { args: { label: LONG, required: true } }

/** The second button changes the text of an error that is already there. */
export const WithError: StoryObj<typeof TextField> = {
  args: { error: 'Too short', required: true },
  render: function Render({ error: initial, ...args }) {
    const [error, setError] = useState(initial)

    return (
      <Page>
        <TextField {...args} error={error} />
        <Button onPress={() => setError(error ? null : 'Too short')}>{error ? 'Remove the error' : 'Show an error'}</Button>
        <Button onPress={() => setError(error === LONG ? 'Too short' : LONG)}>Change the error</Button>
      </Page>
    )
  },
}

export const WithDescription: StoryObj<typeof TextField> = {
  args: { description: 'As it is written in your passport' },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <Page>
        <TextField {...args} />
        <TextField {...args} description={<Text style={styles.note}>A node of its own</Text>} />
      </Page>
    )
  },
}

/** The button clears the input through its value, and does not focus it. */
export const WithEnd: StoryObj<typeof TextField> = {
  render: function Render({ onValueChange, ...args }) {
    const [value, setValue] = useState('Ada')
    const change = (next: string) => {
      setValue(next)
      onValueChange?.(next)
    }

    return (
      <Page>
        <TextField
          {...args}
          end={
            <Button disabled={value === ''} onPress={() => change('')} variant='text'>
              Clear
            </Button>
          }
          onValueChange={change}
          value={value}
        />
        <TextField {...args} end='kg' keyboardType='numeric' label='Weight' placeholder='60' />
      </Page>
    )
  },
}

/** Clearing brings the label down at once, unless the field has focus. */
export const ClearedByItsRef: StoryObj<typeof TextField> = {
  render: function Render(args) {
    const input = useRef<TextInputInstance>(null)

    return (
      <Page>
        <TextField {...args} ref={input} />
        <Button onPress={() => input.current?.clear()}>Clear</Button>
      </Page>
    )
  },
}

/** Without `rows`, with them, and in a given height. */
export const Multiline: StoryObj<typeof TextField> = {
  args: { label: 'Notes', placeholder: 'What happened?', multiline: true },
  render: args => (
    <Page>
      <TextField {...args} />
      <TextField {...args} defaultValue={`${LONG}. ${LONG}. ${LONG}.`} rows={4} />
      <TextField {...args} style={{ height: 240 }} />
    </Page>
  ),
}

export const Disabled: StoryObj<typeof TextField> = {
  args: { disabled: true },
  render: args => (
    <Page>
      <TextField {...args} />
      <TextField
        {...args}
        defaultValue='Ada'
        end={
          <Button disabled variant='text'>
            Clear
          </Button>
        }
      />
    </Page>
  ),
}

export const InAGroup: StoryObj<typeof TextField> = {
  render: args => (
    <Page>
      <Group>
        <TextField {...args} error='Too short' label='First name' />
        <TextField {...args} label='Last name' placeholder='Lovelace' />
      </Group>
      <Group orientation='vertical'>
        <TextField {...args} label='First name' />
        <TextField {...args} label='Last name' placeholder='Lovelace' />
      </Group>
    </Page>
  ),
}

/** Drag inside the notes: down scrolls them back, and pulls the sheet once they are at their top. The second sheet scrolls too. */
export const InABottomSheet: StoryObj<typeof TextField> = {
  render: args => (
    <Page>
      <BottomSheet label='Sheet' trigger={<Button>Open</Button>}>
        <TextField {...args} description='Press here to focus the field' />
        <TextField {...args} defaultValue={`${LONG}. ${LONG}. ${LONG}. ${LONG}.`} label='Notes' multiline rows={3} />
      </BottomSheet>
      <BottomSheet label='Tall sheet' trigger={<Button>Open the tall one</Button>}>
        <TextField {...args} defaultValue={`${LONG}. ${LONG}. ${LONG}. ${LONG}.`} label='Notes' multiline rows={3} />
        <View style={{ height: 1200 }} />
      </BottomSheet>
    </Page>
  ),
}

export const RightToLeft: StoryObj<typeof TextField> = {
  args: { label: 'שם', placeholder: 'עדה', required: true },
  render: args => (
    <Page>
      <View style={{ direction: 'rtl' }}>
        <TextField {...args} end='₪' error='קצר מדי' />
      </View>
    </Page>
  ),
}

export const Tokens: StoryObj<typeof TextField> = {
  args: { defaultValue: 'Ada', tokens: { shape: 4, minHeight: 64, inputColor: '#ffe8d6', textColor: '#5c2e00', activeLabelColor: '#c1121f' } },
}

/** Takes presses on its inputs while the keyboard is up. */
function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps='handled'>
      {children}
    </ScrollView>
  )
}

const useStyles = createStyles(theme => ({
  page: { gap: theme.spacing.s, padding: theme.spacing.s },
  note: { ...typeStyle(theme, 'body', 'small'), color: theme.palette.primary },
}))
