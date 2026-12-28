import type { Preview } from '@storybook/react-native'
import { ShowcaseFrame } from '../src/showcase-frame'

const preview: Preview = {
  decorators: [
    Story => (
      <ShowcaseFrame>
        <Story />
      </ShowcaseFrame>
    ),
  ],
  parameters: {
    // The frame keeps clear of the system bars itself, so overlays can reach the edges
    noSafeArea: true,
  },
}

export default preview
