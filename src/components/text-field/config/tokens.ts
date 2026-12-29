import { createTokens } from '../../../theming/lib/create-tokens'

export const useTextFieldTokens = createTokens('textField', theme => ({
  containerColor: theme.palette['surface-container-lowest'],
  inputColor: theme.palette['surface-container-low'],
  textColor: theme.palette['on-surface'],
  labelColor: theme.palette['on-surface-variant'],
  activeLabelColor: theme.palette['on-surface'],
  errorContainerColor: theme.palette['error-container'],
  errorColor: theme.palette['on-error-container'],
  shape: theme.shape.small,
  minHeight: 44,
}))
