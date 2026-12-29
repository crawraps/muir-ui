import type { Meta, StoryObj } from '@storybook/react-native'
import { Button, ConfirmDialog, createStyles, DialogClose, DynamicModal, typeStyle } from '@uilim/native-ui'
import { type ReactNode, useState } from 'react'
import { TextInput, View } from 'react-native'

const TEXT = 'A sheet on a compact window, a dialog on a wider one. Turn the device while it is open.'

const meta: Meta<typeof DynamicModal> = {
  title: 'Overlays/DynamicModal',
  component: DynamicModal,
  args: { label: 'Modal', allowDismissing: true },
  argTypes: {
    snapPoints: { control: 'object' },
    allowDismissing: { control: 'boolean' },
    backPreview: { control: 'boolean' },
    scrim: { control: 'boolean' },
    tokens: { control: 'object' },
    sheetTokens: { control: 'object' },
    onOpenChange: { action: 'openChange' },
    onOpenChangeComplete: { action: 'openChangeComplete' },
  },
  render: args => (
    <Page>
      <DynamicModal {...args} trigger={<Button>Open</Button>}>
        {TEXT}
      </DynamicModal>
    </Page>
  ),
}

export default meta

export const Default: StoryObj<typeof DynamicModal> = {}

/** The text is kept above the modal, so it is still there after a turn. */
export const TextInputs: StoryObj<typeof DynamicModal> = {
  render: function Render(args) {
    const styles = useStyles()
    const [text, setText] = useState('')

    return (
      <Page>
        <DynamicModal {...args} trigger={<Button>Open</Button>}>
          <TextInput accessibilityLabel='Name' onChangeText={setText} style={styles.input} value={text} />
          <DialogClose>
            <Button variant='filled'>Save</Button>
          </DialogClose>
        </DynamicModal>
      </Page>
    )
  },
}

/** Turn the device with both open: the question stays on top. */
export const WithAConfirmDialog: StoryObj<typeof DynamicModal> = {
  render: function Render(args) {
    const [asking, setAsking] = useState(false)

    return (
      <Page>
        <DynamicModal {...args} trigger={<Button>Open</Button>}>
          {TEXT}
          <ConfirmDialog
            cancelLabel='Keep'
            confirmLabel='Delete'
            label='Delete the draft?'
            onConfirm={() => undefined}
            onOpenChange={setAsking}
            open={asking}
            trigger={<Button>Delete</Button>}
          />
        </DynamicModal>
      </Page>
    )
  },
}

export const Tokens: StoryObj<typeof DynamicModal> = { args: { tokens: { shape: 4, width: 320 }, sheetTokens: { shape: 4, padding: 40 } } }

function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return <View style={styles.page}>{children}</View>
}

const useStyles = createStyles(theme => ({
  page: { flex: 1, padding: theme.spacing.s },
  input: {
    ...typeStyle(theme, 'body', 'large'),
    minHeight: 48,
    marginBottom: theme.spacing.s,
    paddingHorizontal: theme.spacing.s,
    borderRadius: theme.shape.small,
    color: theme.palette['on-surface'],
    backgroundColor: theme.palette['surface-container-highest'],
  },
}))
