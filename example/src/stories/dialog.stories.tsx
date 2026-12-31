import type { Meta, StoryObj } from '@storybook/react-native'
import { BottomSheet, BottomSheetHost, Button, createStyles, Dialog, DialogClose, TextField, typeStyle } from '@uilim/native-ui'
import { type ReactNode, useState } from 'react'
import { Text, View } from 'react-native'
import { ColourfulPage } from '../colourful-page'

const TEXT = 'The body of a dialog scrolls when it does not fit, and everything around it stays in place.'
const PARAGRAPHS = Array.from({ length: 20 }, (_, index) => `${index + 1}. ${TEXT}`)

const meta: Meta<typeof Dialog> = {
  title: 'Overlays/Dialog',
  component: Dialog,
  args: { label: 'Dialog', allowDismissing: true },
  argTypes: {
    allowDismissing: { control: 'boolean' },
    tokens: { control: 'object' },
    onOpenChange: { action: 'openChange' },
    onOpenChangeComplete: { action: 'openChangeComplete' },
  },
  render: args => (
    <Page>
      <Dialog {...args} trigger={<Button>Open</Button>}>
        {TEXT}
      </Dialog>
    </Page>
  ),
}

export default meta

export const Default: StoryObj<typeof Dialog> = {}

/** With a large system font too, the title, the body and the button all stay in reach. */
export const VeryLongText: StoryObj<typeof Dialog> = {
  args: { label: `A very long title. ${TEXT} ${TEXT} ${TEXT}` },
  render: args => (
    <Page>
      <Dialog {...args} trigger={<Button>Open</Button>}>
        {PARAGRAPHS.map(text => (
          <Line key={text}>{text}</Line>
        ))}
        <DialogClose>
          <Button>Close</Button>
        </DialogClose>
      </Dialog>
    </Page>
  ),
}

/** Stays centred above the keyboard. The last field scrolls into sight. */
export const TextFields: StoryObj<typeof Dialog> = {
  render: args => (
    <Page>
      <Dialog {...args} trigger={<Button>Open</Button>}>
        <TextField label='Name' placeholder='Ada Lovelace' />
        {PARAGRAPHS.slice(0, 6).map(text => (
          <Line key={text}>{text}</Line>
        ))}
        <TextField label='Name' placeholder='Ada Lovelace' />
      </Dialog>
    </Page>
  ),
}

export const NotDismissible: StoryObj<typeof Dialog> = {
  args: { allowDismissing: false },
  render: args => (
    <Page>
      <Dialog {...args} trigger={<Button>Open</Button>}>
        {TEXT}
        <DialogClose>
          <Button>Close</Button>
        </DialogClose>
      </Dialog>
    </Page>
  ),
}

/** Only its own button closes it. */
export const RefusingToClose: StoryObj<typeof Dialog> = {
  render: function Render({ onOpenChange, ...args }) {
    const [open, setOpen] = useState(false)

    return (
      <Page>
        <Dialog
          {...args}
          onOpenChange={(next, reason) => {
            onOpenChange?.(next, reason)
            if (next) setOpen(true)
          }}
          open={open}
          trigger={<Button>Open</Button>}
        >
          {TEXT}
          <Button onPress={() => setOpen(false)}>Close</Button>
        </Dialog>
      </Page>
    )
  },
}

/** The dialog opens over the host, and its sheet over the dialog. */
export const WithASheetInAHost: StoryObj<typeof Dialog> = {
  render: args => (
    <BottomSheetHost>
      <Page>
        <Dialog {...args} trigger={<Button>Open</Button>}>
          {TEXT}
          <BottomSheet label='Sheet' trigger={<Button>Open a sheet</Button>}>
            <Line>{TEXT}</Line>
          </BottomSheet>
        </Dialog>
      </Page>
    </BottomSheetHost>
  ),
}

export const Tokens: StoryObj<typeof Dialog> = { args: { tokens: { shape: 4, padding: 40, width: 280 } } }

/** It blurs what is behind it with high effects, on iOS and from Android 12 on. */
export const Scrim: StoryObj<typeof Dialog> = {
  args: { tokens: { scrimColor: '#000000', scrimOpacity: 0.14, scrimBlur: 16, scrimGrainOpacity: 0.1 } },
  render: args => (
    <ColourfulPage>
      <Dialog {...args} trigger={<Button variant='filled'>Open</Button>}>
        {TEXT}
      </Dialog>
    </ColourfulPage>
  ),
}

/** The sheet blurs as the dialog opens. The page behind both stays as blurred as it was. */
export const OverASheet: StoryObj<typeof Dialog> = {
  render: args => (
    <ColourfulPage>
      <BottomSheet label='Sheet' trigger={<Button variant='filled'>Open a sheet</Button>}>
        <Line>{TEXT}</Line>
        <Dialog {...args} trigger={<Button>Open the dialog</Button>}>
          {TEXT}
        </Dialog>
      </BottomSheet>
    </ColourfulPage>
  ),
}

function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return <View style={styles.page}>{children}</View>
}

function Line({ children }: { children: string }) {
  const styles = useStyles()

  return <Text style={styles.line}>{children}</Text>
}

const useStyles = createStyles(theme => ({
  page: { flex: 1, gap: theme.spacing.s, padding: theme.spacing.s },
  line: { ...typeStyle(theme, 'body', 'large'), color: theme.palette['on-surface'] },
}))
