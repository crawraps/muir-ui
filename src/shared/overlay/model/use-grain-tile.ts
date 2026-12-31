import { useEffect, useState } from 'react'
import type { Grain } from '../../../theming'
import { drawGrain } from '../lib/draw-grain'
import { encodePng } from '../lib/encode-png'

/** A picture of noise that repeats without a seam. */
export interface GrainTile {
  uri: string
  /** How wide and tall it is. */
  size: number
}

interface KeptTile {
  key: string
  /** `null` when the grain draws nothing. */
  tile: GrainTile | null
}

/** The last one, so that other hosts and new mounts have it at once. */
let kept: KeptTile | null = null

/** The theme's grain as a tile. It is drawn while the app is idle, a step at a time, and `null` until then. */
export function useGrainTile(grain: Grain, enabled: boolean): GrainTile | null {
  const { opacity, frequency, octaves, tileSize } = grain
  const key = [opacity, frequency, octaves, tileSize].join()
  const [drawn, setDrawn] = useState(kept)

  useEffect(() => {
    // React Native's Jest preset has no idle callbacks. An app's tests then go without noise
    if (!enabled || typeof requestIdleCallback === 'undefined') return
    if (kept?.key === key) {
      setDrawn(kept)
      return
    }

    const steps = drawGrain({ opacity, frequency, octaves, tileSize })
    let request = requestIdleCallback(advance)
    function advance() {
      const step = steps.next()
      request = requestIdleCallback(step.done ? () => finish(step.value) : advance)
    }
    function finish(pixels: Uint8Array | null) {
      const size = Math.round(tileSize)
      kept = { key, tile: pixels && { uri: encodePng(pixels, size), size } }
      setDrawn(kept)
    }
    return () => cancelIdleCallback(request)
  }, [enabled, key, opacity, frequency, octaves, tileSize])

  return enabled && drawn?.key === key ? drawn.tile : null
}
