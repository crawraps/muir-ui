import { type ComponentType, createContext, type RefObject, useContext, useMemo } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useTheme } from '../../../theming'
import type { BlurComponent, BlurTargetProps } from './properties'
import { type GrainTile, useGrainTile } from './use-grain-tile'

const ANDROID_12 = 31

export interface ScrimEffects {
  /** What blurs what is behind a scrim: the `layers` below it do so themselves, or it draws a `backdrop`. `null` where nothing does. */
  blurs: 'layers' | 'backdrop' | null
  /** The noise; `null` until it is drawn. */
  grain: GrainTile | null
  /** What draws a `backdrop`, and the blur of something small. */
  Backdrop: BlurComponent | null
  /** Whether something small, such as a toast, can blur just what is behind it. */
  fills: boolean
  /** What that blurs on Android; `null` where the `Backdrop` finds it by itself. */
  target: RefObject<ViewInstance | null> | null
}

export const ScrimEffectsContext = createContext<ScrimEffects>({ blurs: null, grain: null, Backdrop: null, fills: false, target: null })

/** How the scrims in this `OverlayHost` look. */
export function useScrimEffects(): ScrimEffects {
  return useContext(ScrimEffectsContext)
}

/** The person can pick high effects on an older Android too, but it cannot blur a view. */
const canAndroidBlur = () => Platform.OS === 'android' && Platform.Version >= ANDROID_12

function blursWith(Backdrop: ScrimEffects['Backdrop']): ScrimEffects['blurs'] {
  if (Platform.OS === 'android') return canAndroidBlur() ? 'layers' : null
  return Backdrop && 'backdrop'
}

/** What goes around all that toasts blur, where a `Backdrop` needs that. It does not depend on the effects, or the app would mount anew as they change. */
export function targetOf(Backdrop: ScrimEffects['Backdrop']): ComponentType<BlurTargetProps> | null {
  return (canAndroidBlur() && Backdrop?.Target) || null
}

/** The effects that an `OverlayHost` gives its scrims and toasts. `view` is that of its `targetOf`. */
export function useHostEffects(Backdrop: ScrimEffects['Backdrop'], view: RefObject<ViewInstance | null>): ScrimEffects {
  const { theme, effectsQuality } = useTheme()
  const blurs = effectsQuality === 'high' ? blursWith(Backdrop) : null
  const target = targetOf(Backdrop) ? view : null
  const fills = blurs === 'backdrop' || (blurs === 'layers' && target !== null)
  const grain = useGrainTile(theme.grain, blurs !== null)
  return useMemo(() => ({ blurs, grain, Backdrop, fills, target }), [blurs, grain, Backdrop, fills, target])
}
