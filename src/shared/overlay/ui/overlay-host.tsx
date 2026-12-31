import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider, useResizeMode } from 'react-native-keyboard-controller'
import { PortalHost, PortalProvider } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { topSlot } from '../lib/modal-slots'
import { ModalSlotsContext, OverlayContext } from '../model/overlay-context'
import type { OverlayHostProps } from '../model/properties'
import { ScrimEffectsContext, useHostEffects } from '../model/scrim-effects'
import { useBackButton } from '../model/use-back-button'
import { useModalHost } from '../model/use-modal-host'
import { ModalSlotHosts } from './modal-slot-hosts'

/**
 * Draws sheets, dialogs and toasts above the app. It goes around the whole app, inside a `SafeAreaProvider` and the
 * `ThemeProvider`, and brings the providers of Gesture Handler, Keyboard Controller and Teleport. It sets Android's
 * soft input mode to `adjustResize`, which no longer shrinks the app then: use Keyboard Controller's components for
 * screens with inputs. Set the same mode in the app's manifest, as those components return to that one when they unmount.
 */
export function OverlayHost({ closeLabel, back = 'internal', children }: OverlayHostProps) {
  const { name, slots, places } = useModalHost()
  const context = useMemo(() => ({ closeLabel, toastSlot: `${name}-toast`, ...places }), [closeLabel, name, places])
  const effects = useHostEffects()
  useBackButton(back === 'internal')
  // Only here: whichever caller unmounts first turns it off for all
  useResizeMode()

  return (
    <GestureHandlerRootView>
      <KeyboardProvider>
        <PortalProvider>
          <OverlayContext value={context}>
            <ScrimEffectsContext value={effects}>
              <ModalSlotsContext value={slots}>
                {/* Never collapsed, or hiding the app would insert a native view and move all of it there */}
                <View {...hideFromScreenReaders(topSlot(slots) !== -1)} collapsable={false} style={styles.app}>
                  {children}
                </View>
                <ModalSlotHosts places={places} slots={slots} />
                <PortalHost name={context.toastSlot} style={StyleSheet.absoluteFill} />
              </ModalSlotsContext>
            </ScrimEffectsContext>
          </OverlayContext>
        </PortalProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  app: { flex: 1 },
})
