import type { BottomSheetTokens } from '../../components/bottom-sheet'
import type { ButtonTokens } from '../../components/button'
import type { DialogTokens } from '../../components/dialog'
import type { GroupTokens } from '../../components/group'
import type { ListItemTokens } from '../../components/list'
import type { FlameTokens, SpinnerTokens } from '../../components/loader'
import type { PaneTokens } from '../../components/pane'
import type { TextFieldTokens } from '../../components/text-field'
import type { ToastTokens } from '../../components/toast'
import type { Theme } from './types'

/** The tokens of every component, by the component's name. */
export interface ComponentTokens {
  bottomSheet: BottomSheetTokens
  button: ButtonTokens
  dialog: DialogTokens
  flame: FlameTokens
  group: GroupTokens
  listItem: ListItemTokens
  pane: PaneTokens
  spinner: SpinnerTokens
  textField: TextFieldTokens
  toast: ToastTokens
}

/** Tokens that restyle a component everywhere: an object, or a function of the theme. */
export type ComponentOverrides = {
  [K in keyof ComponentTokens]?: Partial<ComponentTokens[K]> | ((theme: Theme) => Partial<ComponentTokens[K]>)
}
