import type { ButtonTokens } from '../../components/button'
import type { GroupTokens } from '../../components/group'
import type { FlameTokens, SpinnerTokens } from '../../components/loader'
import type { PaneTokens } from '../../components/pane'
import type { Theme } from './types'

/** The tokens of every component, by the component's name. */
export interface ComponentTokens {
  button: ButtonTokens
  flame: FlameTokens
  group: GroupTokens
  pane: PaneTokens
  spinner: SpinnerTokens
}

/** Tokens that restyle a component everywhere: an object, or a function of the theme. */
export type ComponentOverrides = {
  [K in keyof ComponentTokens]?: Partial<ComponentTokens[K]> | ((theme: Theme) => Partial<ComponentTokens[K]>)
}
