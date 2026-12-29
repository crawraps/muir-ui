interface RoomInput {
  /** Of the area sheets rest in. */
  height: number
  /** From the bottom of the screen. */
  keyboard: number
  /** From the area to the bottom of the screen. */
  below: number
}

/** The height sheets may take, above the keyboard. */
export function roomAbove({ height, keyboard, below }: RoomInput): number {
  'worklet'
  return Math.max(0, height - Math.max(0, keyboard - below))
}

interface PointsInput {
  /** In percent of the room, lowest first. */
  snapPoints?: number[]
  room: number
  /** What the sheet moves by besides its height. */
  gap: number
  /** Of the sheet with all its content. */
  height: number
}

/** The pixels a sheet shows at each point it rests at; the first is closed. */
export function sheetPoints({ snapPoints, room, gap, height }: PointsInput): number[] {
  'worklet'
  if (!snapPoints?.length) return [0, gap + Math.min(height, room)]
  return [0, ...snapPoints.map(point => gap + (point / 100) * room)]
}

/** The height of a sheet with snap points; `null` when its content decides. */
export function surfaceHeight(snapPoints: number[] | undefined, room: number): number | null {
  'worklet'
  return snapPoints?.length ? (Math.max(...snapPoints) / 100) * room : null
}

/** Pixels as a position between `points`: 1.5 is halfway from the second to the third. */
export function toPoint(pixels: number, points: number[]): number {
  'worklet'
  let start = 0
  while (start < points.length - 2 && pixels > points[start + 1]!) start++
  const length = points[start + 1]! - points[start]!
  return start + (length === 0 ? 0 : (pixels - points[start]!) / length)
}

/** The other way round. */
export function toPixels(position: number, points: number[]): number {
  'worklet'
  const start = Math.min(points.length - 2, Math.max(0, Math.floor(position)))
  return points[start]! + (position - start) * (points[start + 1]! - points[start]!)
}
