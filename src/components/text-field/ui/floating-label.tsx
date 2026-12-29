import { StyleSheet, Text, type TextInputProps, View } from 'react-native'
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { timingTo, useEffects } from '../../../shared/motion'
import { typeStyle, useTheme } from '../../../theming'
import type { TextFieldTokens } from '../model/properties'

interface FloatingLabelProps extends Pick<TextInputProps, 'allowFontScaling' | 'maxFontSizeMultiplier'> {
  label: string
  /** For an input that is labelled by it. */
  nativeID: string
  required: boolean
  floating: boolean
  invalid: boolean
  /** 0 on the input, 1 in the row above it. */
  progress: SharedValue<number>
  /** The height of that row once it is open. */
  rowHeight: number
  /** The height the label rests in the middle of. Without one, that of the input. */
  lineHeight?: number
  tokens: TextFieldTokens
}

/** Moves by a transform alone, so that no frame lays out text. */
export function FloatingLabel({ label, nativeID, required, floating, invalid, progress, rowHeight, lineHeight, tokens, ...props }: FloatingLabelProps) {
  const { theme } = useTheme()
  const { labelColor, activeLabelColor, errorColor } = tokens
  const { s: restingStart, xs: floatingStart } = theme.spacing
  const { body, label: small } = theme.typeface.typeScale
  const scale = small.medium.size / body.large.size
  // Scaling about this point also moves the start of the text from `restingStart` to `floatingStart`
  const pivot = (floatingStart - scale * restingStart) / (1 - scale)

  const effects = useEffects('standard', 'fast', 'feedback')
  const active = useDerivedValue(() => timingTo(floating ? 1 : 0, effects))
  const wrong = useDerivedValue(() => timingTo(invalid ? 1 : 0, effects))
  const moveStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: `${-50 * progress.value}%` }, { translateY: (-rowHeight / 2) * progress.value }, { scale: 1 - (1 - scale) * progress.value }],
  }))
  const colorStyle = useAnimatedStyle(() => ({
    color: interpolateColor(active.value, [0, 1], [labelColor, interpolateColor(wrong.value, [0, 1], [activeLabelColor, errorColor])]),
  }))

  return (
    <View aria-hidden pointerEvents='none' style={[styles.place, { start: pivot, end: restingStart }, lineHeight === undefined ? styles.fill : { height: lineHeight }]}>
      <Animated.View style={[styles.pivot, moveStyle]}>
        <View style={[styles.half, { paddingStart: restingStart - pivot }]}>
          <Animated.Text
            {...props}
            accessibilityLabel={label}
            nativeID={nativeID}
            numberOfLines={1}
            style={[typeStyle(theme, 'body', 'large', 'monospace'), styles.text, colorStyle]}
          >
            {label}
            {required && <Text style={{ fontSize: body.large.size * 0.75 }}>*</Text>}
          </Animated.Text>
        </View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  place: { position: 'absolute', top: 0 },
  fill: { bottom: 0 },
  // Twice as wide as its parent and with its middle on the parent's start edge. `transformOrigin` has no start, only left and right
  pivot: { position: 'absolute', top: 0, bottom: 0, start: '-100%', end: 0 },
  half: { position: 'absolute', top: 0, bottom: 0, start: '50%', end: 0, flexDirection: 'row', alignItems: 'center' },
  text: { flexShrink: 1 },
})
