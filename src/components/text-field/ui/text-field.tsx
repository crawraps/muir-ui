import { useCallback, useId, useImperativeHandle, useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, type TextInputInstance, useWindowDimensions, View } from 'react-native'
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { joinText, withText } from '../../../shared/children'
import { alpha } from '../../../shared/color'
import { CornersReset, useCorners, useGroupShare } from '../../../shared/corners'
import { ErrorSlide, useRetainedError } from '../../../shared/error-slide'
import { springTo, timingTo, useEffects, useSpatial } from '../../../shared/motion'
import { TextScroll } from '../../../shared/text-scroll'
import { typeStyle, useTheme } from '../../../theming'
import { useTextFieldTokens } from '../config/tokens'
import type { TextFieldProps } from '../model/properties'
import { FloatingLabel } from './floating-label'
import { FocusDot } from './focus-dot'

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

/** Takes text. Its label rests on the input like a placeholder, and floats above it while the field has focus or a value. */
export function TextField({
  label,
  end,
  description,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  multiline = false,
  rows = 2,
  value,
  defaultValue,
  placeholderTextColor,
  selectionColor,
  allowFontScaling = true,
  maxFontSizeMultiplier,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  onValueChange,
  onFocus,
  onBlur,
  onScroll,
  tokens: overrides,
  style,
  ref,
  ...props
}: TextFieldProps) {
  const { theme } = useTheme()
  const tokens = useTextFieldTokens(overrides)
  const { containerColor, inputColor, textColor, labelColor, errorContainerColor, errorColor, shape, minHeight } = tokens
  const corners = useCorners(shape)
  const share = useGroupShare()
  const window = useWindowDimensions()
  const labelId = useId()

  const input = useRef<TextInputInstance>(null)
  const [focused, setFocused] = useState(false)
  const [typed, setTyped] = useState(defaultValue ?? '')
  // The input always gets its text, as React Native would write a `defaultValue` over what was typed when a style changes
  const text = value ?? typed
  if (text !== typed) setTyped(text)

  // React Native gives the input a new `clear` after every change and attaches this again, but reports no `clear()`
  const attach = useCallback((instance: TextInputInstance | null) => {
    input.current = instance
    if (!instance) return
    const { clear } = instance
    instance.clear = () => {
      clear.call(instance)
      setTyped('')
    }
  }, [])
  // biome-ignore lint/correctness/useExhaustiveDependencies: iOS has another native input for `multiline`
  useImperativeHandle(ref, () => input.current as TextInputInstance, [multiline])

  const editable = !disabled && !readOnly
  const active = focused && !disabled
  const floating = active || text !== ''
  const invalid = Boolean(error)
  const retainedError = useRetainedError(error)

  const { lineHeight = 0, ...textStyle } = typeStyle(theme, 'body', 'large')
  const { s: paddingInline, xs: space, xxs: smallSpace } = theme.spacing
  const fontScale = allowFontScaling ? Math.min(window.fontScale, maxFontSizeMultiplier || Number.POSITIVE_INFINITY) : 1
  const paddingBlock = Math.max(space, (minHeight - lineHeight) / 2)
  const linesHeight = (lines: number) => lines * lineHeight * fontScale + paddingBlock * 2
  const rowHeight = theme.typeface.typeScale.label.medium.lineHeight * fontScale + space * 2

  const spatial = useSpatial('expressive', 'default', 'feedback')
  const effects = useEffects('standard', 'fast', 'decoration')
  const float = useDerivedValue(() => springTo(floating ? 1 : 0, spatial))
  const wrong = useDerivedValue(() => timingTo(invalid ? 1 : 0, effects))
  const rootStyle = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(wrong.value, [0, 1], [containerColor, errorContainerColor]) }))
  const rowStyle = useAnimatedStyle(() => ({ height: Math.max(0, float.value) * rowHeight }))

  const smallText = typeStyle(theme, 'body', 'small')
  const descriptionItems = joinText(description)
  const hints = [accessibilityHint, ...descriptionItems.map(({ node }) => node), error].filter(hint => typeof hint === 'string' && hint !== '')
  const opacity = disabled ? theme.opacity.s : 1
  const hasEnd = joinText(end).length > 0

  return (
    <AnimatedPressable accessible={false} disabled={disabled} focusable={false} onPress={() => editable && input.current?.focus()} style={[rootStyle, corners, share, style]}>
      <CornersReset>
        {label ? (
          <Animated.View style={rowStyle}>
            <FocusDot visible={active} />
          </Animated.View>
        ) : null}
        <View style={[styles.box, multiline && { height: linesHeight(rows), minHeight: linesHeight(1) }]}>
          <View style={styles.input}>
            <TextScroll enabled={editable || Platform.OS === 'ios'} multiline={multiline} onScroll={onScroll}>
              {reportScroll => (
                // Not on the input, where Android draws the text with it once more
                <View collapsable={false} style={[multiline ? styles.multilineFade : styles.singleLine, { opacity }]}>
                  <TextInput
                    accessibilityLabelledBy={label && (props['aria-label'] ?? accessibilityLabel) === undefined ? labelId : undefined}
                    // Without it Android would draw the highlight over the text in the full colour
                    {...(selectionColor === undefined ? selectionColors(theme.palette.primary) : { selectionColor })}
                    {...props}
                    accessibilityHint={hints.join(', ') || undefined}
                    accessibilityLabel={accessibilityLabel ?? (label || undefined)}
                    accessibilityState={{ ...accessibilityState, disabled }}
                    allowFontScaling={allowFontScaling}
                    editable={editable}
                    maxFontSizeMultiplier={maxFontSizeMultiplier}
                    multiline={multiline}
                    onBlur={event => {
                      setFocused(false)
                      onBlur?.(event)
                    }}
                    onChangeText={next => {
                      setTyped(next)
                      onValueChange?.(next)
                    }}
                    onFocus={event => {
                      setFocused(true)
                      onFocus?.(event)
                    }}
                    onScroll={reportScroll}
                    // Its colour and not the text, which the input is measured by
                    placeholderTextColor={label && !active ? 'transparent' : (placeholderTextColor ?? labelColor)}
                    ref={attach}
                    style={[
                      textStyle,
                      { minHeight, paddingHorizontal: paddingInline, paddingVertical: paddingBlock, color: textColor, backgroundColor: inputColor },
                      corners,
                      hasEnd && styles.besideEnd,
                      multiline ? [styles.multiline, { lineHeight }] : styles.singleLine,
                    ]}
                    value={text}
                  />
                </View>
              )}
            </TextScroll>
            {label ? (
              <FloatingLabel
                allowFontScaling={allowFontScaling}
                floating={floating}
                invalid={invalid}
                label={label}
                lineHeight={multiline ? linesHeight(1) : undefined}
                maxFontSizeMultiplier={maxFontSizeMultiplier}
                nativeID={labelId}
                progress={float}
                required={required}
                rowHeight={rowHeight}
                tokens={tokens}
              />
            ) : (
              <FocusDot visible={active} />
            )}
          </View>
          {hasEnd && (
            <View
              // Keeps a press beside its controls, or on a disabled one, from the field
              onStartShouldSetResponder={() => true}
              style={[styles.end, { paddingEnd: smallSpace, backgroundColor: inputColor, opacity }, corners, styles.besideInput]}
            >
              {withText(joinText(end), [typeStyle(theme, 'body', 'large'), { color: labelColor }])}
            </View>
          )}
        </View>
        {descriptionItems.length > 0 && (
          <View style={{ paddingVertical: space, paddingStart: space, paddingEnd: paddingInline }}>{withText(descriptionItems, [smallText, { color: labelColor }])}</View>
        )}
        <ErrorSlide open={invalid}>{retainedError !== '' && <Text style={[smallText, { padding: space, color: errorColor }]}>{retainedError}</Text>}</ErrorSlide>
      </CornersReset>
    </AnimatedPressable>
  )
}

function selectionColors(color: string) {
  return Platform.OS === 'android' ? { selectionColor: alpha(color, 0.4), cursorColor: color, selectionHandleColor: color } : { selectionColor: color }
}

const styles = StyleSheet.create({
  box: { flexGrow: 1, flexShrink: 1, flexDirection: 'row' },
  input: { flex: 1 },
  singleLine: { flexGrow: 1 },
  // The box has the height, and the text scrolls in it
  multiline: { flex: 1, textAlignVertical: 'top' },
  multilineFade: { flex: 1 },
  besideEnd: { borderTopEndRadius: 0, borderBottomEndRadius: 0 },
  end: { flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  besideInput: { borderTopStartRadius: 0, borderBottomStartRadius: 0 },
})
