import { Children, type ReactNode } from 'react'

/** The children with each run of strings and numbers joined into one string, since `Save {count}` is two of them. */
export function joinText(children: ReactNode): ReactNode[] {
  const joined: ReactNode[] = []
  for (const child of Children.toArray(children)) {
    const last = joined.at(-1)
    if (typeof child !== 'string' && typeof child !== 'number') joined.push(child)
    else if (typeof last === 'string') joined[joined.length - 1] = last + child
    else joined.push(String(child))
  }
  return joined
}
