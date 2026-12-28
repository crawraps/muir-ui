import { createTokens } from '../../../theming/lib/create-tokens'

export const useListItemTokens = createTokens('listItem', theme => ({
  containerColor: theme.palette['surface-container'],
  labelColor: theme.palette['on-surface'],
  descriptionColor: theme.palette['on-surface-variant'],
  textColor: theme.palette['on-surface-variant'],
  minHeight: 56,
  paddingInline: theme.spacing.m,
  paddingBlock: theme.spacing.m,
  gap: theme.spacing.s,
  stateLayerColor: theme.palette['on-surface'],
  hoverOpacity: 0.08,
  pressedOpacity: 0.12,
  disabledOpacity: theme.opacity.s,
}))
