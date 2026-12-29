import type { Meta, StoryObj } from '@storybook/react-native'
import { BottomSheet, Button, ConfirmDialog, createStyles } from '@uilim/native-ui'
import type { ReactNode } from 'react'
import { View } from 'react-native'

const TEXT = 'The draft will be deleted from all of your devices. This cannot be undone.'

const meta: Meta<typeof ConfirmDialog> = {
  title: 'Overlays/ConfirmDialog',
  component: ConfirmDialog,
  args: { label: 'Delete the draft?', description: TEXT, confirmLabel: 'Delete', cancelLabel: 'Keep', allowDismissing: true },
  argTypes: {
    description: { control: 'text' },
    confirmLabel: { control: 'text' },
    cancelLabel: { control: 'text' },
    allowDismissing: { control: 'boolean' },
    tokens: { control: 'object' },
    onConfirm: { action: 'confirm' },
    onCancel: { action: 'cancel' },
    onOpenChange: { action: 'openChange' },
    onOpenChangeComplete: { action: 'openChangeComplete' },
  },
  render: args => (
    <Page>
      <ConfirmDialog {...args} trigger={<Button>Open</Button>} />
    </Page>
  ),
}

export default meta

export const Default: StoryObj<typeof ConfirmDialog> = {}

export const OpenedFromASheet: StoryObj<typeof ConfirmDialog> = {
  render: args => (
    <Page>
      <BottomSheet label='Draft' trigger={<Button>Open the sheet</Button>}>
        <ConfirmDialog {...args} trigger={<Button>Delete</Button>} />
      </BottomSheet>
    </Page>
  ),
}

/** The description scrolls, and the buttons stay in place. */
export const VeryLongText: StoryObj<typeof ConfirmDialog> = {
  args: { label: `Delete the draft? ${TEXT} ${TEXT}`, description: Array(30).fill(TEXT).join(' '), confirmLabel: 'Delete from all devices', cancelLabel: 'Keep on all devices' },
}

/** Stays open: every press on a button runs its handler again. */
export const RefusingToClose: StoryObj<typeof ConfirmDialog> = {
  args: { open: true },
  render: args => (
    <Page>
      <ConfirmDialog {...args} />
    </Page>
  ),
}

export const Tokens: StoryObj<typeof ConfirmDialog> = { args: { tokens: { shape: 4, padding: 40, width: 320 } } }

function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return <View style={styles.page}>{children}</View>
}

const useStyles = createStyles(theme => ({
  page: { flex: 1, padding: theme.spacing.s },
}))
