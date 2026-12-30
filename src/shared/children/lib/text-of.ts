import { Fragment, isValidElement, type ReactNode } from 'react'
import { Text } from 'react-native'

function collect(node: ReactNode, inText: boolean): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(child => collect(child, inText)).join('')
  if (!isValidElement<{ children?: ReactNode }>(node)) return ''
  if (node.type === Fragment) return collect(node.props.children, inText)
  const text = collect(node.props.children, inText || node.type === Text)
  // A text nested in another continues its line, while other elements stand apart
  return inText ? text : ` ${text} `
}

/** All text in the children, nested elements included. What a component renders by itself is out of reach. */
export function textOf(children: ReactNode): string {
  return collect(children, false).replace(/\s+/g, ' ').trim()
}
