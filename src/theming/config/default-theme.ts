import type { Theme } from '../model/types'

/** The built-in dark theme, used for every token an app's theme leaves out. */
export const defaultTheme: Theme = {
  palette: {
    primary: '#ffdf5f',
    'on-primary': '#322800',
    'primary-container': '#4f4106',
    'on-primary-container': '#efe5c0',
    'primary-fixed': '#fceeb9',
    'primary-fixed-dim': '#e0c971',
    'on-primary-fixed': '#1c1600',
    'on-primary-fixed-variant': '#4f4106',
    secondary: '#fb9f44',
    'on-secondary': '#3f2000',
    'secondary-container': '#5e3811',
    'on-secondary-container': '#fedec3',
    'secondary-fixed': '#ffdec2',
    'secondary-fixed-dim': '#d49153',
    'on-secondary-fixed': '#241000',
    'on-secondary-fixed-variant': '#5e3811',
    tertiary: '#d993ae',
    'on-tertiary': '#42182b',
    'tertiary-container': '#563844',
    'on-tertiary-container': '#ffd9e6',
    'tertiary-fixed': '#ffd9e6',
    'tertiary-fixed-dim': '#b88498',
    'on-tertiary-fixed': '#290817',
    'on-tertiary-fixed-variant': '#563844',
    error: '#f72a05',
    'on-error': '#320703',
    'error-container': '#86130d',
    'on-error-container': '#ffdbd5',
    background: '#0d0906',
    'on-background': '#f2dabf',
    surface: '#0d0906',
    'on-surface': '#f2dabf',
    'surface-variant': '#373028',
    'on-surface-variant': '#cdbaa6',
    'surface-dim': '#0d0906',
    'surface-bright': '#3e3a35',
    'surface-container-lowest': '#1b1813',
    'surface-container-low': '#211d19',
    'surface-container': '#16120e',
    'surface-container-high': '#2b2722',
    'surface-container-highest': '#35312c',
    'surface-tint': '#ffdf5f',
    outline: '#887e74',
    'outline-variant': '#453e37',
    shadow: '#000000',
    scrim: '#000000',
    'inverse-surface': '#eedbc6',
    'inverse-on-surface': '#25211d',
    'inverse-primary': '#655401',
  },
  shape: {
    none: 0,
    'extra-small': 4,
    small: 8,
    medium: 12,
    large: 16,
    'extra-large': 28,
    full: 999,
  },
  typeface: {
    fonts: {
      brand: {},
      plain: {},
      monospace: {},
    },
    typeScale: {
      display: {
        large: {
          size: 72,
          lineHeight: 76,
          weight: 300,
        },
        medium: {
          size: 57,
          lineHeight: 62,
          weight: 300,
        },
        small: {
          size: 45,
          lineHeight: 50,
          weight: 300,
        },
      },
      headline: {
        large: {
          size: 36,
          lineHeight: 42,
          weight: 400,
        },
        medium: {
          size: 30,
          lineHeight: 36,
          weight: 400,
        },
        small: {
          size: 24,
          lineHeight: 30,
          weight: 400,
        },
      },
      title: {
        large: {
          size: 20,
          lineHeight: 28,
          weight: 500,
        },
        medium: {
          size: 16,
          lineHeight: 24,
          weight: 600,
        },
        small: {
          size: 14,
          lineHeight: 20,
          weight: 600,
        },
      },
      body: {
        large: {
          size: 16,
          lineHeight: 24,
          weight: 400,
        },
        medium: {
          size: 14,
          lineHeight: 20,
          weight: 400,
        },
        small: {
          size: 12,
          lineHeight: 16,
          weight: 400,
        },
      },
      label: {
        large: {
          size: 13,
          lineHeight: 16,
          weight: 500,
        },
        medium: {
          size: 12,
          lineHeight: 16,
          weight: 500,
        },
        small: {
          size: 11,
          lineHeight: 14,
          weight: 500,
        },
      },
    },
  },
  motion: {
    expressive: {
      fast: {
        effects: {
          duration: 150,
          curve: [0.31, 0.94, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 350,
          curve: [0.42, 1.67, 0.21, 0.9],
          bounce: 0.4,
        },
      },
      default: {
        effects: {
          duration: 200,
          curve: [0.34, 0.8, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 500,
          curve: [0.38, 1.21, 0.22, 1],
          bounce: 0.2,
        },
      },
      slow: {
        effects: {
          duration: 300,
          curve: [0.34, 0.88, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 650,
          curve: [0.39, 1.29, 0.35, 0.98],
          bounce: 0.2,
        },
      },
    },
    standard: {
      fast: {
        effects: {
          duration: 150,
          curve: [0.31, 0.94, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 350,
          curve: [0.27, 1.06, 0.18, 1],
          bounce: 0.1,
        },
      },
      default: {
        effects: {
          duration: 200,
          curve: [0.34, 0.8, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 500,
          curve: [0.27, 1.06, 0.18, 1],
          bounce: 0.1,
        },
      },
      slow: {
        effects: {
          duration: 300,
          curve: [0.34, 0.88, 0.34, 1],
          bounce: 0,
        },
        spatial: {
          duration: 750,
          curve: [0.27, 1.06, 0.18, 1],
          bounce: 0.1,
        },
      },
    },
  },
  spacing: {
    xxs: 4,
    xs: 8,
    s: 16,
    m: 24,
    l: 40,
    xl: 64,
    xxl: 128,
  },
  blur: {
    xs: 3,
    s: 8,
    m: 16,
    l: 24,
    xl: 64,
  },
  opacity: {
    xs: 0.14,
    s: 0.36,
    m: 0.5,
    l: 0.75,
    xl: 0.88,
  },
  glass: {
    xs: {
      blur: 'xs',
      opacity: 'xl',
    },
    s: {
      blur: 's',
      opacity: 'l',
    },
    m: {
      blur: 'm',
      opacity: 'm',
    },
    l: {
      blur: 'l',
      opacity: 's',
    },
    xl: {
      blur: 'xl',
      opacity: 'xs',
    },
  },
  grain: {
    opacity: 0.6,
    frequency: 0.8,
    octaves: 2,
    tileSize: 160,
  },
  layout: {
    breakpoints: {
      compact: 400,
      medium: 600,
      expanded: 840,
      large: 1200,
      extraLarge: 1600,
    },
    margin: {
      compact: 16,
      wide: 24,
    },
    maxPanes: {
      smallCompact: 1,
      compact: 1,
      medium: 1,
      expanded: 2,
      large: 2,
      extraLarge: 3,
    },
    spacer: 24,
    paneFixed: {
      expanded: 360,
      large: 412,
    },
    paneMin: 280,
    rail: {
      collapsed: 96,
      expanded: 220,
    },
    paneShape: 'extra-large',
  },
}
