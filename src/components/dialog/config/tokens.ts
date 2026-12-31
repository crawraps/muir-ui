import { createTokens } from '../../../theming/lib/create-tokens'

/** `blurs` is whether scrims blur here. */
export const useDialogTokens = createTokens('dialog', (theme, blurs?: boolean) => ({
  containerColor: theme.palette['surface-container-high'],
  shape: theme.shape['extra-large'],
  width: 416,
  padding: theme.spacing.m,
  titleColor: theme.palette['on-surface'],
  dismissColor: theme.palette['on-surface-variant'],
  scrimColor: theme.palette.scrim,
  scrimOpacity: blurs ? theme.opacity.xs : theme.opacity.s,
  scrimBlur: theme.blur.m,
  scrimGrainOpacity: 0.1,
}))
