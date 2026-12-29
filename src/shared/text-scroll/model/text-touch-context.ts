import { createContext } from 'react'
import type { SharedValue } from 'react-native-reanimated'

/** Whether a finger is on a text that scrolls by itself, and whether that one is at its top or scrolled away from it. */
export type TextTouch = 'none' | 'top' | 'scrolled'

/** For something that is dragged by its content, such as a sheet: it holds the value, and the texts in it set it. */
export const TextTouchContext = createContext<SharedValue<TextTouch> | null>(null)
