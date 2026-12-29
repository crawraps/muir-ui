import type { LayoutChangeEvent } from 'react-native'
import { useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardHeight } from '../../../shared/overlay'
import { useTheme } from '../../../theming'

/** The room for a dialog: between the safe areas and above the keyboard, frame by frame. */
export function useDialogRoom() {
  const { theme } = useTheme()
  const { top, bottom, left, right } = useSafeAreaInsets()
  const margin = theme.spacing.m
  const keyboard = useKeyboardHeight()
  const height = useSharedValue(0)

  // The keyboard's height counts from the bottom of the screen, so the safe area is a part of it
  const paddingBottom = useDerivedValue(() => Math.max(bottom, keyboard.value) + margin)
  /** How tall the dialog can be; `null` before the first layout. */
  const available = useDerivedValue(() => (height.value > 0 ? Math.max(0, height.value - top - margin - paddingBottom.value) : null))
  const roomStyle = useAnimatedStyle(() => ({ paddingTop: top + margin, paddingBottom: paddingBottom.value, paddingHorizontal: Math.max(left, right) + margin }))

  return {
    available,
    roomStyle,
    onRoomLayout({ nativeEvent: { layout } }: LayoutChangeEvent) {
      // Android lays the slot out once before it has a size
      if (layout.height > 0) height.value = layout.height
    },
  }
}
