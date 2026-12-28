import type { GroupTokens } from '../../components/group'
import type { PaneTokens } from '../../components/pane'
import type { Theme } from './types'

/** The tokens of every component, by the component's name. */
export interface ComponentTokens {
  group: GroupTokens
  pane: PaneTokens
}

/** Tokens that restyle a component everywhere: an object, or a function of the theme. */
export type ComponentOverrides = {
  [K in keyof ComponentTokens]?: Partial<ComponentTokens[K]> | ((theme: Theme) => Partial<ComponentTokens[K]>)
}
