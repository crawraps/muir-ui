import { createTokens } from '../../../theming/lib/create-tokens'

export const useDialogTokens = createTokens('dialog', theme => ({
  containerColor: theme.palette['surface-container-high'],
  shape: theme.shape['extra-large'],
  width: 416,
  padding: theme.spacing.m,
  titleColor: theme.palette['on-surface'],
  dismissColor: theme.palette['on-surface-variant'],
}))
