import { useMemo, useRef } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider, useResizeMode } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { PortalHost, PortalProvider } from 'react-native-teleport'
import { useTheme } from '../../../theming'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { topSlot } from '../lib/modal-slots'
import { ModalSlotsContext, OverlayContext } from '../model/overlay-context'
import type { OverlayHostProps } from '../model/properties'
import { ScrimEffectsContext, targetOf, useHostEffects } from '../model/scrim-effects'
import { useBackButton } from '../model/use-back-button'
import { useModalHost } from '../model/use-modal-host'
import { BlurredLayer, useBlurBelow } from './blurred-layer'
import { ModalSlotHosts } from './modal-slot-hosts'

/**
 * Draws sheets, dialogs and toasts above the app. It goes around the whole app, inside a `SafeAreaProvider` and the
 * `ThemeProvider`, and brings the providers of Gesture Handler, Keyboard Controller and Teleport. It sets Android's
 * soft input mode to `adjustResize`, which no longer shrinks the app then: use Keyboard Controller's components for
 * screens with inputs. Set the same mode in the app's manifest, as those components return to that one when they unmount.
 */
export function OverlayHost({ closeLabel, back = 'internal', blur: Backdrop, children }: OverlayHostProps) {
  const { name, slots, places } = useModalHost()
  const context = useMemo(() => ({ closeLabel, toastSlot: `${name}-toast`, ...places }), [closeLabel, name, places])
  const target = useRef<ViewInstance>(null)
  const effects = useHostEffects(Backdrop ?? null, target)
  const Target = targetOf(Backdrop ?? null)
  const { background } = useTheme().theme.palette
  const blur = useBlurBelow(places, 0)
  // Android fades a blurred view out towards its edges
  const backdrop = useAnimatedStyle(() => ({ backgroundColor: blur.get() > 0 ? background : 'transparent' }))
  useBackButton(back === 'internal')
  // Only here: whichever caller unmounts first turns it off for all
  useResizeMode()

  const belowToasts = (
    <>
      {/* Never collapsed, or its background would insert a native view and move the app there */}
      <Animated.View collapsable={false} style={[styles.app, backdrop]}>
        <BlurredLayer {...hideFromScreenReaders(topSlot(slots) !== -1)} below={0} places={places} style={styles.app}>
          {children}
        </BlurredLayer>
      </Animated.View>
      <ModalSlotHosts places={places} slots={slots} />
    </>
  )

  return (
    <GestureHandlerRootView>
      <KeyboardProvider>
        <PortalProvider>
          <OverlayContext value={context}>
            <ScrimEffectsContext value={effects}>
              <ModalSlotsContext value={slots}>
                {Target ? (
                  <Target ref={target} style={styles.app}>
                    {belowToasts}
                  </Target>
                ) : (
                  belowToasts
                )}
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
