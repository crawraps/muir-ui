import { describe, expect, it, jest } from '@jest/globals'
import { defaultTheme, type Grain } from '../../../../theming'
import { drawGrain } from '../draw-grain'
import { encodePng } from '../encode-png'

const zlib = jest.requireActual<{ inflateSync(data: Uint8Array): Uint8Array; crc32(data: Uint8Array): number }>('node:zlib')

const grain = defaultTheme.grain

function drain(options: Grain) {
  const steps = drawGrain(options)
  let yields = 0
  let step = steps.next()
  while (!step.done) {
    yields += 1
    step = steps.next()
  }
  return { yields, pixels: step.value }
}

/** One channel of a pixel. */
const at = (pixels: Uint8Array, size: number, x: number, y: number, channel: number) => pixels[(y * size + x) * 4 + channel]!

describe('drawing grain', () => {
  it('the same grain gives the same tile', () => {
    const { pixels } = drain(grain)

    expect(pixels).toHaveLength(160 * 160 * 4)
    expect(drain(grain).pixels).toEqual(pixels)
  })

  it('is drawn in steps', () => {
    expect(drain(grain).yields).toBeGreaterThan(4)
  })

  it('is no more opaque than its opacity', () => {
    const pixels = drain(grain).pixels!
    const strongest = pixels.reduce((most, value, index) => (index % 4 === 3 ? Math.max(most, value) : most), 0)

    expect(strongest).toBeGreaterThan(0)
    expect(strongest).toBeLessThanOrEqual(Math.round(0.6 * 255))
  })

  it('its specks lighten and darken alike', () => {
    const pixels = drain(grain).pixels!
    const red = pixels.filter((_, index) => index % 4 === 0)
    const mean = red.reduce((sum, value) => sum + value, 0) / red.length

    expect(mean).toBeGreaterThan(110)
    expect(mean).toBeLessThan(145)
    expect(red.some(value => value < 40)).toBe(true)
    expect(red.some(value => value > 215)).toBe(true)
  })

  it('its edges meet', () => {
    const pixels = drain({ ...grain, frequency: 0.05, octaves: 1 }).pixels!
    const line = Array.from({ length: 160 }, (_, index) => index)
    const apart = (one: (index: number) => number, other: (index: number) => number) => line.reduce((sum, index) => sum + Math.abs(one(index) - other(index)), 0) / 160
    const column = (x: number) => (y: number) => at(pixels, 160, x, y, 0)
    const row = (y: number) => (x: number) => at(pixels, 160, x, y, 0)

    expect(apart(column(159), column(0))).toBeLessThanOrEqual(1.5 * apart(column(0), column(1)))
    expect(apart(row(159), row(0))).toBeLessThanOrEqual(1.5 * apart(row(0), row(1)))
  })

  it.each([{ tileSize: 0 }, { octaves: 0 }, { opacity: 0 }, { frequency: 0 }])('is nothing with %j', change => {
    expect(drain({ ...grain, ...change }).pixels).toBeNull()
  })

  it('rounds the size of its tile', () => {
    expect(drain({ ...grain, tileSize: 10.4 }).pixels).toHaveLength(10 * 10 * 4)
  })
})

describe('encoding grain as a PNG', () => {
  // More than fits in one stored block
  const size = 160
  const pixels = Uint8Array.from({ length: size * size * 4 }, (_, index) => (index * 7) % 251)
  const uri = encodePng(pixels, size)
  const file = Uint8Array.from(Buffer.from(uri.replace('data:image/png;base64,', ''), 'base64'))
  const view = new DataView(file.buffer)

  const chunks: { type: string; data: Uint8Array; sum: number; expected: number }[] = []
  for (let start = 8; start < file.length; ) {
    const length = view.getUint32(start)
    const end = start + 8 + length
    chunks.push({
      type: String.fromCharCode(...file.subarray(start + 4, start + 8)),
      data: file.slice(start + 8, end),
      sum: view.getUint32(end),
      expected: zlib.crc32(file.subarray(start + 4, end)),
    })
    start = end + 4
  }

  it('is a PNG file with valid chunks', () => {
    expect(uri).toMatch(/^data:image\/png;base64,/)
    expect([...file.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(chunks.map(chunk => chunk.type)).toEqual(['IHDR', 'IDAT', 'IEND'])
    expect(chunks.map(chunk => chunk.sum)).toEqual(chunks.map(chunk => chunk.expected))
  })

  it('says how large it is, with 8 bits for each of four channels', () => {
    expect([...chunks[0]!.data]).toEqual([0, 0, 0, 160, 0, 0, 0, 160, 8, 6, 0, 0, 0])
  })

  it('holds the pixels in unfiltered rows', () => {
    const rows = zlib.inflateSync(chunks[1]!.data)
    expect(rows).toHaveLength(size * (size * 4 + 1))

    for (let y = 0; y < size; y++) {
      const start = y * (size * 4 + 1)
      expect(rows[start]).toBe(0)
      expect(Buffer.compare(rows.subarray(start + 1, start + 1 + size * 4), pixels.subarray(y * size * 4, (y + 1) * size * 4))).toBe(0)
    }
  })
})
