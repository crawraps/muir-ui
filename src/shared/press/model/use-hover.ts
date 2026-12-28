import { useMemo } from 'react'
import { type HoverGestureActiveEvent, PointerType, useHoverGesture } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'

/** Whether a pointer is over the view. React Native's own `onHoverIn` never fires on iOS and Android. */
export function useHover() {
  const hovered = useSharedValue(false)

  const config = useMemo(
    () => ({
      // A hover activates, which would otherwise take the press from React Native
      cancelsJSResponder: false,
      cancelsTouchesInView: false,
      onActivate: (event: HoverGestureActiveEvent) => {
        'worklet'
        // TalkBack turns a finger that explores the screen into a hover
        hovered.value = event.pointerType !== PointerType.TOUCH
      },
      onFinalize: () => {
        'worklet'
        hovered.value = false
      },
    }),
    [hovered],
  )

  return { gesture: useHoverGesture(config), hovered }
}
