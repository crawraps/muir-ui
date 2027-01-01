import { alpha } from '../../../shared/color'
import { createTokens } from '../../../theming/lib/create-tokens'

/** `blurs` is whether toasts blur here. */
export const useToastTokens = createTokens('toast', (theme, blurs?: boolean) => ({
  containerColor: alpha(theme.palette.background, blurs ? theme.opacity.s : theme.opacity.xl),
  containerBlur: theme.blur.m,
  containerGrainOpacity: 0.15,
  titleColor: theme.palette['on-surface'],
  descriptionColor: theme.palette['on-surface-variant'],
  dismissColor: theme.palette['on-surface-variant'],
  actionColor: theme.palette.primary,
  shape: theme.shape.medium,
  padding: theme.spacing.s,
}))
