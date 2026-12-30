import { afterEach, beforeEach, expect, it, jest } from '@jest/globals'
import { act, cleanup, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'
import { ThemeProvider } from '../../../../theming'
import { createToastManager, recordOf } from '../../lib/create-toast-manager'
import { useToastStack } from '../use-toast-stack'

const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider>{children}</ThemeProvider>

beforeEach(() => {
  jest.useFakeTimers()
})
afterEach(async () => {
  await cleanup()
  jest.useRealTimers()
})

/** Runs what waits for the UI thread, and the frames after it. */
async function draw() {
  for (let frame = 0; frame < 4; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}

it('forgets the height of a toast once it is neither open nor drawn', async () => {
  const manager = createToastManager()
  manager.add({})
  const { toasts } = manager
  const [toast] = toasts
  const { key } = recordOf(toast!)
  const items = [{ key, toast: toast!, index: 0, leaving: false }]
  const open = { items, toasts, spread: false }
  const { result, rerender } = await renderHook(useToastStack, { wrapper, initialProps: open })
  const isMeasured = async () => {
    await rerender({ ...open })
    await draw()
    return key in result.current.places.value
  }
  await act(async () => result.current.measure(key, 50))
  expect(await isMeasured()).toBe(true)

  // Pushed back, and then on its way out
  await rerender({ ...open, items: [] })
  expect(await isMeasured()).toBe(true)
  await rerender({ ...open, toasts: [] })
  expect(await isMeasured()).toBe(true)

  await rerender({ ...open, items: [], toasts: [] })
  expect(await isMeasured()).toBe(false)
})
