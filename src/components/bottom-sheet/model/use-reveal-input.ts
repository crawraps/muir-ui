import { type RefObject, useCallback } from 'react'
import type { ViewInstance } from 'react-native'
import { useGenericKeyboardHandler } from 'react-native-keyboard-controller'
import { scheduleOnRN } from 'react-native-worklets'
import { useFocusedInput } from '../../../shared/overlay'

interface RevealInputOptions {
  open: boolean
  content: RefObject<ViewInstance | null>
  /** Runs on the UI thread as the keyboard starts to move. */
  onStart(): void
  /** Shows the part of the content where the input is. */
  reveal(top: number, height: number): void
}

/** Shows the focused input of a sheet once the keyboard is up, or once the focus moved on while it is. */
export function useRevealInput({ open, content, onStart, reveal }: RevealInputOptions): void {
  const find = useFocusedInput(content, open)

  const measure = useCallback(() => {
    // On Android the end of the keyboard's move can come before the focus
    requestAnimationFrame(() => {
      const view = content.current
      // Keyboard Controller's layout of the input is in window coordinates, and old once the sheet moved or scrolled
      if (view)
        find()?.measureLayout(
          view,
          (_x, y, _width, height) => reveal(y, height),
          () => undefined,
        )
    })
  }, [content, find, reveal])

  useGenericKeyboardHandler(
    {
      onStart: () => {
        'worklet'
        onStart()
      },
      onEnd: ({ height }) => {
        'worklet'
        if (height > 0) scheduleOnRN(measure)
      },
    },
    [onStart, measure],
  )
}
