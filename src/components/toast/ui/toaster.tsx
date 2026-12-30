import { useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useKeyboardState } from 'react-native-keyboard-controller'
import { useDerivedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CornersReset } from '../../../shared/corners'
import { OverlayPortal, useKeyboardHeight, useOverlay } from '../../../shared/overlay'
import { isCompactWindow, useTheme, useWindowClass } from '../../../theming'
import { SheetHostContext } from '../../bottom-sheet'
import { PaneBleedContext } from '../../pane'
import { LIMIT, TIMEOUT } from '../config/layout'
import type { ToasterProps, Toast as ToastType } from '../model/properties'
import { ToastManagerContext } from '../model/toast-manager-context'
import { useDrawnToasts } from '../model/use-drawn-toasts'
import { useScreenReader } from '../model/use-screen-reader'
import { useToastStack } from '../model/use-toast-stack'
import { useToastTimers } from '../model/use-toast-timers'
import { Toast } from './toast'

/**
 * Shows the toasts of a `manager` above the app, its sheets and its dialogs. It goes inside the `OverlayHost`. At most
 * three show, the newest in front; a press spreads the stack, and another closes it. It stays spread while a screen
 * reader runs, which could not reach the others otherwise.
 */
export function Toaster({ manager, placement = 'top', closeLabel, presets, timeout, allowDismissing, children }: ToasterProps) {
  const { theme } = useTheme()
  const overlay = useOverlay()
  const compact = isCompactWindow(useWindowClass())
  const { top, bottom, left, right } = useSafeAreaInsets()
  const keyboard = useKeyboardHeight()
  // Changes as it opens, resizes or has closed, not with every frame
  const settledKeyboard = useKeyboardState(state => state.height)
  const [height, setHeight] = useState(0)

  const { toasts, items, forget } = useDrawnToasts(manager)
  const presetOf = ({ type }: ToastType) => (type === undefined ? undefined : presets?.[type])

  const screenReader = useScreenReader()
  const [pressed, setPressed] = useState(false)
  const stacked = toasts.length > 1
  if (pressed && !stacked) setPressed(false)
  const { places, measure } = useToastStack({ items, toasts, spread: screenReader || pressed })

  const [touched, onTouch] = useHeld()
  const [dragged, onDrag] = useHeld()
  const isHeld = items.some(({ key, leaving }) => !leaving && (key === touched || key === dragged))
  // A stack that a screen reader keeps spread goes on, or its toasts would never leave
  const paused = isHeld || (pressed && !screenReader)
  useToastTimers({ manager, toasts, paused, timeoutOf: toast => toast.timeout ?? presetOf(toast)?.timeout ?? timeout ?? TIMEOUT })

  const margin = compact ? theme.layout.margin.compact : theme.layout.margin.wide
  const side = Math.max(left, right) + margin
  // The keyboard's height counts from the bottom of the screen, so the safe area is a part of it
  const inset = useDerivedValue(() => (placement === 'top' ? top : Math.max(bottom, keyboard.value)) + margin)
  // So that a spread stack of long toasts fits on the screen
  const maxHeight = height > 0 ? Math.max(0, height - top - Math.max(bottom, settledKeyboard) - margin * 2 - theme.spacing.xs * (LIMIT - 1)) / LIMIT : undefined

  return (
    <ToastManagerContext value={manager}>
      {children}
      <OverlayPortal layer='toast'>
        <CornersReset>
          <PaneBleedContext value={0}>
            <SheetHostContext value={null}>
              <View onLayout={({ nativeEvent: { layout } }) => setHeight(layout.height)} pointerEvents='box-none' style={[styles.room, { start: side, end: side }]}>
                {/* The newest is drawn last, over the others */}
                {[...items].reverse().map(({ key, toast, ...item }) => (
                  <Toast
                    {...item}
                    allowDismissing={presetOf(toast)?.allowDismissing ?? allowDismissing ?? true}
                    closeLabel={closeLabel ?? overlay.closeLabel}
                    id={key}
                    inset={inset}
                    key={key}
                    maxHeight={maxHeight}
                    measure={measure}
                    onDrag={onDrag}
                    onLeft={forget}
                    onPress={stacked && !screenReader ? () => setPressed(!pressed) : undefined}
                    onTouch={onTouch}
                    placement={placement}
                    places={places}
                    preset={presetOf(toast)}
                    spread={screenReader || pressed}
                    toast={toast}
                    width={compact ? undefined : theme.layout.paneMin}
                  />
                ))}
              </View>
            </SheetHostContext>
          </PaneBleedContext>
        </CornersReset>
      </OverlayPortal>
    </ToastManagerContext>
  )
}

/** The toast that is held, if any, and what tells of a hold that starts or ends. */
function useHeld() {
  const [held, setHeld] = useState<number | null>(null)
  const hold = useCallback((id: number, holds: boolean) => setHeld(current => (holds ? id : current === id ? null : current)), [])
  return [held, hold] as const
}

const styles = StyleSheet.create({
  room: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center' },
})
