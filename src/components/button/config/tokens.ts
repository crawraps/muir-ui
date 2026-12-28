import type { Theme } from '../../../theming'
import { createTokens } from '../../../theming/lib/create-tokens'
import type { ButtonTokens, ButtonVariant } from '../model/properties'

function variantColors({ palette }: Theme, variant: ButtonVariant): Pick<ButtonTokens, 'containerColor' | 'labelColor' | 'outlineColor'> {
  switch (variant) {
    case 'filled':
      return { containerColor: palette.primary, labelColor: palette['on-primary'], outlineColor: 'transparent' }
    case 'tonal':
      return { containerColor: palette['secondary-container'], labelColor: palette['on-secondary-container'], outlineColor: 'transparent' }
    case 'outlined':
      return { containerColor: 'transparent', labelColor: palette['on-surface'], outlineColor: palette.outline }
    case 'text':
      return { containerColor: 'transparent', labelColor: palette['on-surface'], outlineColor: 'transparent' }
  }
}

export const useButtonTokens = createTokens(
  'button',
  (theme, variant: ButtonVariant) => ({
    ...variantColors(theme, variant),
    outlineWidth: 1,
    shape: theme.shape.medium,
    paddingInline: variant === 'text' ? theme.spacing.xs : theme.spacing.s,
    minHeight: 44,
    hoverOpacity: 0.08,
    pressedOpacity: 0.12,
    disabledOpacity: theme.opacity.s,
  }),
  ({ labelColor }) => ({ stateLayerColor: labelColor }),
)
