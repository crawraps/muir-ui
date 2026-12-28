import type { Meta, StoryObj } from '@storybook/react-native'
import { useTheme } from '@uilim/native-ui'
import { Swatches } from '../swatches'

const meta: Meta = { title: 'Theme/Colours' }

export default meta

export const Palette: StoryObj = {
  render: function Palette() {
    const { palette, shape } = useTheme().theme
    const frame = { borderRadius: shape.small, borderWidth: 1, borderColor: palette['outline-variant'] }

    return <Swatches samples={Object.fromEntries(Object.entries(palette).map(([name, color]) => [name, { ...frame, backgroundColor: color }]))} />
  },
}
