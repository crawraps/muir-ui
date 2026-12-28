import { StyleSheet, View } from 'react-native'
import Animated, { interpolateColor, type SharedValue, useAnimatedStyle, useDerivedValue } from 'react-native-reanimated'
import { useSpinnerTokens } from '../config/tokens'
import { CELLS, cellLight } from '../lib/cell-light'
import type { SpinnerProps } from '../model/properties'
import { useClock } from '../model/use-clock'

/** Column and row of each cell around the empty middle, clockwise from the top left. */
const PLACES = [
  [0, 0],
  [1, 0],
  [2, 0],
  [2, 1],
  [2, 2],
  [1, 2],
  [0, 2],
  [0, 1],
] as const

/** Eight squares in a ring, lit one after another. */
export function Spinner({ trail = 3, paused = false, label, tokens, style, ...props }: SpinnerProps) {
  const { activeColor, color, size, gap, shape } = useSpinnerTokens(tokens)
  const clock = useClock(paused, 'feedback')
  const step = useDerivedValue(() => Math.floor(clock.value * CELLS))
  const side = (size - gap * 2) / 3

  return (
    <View {...props} accessibilityLabel={label} accessibilityRole='progressbar' accessible style={[{ width: size, height: size }, style]}>
      {PLACES.map(([column, row], index) => (
        <Cell
          activeColor={activeColor}
          color={color}
          index={index}
          key={`${column} ${row}`}
          shape={shape}
          side={side}
          start={column * (side + gap)}
          step={step}
          top={row * (side + gap)}
          trail={trail}
        />
      ))}
    </View>
  )
}

interface CellProps {
  index: number
  step: SharedValue<number>
  trail: number
  activeColor: string
  color: string
  side: number
  shape: number
  start: number
  top: number
}

function Cell({ index, step, trail, activeColor, color, side, shape, start, top }: CellProps) {
  const light = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(cellLight(step.value, index, trail), [0, 1], [color, activeColor], 'RGB', { gamma: 1 }),
  }))

  return <Animated.View style={[styles.cell, { width: side, height: side, start, top, borderRadius: shape }, light]} />
}

const styles = StyleSheet.create({
  cell: { position: 'absolute' },
})
