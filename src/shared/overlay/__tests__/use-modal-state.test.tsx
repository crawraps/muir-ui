import { describe, expect, it, jest } from '@jest/globals'
import { act, renderHook } from '@testing-library/react-native'
import { StrictMode, useState } from 'react'
import { type ModalStateOptions, useModalState } from '../model/use-modal-state'

const renderState = (initialProps: ModalStateOptions) => renderHook((props: ModalStateOptions) => useModalState(props), { initialProps, wrapper: StrictMode })

describe('useModalState', () => {
  it('starts closed, or as `defaultOpen` says', async () => {
    const closed = await renderState({})
    expect(closed.result.current).toMatchObject({ open: false, mounted: false })

    const open = await renderState({ defaultOpen: true })
    expect(open.result.current).toMatchObject({ open: true, mounted: true })
  })

  it('closing keeps it mounted until it ends', async () => {
    const onOpenChangeComplete = jest.fn()
    const { result } = await renderState({ defaultOpen: true, onOpenChangeComplete })
    await act(() => result.current.finishOpening())
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await act(() => result.current.setOpen(false, 'close'))
    expect(result.current).toMatchObject({ open: false, mounted: true })
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(1)

    await act(() => {
      result.current.finishClosing()
      result.current.finishClosing()
    })
    expect(result.current).toMatchObject({ open: false, mounted: false })
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
  })

  it('closes once', async () => {
    const onOpenChange = jest.fn()
    const { result } = await renderState({ defaultOpen: true, onOpenChange })
    await act(() => {
      result.current.setOpen(false, 'back')
      result.current.setOpen(false, 'back')
    })
    await act(() => result.current.setOpen(false, 'scrim'))

    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
  })

  it('reopens while closing, and the end of the closing is ignored', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    const { result } = await renderState({ defaultOpen: true, onOpenChange, onOpenChangeComplete })
    await act(() => result.current.setOpen(false, 'close'))
    await act(() => result.current.setOpen(true, 'trigger'))
    await act(() => result.current.finishClosing())
    expect(result.current).toMatchObject({ open: true, mounted: true })
    expect(onOpenChangeComplete).not.toHaveBeenCalled()

    await act(() => result.current.finishOpening())
    expect(onOpenChange.mock.calls).toEqual([
      [false, 'close'],
      [true, 'trigger'],
    ])
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])
  })

  it('the end of an opening that a closing cut short is ignored', async () => {
    const onOpenChangeComplete = jest.fn()
    const { result } = await renderState({ defaultOpen: true, onOpenChangeComplete })
    await act(() => result.current.setOpen(false, 'close'))
    await act(() => result.current.finishOpening())

    expect(onOpenChangeComplete).not.toHaveBeenCalled()
  })

  it('completes nothing before it first opens', async () => {
    const onOpenChangeComplete = jest.fn()
    const { result } = await renderState({ onOpenChangeComplete })
    await act(() => result.current.finishClosing())

    expect(onOpenChangeComplete).not.toHaveBeenCalled()
  })

  it('keeps its functions between renders', async () => {
    const { result, rerender } = await renderState({ defaultOpen: true })
    const { setOpen, finishOpening, finishClosing } = result.current
    await rerender({ onOpenChange: jest.fn() })

    expect(result.current.setOpen).toBe(setOpen)
    expect(result.current.finishOpening).toBe(finishOpening)
    expect(result.current.finishClosing).toBe(finishClosing)
  })

  it('ignores the end of an animation after it unmounts while closing', async () => {
    const onOpenChangeComplete = jest.fn()
    const { result, unmount } = await renderState({ defaultOpen: true, onOpenChangeComplete })
    await act(() => result.current.setOpen(false, 'close'))
    await unmount()
    await act(() => result.current.finishClosing())

    expect(onOpenChangeComplete).not.toHaveBeenCalled()
  })

  it('a parent that starts controlling it decides', async () => {
    const onOpenChange = jest.fn()
    const { result, rerender } = await renderState({ defaultOpen: true, onOpenChange })
    await rerender({ open: false, onOpenChange })
    expect(result.current).toMatchObject({ open: false, mounted: true })

    await act(() => result.current.setOpen(true, 'trigger'))
    expect(result.current.open).toBe(false)
    expect(onOpenChange.mock.calls).toEqual([[true, 'trigger']])
  })

  it.each([true, false])('stays as it was when its parent stops controlling it: open %s', async open => {
    const onOpenChange = jest.fn()
    const { result, rerender } = await renderState({ defaultOpen: !open, open, onOpenChange })
    await rerender({ defaultOpen: !open, onOpenChange })
    expect(result.current.open).toBe(open)
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(() => result.current.setOpen(!open, 'trigger'))
    expect(result.current.open).toBe(!open)
  })

  describe('controlled', () => {
    it('a controlled modal that is not closed stays open, says so, and can be asked again', async () => {
      const onOpenChange = jest.fn()
      const onCloseRefused = jest.fn()
      const { result } = await renderState({ open: true, onOpenChange, onCloseRefused })
      await act(() => {
        result.current.setOpen(false, 'drag')
        result.current.setOpen(false, 'drag')
      })
      expect(onOpenChange.mock.calls).toEqual([[false, 'drag']])
      expect(onCloseRefused).toHaveBeenCalledTimes(1)
      expect(result.current).toMatchObject({ open: true, mounted: true })

      await act(() => result.current.setOpen(false, 'back'))
      expect(onOpenChange.mock.calls).toEqual([
        [false, 'drag'],
        [false, 'back'],
      ])
      expect(onCloseRefused).toHaveBeenCalledTimes(2)
    })

    it('a parent that closes it refuses nothing', async () => {
      const onCloseRefused = jest.fn()
      const { result } = await renderHook(() => {
        const [open, setOpen] = useState(true)
        return useModalState({ open, onOpenChange: setOpen, onCloseRefused })
      })
      await act(() => result.current.setOpen(false, 'drag'))
      expect(result.current).toMatchObject({ open: false, mounted: true })

      await act(() => result.current.setOpen(true, 'trigger'))
      expect(result.current.open).toBe(true)
      expect(onCloseRefused).not.toHaveBeenCalled()
    })

    it('a parent that closes it later refuses first', async () => {
      const onCloseRefused = jest.fn()
      const { result, rerender } = await renderState({ open: true, onCloseRefused })
      await act(() => result.current.setOpen(false, 'close'))
      expect(onCloseRefused).toHaveBeenCalledTimes(1)

      await rerender({ open: false, onCloseRefused })
      expect(result.current).toMatchObject({ open: false, mounted: true })
      await rerender({ open: true, onCloseRefused })
      expect(onCloseRefused).toHaveBeenCalledTimes(1)
    })

    it('closes with its parent, without asking', async () => {
      const onOpenChange = jest.fn()
      const { result, rerender } = await renderState({ open: true, onOpenChange })
      await rerender({ open: false, onOpenChange })
      expect(result.current).toMatchObject({ open: false, mounted: true })

      await act(() => result.current.finishClosing())
      expect(result.current.mounted).toBe(false)
      expect(onOpenChange).not.toHaveBeenCalled()
    })
  })
})
