import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** Whether a screen reader runs. */
export function useScreenReader(): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    let current = true
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', next => {
      // Newer than the answer below
      current = false
      setEnabled(next)
    })
    AccessibilityInfo.isScreenReaderEnabled().then(
      next => {
        if (current) setEnabled(next)
      },
      () => undefined,
    )
    return () => {
      current = false
      subscription.remove()
    }
  }, [])

  return enabled
}
