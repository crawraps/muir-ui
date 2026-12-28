import { Children, Fragment, isValidElement, type PropsWithChildren, type ReactNode } from 'react'

interface GroupItem {
  /** Stays the same when siblings come and go. */
  key: string
  node: ReactNode
}

/** The children that render something, with those of fragments in their place. */
export function groupItems(children: ReactNode, prefix = ''): GroupItem[] {
  return Children.toArray(children).flatMap((node, index) => {
    const key = `${prefix}${isValidElement(node) ? node.key : index}`
    return isValidElement<PropsWithChildren>(node) && node.type === Fragment ? groupItems(node.props.children, `${key}/`) : [{ key, node }]
  })
}
