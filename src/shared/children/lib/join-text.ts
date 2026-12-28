import type { ReactNode } from 'react'
import { type ChildItem, childItems } from './child-items'

/** The children with each run of strings and numbers joined into one string, since `Save {count}` is two of them. Empty strings are left out. */
export function joinText(children: ReactNode): ChildItem[] {
  const joined: ChildItem[] = []
  for (const { key, node } of childItems(children)) {
    const last = joined.at(-1)
    if (node === '') continue
    if (typeof node !== 'string' && typeof node !== 'number') joined.push({ key, node })
    else if (typeof last?.node === 'string') last.node += String(node)
    else joined.push({ key, node: String(node) })
  }
  return joined
}
