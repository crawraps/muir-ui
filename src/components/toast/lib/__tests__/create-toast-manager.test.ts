import { describe, expect, it, jest } from '@jest/globals'
import type { ToastManager } from '../../model/properties'
import { createToastManager, isLive, recordOf } from '../create-toast-manager'

const titles = ({ toasts }: ToastManager) => toasts.map(({ title }) => title)

describe('add', () => {
  it('puts the newest first, and returns ids that differ', () => {
    const manager = createToastManager()
    const first = manager.add({ title: 'first' })
    const second = manager.add({ title: 'second' })
    expect(first).not.toBe(second)
    expect(manager.toasts.map(({ id }) => id)).toEqual([second, first])
    expect(titles(manager)).toEqual(['second', 'first'])
  })

  it('keeps a given id, and never makes up one that is taken', () => {
    const manager = createToastManager()
    const made = Number(manager.add({}).match(/\d+/)![0])
    const taken = [1, 2, 3].map(step => manager.add({ id: `toast-${made + step}` }))
    expect(taken).toContain(`toast-${made + 1}`)
    const next = Array.from({ length: 4 }, () => manager.add({}))
    expect(new Set(manager.toasts.map(({ id }) => id)).size).toBe(8)
    expect(next.some(id => taken.includes(id))).toBe(false)
  })

  it('merges the given options over an open toast with the same id, in place', () => {
    const manager = createToastManager()
    const onClose = jest.fn()
    manager.add({ id: 'a', title: 'a', description: 'old', onClose })
    manager.add({ id: 'b', title: 'b' })
    expect(manager.add({ id: 'a', title: 'new', description: undefined, onClose: undefined })).toBe('a')

    expect(titles(manager)).toEqual(['b', 'new'])
    expect(manager.toasts[1]!.description).toBe('old')
    expect(onClose).not.toHaveBeenCalled()
    manager.close('a')
    manager.close('a')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('a given onClose takes the place of the old one, which never runs', () => {
    const manager = createToastManager()
    const onClose = jest.fn()
    const next = jest.fn()
    manager.add({ id: 'a', onClose })
    manager.add({ id: 'a', onClose: next })
    manager.close('a')
    expect(onClose).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('makes an open toast a new one in the same place, while update keeps it', () => {
    const manager = createToastManager()
    manager.add({ id: 'a' })
    const [first] = manager.toasts
    manager.update('a', { title: 'updated' })
    expect(isLive(manager, first!)).toBe(true)
    manager.add({ id: 'a' })
    expect(isLive(manager, first!)).toBe(false)
    expect(recordOf(manager.toasts[0]!).key).toBe(recordOf(first!).key)
  })
})

describe('update', () => {
  it('changes only what it is given, and keeps the id and the place', () => {
    const manager = createToastManager()
    manager.add({ id: 'a', title: 'a', description: 'text' })
    manager.add({ id: 'b' })
    manager.update('a', { id: 'c', title: 'new', description: undefined })
    expect(manager.toasts[1]).toEqual({ id: 'a', title: 'new', description: 'text' })
  })

  it('does nothing with an unknown id', () => {
    const manager = createToastManager()
    manager.add({ id: 'a' })
    const { toasts } = manager
    const listener = jest.fn()
    manager.subscribe(listener)
    manager.update('b', { title: 'new' })
    manager.close('b')
    expect(manager.toasts).toBe(toasts)
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('close', () => {
  it('closes one, or all without an id, and runs onClose once', () => {
    const manager = createToastManager()
    const closed: string[] = []
    for (const id of ['a', 'b', 'c']) manager.add({ id, onClose: () => closed.push(id) })
    manager.close('b')
    manager.close('b')
    expect(closed).toEqual(['b'])
    expect(manager.toasts.map(({ id }) => id)).toEqual(['c', 'a'])

    manager.close()
    manager.close()
    expect(manager.toasts).toEqual([])
    expect([...closed].sort()).toEqual(['a', 'b', 'c'])
  })

  it('has already closed the toast when onClose runs', () => {
    const manager = createToastManager()
    const seen: number[] = []
    const id = manager.add({
      onClose() {
        seen.push(manager.toasts.length)
        manager.close(id)
        manager.add({ id, title: 'again' })
      },
    })
    manager.close(id)
    expect(seen).toEqual([0])
    expect(titles(manager)).toEqual(['again'])
  })

  it('closes every toast although an onClose throws, and does not hide the error', () => {
    const manager = createToastManager()
    const onClose = jest.fn()
    const listener = jest.fn()
    manager.add({ onClose })
    manager.add({
      onClose() {
        throw new Error('broken')
      },
    })
    manager.subscribe(listener)
    expect(() => manager.close()).toThrow('broken')
    expect(manager.toasts).toEqual([])
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('subscribe', () => {
  it('tells of every change until it is unsubscribed', () => {
    const manager = createToastManager()
    const listener = jest.fn()
    const unsubscribe = manager.subscribe(listener)
    manager.add({ id: 'a' })
    manager.update('a', { title: 'a' })
    manager.close('a')
    manager.close()
    expect(listener).toHaveBeenCalledTimes(3)
    unsubscribe()
    manager.add({})
    expect(listener).toHaveBeenCalledTimes(3)
  })

  it('gives the same immutable list between changes', () => {
    const manager = createToastManager()
    manager.add({ id: 'a', title: 'a' })
    const { toasts } = manager
    expect(manager.toasts).toBe(toasts)
    manager.update('a', { title: 'new' })
    expect(manager.toasts).not.toBe(toasts)
    expect(toasts).toEqual([{ id: 'a', title: 'a' }])
  })

  it('lets a listener add, update and close', () => {
    const manager = createToastManager()
    const last: unknown[] = []
    manager.subscribe(() => {
      if (manager.toasts.some(({ id }) => id === 'b')) return
      manager.add({ id: 'b' })
      manager.update('a', { title: 'new' })
      manager.close('a')
    })
    manager.subscribe(() => last.push(manager.toasts.map(({ id }) => id)))
    manager.add({ id: 'a' })
    expect(manager.toasts.map(({ id }) => id)).toEqual(['b'])
    expect(last.at(-1)).toEqual(['b'])
  })

  it('tells the other listeners although one throws', () => {
    const manager = createToastManager()
    const listener = jest.fn()
    manager.subscribe(() => {
      throw new Error('broken')
    })
    manager.subscribe(listener)
    expect(() => manager.add({})).toThrow('broken')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(manager.toasts).toHaveLength(1)
  })
})
