import { describe, expect, it, jest } from '@jest/globals'
import { modalStack, pushModal } from '../model/modal-stack'

function entry(dismissible: boolean, log: string[]) {
  return {
    close: () => log.push('close'),
    dismissible: () => dismissible,
    preview: () => ({
      progress: (progress: number) => log.push(`at ${progress}`),
      commit: () => log.push('commit'),
      cancel: () => log.push('cancel'),
    }),
  }
}

describe('modalStack', () => {
  it('a back gesture previews the newest modal and closes it on commit', () => {
    const log: string[] = []
    const remove = pushModal(entry(true, log))
    const preview = modalStack.previewTop()
    preview?.progress(0.5)
    preview?.commit()
    expect(log).toEqual(['at 0.5', 'commit', 'close'])
    remove()
  })

  it('a cancelled gesture leaves the modal open', () => {
    const log: string[] = []
    const remove = pushModal(entry(true, log))
    modalStack.previewTop()?.cancel()
    expect(log).toEqual(['cancel'])
    remove()
  })

  it('a modal that does not allow dismissing, or offers no preview, previews nothing', () => {
    const removeLocked = pushModal(entry(false, []))
    expect(modalStack.previewTop()).toBeNull()
    removeLocked()
    const remove = pushModal({ close: () => undefined, dismissible: () => true })
    expect(modalStack.previewTop()).toBeNull()
    remove()
  })

  it('a modal that takes back gets it instead of closing, also after a back gesture', () => {
    const log: string[] = []
    const remove = pushModal({ ...entry(false, log), back: () => log.push('back') })
    modalStack.closeTop()
    expect(log).toEqual(['back'])
    remove()
    const removeOpen = pushModal({ ...entry(true, log), back: () => log.push('back') })
    modalStack.previewTop()?.commit()
    expect(log).toEqual(['back', 'commit', 'back'])
    removeOpen()
  })

  it('a modal that closed during a back gesture gets no back from it', () => {
    const log: string[] = []
    const remove = pushModal({ ...entry(true, log), back: () => log.push('back') })
    const preview = modalStack.previewTop()
    remove()
    preview?.commit()
    expect(log).toEqual(['commit'])
  })

  it('tells its listeners of every open and close, and a modal leaves it once', () => {
    const listener = jest.fn()
    const unsubscribe = modalStack.subscribe(listener)
    const remove = pushModal(entry(true, []))
    expect(modalStack.size).toBe(1)
    remove()
    remove()
    expect(modalStack.size).toBe(0)
    expect(listener).toHaveBeenCalledTimes(2)

    unsubscribe()
    pushModal(entry(true, []))()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
