import type { Meta, StoryObj } from '@storybook/react-native'
import { useTheme } from '@uilim/native-ui'
import { Swatches } from '../swatches'

const meta: Meta = { title: 'Theme/Shapes' }

export default meta

export const Corners: StoryObj = {
  render: function Corners() {
    const { palette, shape } = useTheme().theme

    return <Swatches samples={Object.fromEntries(Object.entries(shape).map(([name, radius]) => [name, { borderRadius: radius, backgroundColor: palette['primary-container'] }]))} />
  },
}
