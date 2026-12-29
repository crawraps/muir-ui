import { useLayoutEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { joinText, withText } from '../../../shared/children'
import { hideFromScreenReaders, type ModalProps } from '../../../shared/overlay'
import { isCompactWindow, typeStyle, useTheme, useWindowClass } from '../../../theming'
import { BottomSheet } from '../../bottom-sheet'
import { Dialog, DialogTitle } from '../../dialog'
import type { DynamicModalProps } from '../model/properties'

/**
 * A `BottomSheet` on a compact window and a `Dialog` on a wider one. It stays open when the window changes from one to
 * the other, but its children mount anew: keep above it what they must not lose, such as text and the `open` of modals inside.
 */
export function DynamicModal({
  open: controlled,
  defaultOpen = false,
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
  const [own, setOwn] = useState(defaultOpen)
  const open = controlled ?? own
  // So it stays as it is when the parent stops controlling it
  if (own !== open) setOwn(open)

  const change: ModalProps['onOpenChange'] = (next, reason) => {
    if (controlled === undefined) setOwn(next)
    onOpenChange?.(next, reason)
  }

  /** Whether the end of the last opening or closing is still to be reported: a sheet or dialog that takes over opens anew. */
  const unfinished = useRef(open)
  const complete = (next: boolean) => {
    if (!unfinished.current) return
    unfinished.current = false
    onOpenChangeComplete?.(next)
  }

  const last = useRef({ open, compact })
  // biome-ignore lint/correctness/useExhaustiveDependencies: `complete` is new with every render
  useLayoutEffect(() => {
    const before = last.current
    last.current = { open, compact }
    if (before.open !== open) unfinished.current = true
    // The one that was closing is gone, and the other starts out closed
    if (before.compact !== compact && !open) complete(false)
  }, [open, compact])

  const shared = { ...props, open, onOpenChange: change, onOpenChangeComplete: complete }
  if (!compact) {
    return (
      <Dialog {...shared} dismissButton={dismissButton} tokens={tokens}>
        {children}
      </Dialog>
    )
  }
  return (
    <BottomSheet {...shared} backPreview={backPreview} scrim={scrim} snapPoints={snapPoints} tokens={sheetTokens}>
      {props.label !== undefined && (
        // The sheet names itself with the label already
        <View {...hideFromScreenReaders(true)} style={{ marginBottom: theme.spacing.s }}>
          <DialogTitle tokens={tokens}>{props.label}</DialogTitle>
        </View>
      )}
      {withText(joinText(children), [typeStyle(theme, 'body', 'large'), { color: theme.palette['on-surface'] }])}
    </BottomSheet>
  )
}
