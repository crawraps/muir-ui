// Hermes has it, but React Native does not declare it
declare function btoa(data: string): string

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
/** 8 bits for each of red, green, blue and alpha. */
const FORMAT = [8, 6, 0, 0, 0]
const STORED_BLOCK = 65_535
const TEXT_PIECE = 8_192

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  return value
})

function crc32(data: Uint8Array): number {
  let sum = 0xffffffff
  for (const byte of data) sum = crcTable[(sum ^ byte) & 0xff]! ^ (sum >>> 8)
  return (sum ^ 0xffffffff) >>> 0
}

function adler32(data: Uint8Array): number {
  let low = 1
  let high = 0
  for (const byte of data) {
    low = (low + byte) % 65_521
    high = (high + low) % 65_521
  }
  return ((high << 16) | low) >>> 0
}

const uint32 = (value: number) => [value >>> 24, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff]

function join(parts: readonly ArrayLike<number>[]): Uint8Array {
  const joined = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
  let offset = 0
  for (const part of parts) {
    joined.set(part, offset)
    offset += part.length
  }
  return joined
}

function chunk(type: string, data: ArrayLike<number>): Uint8Array {
  const body = join([[...type].map(letter => letter.charCodeAt(0)), data])
  return join([uint32(data.length), body, uint32(crc32(body))])
}

/** A zlib stream that holds the data as it is: noise hardly compresses. */
function store(data: Uint8Array): Uint8Array {
  const parts: ArrayLike<number>[] = [[0x78, 0x01]]
  for (let start = 0; start < data.length; start += STORED_BLOCK) {
    const block = data.subarray(start, start + STORED_BLOCK)
    const last = start + STORED_BLOCK >= data.length
    parts.push([last ? 1 : 0, block.length & 0xff, block.length >>> 8, ~block.length & 0xff, (~block.length >>> 8) & 0xff], block)
  }
  return join([...parts, uint32(adler32(data))])
}

/** RGBA pixels, `size` across and down, as the data URI of a PNG. */
export function encodePng(pixels: Uint8Array, size: number): string {
  const width = size * 4
  // Each row starts with its filter: 0 for none
  const rows = new Uint8Array(size * (width + 1))
  for (let y = 0; y < size; y++) rows.set(pixels.subarray(y * width, (y + 1) * width), y * (width + 1) + 1)

  const file = join([SIGNATURE, chunk('IHDR', [...uint32(size), ...uint32(size), ...FORMAT]), chunk('IDAT', store(rows)), chunk('IEND', [])])
  let text = ''
  for (let start = 0; start < file.length; start += TEXT_PIECE) text += String.fromCharCode(...file.subarray(start, start + TEXT_PIECE))
  return `data:image/png;base64,${btoa(text)}`
}
