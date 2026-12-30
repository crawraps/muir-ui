import type { BottomSheetProps, BottomSheetTokens } from '../../bottom-sheet'
import type { DialogProps } from '../../dialog'

export interface DynamicModalProps extends DialogProps, Pick<BottomSheetProps, 'snapPoints' | 'backPreview' | 'scrim'> {
  /** Restyles the sheet of this modal only. `tokens` restyles the dialog, and the title in both. */
  sheetTokens?: Partial<BottomSheetTokens>
  /**
   * For layout, such as margin and width. It reaches the dialog and the sheet, whose height is its own: there a `marginTop`
   * pushes the sheet down, and a `maxHeight` below its height leaves a gap under it.
   */
  style?: DialogProps['style']
}
