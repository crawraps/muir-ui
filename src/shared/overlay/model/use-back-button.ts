import { useEffect } from 'react'
import { BackHandler } from 'react-native'
import { modalStack } from '../../modal-stack'

function closeTopModal() {
  modalStack.closeTop()
  // Also when the modal does not allow dismissing: back must not leave the screen under it
  return true
}

/**
 * Closes modals with Android's back button. It listens only while one is open: Android asks the latest listener first,
 * and one added as the modal opens comes before a navigator's.
 */
export function useBackButton(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return undefined
    let subscription: { remove(): void } | null = null

    function sync() {
      if (modalStack.size > 0) {
        // Its own function, since React Native adds the same one only once and two hosts would share it
        subscription ??= BackHandler.addEventListener('hardwareBackPress', () => closeTopModal())
        return
      }
      subscription?.remove()
      subscription = null
    }

    const unsubscribe = modalStack.subscribe(sync)
    sync()
    return () => {
      unsubscribe()
      subscription?.remove()
    }
  }, [enabled])
}
