import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

function useAccessibilitySetting(event: 'reduceMotionChanged' | 'reduceTransparencyChanged', read: () => Promise<boolean>): boolean {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    let mounted = true
    read().then(
      value => mounted && setEnabled(value),
      () => {},
    )
    const subscription = AccessibilityInfo.addEventListener(event, setEnabled)
    return () => {
      mounted = false
      subscription?.remove()
    }
  }, [event, read])

  return enabled
}

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled()
const readReduceTransparency = () => AccessibilityInfo.isReduceTransparencyEnabled()

export function usePrefersReducedMotion(): boolean {
  return useAccessibilitySetting('reduceMotionChanged', readReduceMotion)
}

/** iOS only; Android has no such setting. */
export function usePrefersReducedTransparency(): boolean {
  return useAccessibilitySetting('reduceTransparencyChanged', readReduceTransparency)
}
