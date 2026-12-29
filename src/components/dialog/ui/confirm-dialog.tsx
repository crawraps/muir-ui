import { type ReactNode, useRef } from 'react'
import { StyleSheet, View } from 'react-native'
import { joinText, withText } from '../../../shared/children'
import { type ModalProps, useCloseModal } from '../../../shared/overlay'
import { typeStyle, useTheme } from '../../../theming'
import { Button } from '../../button'
import type { ConfirmDialogProps } from '../model/properties'
import { DialogClose } from './dialog-close'
import { DialogFrame } from './dialog-frame'

/** Asks before an action, with a button to confirm it and one to cancel. Every other way of closing it cancels too. */
export function ConfirmDialog({ description, confirmLabel, cancelLabel, onConfirm, onCancel, onOpenChange, ...props }: ConfirmDialogProps) {
  const { theme } = useTheme()
  const confirming = useRef(false)

  const change: ModalProps['onOpenChange'] = (open, reason) => {
    onOpenChange?.(open, reason)
    if (open) return
    if (confirming.current) onConfirm()
    else onCancel?.()
  }

  return (
    <DialogFrame
      {...props}
      announced
      footer={
        <View style={[styles.actions, { gap: theme.spacing.xs }]}>
          <DialogClose>
            <Button style={styles.action}>{cancelLabel}</Button>
          </DialogClose>
          <ConfirmButton
            confirm={close => {
              // Closing runs `change` at once, or not at all when the dialog already closes
              confirming.current = true
              try {
                close()
              } finally {
                confirming.current = false
              }
            }}
          >
            {confirmLabel}
          </ConfirmButton>
        </View>
      }
      onOpenChange={change}
    >
      {withText(joinText(description), [typeStyle(theme, 'body', 'large'), { color: theme.palette['on-surface-variant'] }])}
    </DialogFrame>
  )
}

function ConfirmButton({ confirm, children }: { confirm(close: () => void): void; children: ReactNode }) {
  const close = useCloseModal()
  return (
    <Button onPress={() => confirm(close)} style={styles.action} variant='filled'>
      {children}
    </Button>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row' },
  action: { flex: 1 },
})
