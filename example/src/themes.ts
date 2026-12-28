import type { DeepPartial, Theme } from '@uilim/native-ui'

/** The built-in theme is dark, so the light one replaces the colours this screen reads most. */
export const light: DeepPartial<Theme> = {
  palette: {
    primary: '#6750a4',
    'on-primary': '#ffffff',
    'primary-container': '#eaddff',
    'on-primary-container': '#21005d',
    background: '#fef7ff',
    'on-background': '#1d1b20',
    surface: '#fef7ff',
    'on-surface': '#1d1b20',
    'surface-variant': '#e7e0ec',
    'on-surface-variant': '#49454f',
    'surface-container-lowest': '#ffffff',
    'surface-container-low': '#f7f2fa',
    'surface-container': '#f3edf7',
    'surface-container-high': '#ece6f0',
    'surface-container-highest': '#e6e0e9',
    outline: '#79747e',
    'outline-variant': '#cac4d0',
  },
}
