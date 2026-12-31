import { type ReactNode, useLayoutEffect } from 'react'
import { Image, PixelRatio, Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import { useModalSlot } from '../model/overlay-context'
import { useScrimEffects } from '../model/scrim-effects'
import type { GrainTile } from '../model/use-grain-tile'

export interface ScrimProps {
  /** How far what it belongs to is open, 0–1. */
  progress: SharedValue<number>
  /** Whether it stops touches. Turn it off as the closing starts, and the app answers at once. */
  visible: boolean
  /** Its tint, with the opacity it has once it shows fully. */
  color: string
  /** How much it blurs what is behind it, in dp. */
  blur?: number
  /** How strong the noise is, 0–1. It is drawn only where scrims blur. */
  grainOpacity?: number
  /** Makes it a button. Without it a press does nothing, and still does not reach what is below. */
  onPress?(): void
  /** Names the button for screen readers. */
  label?: string
}

/** Dims and blurs what is under a modal. Of several in a host only the newest shows, so that they do not add up. */
export function Scrim({ progress, visible, color, blur = 0, grainOpacity = 0, onPress, label }: ScrimProps): ReactNode {
  const { blurs, grain, Backdrop } = useScrimEffects()
  const { index, places } = useModalSlot()
  const addScrim = places?.addScrim
  const uncovered = places?.uncovered
  const layerBlur = blurs === 'layers' ? Math.max(0, blur) : 0
  useLayoutEffect(() => addScrim?.(index, { progress, blur: layerBlur }), [addScrim, index, progress, layerBlur])
  const shown = useDerivedValue(() => progress.get() * (uncovered?.get()[index] ?? 1))
  const radius = useDerivedValue(() => blur * shown.get())
  const faded = useAnimatedStyle(() => ({ opacity: shown.get() }))

  return (
    <View collapsable={false} pointerEvents={visible ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
      {/* Beside the tint, as the system's blur does not work in a view that is partly transparent */}
      {blurs === 'backdrop' && Backdrop && blur > 0 && <Backdrop radius={radius} />}
      {/* It has to take touches: on Android, only a view with a background stops the gestures of what is below */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, faded]}>
        {blurs && grain && grainOpacity > 0 && <Noise grain={grain} opacity={grainOpacity} />}
      </Animated.View>
      {visible && onPress && <Pressable accessibilityLabel={label} accessibilityRole='button' onPress={() => onPress()} style={StyleSheet.absoluteFill} />}
    </View>
  )
}

function Noise({ grain: { uri, size }, opacity }: { grain: GrainTile; opacity: number }) {
  // Android repeats a picture by pixels and iOS by dp. Scaled up, a speck is as large on both
  const scale = Platform.OS === 'android' ? PixelRatio.get() : 1
  const side = `${100 / scale}%` as const
  return (
    <Image
      {...hideFromScreenReaders(true)}
      fadeDuration={0}
      resizeMode='repeat'
      source={{ uri, width: size, height: size }}
      style={{ width: side, height: side, opacity, transform: [{ scale }], transformOrigin: 'top left' }}
    />
  )
}
