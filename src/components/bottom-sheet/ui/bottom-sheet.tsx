import { type ComponentRef, useCallback, useContext, useMemo, useRef } from 'react'
import { Pressable, StyleSheet, View, type ViewInstance } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CornersReset } from '../../../shared/corners'
import { ModalEntry } from '../../../shared/modal-stack'
import { ModalScope, OverlayPortal, openOnPress, Scrim, useModalSlot, useModalState, useOverlay, useRevealInput } from '../../../shared/overlay'
import { TextTouchContext } from '../../../shared/text-scroll'
import { PaneBleedContext } from '../../pane'
import { useBottomSheetTokens } from '../config/tokens'
import type { BottomSheetProps } from '../model/properties'
import { SheetHostContext } from '../model/sheet-host-context'
import { useSheetMotion } from '../model/use-sheet-motion'

/**
 * A sheet that slides up from the bottom and is dragged back down. It opens over the page, or in the nearest
 * `BottomSheetHost`, where it pushes the content up.
 */
export function BottomSheet({ trigger, open: controlled, defaultOpen, onOpenChange, onOpenChangeComplete, ...props }: BottomSheetProps) {
  const host = useContext(SheetHostContext)
  const asking = useSharedValue(false)
  const onCloseRefused = useCallback(() => {
    asking.value = false
  }, [asking])
  const { open, mounted, setOpen, finishOpening, finishClosing } = useModalState({ open: controlled, defaultOpen, onOpenChange, onOpenChangeComplete, onCloseRefused })

  return (
    <>
      {openOnPress(trigger, () => setOpen(true, 'trigger'))}
      {mounted && (
        <OverlayPortal host={host?.modals} layer='modal' open={open}>
          <Sheet {...props} asking={asking} finishClosing={finishClosing} finishOpening={finishOpening} open={open} setOpen={setOpen} />
        </OverlayPortal>
      )}
    </>
  )
}

interface SheetProps
  extends Omit<BottomSheetProps, 'trigger' | 'open' | 'defaultOpen' | 'onOpenChange' | 'onOpenChangeComplete'>,
    Pick<ReturnType<typeof useModalState>, 'open' | 'setOpen' | 'finishOpening' | 'finishClosing'> {
  asking: SharedValue<boolean>
}

/** Apart from the `BottomSheet`, as it mounts only once there is a slot for it. */
function Sheet({
  label,
  allowDismissing = true,
  onBack,
  closeLabel,
  snapPoints,
  backPreview = true,
  scrim = !snapPoints?.some(point => point >= 100),
  tokens,
  style,
  testID,
  ref,
  children,
  open,
  setOpen,
  ...state
}: SheetProps) {
  const { containerColor, shape, padding, gap, thumbColor, thumbWidth, thumbHeight } = useBottomSheetTokens(tokens)
  const overlay = useOverlay()
  const name = closeLabel ?? overlay.closeLabel
  const host = useContext(SheetHostContext)
  const { index, newest } = useModalSlot()
  const safeArea = useSafeAreaInsets()
  const handleHeight = padding * 2 + thumbHeight
  const content = useRef<ViewInstance>(null)
  const scroller = useRef<ComponentRef<typeof Animated.ScrollView>>(null)
  const { handlePan, contentGesture, onScroll, scrollProps, surfaceStyle, progress, onKeyboardStart, reveal, preview, onScreenLayout, onContentLayout, textTouch } = useSheetMotion(
    {
      ...state,
      open,
      slot: index,
      host,
      safeArea,
      // Usually a new array with every render
      // biome-ignore lint/correctness/useExhaustiveDependencies: compared by value
      snapPoints: useMemo(() => snapPoints, [snapPoints?.join()]),
      gap,
      padding,
      handleHeight,
      dismissible: allowDismissing,
      onDragClose: useCallback(() => setOpen(false, 'drag'), [setOpen]),
      scrollTo: useCallback((y: number, animated: boolean) => scroller.current?.scrollTo({ y, animated }), []),
    },
  )
  useRevealInput({ open, content, onStart: onKeyboardStart, reveal })

  const insets = host?.insets
  const corners = host ? { borderRadius: shape } : { borderTopStartRadius: shape, borderTopEndRadius: shape }
  const sides = Math.max(safeArea.left, safeArea.right)

  return (
    <ModalScope close={reason => setOpen(false, reason)}>
      <ModalEntry back={onBack} close={() => setOpen(false, 'back')} dismissible={allowDismissing} open={open} preview={backPreview ? preview : undefined} />
      <Scrim
        color={scrim ? undefined : 'transparent'}
        label={name}
        onPress={allowDismissing ? () => setOpen(false, 'scrim') : undefined}
        progress={progress}
        visible={open && newest}
      />
      <View
        onLayout={host ? undefined : onScreenLayout}
        pointerEvents={open ? 'box-none' : 'none'}
        style={[styles.room, insets ? { top: insets.top, bottom: insets.bottom, start: insets.start, end: insets.end } : { paddingHorizontal: sides }]}
      >
        <Animated.View ref={ref} style={[styles.surface, { backgroundColor: containerColor }, corners, style, surfaceStyle]} testID={testID}>
          {label !== undefined && <View accessibilityLabel={label} accessibilityRole='header' accessible style={styles.title} />}
          <GestureDetector gesture={handlePan}>
            <Pressable
              accessibilityLabel={allowDismissing ? name : undefined}
              accessibilityRole={allowDismissing ? 'button' : undefined}
              accessible={allowDismissing}
              onPress={allowDismissing ? () => setOpen(false, 'close') : undefined}
              style={[styles.handle, { height: handleHeight }]}
            >
              <View style={[styles.thumb, { width: thumbWidth, height: thumbHeight, borderRadius: thumbHeight / 2, backgroundColor: thumbColor }]} />
            </Pressable>
          </GestureDetector>
          <GestureDetector gesture={contentGesture}>
            <Animated.ScrollView
              animatedProps={scrollProps}
              contentContainerStyle={{ paddingBottom: host ? 0 : safeArea.bottom }}
              keyboardShouldPersistTaps='handled'
              onScroll={onScroll}
              ref={scroller}
              style={styles.content}
            >
              <View onLayout={onContentLayout} ref={content} style={{ paddingHorizontal: padding, paddingBottom: padding }}>
                <CornersReset>
                  <PaneBleedContext value={0}>
                    <TextTouchContext value={textTouch}>{children}</TextTouchContext>
                  </PaneBleedContext>
                </CornersReset>
              </View>
            </Animated.ScrollView>
          </GestureDetector>
        </Animated.View>
      </View>
    </ModalScope>
  )
}

const styles = StyleSheet.create({
  room: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  surface: { overflow: 'hidden' },
  title: { position: 'absolute', width: 1, height: 1 },
  handle: { alignItems: 'center', justifyContent: 'center' },
  thumb: { opacity: 0.4 },
  content: { flex: 1 },
})
