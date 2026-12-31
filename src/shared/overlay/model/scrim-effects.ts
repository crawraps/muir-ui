import { type ComponentType, createContext, useContext, useMemo } from 'react'
import { Platform } from 'react-native'
import { useTheme } from '../../../theming'
import type { BlurBackdropProps } from './properties'
import { type GrainTile, useGrainTile } from './use-grain-tile'

const ANDROID_12 = 31

export interface ScrimEffects {
  /** What blurs what is behind a scrim: the `layers` below it do so themselves, or it draws a `backdrop`. `null` where nothing does. */
  blurs: 'layers' | 'backdrop' | null
  /** The noise; `null` until it is drawn. */
  grain: GrainTile | null
  /** What draws a `backdrop`. */
  Backdrop: ComponentType<BlurBackdropProps> | null
}

export const ScrimEffectsContext = createContext<ScrimEffects>({ blurs: null, grain: null, Backdrop: null })

/** How the scrims in this `OverlayHost` look. */
export function useScrimEffects(): ScrimEffects {
  return useContext(ScrimEffectsContext)
}

function blursWith(Backdrop: ScrimEffects['Backdrop']): ScrimEffects['blurs'] {
  // The person can pick high effects on an older Android too, but it cannot blur a view
  if (Platform.OS === 'android') return Platform.Version >= ANDROID_12 ? 'layers' : null
  return Backdrop && 'backdrop'
}

/** The effects that an `OverlayHost` gives its scrims. */
export function useHostEffects(Backdrop: ScrimEffects['Backdrop']): ScrimEffects {
  const { theme, effectsQuality } = useTheme()
  const blurs = effectsQuality === 'high' ? blursWith(Backdrop) : null
  const grain = useGrainTile(theme.grain, blurs !== null)
  return useMemo(() => ({ blurs, grain, Backdrop }), [blurs, grain, Backdrop])
}
