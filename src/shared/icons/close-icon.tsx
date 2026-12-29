import type { ReactNode } from 'react'
import { Path, Svg } from 'react-native-svg'

export interface CloseIconProps {
  color: string
  /** Defaults to 20. */
  size?: number
}

export function CloseIcon({ color, size = 20 }: CloseIconProps): ReactNode {
  return (
    <Svg fill='none' height={size} viewBox='0 0 24 24' width={size}>
      <Path d='M6 6l12 12M18 6L6 18' stroke={color} strokeLinecap='round' strokeWidth={1.5} />
    </Svg>
  )
}
