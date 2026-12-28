import { Children, Fragment, isValidElement, type PropsWithChildren, type ReactNode } from 'react'

export interface ChildItem {
  /** Stays the same when siblings come and go. */
  key: string
  node: ReactNode
}

/** The children that render something, with those of fragments in their place. */
export function childItems(children: ReactNode, prefix = ''): ChildItem[] {
  return Children.toArray(children).flatMap((node, index) => {
    const key = `${prefix}${isValidElement(node) ? node.key : index}`
    return isValidElement<PropsWithChildren>(node) && node.type === Fragment ? childItems(node.props.children, `${key}/`) : [{ key, node }]
  })
}
