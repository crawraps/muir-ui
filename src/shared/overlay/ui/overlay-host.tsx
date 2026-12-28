import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { PortalHost, PortalProvider } from 'react-native-teleport'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { OverlayContext, TopModalContext } from '../model/overlay-context'
import type { OverlayHostProps } from '../model/properties'
import { useBackButton } from '../model/use-back-button'

let hosts = 0

/**
 * Draws sheets, dialogs and toasts above the app. It goes around the whole app, inside a `SafeAreaProvider` and the
 * `ThemeProvider`, and brings the providers of Gesture Handler, Keyboard Controller and Teleport.
 */
export function OverlayHost({ closeLabel, back = 'internal', children }: OverlayHostProps) {
  // The native side looks slots up by name across the whole process, so `useId` is not unique enough
  const [slots] = useState(() => {
    hosts += 1
    return { modal: `native-ui-${hosts}-modal`, toast: `native-ui-${hosts}-toast` }
  })
  const [modals, setModals] = useState<readonly number[]>([])
  const cover = useCallback((order: number) => {
    setModals(current => [...current, order])
    return () => setModals(current => current.filter(other => other !== order))
  }, [])
  const context = useMemo(() => ({ closeLabel, slots, cover }), [closeLabel, slots, cover])
  const top = modals.length > 0 ? Math.max(...modals) : null
  useBackButton(back === 'internal')

  return (
    <GestureHandlerRootView>
      <KeyboardProvider>
        <PortalProvider>
          <OverlayContext value={context}>
            <TopModalContext value={top}>
              {/* Never collapsed, or hiding the app would insert a native view and move all of it there */}
              <View {...hideFromScreenReaders(top !== null)} collapsable={false} style={styles.app}>
                {children}
              </View>
              <PortalHost name={slots.modal} style={StyleSheet.absoluteFill} />
              <PortalHost name={slots.toast} style={StyleSheet.absoluteFill} />
            </TopModalContext>
          </OverlayContext>
        </PortalProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  app: { flex: 1 },
})
