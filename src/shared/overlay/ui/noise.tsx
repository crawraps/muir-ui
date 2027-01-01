import { Image, PixelRatio, Platform } from 'react-native'
import { hideFromScreenReaders } from '../lib/hide-from-screen-readers'
import type { GrainTile } from '../model/use-grain-tile'

/** Covers its parent with a grain's tile. */
export function Noise({ grain: { uri, size }, opacity }: { grain: GrainTile; opacity: number }) {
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
