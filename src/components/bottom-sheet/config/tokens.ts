import { createTokens } from '../../../theming/lib/create-tokens'

export const useBottomSheetTokens = createTokens('bottomSheet', theme => ({
  containerColor: theme.palette['surface-container'],
  shape: theme.shape.large,
  padding: theme.spacing.m,
  gap: theme.spacing.m,
  thumbColor: theme.palette['on-surface-variant'],
  thumbWidth: 32,
  thumbHeight: 4,
}))
