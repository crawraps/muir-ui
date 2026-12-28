import { afterEach, describe, expect, it, jest } from '@jest/globals'
import { cleanup, render } from '@testing-library/react-native'
import { StrictMode } from 'react'
import { modalStack } from '../model/modal-stack'
import { ModalEntry } from '../ui/modal-entry'

describe('ModalEntry', () => {
  // Each test starts with an empty stack
  afterEach(async () => {
    await cleanup()
    expect(modalStack.size).toBe(0)
  })

  it('is on the stack while open, not while it is drawn closing', async () => {
    const { rerender } = await render(<ModalEntry close={jest.fn()} dismissible open />)
    expect(modalStack.size).toBe(1)

    await rerender(<ModalEntry close={jest.fn()} dismissible open={false} />)
    expect(modalStack.size).toBe(0)

    await rerender(<ModalEntry close={jest.fn()} dismissible open />)
    expect(modalStack.size).toBe(1)
  })

  it('leaves the stack when it unmounts open', async () => {
    const { unmount } = await render(<ModalEntry close={jest.fn()} dismissible open />)
    await unmount()

    expect(modalStack.size).toBe(0)
  })

  it('is on the stack once in Strict Mode', async () => {
    await render(
      <StrictMode>
        <ModalEntry close={jest.fn()} dismissible open />
      </StrictMode>,
    )

    expect(modalStack.size).toBe(1)
  })

  it('uses the props of the last render', async () => {
    const close = jest.fn()
    const back = jest.fn()
    const { rerender } = await render(<ModalEntry close={close} dismissible={false} open />)
    modalStack.closeTop()
    expect(close).not.toHaveBeenCalled()

    await rerender(<ModalEntry back={back} close={close} dismissible={false} open />)
    modalStack.closeTop()
    expect(back).toHaveBeenCalledTimes(1)

    await rerender(<ModalEntry close={close} dismissible open />)
    modalStack.closeTop()
    expect(back).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledTimes(1)
  })
})
