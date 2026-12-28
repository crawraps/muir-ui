import { createTokens } from '../../../theming/lib/create-tokens'

export const useSpinnerTokens = createTokens(
  'spinner',
  theme => ({
    activeColor: theme.palette.primary,
    color: theme.palette.background,
    size: 24,
  }),
  ({ size }) => ({ gap: size / 8, shape: size / 16 }),
)

export const useFlameTokens = createTokens('flame', () => ({ size: 24 }))
