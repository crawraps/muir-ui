import type { Grain } from '../../../theming'

const SEED = 0x9e3779b9
const CHANNELS = 4

/** Numbers from -1 to 1, the same ones every time. */
function createRandom() {
  let state = SEED
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0
    return state / 0x80000000 - 1
  }
}

/** Adds one layer of noise. Its cells wrap around, so the tile repeats without a seam. */
function addLayer(noise: Float32Array, size: number, cells: number, amplitude: number, random: () => number) {
  const corners = Float32Array.from({ length: cells * cells }, random)
  for (let y = 0; y < size; y++) {
    const v = (y * cells) / size
    const top = Math.floor(v)
    const down = v - top
    const upper = top * cells
    const lower = ((top + 1) % cells) * cells
    for (let x = 0; x < size; x++) {
      const u = (x * cells) / size
      const left = Math.floor(u)
      const across = u - left
      const right = (left + 1) % cells
      const above = corners[upper + left]! * (1 - across) + corners[upper + right]! * across
      const below = corners[lower + left]! * (1 - across) + corners[lower + right]! * across
      noise[y * size + x]! += amplitude * (above * (1 - down) + below * down)
    }
  }
}

const toByte = (value: number) => Math.round(255 * Math.min(1, Math.max(0, value)))

/**
 * Draws a square tile of coloured specks as RGBA pixels, `tileSize` across, or returns `null` when there is nothing to
 * draw. Colours are spread around mid-grey, so specks lighten, darken and tint alike. It takes long enough to be felt,
 * so it stops after each layer.
 */
export function* drawGrain({ opacity, frequency, octaves, tileSize }: Grain): Generator<void, Uint8Array | null> {
  const size = Math.round(tileSize)
  if (!(size > 0 && octaves > 0 && opacity > 0 && frequency > 0)) return null

  const random = createRandom()
  const pixels = new Uint8Array(size * size * CHANNELS)
  for (let channel = 0; channel < CHANNELS; channel++) {
    const noise = new Float32Array(size * size)
    for (let octave = 0; octave < octaves; octave++) {
      // Finer cells than half a pixel look the same, and would only take memory
      const cells = Math.min(2 * size, Math.max(1, Math.round(size * frequency * 2 ** octave)))
      addLayer(noise, size, cells, 0.5 ** (octave + 1), random)
      yield
    }
    noise.forEach((value, index) => {
      const level = (value + 1) / 2
      pixels[index * CHANNELS + channel] = channel < 3 ? toByte(3 * level - 1) : toByte(opacity * Math.min(1, (level - 0.42) * 3.4))
    })
  }
  return pixels
}
