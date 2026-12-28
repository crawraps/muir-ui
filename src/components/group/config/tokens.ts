import { createTokens } from '../../../theming/lib/create-tokens'

export const useGroupTokens = createTokens('group', theme => ({
  outerShape: theme.shape.medium,
  innerShape: theme.shape['extra-small'],
  gap: 2,
}))
