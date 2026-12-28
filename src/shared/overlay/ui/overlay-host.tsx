import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { PortalHost, PortalProvider } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { emptySlots, placeModal, releaseSlot, topSlot } from '../lib/modal-slots'
import { ModalSlotsContext, OverlayContext } from '../model/overlay-context'
import type { OverlayHostProps } from '../model/properties'
import { useBackButton } from '../model/use-back-button'

let hosts = 0

/**
 * Draws sheets, dialogs and toasts above the app. It goes around the whole app, inside a `SafeAreaProvider` and the
 * `ThemeProvider`, and brings the providers of Gesture Handler, Keyboard Controller and Teleport. With it, Android's
 * `adjustResize` no longer shrinks the app for the keyboard: use Keyboard Controller's components for that.
 */
export function OverlayHost({ closeLabel, back = 'internal', children }: OverlayHostProps) {
  // The native side looks slots up by name across the whole process, so `useId` is not unique enough
  const [name] = useState(() => {
    hosts += 1
    return `native-ui-${hosts}`
  })
  const [slots, setSlots] = useState(emptySlots)
  const place = useCallback((modal: string, open: boolean) => setSlots(current => placeModal(current, modal, open)), [])
  const release = useCallback((modal: string) => setSlots(current => releaseSlot(current, modal)), [])
  const context = useMemo(
    () => ({ closeLabel, toastSlot: `${name}-toast`, modalSlot: (index: number) => `${name}-modal-${index}`, placeModal: place, releaseModal: release }),
    [closeLabel, name, place, release],
  )
  useBackButton(back === 'internal')

  return (
    <GestureHandlerRootView>
      <KeyboardProvider>
        <PortalProvider>
          <OverlayContext value={context}>
            <ModalSlotsContext value={slots}>
              {/* Never collapsed, or hiding the app would insert a native view and move all of it there */}
              <View {...hideFromScreenReaders(topSlot(slots) !== -1)} collapsable={false} style={styles.app}>
                {children}
              </View>
              {slots.map((_, index) => {
                const slot = context.modalSlot(index)
                return <PortalHost key={slot} name={slot} style={StyleSheet.absoluteFill} />
              })}
              <PortalHost name={context.toastSlot} style={StyleSheet.absoluteFill} />
            </ModalSlotsContext>
          </OverlayContext>
        </PortalProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  app: { flex: 1 },
})
