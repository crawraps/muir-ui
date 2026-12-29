import { useLayoutEffect } from 'react'
import { useGenericKeyboardHandler, useKeyboardContext } from 'react-native-keyboard-controller'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnUI } from 'react-native-worklets'

/**
 * The keyboard's height in dp, frame by frame. Keyboard Controller's own value jumps to the last height on iOS. Unlike
 * its `useKeyboardHandler`, this leaves Android's soft input mode alone: the `OverlayHost` sets that.
 */
export function useKeyboardHeight(): SharedValue<number> {
  const shared = useKeyboardContext().reanimated.height
  const height = useSharedValue(0)

  // The keyboard may be up already
  useLayoutEffect(() => {
    scheduleOnUI(() => {
      'worklet'
      height.value = Math.abs(shared.value)
    })
  }, [height, shared])

  useGenericKeyboardHandler(
    {
      onMove: event => {
        'worklet'
        height.value = event.height
      },
      onInteractive: event => {
        'worklet'
        height.value = event.height
      },
      onEnd: event => {
        'worklet'
        height.value = event.height
      },
    },
    [height],
  )

  return height
}
