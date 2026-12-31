import { createTokens } from '../../../theming/lib/create-tokens'

/** `blurs` is whether scrims blur here. */
export const useBottomSheetTokens = createTokens('bottomSheet', (theme, blurs?: boolean) => ({
  containerColor: theme.palette['surface-container'],
  shape: theme.shape.large,
  padding: theme.spacing.m,
  gap: theme.spacing.m,
  thumbColor: theme.palette['on-surface-variant'],
  thumbWidth: 32,
  thumbHeight: 4,
  scrimColor: theme.palette.scrim,
  scrimOpacity: blurs ? 0.12 : theme.opacity.s,
  scrimBlur: theme.blur.m,
  scrimGrainOpacity: 0.07,
}))
