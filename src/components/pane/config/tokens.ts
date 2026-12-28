import { createTokens } from '../../../theming/lib/create-tokens'

export const usePaneTokens = createTokens('pane', theme => ({
  containerColor: theme.palette['surface-container'],
  shape: theme.shape.large,
  padding: theme.spacing.m,
}))
