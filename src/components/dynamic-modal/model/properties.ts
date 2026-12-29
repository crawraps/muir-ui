import type { BottomSheetProps, BottomSheetTokens } from '../../bottom-sheet'
import type { DialogProps } from '../../dialog'

export interface DynamicModalProps extends DialogProps, Pick<BottomSheetProps, 'snapPoints' | 'backPreview' | 'scrim'> {
  /** Restyles the sheet of this modal only. `tokens` restyles the dialog, and the title in both. */
  sheetTokens?: Partial<BottomSheetTokens>
}
