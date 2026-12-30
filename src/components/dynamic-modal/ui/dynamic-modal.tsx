import { useContext, useLayoutEffect, useRef } from 'react'
import { View } from 'react-native'
import { joinText, withText } from '../../../shared/children'
import { type EntryHolder, HeldEntry } from '../../../shared/modal-stack'
import { hideFromScreenReaders, OverlayPortal, openOnPress } from '../../../shared/overlay'
import { isCompactWindow, typeStyle, useTheme, useWindowClass } from '../../../theming'
import { Sheet, SheetHostContext, useSheetState } from '../../bottom-sheet'
import { DialogSurface, DialogTitle } from '../../dialog'
import type { DynamicModalProps } from '../model/properties'

/**
 * A `BottomSheet` on a compact window and a `Dialog` on a wider one. It stays open when the window changes from one to
 * the other, below the modals that opened after it, but its children mount anew: keep above it what they must not lose,
 * such as text and the `open` of modals inside.
 */
export function DynamicModal({
  trigger,
  open: controlled,
  defaultOpen,
  onOpenChange,
  onOpenChangeComplete,
  dismissButton,
  snapPoints,
  backPreview,
  scrim,
  tokens,
  sheetTokens,
  children,
  ...props
}: DynamicModalProps) {
  const { theme } = useTheme()
  const compact = isCompactWindow(useWindowClass())
  const host = useContext(SheetHostContext)
  const { mounted, asking, ...state } = useSheetState({ open: controlled, defaultOpen, onOpenChange, onOpenChangeComplete })
  const { open, setOpen, finishClosing } = state
  const entry: EntryHolder = useRef(null)

  const last = useRef(compact)
  useLayoutEffect(() => {
    if (last.current === compact) return
    last.current = compact
    // The one that was closing is gone, and the other starts out closed
    if (!open) finishClosing()
  }, [compact, open, finishClosing])

  const shared = { ...props, ...state, entry }
  return (
    <>
      {openOnPress(trigger, () => setOpen(true, 'trigger'))}
      {mounted && (
        // It and the entry stay as the sheet and the dialog take turns, and with them the modal's place among the others
        <OverlayPortal host={host?.modals} layer='modal' open={open} overPage={!compact}>
          <HeldEntry holder={entry} open={open} />
          {compact ? (
            <Sheet {...shared} asking={asking} backPreview={backPreview} scrim={scrim} snapPoints={snapPoints} tokens={sheetTokens}>
              {props.label !== undefined && (
                // The sheet names itself with the label already
                <View {...hideFromScreenReaders(true)} style={{ marginBottom: theme.spacing.s }}>
                  <DialogTitle tokens={tokens}>{props.label}</DialogTitle>
                </View>
              )}
              {withText(joinText(children), [typeStyle(theme, 'body', 'large'), { color: theme.palette['on-surface'] }])}
            </Sheet>
          ) : (
            <DialogSurface {...shared} dismissButton={dismissButton} tokens={tokens}>
              {children}
            </DialogSurface>
          )}
        </OverlayPortal>
      )}
    </>
  )
}
