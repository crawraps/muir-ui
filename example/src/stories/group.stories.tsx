import type { Meta, StoryObj } from '@storybook/react-native'
import { createStyles, Group, typeStyle, useCorners, useGroupShare, useTheme } from '@uilim/native-ui'
import { Text, View, type ViewStyle } from 'react-native'

const meta: Meta<typeof Group> = {
  title: 'Actions/Group',
  component: Group,
  args: { orientation: 'horizontal', uneven: false },
  argTypes: {
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    uneven: { control: 'boolean' },
    tokens: { control: 'object' },
  },
  render: function Render(args) {
    const styles = useStyles()

    return (
      <View style={styles.story}>
        <Group {...args}>
          <Tile label='One' />
          <Tile label='Two, with a label long enough to wrap' style={args.uneven && args.orientation !== 'vertical' && styles.rest} />
          <Tile label='Three' />
        </Group>
      </View>
    )
  },
}

export default meta

export const Horizontal: StoryObj<typeof Group> = {}

export const Uneven: StoryObj<typeof Group> = { args: { uneven: true } }

export const Vertical: StoryObj<typeof Group> = { args: { orientation: 'vertical' } }

export const Tokens: StoryObj<typeof Group> = { args: { tokens: { outerShape: 28, innerShape: 0, gap: 8 } } }

function Tile({ label, style }: { label: string; style?: ViewStyle | false }) {
  const styles = useStyles()
  const corners = useCorners(useTheme().theme.shape.medium)
  const share = useGroupShare()

  return (
    <View style={[styles.tile, corners, share, style]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  )
}

const useStyles = createStyles(theme => ({
  story: { padding: theme.spacing.s },
  tile: { justifyContent: 'center', padding: theme.spacing.s, backgroundColor: theme.palette['primary-container'] },
  rest: { flex: 1 },
  label: { ...typeStyle(theme, 'label', 'large'), color: theme.palette['on-primary-container'] },
}))
