import { type RefObject, useCallback, useLayoutEffect } from 'react'
import { Keyboard, TextInput, type ViewInstance } from 'react-native'

type Input = ReturnType<typeof TextInput.State.currentlyFocusedInput>

/** The views that hold what each modal was given. */
const contents = new Set<unknown>()

/**
 * Finds the focused input when it is in the modal whose `content` this is, and in no modal written inside that one.
 * Dismisses the keyboard of such an input as the modal starts closing.
 */
export function useFocusedInput(content: RefObject<ViewInstance | null>, open: boolean): () => Input {
  useLayoutEffect(() => {
    const view = content.current
    contents.add(view)
    return () => void contents.delete(view)
  }, [content])

  const find = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput()
    let parent = input?.parentElement
    while (parent && !contents.has(parent)) parent = parent.parentElement
    return parent && parent === content.current ? input : undefined
  }, [content])

  useLayoutEffect(() => {
    if (!open && find()) Keyboard.dismiss()
  }, [open, find])

  return find
}
