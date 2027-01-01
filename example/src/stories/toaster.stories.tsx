import type { Meta, StoryObj } from '@storybook/react-native'
import { BottomSheet, Button, createStyles, createToastManager, Dialog, TextField, Toaster, type ToasterProps, type ToastManager, type ToastPreset } from '@uilim/native-ui'
import { type ReactNode, useState } from 'react'
import { ScrollView } from 'react-native'
import { ColourfulRows } from '../colourful-page'

const TEXT = 'A long text is cut, so that three toasts fit on the screen and their buttons stay in reach.'

const PRESETS: Record<string, ToastPreset> = {
  tick: { haptic: 'tick' },
  error: { haptic: 'reject', priority: 'high', timeout: 0 },
  fixed: { allowDismissing: false, timeout: 3000 },
}

const meta: Meta<typeof Toaster> = {
  title: 'Overlays/Toaster',
  component: Toaster,
  args: { placement: 'top', allowDismissing: true, timeout: 5000 },
  argTypes: {
    placement: { control: 'inline-radio', options: ['top', 'bottom'] },
    allowDismissing: { control: 'boolean' },
    timeout: { control: 'number' },
    manager: { control: false },
    presets: { control: 'object' },
  },
  render: args => <Page {...args}>{toasts => <Button onPress={() => toasts.add({ title: 'Saved', description: 'Swipe it away, or wait.' })}>Add a toast</Button>}</Page>,
}

export default meta

export const Top: StoryObj<typeof Toaster> = {}

export const Bottom: StoryObj<typeof Toaster> = { args: { placement: 'bottom' } }

/** A press on it spreads it, and another closes it. The fourth waits until there is room. */
export const Stack: StoryObj<typeof Toaster> = {
  args: { timeout: 0 },
  render: args => (
    <Page {...args}>
      {toasts => (
        <>
          <Button
            onPress={() => {
              toasts.add({ title: 'One' })
              toasts.add({ title: 'Two', description: 'With a description' })
              toasts.add({ title: 'Three', description: TEXT })
              toasts.add({ title: 'Four' })
            }}
          >
            Add four
          </Button>
          <Button onPress={() => toasts.close()}>Close all</Button>
        </>
      )}
    </Page>
  ),
}

export const Action: StoryObj<typeof Toaster> = {
  render: args => (
    <Page {...args}>
      {toasts => <Button onPress={() => toasts.add({ title: 'Deleted', action: { label: 'Undo', onPress: () => toasts.add({ title: 'Restored' }) } })}>Delete</Button>}
    </Page>
  ),
}

/** Each has its haptic, its time and its way of closing. */
export const Presets: StoryObj<typeof Toaster> = {
  args: { presets: PRESETS },
  render: args => (
    <Page {...args}>
      {toasts => (
        <>
          <Button onPress={() => toasts.add({ type: 'tick', title: 'Saved' })}>With a haptic</Button>
          <Button onPress={() => toasts.add({ type: 'error', title: 'Failed', description: 'It stays until it is closed.' })}>An error</Button>
          <Button onPress={() => toasts.add({ type: 'fixed', title: 'Wait', description: 'It leaves by itself after 3 seconds.' })}>No dismissing</Button>
        </>
      )}
    </Page>
  ),
}

/** The toast stays above the sheet and the dialog, and a touch beside it reaches them. */
export const OverASheet: StoryObj<typeof Toaster> = {
  render: args => (
    <Page {...args}>
      {toasts => {
        const add = <Button onPress={() => toasts.add({ title: 'Saved', description: 'Above everything' })}>Add a toast</Button>
        return (
          <>
            <BottomSheet label='Sheet' trigger={<Button>Open a sheet</Button>}>
              {add}
            </BottomSheet>
            <Dialog label='Dialog' trigger={<Button>Open a dialog</Button>}>
              {add}
            </Dialog>
          </>
        )
      }}
    </Page>
  ),
}

/** Try it with a large system font too. */
export const LongText: StoryObj<typeof Toaster> = {
  args: { timeout: 0 },
  render: args => (
    <Page {...args}>
      {toasts => (
        <Button onPress={() => toasts.add({ title: `A long title. ${TEXT}`, description: Array(12).fill(TEXT).join(' '), action: { label: 'Undo', onPress: () => undefined } })}>
          Add a toast
        </Button>
      )}
    </Page>
  ),
}

export const Staying: StoryObj<typeof Toaster> = { args: { timeout: 0 } }

/** The same toast from pending to done. Its time starts with the last update. */
export const Update: StoryObj<typeof Toaster> = {
  args: { presets: { pending: { timeout: 0, allowDismissing: false }, done: { haptic: 'tick' } } },
  render: args => (
    <Page {...args}>
      {toasts => (
        <Button
          onPress={() => {
            const id = toasts.add({ type: 'pending', title: 'Saving' })
            setTimeout(() => toasts.update(id, { type: 'done', title: 'Saved', description: 'This took two seconds.' }), 2000)
          }}
        >
          Save
        </Button>
      )}
    </Page>
  ),
}

/** The toast rises with the keyboard. */
export const AboveTheKeyboard: StoryObj<typeof Toaster> = {
  args: { placement: 'bottom', timeout: 0 },
  render: args => (
    <Page {...args}>
      {toasts => (
        <>
          <TextField label='Name' placeholder='Ada Lovelace' />
          <Button onPress={() => toasts.add({ title: 'Saved' })}>Add a toast</Button>
        </>
      )}
    </Page>
  ),
}

export const Tokens: StoryObj<typeof Toaster> = {
  args: { presets: { square: { tokens: { shape: 0, padding: 24, containerColor: '#1b5e20', titleColor: '#ffffff', dismissColor: '#ffffff', actionColor: '#a5d6a7' } } } },
  render: args => (
    <Page {...args}>
      {toasts => <Button onPress={() => toasts.add({ type: 'square', title: 'Saved', action: { label: 'Undo', onPress: () => undefined } })}>Add a toast</Button>}
    </Page>
  ),
}

/** Scroll the page behind them. They blur it with high effects, on iOS and from Android 12 on. */
export const Frosted: StoryObj<typeof Toaster> = {
  args: { timeout: 0 },
  render: args => (
    <FrostedPage {...args}>
      {toasts => (
        <>
          <Button
            onPress={() => {
              toasts.add({ title: 'One' })
              toasts.add({ title: 'Two', description: 'With a description' })
              toasts.add({ title: 'Three', description: TEXT })
            }}
            variant='filled'
          >
            Add three
          </Button>
          <Button onPress={() => toasts.close()} variant='filled'>
            Close all
          </Button>
        </>
      )}
    </FrostedPage>
  ),
}

/** The sliders change a toast that is open. The solid one has neither blur nor noise. */
export const FrostedTokens: StoryObj<(props: ToasterProps & { containerBlur: number; containerGrainOpacity: number }) => ReactNode> = {
  args: { timeout: 0, containerBlur: 16, containerGrainOpacity: 0.15 },
  argTypes: {
    containerBlur: { control: { type: 'range', min: 0, max: 48, step: 1 } },
    containerGrainOpacity: { control: { type: 'range', min: 0, max: 1, step: 0.05 } },
    presets: { control: false },
  },
  render: ({ containerBlur, containerGrainOpacity, ...args }) => (
    <FrostedPage
      {...args}
      presets={{
        frosted: { tokens: { containerBlur, containerGrainOpacity } },
        solid: { tokens: { containerColor: '#1b5e20', containerBlur: 0, containerGrainOpacity: 0, titleColor: '#ffffff', dismissColor: '#ffffff' } },
      }}
    >
      {toasts => (
        <>
          <Button onPress={() => toasts.add({ type: 'frosted', title: 'Frosted' })} variant='filled'>
            Add a frosted one
          </Button>
          <Button onPress={() => toasts.add({ type: 'solid', title: 'Solid' })} variant='filled'>
            Add a solid one
          </Button>
        </>
      )}
    </FrostedPage>
  ),
}

function Page({ children, ...args }: Omit<ToasterProps, 'children'> & { children(toasts: ToastManager): ReactNode }) {
  const styles = useStyles()
  const [manager] = useState(createToastManager)

  return (
    <Toaster {...args} manager={manager}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps='handled'>
        {children(manager)}
      </ScrollView>
    </Toaster>
  )
}

/** Rows above and below the buttons, which keeps them clear of the toasts. */
function FrostedPage({ children, ...args }: Omit<ToasterProps, 'children'> & { children(toasts: ToastManager): ReactNode }) {
  const [manager] = useState(createToastManager)

  return (
    <Toaster {...args} manager={manager}>
      <ScrollView>
        <ColourfulRows />
        {children(manager)}
        <ColourfulRows />
        <ColourfulRows />
      </ScrollView>
    </Toaster>
  )
}

const useStyles = createStyles(theme => ({
  // In the middle, clear of the toasts at both edges
  page: { flexGrow: 1, justifyContent: 'center', gap: theme.spacing.s, padding: theme.spacing.s },
}))
