import type { ReactNode, Ref } from 'react'
import { Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewInstance, type ViewStyle } from 'react-native'
import { GestureDetector, useSimultaneousGestures } from 'react-native-gesture-handler'
import { useHover } from '../model/use-hover'
import { useRipple } from '../model/use-ripple'
import { Ripple } from './ripple'

export interface PressSurfaceProps extends Omit<PressableProps, 'style' | 'children' | 'android_ripple'> {
  stateLayerColor: string
  hoverOpacity: number
  pressedOpacity: number
  style?: StyleProp<ViewStyle>
  children?: ReactNode
  ref?: Ref<ViewInstance>
}

/** A `Pressable` that answers a press with a ripple, and a hover with a tint, inside its own corners. */
export function PressSurface({ stateLayerColor, hoverOpacity, pressedOpacity, disabled, style, children, hitSlop, onTouchCancel, ...props }: PressSurfaceProps) {
  const { gesture: press, cancel, ...ripple } = useRipple(disabled === true, hitSlop)
  const { gesture: hover, hovered } = useHover()
  const gesture = useSimultaneousGestures(press, hover)

  return (
    <GestureDetector gesture={gesture}>
      <Pressable
        {...props}
        disabled={disabled}
        hitSlop={hitSlop}
        onTouchCancel={event => {
          cancel()
          onTouchCancel?.(event)
        }}
        style={[styles.root, style]}
      >
        <Ripple {...ripple} color={stateLayerColor} hovered={hovered} hoverOpacity={disabled ? 0 : hoverOpacity} pressedOpacity={pressedOpacity} />
        {children}
      </Pressable>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
})
