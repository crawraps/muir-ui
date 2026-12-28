import type { Theme } from './types'

/** The tokens of every component, by the component's name. */
// biome-ignore lint/suspicious/noEmptyInterface: Each component adds its line
export interface ComponentTokens {}

/** Tokens that restyle a component everywhere: an object, or a function of the theme. */
export type ComponentOverrides = {
  [K in keyof ComponentTokens]?: Partial<ComponentTokens[K]> | ((theme: Theme) => Partial<ComponentTokens[K]>)
}
