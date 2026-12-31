import type { Meta, StoryObj } from '@storybook/react-native'
import { BottomSheet, BottomSheetHost, type BottomSheetProps, Button, createStyles, TextField, typeStyle, useTheme } from '@uilim/native-ui'
import { type ReactNode, useState } from 'react'
import { ScrollView, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ColourfulPage } from '../colourful-page'

const LINES = Array.from({ length: 40 }, (_, index) => `Line ${index + 1}`)

const meta: Meta<typeof BottomSheet> = {
  title: 'Overlays/BottomSheet',
  component: BottomSheet,
  args: { label: 'Sheet', allowDismissing: true, backPreview: true },
  argTypes: {
    snapPoints: { control: 'object' },
    allowDismissing: { control: 'boolean' },
    backPreview: { control: 'boolean' },
    scrim: { control: 'boolean' },
    tokens: { control: 'object' },
    onOpenChange: { action: 'openChange' },
    onOpenChangeComplete: { action: 'openChangeComplete' },
  },
  render: args => (
    <Page>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Lines count={4} />
      </BottomSheet>
    </Page>
  ),
}

export default meta

export const OverThePage: StoryObj<typeof BottomSheet> = {}

export const PushingItsHost: StoryObj<typeof BottomSheet> = {
  render: args => (
    <HostedPage>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Lines count={4} />
      </BottomSheet>
    </HostedPage>
  ),
}

export const SnapPoints: StoryObj<typeof BottomSheet> = {
  args: { snapPoints: [40, 100] },
  render: args => (
    <HostedPage>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Lines />
      </BottomSheet>
    </HostedPage>
  ),
}

export const Stacked: StoryObj<typeof BottomSheet> = {
  render: args => (
    <HostedPage>
      <BottomSheet {...args} trigger={<Button>Open the first</Button>}>
        <Lines count={4} />
        <BottomSheet {...args} label='Second sheet' trigger={<Button>Open the second</Button>}>
          <Lines count={2} />
        </BottomSheet>
      </BottomSheet>
    </HostedPage>
  ),
}

/** Only the newest scrim shows. */
export const StackedOverThePage: StoryObj<typeof BottomSheet> = {
  render: args => (
    <Page>
      <BottomSheet {...args} trigger={<Button>Open the first</Button>}>
        <Lines count={6} />
        <BottomSheet {...args} label='Second sheet' trigger={<Button>Open the second</Button>}>
          <Field />
          <Lines count={2} />
        </BottomSheet>
      </BottomSheet>
    </Page>
  ),
}

/** Only a pull down at its top drags the sheet. The row on top scrolls sideways. */
export const LongList: StoryObj<typeof BottomSheet> = {
  render: function Render(args) {
    const styles = useStyles()

    return (
      <Page>
        <BottomSheet {...args} trigger={<Button>Open</Button>}>
          <ScrollView contentContainerStyle={styles.row} horizontal>
            {LINES.slice(0, 12).map(line => (
              <Button key={line} variant='tonal'>
                {line}
              </Button>
            ))}
          </ScrollView>
          <Lines />
        </BottomSheet>
      </Page>
    )
  },
}

/** React Native's own input. The other stories use a `TextField`. */
export const TextInputOverThePage: StoryObj<typeof BottomSheet> = {
  render: args => (
    <Page>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Input />
        <Lines count={2} />
      </BottomSheet>
    </Page>
  ),
}

export const TextFieldInAHost: StoryObj<typeof BottomSheet> = {
  render: args => (
    <HostedPage>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Field />
        <Lines count={2} />
      </BottomSheet>
    </HostedPage>
  ),
}

/** The first field shows at the lower point. The others need the higher one, and the last also scrolls. */
export const TextFieldsAtALowPoint: StoryObj<typeof BottomSheet> = {
  args: { snapPoints: [40, 100] },
  render: args => (
    <Page>
      <BottomSheet {...args} trigger={<Button>Open</Button>}>
        <Field />
        <Lines count={8} />
        <Field />
        <Lines count={16} />
        <Field />
      </BottomSheet>
    </Page>
  ),
}

export const NotDismissible: StoryObj<typeof BottomSheet> = {
  args: { allowDismissing: false },
  render: args => <Controlled {...args} closes />,
}

/** Rises again when it is dragged down. */
export const RefusingToClose: StoryObj<typeof BottomSheet> = {
  render: args => <Controlled {...args} />,
}

export const Tokens: StoryObj<typeof BottomSheet> = { args: { tokens: { shape: 4, padding: 40, thumbWidth: 64 } } }

/** It blurs what is behind it with high effects, on iOS and from Android 12 on. */
export const Scrim: StoryObj<typeof BottomSheet> = {
  args: { tokens: { scrimColor: '#000000', scrimOpacity: 0.12, scrimBlur: 16, scrimGrainOpacity: 0.07 } },
  render: args => (
    <ColourfulPage>
      <BottomSheet {...args} trigger={<Button variant='filled'>Open</Button>}>
        <Lines count={4} />
      </BottomSheet>
    </ColourfulPage>
  ),
}

/** Closes with its own button, and otherwise only if it `closes`. */
function Controlled({ closes = false, onOpenChange, ...props }: BottomSheetProps & { closes?: boolean }) {
  const [open, setOpen] = useState(false)

  return (
    <Page>
      <BottomSheet
        {...props}
        onOpenChange={(next, reason) => {
          onOpenChange?.(next, reason)
          if (next || closes) setOpen(next)
        }}
        open={open}
        trigger={<Button>Open</Button>}
      >
        <Lines count={4} />
        <Button onPress={() => setOpen(false)}>Close</Button>
      </BottomSheet>
    </Page>
  )
}

function Page({ children }: { children: ReactNode }) {
  const styles = useStyles()

  return (
    <View style={styles.page}>
      <Lines count={6} />
      {children}
    </View>
  )
}

/** Reaches the bottom of the screen, as the sheets in it follow the keyboard from there. */
function HostedPage({ children }: { children: ReactNode }) {
  const styles = useStyles()
  const { theme } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const margin = theme.spacing.s

  return (
    <BottomSheetHost contentStyle={styles.hosted} insets={{ top: margin, bottom: bottom + margin, start: margin, end: margin }} style={{ marginBottom: -bottom }}>
      <Lines count={6} />
      {children}
    </BottomSheetHost>
  )
}

function Lines({ count }: { count?: number }) {
  const styles = useStyles()

  return LINES.slice(0, count).map(line => (
    <Text key={line} style={styles.line}>
      {line}
    </Text>
  ))
}

function Input() {
  const styles = useStyles()

  return <TextInput accessibilityLabel='Name' style={styles.input} />
}

function Field() {
  const styles = useStyles()

  return <TextField label='Name' placeholder='Ada Lovelace' style={styles.field} />
}

const useStyles = createStyles(theme => ({
  page: { flex: 1, gap: theme.spacing.s, padding: theme.spacing.s },
  hosted: { gap: theme.spacing.s, padding: theme.spacing.s, borderRadius: theme.shape.large, backgroundColor: theme.palette['surface-container-low'] },
  row: { gap: theme.spacing.xs, paddingBottom: theme.spacing.s },
  line: { ...typeStyle(theme, 'body', 'large'), color: theme.palette['on-surface'] },
  field: { marginBottom: theme.spacing.s },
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
