import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { joinText, textOf } from '../../../shared/children'
import { alpha } from '../../../shared/color'
import { CornersReset, useCorners, useGroupShare } from '../../../shared/corners'
import { springTo, timingTo, useEffects, useSpatial } from '../../../shared/motion'
import { PressSurface } from '../../../shared/press'
import { typeStyle, useTheme } from '../../../theming'
import { Spinner } from '../../loader'
import { useButtonTokens } from '../config/tokens'
import { LabelColorContext } from '../model/label-color'
import type { ButtonProps } from '../model/properties'

/** What a finger needs, as Material has it. */
const TOUCH_HEIGHT = 48

/** Runs an action. While it is `pending`, a spinner slides in where the label was. */
export function Button({
  variant = 'outlined',
  pending = false,
  disabled = false,
  spinner,
  tokens,
  accessibilityLabel,
  accessibilityState,
  hitSlop,
  style,
  children,
  ...props
}: ButtonProps) {
  const { theme } = useTheme()
  const { containerColor, labelColor, outlineColor, outlineWidth, shape, paddingInline, minHeight, disabledOpacity, ...stateLayer } = useButtonTokens(tokens, variant)
  const corners = useCorners(shape)
  const share = useGroupShare()
  // The same object between renders, or the ripple's gesture is made anew
  const touchArea = useMemo(() => {
    const rest = (TOUCH_HEIGHT - minHeight) / 2
    return rest > 0 ? { top: rest, bottom: rest } : undefined
  }, [minHeight])

  // A spinner is many views, so it is there only while it is seen
  const [shown, setShown] = useState(pending)
  if (pending && !shown) setShown(true)
  const latest = useRef(pending)
  useLayoutEffect(() => {
    latest.current = pending
  }, [pending])
  const hide = useCallback(() => {
    // It may be pending again by the time this arrives
    if (!latest.current) setShown(false)
  }, [])

  const spatial = useSpatial('standard', 'default', 'feedback')
  const effects = useEffects('standard', 'default', 'feedback')
  const slide = useDerivedValue(() => springTo(pending ? 1 : 0, spatial))
  const fade = useDerivedValue(() =>
    timingTo(pending ? 1 : 0, effects, finished => {
      if (finished && shown && !pending) scheduleOnRN(hide)
    }),
  )
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - fade.value, transform: [{ translateY: `${-100 * slide.value}%` }] }))
  const indicatorStyle = useAnimatedStyle(() => ({ opacity: fade.value, transform: [{ translateY: `${100 * (1 - slide.value)}%` }] }))

  const textStyle = typeStyle(theme, 'label', 'large')

  return (
    <PressSurface
      // Android names a busy button only "busy" unless it has a label: it reads the content just for a button with nothing else to say
      accessibilityLabel={accessibilityLabel ?? (pending ? textOf(children) || undefined : undefined)}
      accessibilityRole='button'
      {...props}
      {...stateLayer}
      accessibilityState={{ ...accessibilityState, busy: pending }}
      disabled={disabled || pending}
      hitSlop={hitSlop === undefined ? touchArea : hitSlop}
      style={[
        {
          minHeight,
          paddingHorizontal: paddingInline,
          borderWidth: outlineWidth,
          borderColor: outlineColor,
          backgroundColor: containerColor,
          opacity: disabled && !pending ? disabledOpacity : 1,
        },
        corners,
        share,
        style,
      ]}
    >
      <View style={styles.content}>
        <CornersReset>
          <LabelColorContext value={labelColor}>
            <Animated.View style={[styles.label, { gap: theme.spacing.xs }, labelStyle]}>
              {joinText(children).map(({ key, node }) => (
                <Fragment key={key}>{typeof node === 'string' ? <Text style={[textStyle, styles.text, { color: labelColor }]}>{node}</Text> : node}</Fragment>
              ))}
            </Animated.View>
            <Animated.View aria-hidden style={[styles.indicator, indicatorStyle]}>
              {shown &&
                (spinner ?? (
                  <Spinner
                    paused={!pending}
                    tokens={{
                      activeColor: variant === 'filled' || variant === 'tonal' ? labelColor : theme.palette.primary,
                      color: alpha(labelColor, 0.16),
                      size: textStyle.lineHeight,
                    }}
                  />
                ))}
            </Animated.View>
          </LabelColorContext>
        </CornersReset>
      </View>
    </PressSurface>
  )
}

const styles = StyleSheet.create({
  // As tall as the button, so the label and the spinner each slide fully out of view
  content: { flexGrow: 1, overflow: 'hidden' },
  label: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1, textAlign: 'center' },
  indicator: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
})
