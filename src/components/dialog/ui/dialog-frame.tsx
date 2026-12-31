import type { ReactNode } from 'react'
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { joinText, withText } from '../../../shared/children'
import { alpha } from '../../../shared/color'
import { CornersReset } from '../../../shared/corners'
import { CloseIcon } from '../../../shared/icons'
import { type EntryHolder, ModalEntry } from '../../../shared/modal-stack'
import { ModalScope, OverlayPortal, openOnPress, Scrim, useModalSlot, useModalState, useOverlay, useScrimEffects } from '../../../shared/overlay'
import { typeStyle, useTheme } from '../../../theming'
import { SheetHostContext } from '../../bottom-sheet'
import { Button } from '../../button'
import { PaneBleedContext } from '../../pane'
import { DISMISS_SIZE, TOUCH_SIZE } from '../config/layout'
import { useDialogTokens } from '../config/tokens'
import type { DialogProps } from '../model/properties'
import { useDialogMotion } from '../model/use-dialog-motion'
import { useDialogRoom } from '../model/use-dialog-room'
import { DialogBody } from './dialog-body'
import { DialogTitle } from './dialog-title'

interface DialogFrameProps extends DialogProps {
  /** Below the body, which scrolls without it. */
  footer?: ReactNode
  /** Whether Android reads the dialog out as it appears. */
  announced?: boolean
}

/** What `Dialog` and `ConfirmDialog` share. */
export function DialogFrame({ trigger, open: controlled, defaultOpen, onOpenChange, onOpenChangeComplete, ...props }: DialogFrameProps) {
  const { open, mounted, setOpen, finishOpening, finishClosing } = useModalState({ open: controlled, defaultOpen, onOpenChange, onOpenChangeComplete })

  return (
    <>
      {openOnPress(trigger, () => setOpen(true, 'trigger'))}
      {mounted && (
        <OverlayPortal layer='modal' open={open}>
          <DialogSurface {...props} finishClosing={finishClosing} finishOpening={finishOpening} open={open} setOpen={setOpen} />
        </OverlayPortal>
      )}
    </>
  )
}

interface DialogSurfaceProps
  extends Omit<DialogFrameProps, 'trigger' | 'open' | 'defaultOpen' | 'onOpenChange' | 'onOpenChangeComplete'>,
    Pick<ReturnType<typeof useModalState>, 'open' | 'setOpen' | 'finishOpening' | 'finishClosing'> {
  /** Of the `HeldEntry` that it takes back for. */
  entry?: EntryHolder
}

/** Apart from the `DialogFrame`, as it mounts only once there is a slot for it. `DynamicModal` draws it too. */
export function DialogSurface({
  label,
  allowDismissing = true,
  onBack,
  closeLabel,
  dismissButton,
  footer,
  announced = false,
  tokens,
  style,
  testID,
  ref,
  children,
  open,
  setOpen,
  finishOpening,
  finishClosing,
  entry,
}: DialogSurfaceProps) {
  const { theme } = useTheme()
  const { blurs } = useScrimEffects()
  const { containerColor, shape, width, padding, dismissColor, scrimColor, scrimOpacity, scrimBlur, scrimGrainOpacity } = useDialogTokens(tokens, blurs !== null)
  const overlay = useOverlay()
  const name = closeLabel ?? overlay.closeLabel
  const { newest } = useModalSlot()
  const { shift, opacity } = useDialogMotion({ open, finishOpening, finishClosing })
  const { available, roomStyle, onRoomLayout } = useDialogRoom(style)

  const { s: gap, xs: smallGap } = theme.spacing
  const items = joinText(children)
  const hasHeader = label !== undefined || allowDismissing
  const parts = [hasHeader, items.length > 0, footer !== undefined].filter(Boolean).length
  const taken = padding * 2 + gap * Math.max(0, parts - 1) + (footer === undefined ? 0 : smallGap)

  const surfaceStyle = useAnimatedStyle(() => ({ maxHeight: available.value ?? '100%', opacity: opacity.value, transform: [{ translateY: shift.value }] }))
  const share = useDerivedValue(() => available.value !== null && Math.max(0, available.value - taken) / parts)

  return (
    <ModalScope close={reason => setOpen(false, reason)}>
      <ModalEntry back={onBack} close={() => setOpen(false, 'back')} dismissible={allowDismissing} holder={entry} open={open} />
      <Scrim
        blur={scrimBlur}
        color={alpha(scrimColor, scrimOpacity)}
        grainOpacity={scrimGrainOpacity}
        label={name}
        onPress={allowDismissing ? () => setOpen(false, 'scrim') : undefined}
        progress={opacity}
        visible={open && newest}
      />
      <Animated.View onLayout={onRoomLayout} pointerEvents={open ? 'box-none' : 'none'} style={[styles.room, roomStyle]}>
        <Animated.View
          accessibilityLiveRegion={announced ? 'assertive' : undefined}
          ref={ref}
          style={[styles.surface, { maxWidth: width, gap, padding, borderRadius: shape, backgroundColor: containerColor }, style, surfaceStyle]}
          testID={testID}
        >
          <CornersReset>
            <PaneBleedContext value={0}>
              {/* A sheet opened from here goes over the dialog, not into a host below it */}
              <SheetHostContext value={null}>
                {hasHeader && (
                  <View style={[styles.header, { gap: smallGap }]}>
                    {label !== undefined && (
                      <Part share={share} style={styles.title}>
                        <DialogTitle accessibilityRole='header' tokens={tokens}>
                          {label}
                        </DialogTitle>
                      </Part>
                    )}
                    {allowDismissing && (
                      <Button
                        accessibilityLabel={name}
                        hitSlop={(TOUCH_SIZE - DISMISS_SIZE) / 2}
                        onPress={() => setOpen(false, 'close')}
                        style={styles.dismiss}
                        tokens={{ labelColor: dismissColor, paddingInline: 0, minHeight: DISMISS_SIZE }}
                        variant='text'
                      >
                        {joinText(dismissButton).length > 0 ? dismissButton : <CloseIcon color={dismissColor} />}
                      </Button>
                    )}
                  </View>
                )}
                {items.length > 0 && <DialogBody open={open}>{withText(items, [typeStyle(theme, 'body', 'large'), { color: theme.palette['on-surface'] }])}</DialogBody>}
                {footer !== undefined && (
                  <Part share={share} style={[styles.footer, { marginTop: smallGap }]}>
                    {footer}
                  </Part>
                )}
              </SheetHostContext>
            </PaneBleedContext>
          </CornersReset>
        </Animated.View>
      </Animated.View>
    </ModalScope>
  )
}

interface PartProps {
  /** How tall it can be; `false` before the first layout. */
  share: SharedValue<number | false>
  style: StyleProp<ViewStyle>
  children: ReactNode
}

/** The title or the buttons. They scroll once they take more than their share, so that they leave room for the rest. */
function Part({ share, style, children }: PartProps) {
  const shareStyle = useAnimatedStyle(() => ({ maxHeight: share.value === false ? '100%' : share.value }))
  return (
    <Animated.ScrollView alwaysBounceVertical={false} keyboardShouldPersistTaps='handled' style={[style, shareStyle]}>
      {children}
    </Animated.ScrollView>
  )
}

const styles = StyleSheet.create({
  room: { ...StyleSheet.absoluteFill, overflow: 'hidden', justifyContent: 'center' },
  surface: { width: '100%', alignSelf: 'center' },
  header: { flexShrink: 0, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-end' },
  title: { flex: 1 },
  dismiss: { flexShrink: 0, minWidth: DISMISS_SIZE },
  footer: { flexGrow: 0, flexShrink: 0 },
})
