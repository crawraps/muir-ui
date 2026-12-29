import { type ReactNode, useCallback, useRef } from 'react'
import { ScrollView, type ScrollViewInstance, View, type ViewInstance } from 'react-native'
import { scheduleOnRN } from 'react-native-worklets'
import { useSpatial } from '../../../shared/motion'
import { INPUT_MARGIN, revealField, useRevealInput } from '../../../shared/overlay'
import { useTheme } from '../../../theming'

interface DialogBodyProps {
  open: boolean
  children: ReactNode
}

/** The part of a dialog that gives way: it scrolls, and keeps the focused input above the keyboard. */
export function DialogBody({ open, children }: DialogBodyProps) {
  const { theme } = useTheme()
  const animated = useSpatial('expressive', 'default', 'feedback') !== null
  const scroller = useRef<ScrollViewInstance>(null)
  const content = useRef<ViewInstance>(null)
  const size = useRef({ shown: 0, content: 0, offset: 0 })
  /** The input to keep in sight while the dialog gets its new height. */
  const field = useRef<{ top: number; height: number } | null>(null)
  const dragging = useRef(false)
  /** Whether a finger moved the content since the keyboard last started to move. */
  const taken = useRef(false)

  const follow = useCallback(() => {
    if (!field.current) return
    const { top, height } = field.current
    const { shown, content: total, offset } = size.current
    const next = revealField({ top, bottom: Math.min(top + height + INPUT_MARGIN, total), offset, furthest: Math.max(0, total - shown), shown: [shown], index: 0 })
    if (next.offset !== offset) scroller.current?.scrollTo({ y: next.offset, animated })
  }, [animated])

  const letGo = useCallback(() => {
    field.current = null
    taken.current = dragging.current
  }, [])

  useRevealInput({
    open,
    content,
    onStart: useCallback(() => {
      'worklet'
      scheduleOnRN(letGo)
    }, [letGo]),
    reveal: useCallback(
      (top: number, height: number) => {
        if (taken.current) return
        field.current = { top, height }
        follow()
      },
      [follow],
    ),
  })

  return (
    <ScrollView
      alwaysBounceVertical={false}
      keyboardShouldPersistTaps='handled'
      onContentSizeChange={(_, height) => {
        size.current.content = height
      }}
      onLayout={({ nativeEvent: { layout } }) => {
        size.current.shown = layout.height
        follow()
      }}
      onScroll={({ nativeEvent: { contentOffset } }) => {
        size.current.offset = contentOffset.y
      }}
      onScrollBeginDrag={() => {
        dragging.current = true
        taken.current = true
        field.current = null
      }}
      onScrollEndDrag={() => {
        dragging.current = false
      }}
      ref={scroller}
      scrollEventThrottle={16}
    >
      <View ref={content} style={{ gap: theme.spacing.s }}>
        {children}
      </View>
    </ScrollView>
  )
}
