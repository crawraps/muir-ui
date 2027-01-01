import { useCallback, useEffect } from 'react'
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { joinText, textOf, withText } from '../../../shared/children'
import { CloseIcon } from '../../../shared/icons'
import { BlurredFill, hideFromScreenReaders, useFills } from '../../../shared/overlay'
import { typeStyle, useTheme } from '../../../theming'
import { Button } from '../../button'
import { BUTTON_SIZE, LIMIT, TOUCH_SIZE } from '../config/layout'
import { useToastTokens } from '../config/tokens'
import { closeToast, isLive, recordOf } from '../lib/create-toast-manager'
import type { ToasterProps, ToastPreset } from '../model/properties'
import { useToastManager } from '../model/toast-manager-context'
import type { DrawnToast } from '../model/use-drawn-toasts'
import { useToastMotion } from '../model/use-toast-motion'
import type { ToastPlaces } from '../model/use-toast-stack'

interface ToastProps extends Omit<DrawnToast, 'key'>, Required<Pick<ToasterProps, 'placement' | 'closeLabel' | 'allowDismissing'>> {
  /** Its `key`, which React keeps to itself. */
  id: number
  preset: ToastPreset | undefined
  places: ToastPlaces
  inset: SharedValue<number>
  /** Fills the room when left out. */
  width: number | undefined
  /** `undefined` before the first layout. */
  maxHeight: number | undefined
  spread: boolean
  /** Spreads or closes the stack, if there is one. */
  onPress: (() => void) | undefined
  /** Takes the height of the content. */
  measure(id: number, height: number): void
  onTouch(id: number, touched: boolean): void
  onDrag(id: number, dragged: boolean): void
  onLeft(id: number): void
}

/** One toast of the stack. */
export function Toast({
  id,
  toast,
  index,
  leaving,
  preset,
  placement,
  closeLabel,
  allowDismissing,
  places,
  inset,
  width,
  maxHeight,
  spread,
  onPress,
  measure,
  onTouch,
  onDrag,
  onLeft,
}: ToastProps) {
  const manager = useToastManager()
  const { theme, haptic } = useTheme()
  const { containerColor, containerBlur, containerGrainOpacity, titleColor, descriptionColor, dismissColor, actionColor, shape, padding } = useToastTokens(
    preset?.tokens,
    useFills(),
  )
  const { fontScale } = useWindowDimensions()

  const close = useCallback(() => closeToast(manager, toast), [manager, toast])
  const swipeAway = useCallback(() => {
    close()
    return manager.toasts.some(other => recordOf(other).key === id)
  }, [close, manager, id])
  const drag = useCallback((dragged: boolean) => onDrag(id, dragged), [onDrag, id])
  const leave = useCallback(() => onLeft(id), [onLeft, id])
  const { toastStyle, contentStyle, opacity, swipe } = useToastMotion({
    id,
    places,
    inset,
    placement,
    leaving,
    allowDismissing,
    onDrag: drag,
    onSwipeAway: swipeAway,
    onLeft: leave,
  })

  // Without its view, nothing may tell of the end of a touch
  useEffect(
    () => () => {
      onTouch(id, false)
      onDrag(id, false)
    },
    [onTouch, onDrag, id],
  )

  const shown = index < LIMIT && !leaving
  const kind = preset?.haptic
  const text = [toast.title, toast.description].map(textOf).filter(Boolean).join(' ')
  const priority = toast.priority ?? preset?.priority
  useEffect(() => {
    // Kept with the toast, so that a Toaster that mounts again does not repeat them
    const record = recordOf(toast)
    if (!shown) return
    if (kind && !record.played) {
      record.played = true
      haptic(kind)
    }
    if (text === record.announced) return
    record.announced = text
    if (text) AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: priority !== 'high' })
  }, [toast, shown, kind, haptic, text, priority])

  const { action } = toast
  function act() {
    // A second press may come before the toast is drawn leaving
    if (!action || !isLive(manager, toast)) return
    try {
      action.onPress()
    } finally {
      close()
    }
  }

  const { xs: gap, xxs: textGap } = theme.spacing
  const title = joinText(toast.title)
  const description = joinText(toast.description)
  const bodyStyle = typeStyle(theme, 'body', 'medium')
  const titleStyle = { ...typeStyle(theme, 'title', 'small'), fontSize: bodyStyle.fontSize, lineHeight: bodyStyle.lineHeight }
  const descriptionStyle = typeStyle(theme, 'body', 'small')

  // A long text is cut, the title at half of the room if there is a description. Each keeps a line, however little room there is
  const least = [title.length > 0 && titleStyle.lineHeight, description.length > 0 && descriptionStyle.lineHeight].filter(height => typeof height === 'number')
  const leastHeight = least.reduce((sum, height) => sum + height * fontScale, 0) + textGap * Math.max(0, least.length - 1)
  const room = maxHeight === undefined ? undefined : Math.max(leastHeight, maxHeight - padding * 2)
  const lines = (height: number, lineHeight = 0) => Math.max(1, Math.floor(height / (lineHeight * fontScale)))
  const titleLines = room === undefined ? undefined : lines(description.length > 0 ? room / 2 : room, titleStyle.lineHeight)
  const titleHeight = title.length > 0 ? (titleLines ?? 0) * (titleStyle.lineHeight ?? 0) * fontScale + textGap : 0
  const descriptionLines = room === undefined ? undefined : lines(room - titleHeight, descriptionStyle.lineHeight)

  const reachable = shown && (spread || index === 0)
  const release = () => onTouch(id, false)

  // Two buttons share the gap between them. What that takes from their touch areas, their width gives back
  const slopY = (TOUCH_SIZE - BUTTON_SIZE) / 2
  const slopX = Math.min(gap / 2, slopY)
  const hitSlop = { top: slopY, bottom: slopY, left: slopX, right: slopX }
  const minWidth = TOUCH_SIZE - slopX * 2

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View
        {...hideFromScreenReaders(!reachable)}
        onTouchCancel={release}
        onTouchEnd={release}
        onTouchStart={() => onTouch(id, true)}
        pointerEvents={reachable ? 'auto' : 'none'}
        style={[styles.toast, placement === 'top' ? styles.top : styles.bottom, { width: width ?? '100%', borderRadius: shape }, toastStyle]}
      >
        <BlurredFill blur={containerBlur} color={containerColor} grainOpacity={containerGrainOpacity} opacity={opacity} />
        {/* Not one element for screen readers, which would hide the buttons in it */}
        <Pressable accessible={false} focusable={false} onPress={onPress} style={StyleSheet.absoluteFill}>
          <Animated.View
            onLayout={({ nativeEvent: { layout } }) => {
              // Android lays it out before it has a size, and then it is as wide as its padding, give or take a pixel
              if (layout.width > padding * 2 + 1) measure(id, layout.height)
            }}
            style={[styles.content, { gap, padding, maxHeight: room === undefined ? undefined : room + padding * 2 }, contentStyle]}
          >
            <View style={[styles.text, { gap: textGap, maxHeight: room }]}>
              {withText(title, [titleStyle, { color: titleColor }], titleLines)}
              {withText(description, [descriptionStyle, { color: descriptionColor }], descriptionLines)}
            </View>
            {action && (
              <Button hitSlop={hitSlop} onPress={act} style={[styles.action, { minWidth }]} tokens={{ labelColor: actionColor, minHeight: BUTTON_SIZE }} variant='text'>
                {action.label}
              </Button>
            )}
            {allowDismissing && (
              <Button
                accessibilityLabel={closeLabel}
                hitSlop={hitSlop}
                onPress={close}
                // Its icon stays as far from the end as in a square button
                style={[styles.close, { minWidth, marginEnd: (BUTTON_SIZE - minWidth) / 2 }]}
                tokens={{ labelColor: dismissColor, paddingInline: 0, minHeight: BUTTON_SIZE }}
                variant='text'
              >
                <CloseIcon color={dismissColor} />
              </Button>
            )}
          </Animated.View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', maxWidth: '100%', overflow: 'hidden' },
  top: { top: 0, transformOrigin: 'top' },
  bottom: { bottom: 0, transformOrigin: 'bottom' },
  // Out of the toast's own layout, so that its height can be measured while that has another
  content: { position: 'absolute', top: 0, start: 0, end: 0, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  text: { flex: 1, overflow: 'hidden' },
  // The buttons take no height, so a toast of one line is as tall as its text
  action: { flexShrink: 1, maxWidth: '50%', marginVertical: -BUTTON_SIZE / 2 },
  close: { flexShrink: 0, marginVertical: -BUTTON_SIZE / 2 },
})
