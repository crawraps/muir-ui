import { type ReactNode, type Ref, useState } from 'react'
import { Pressable, type PressableProps, type StyleProp, StyleSheet, type ViewInstance, type ViewStyle } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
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
export function PressSurface({ stateLayerColor, hoverOpacity, pressedOpacity, disabled, style, children, onHoverIn, onHoverOut, onTouchCancel, ...props }: PressSurfaceProps) {
  const [hovered, setHovered] = useState(false)
  const { gesture, cancel, ...ripple } = useRipple(disabled === true)

  return (
    <GestureDetector gesture={gesture}>
      <Pressable
        {...props}
        disabled={disabled}
        onHoverIn={event => {
          setHovered(true)
          onHoverIn?.(event)
        }}
        onHoverOut={event => {
          setHovered(false)
          onHoverOut?.(event)
        }}
        onTouchCancel={event => {
          cancel()
          onTouchCancel?.(event)
        }}
        style={[styles.root, style]}
      >
        <Ripple {...ripple} color={stateLayerColor} hovered={hovered && !disabled} hoverOpacity={hoverOpacity} pressedOpacity={pressedOpacity} />
        {children}
      </Pressable>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
})
