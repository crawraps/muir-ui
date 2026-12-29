import { type ReactElement, type ReactNode, useContext, useEffect, useMemo } from 'react'
import type { TextInputProps } from 'react-native'
import { GestureDetector, useManualGesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type TextTouch, TextTouchContext } from '../model/text-touch-context'

type OnScroll = TextInputProps['onScroll']

interface TextScrollProps {
  /** For the `multiline` of the input. Only then its text scrolls up and down. */
  multiline: boolean
  /** Whether a finger can scroll it. */
  enabled: boolean
  onScroll: OnScroll
  /** Draws the view with the input, which gets this `onScroll`. */
  children(onScroll: OnScroll): ReactElement
}

/** Tells the `TextTouchContext` around it when the text of an input is touched. Without one it does nothing. */
export function TextScroll({ children, ...props }: TextScrollProps): ReactNode {
  const touch = useContext(TextTouchContext)
  return touch ? (
    <WatchedText {...props} touch={touch}>
      {children}
    </WatchedText>
  ) : (
    children(props.onScroll)
  )
}

function WatchedText({ multiline, enabled: scrollable, onScroll, touch, children }: TextScrollProps & { touch: SharedValue<TextTouch> }) {
  const enabled = multiline && scrollable
  const offset = useSharedValue(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: iOS has another native input for `multiline`, which starts at its top
  useEffect(
    () => () => {
      offset.value = 0
    },
    [offset, multiline],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: a touch may not end by itself once it is not watched any more
  useEffect(
    () => () => {
      touch.value = 'none'
    },
    [touch, enabled],
  )

  // It only watches and never activates, so the text is scrolled and selected as without it
  const gesture = useManualGesture(
    useMemo(() => {
      const leave = () => {
        'worklet'
        touch.value = 'none'
      }
      return {
        enabled,
        onTouchesDown: () => {
          'worklet'
          touch.value = offset.value > 0 ? 'scrolled' : 'top'
        },
        onTouchesUp: leave,
        onTouchesCancel: leave,
      }
    }, [enabled, touch, offset]),
  )

  return (
    <GestureDetector gesture={gesture}>
      {children(event => {
        offset.value = event.nativeEvent.contentOffset.y
        onScroll?.(event)
      })}
    </GestureDetector>
  )
}
