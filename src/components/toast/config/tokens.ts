import { alpha } from '../../../shared/color'
import { createTokens } from '../../../theming/lib/create-tokens'

export const useToastTokens = createTokens('toast', theme => ({
  containerColor: alpha(theme.palette.background, theme.opacity.xl),
  titleColor: theme.palette['on-surface'],
  descriptionColor: theme.palette['on-surface-variant'],
  dismissColor: theme.palette['on-surface-variant'],
  actionColor: theme.palette.primary,
  shape: theme.shape.medium,
  padding: theme.spacing.s,
}))
