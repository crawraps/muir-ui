import { createContext, useContext, useMemo } from 'react'
import { Platform } from 'react-native'
import { useTheme } from '../../../theming'
import { type GrainTile, useGrainTile } from './use-grain-tile'

const ANDROID_12 = 31

export interface ScrimEffects {
  /** What blurs what is behind a scrim: the `layers` below it do so themselves. `null` where nothing does. */
  blurs: 'layers' | null
  /** The noise; `null` until it is drawn. */
  grain: GrainTile | null
}

export const ScrimEffectsContext = createContext<ScrimEffects>({ blurs: null, grain: null })

/** How the scrims in this `OverlayHost` look. */
export function useScrimEffects(): ScrimEffects {
  return useContext(ScrimEffectsContext)
}

/** The effects that an `OverlayHost` gives its scrims. */
export function useHostEffects(): ScrimEffects {
  const { theme, effectsQuality } = useTheme()
  // The person can pick high effects on an older Android too, but it cannot blur a view
  const blurs = effectsQuality === 'high' && Platform.OS === 'android' && Platform.Version >= ANDROID_12 ? 'layers' : null
  const grain = useGrainTile(theme.grain, blurs !== null)
  return useMemo(() => ({ blurs, grain }), [blurs, grain])
}
