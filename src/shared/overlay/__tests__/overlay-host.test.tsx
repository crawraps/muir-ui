import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, renderHook, resetToDefaults, screen } from '@testing-library/react-native'
import { createContext, type ReactNode, StrictMode, useContext } from 'react'
import { BackHandler, Pressable, Text, View } from 'react-native'
import { modalStack } from '../../../index'
import { ModalEntry } from '../../modal-stack'
import { type ModalProps, ModalScope, OverlayHost, type OverlayHostProps, OverlayPortal, useCloseModal, useModalState, useOverlay } from '..'

type TestModalProps = Pick<ModalProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'onBack' | 'allowDismissing' | 'children'> & { name: string }

/** The smallest modal: what a sheet and a dialog have in common. */
function Modal({ name, allowDismissing = true, onBack, children, ...props }: TestModalProps) {
  const { open, mounted, setOpen, finishClosing } = useModalState(props)
  if (!mounted) return null
  return (
    <OverlayPortal layer='modal'>
      <ModalScope close={reason => setOpen(false, reason)}>
        <ModalEntry back={onBack} close={() => setOpen(false, 'back')} dismissible={allowDismissing} open={open} />
        <View testID={name}>
          <Pressable onPress={finishClosing} testID={`${name} ended`} />
          {children}
        </View>
      </ModalScope>
    </OverlayPortal>
  )
}

const Name = createContext('none')

function Greeting() {
  return <Text>{useContext(Name)}</Text>
}

function CloseButton() {
  const close = useCloseModal()
  return (
    <>
      <Pressable onPress={() => close()} testID='close' />
      <Pressable onPress={() => close('trigger')} testID='close with a reason' />
    </>
  )
}

const host = (children: ReactNode, props: Partial<OverlayHostProps> = {}) => (
  <OverlayHost closeLabel='Close' {...props}>
    <View testID='app' />
    {children}
  </OverlayHost>
)

// As in React Native's BackHandler.android.js: latest first, until one returns true
let backListeners: (() => boolean | null | undefined)[] = []
const pressBack = () => act(() => [...backListeners].reverse().some(listener => listener()))

/** Whether a screen reader is kept from a view by its nearest wrapper that can hide. */
function hidden(testID: string) {
  let view = screen.getByTestId(testID).parent
  while (view && view.props.accessibilityElementsHidden === undefined) view = view.parent
  const { accessibilityElementsHidden, importantForAccessibility } = view?.props ?? {}
  expect(importantForAccessibility).toBe(accessibilityElementsHidden ? 'no-hide-descendants' : 'auto')
  return accessibilityElementsHidden
}

beforeEach(() => {
  // The mock of teleport draws a portal in place, inside the hidden app
  configure({ defaultIncludeHiddenElements: true })
  backListeners = []
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_, listener) => {
    const add = listener as () => boolean
    backListeners.push(add)
    return { remove: () => void backListeners.splice(backListeners.indexOf(add), 1) }
  })
})

afterEach(async () => {
  await cleanup()
  expect(modalStack.size).toBe(0)
  expect(backListeners).toHaveLength(0)
  jest.mocked(BackHandler.addEventListener).mockRestore()
  resetToDefaults()
})

describe('OverlayHost', () => {
  it('gives its close label to the overlays', async () => {
    const { result } = await renderHook(useOverlay, { wrapper: ({ children }: { children: ReactNode }) => host(children) })

    expect(result.current.closeLabel).toBe('Close')
  })

  it('names its slots apart from those of another host, with toasts over modals', async () => {
    await render(
      <>
        {host(null)}
        {host(null)}
      </>,
    )
    const names = screen.container.queryAll(node => node.type === 'PortalHost').map(node => node.props.name)

    expect(names).toHaveLength(4)
    expect(new Set(names).size).toBe(4)
    expect(names[0]).toMatch(/modal$/)
    expect(names[1]).toMatch(/toast$/)
  })
})

describe('back', () => {
  it('closes the open modal; with none open there is no listener', async () => {
    const onOpenChange = jest.fn()
    const { rerender } = await render(host(null))
    expect(backListeners).toHaveLength(0)

    await rerender(host(<Modal defaultOpen name='sheet' onOpenChange={onOpenChange} />))
    expect(backListeners).toHaveLength(1)

    expect(await pressBack()).toBe(true)
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
    // Still drawn, already off the stack
    expect(screen.getByTestId('sheet')).toBeTruthy()
    expect(backListeners).toHaveLength(0)
    expect(await pressBack()).toBe(false)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })

  it('a closing modal has left the stack', async () => {
    const first = jest.fn()
    const second = jest.fn()
    await render(
      host(
        <>
          <Modal defaultOpen name='first' onOpenChange={first} />
          <Modal defaultOpen name='second' onOpenChange={second} />
        </>,
      ),
    )
    await act(() => modalStack.closeTop())
    expect([first, second].map(onOpenChange => onOpenChange.mock.calls.length)).toEqual([0, 1])

    await act(() => modalStack.closeTop())
    expect([first, second].map(onOpenChange => onOpenChange.mock.calls.length)).toEqual([1, 1])
  })

  it('two presses before a render close only the newest modal, once', async () => {
    const first = jest.fn()
    const second = jest.fn()
    await render(
      host(
        <>
          <Modal defaultOpen name='first' onOpenChange={first} />
          <Modal defaultOpen name='second' onOpenChange={second} />
        </>,
      ),
    )
    await act(() => {
      modalStack.closeTop()
      modalStack.closeTop()
    })

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('a refused close keeps the modal on the stack', async () => {
    const onOpenChange = jest.fn()
    await render(host(<Modal name='sheet' onOpenChange={onOpenChange} open />))
    await pressBack()
    await pressBack()

    expect(onOpenChange).toHaveBeenCalledTimes(2)
    expect(modalStack.size).toBe(1)
  })

  it('is taken, and does nothing, while the modal cannot be dismissed', async () => {
    const onOpenChange = jest.fn()
    await render(host(<Modal allowDismissing={false} defaultOpen name='sheet' onOpenChange={onOpenChange} />))

    expect(await pressBack()).toBe(true)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('goes to `onBack` instead, even while the modal cannot be dismissed', async () => {
    const onBack = jest.fn()
    const onOpenChange = jest.fn()
    await render(host(<Modal allowDismissing={false} defaultOpen name='sheet' onBack={onBack} onOpenChange={onOpenChange} />))
    await pressBack()

    expect(onBack).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('is never listened to when `external`', async () => {
    await render(host(<Modal defaultOpen name='sheet' />, { back: 'external' }))

    expect(modalStack.size).toBe(1)
    expect(BackHandler.addEventListener).not.toHaveBeenCalled()
  })

  it('one press closes one modal with two hosts', async () => {
    const first = jest.fn()
    const second = jest.fn()
    await render(
      <>
        {host(<Modal defaultOpen name='first' onOpenChange={first} />)}
        {host(<Modal defaultOpen name='second' onOpenChange={second} />)}
      </>,
    )
    await pressBack()
    expect([first, second].map(onOpenChange => onOpenChange.mock.calls.length)).toEqual([0, 1])

    await pressBack()
    expect([first, second].map(onOpenChange => onOpenChange.mock.calls.length)).toEqual([1, 1])
  })

  it('closes a modal inside another first, also when both open at once in Strict Mode', async () => {
    const outer = jest.fn()
    const inner = jest.fn()
    await render(
      <StrictMode>
        {host(
          <Modal defaultOpen name='outer' onOpenChange={outer}>
            <Modal defaultOpen name='inner' onOpenChange={inner} />
          </Modal>,
        )}
      </StrictMode>,
    )
    expect(modalStack.size).toBe(2)
    expect(backListeners).toHaveLength(1)
    await pressBack()

    expect(inner).toHaveBeenCalledTimes(1)
    expect(outer).not.toHaveBeenCalled()
  })
})

describe('OverlayPortal', () => {
  it('content under an open modal is hidden from screen readers', async () => {
    await render(host(<Modal defaultOpen name='sheet' />))
    expect(hidden('app')).toBe(true)
    expect(hidden('sheet')).toBe(false)

    await pressBack()
    await fireEvent.press(screen.getByTestId('sheet ended'))
    expect(screen.queryByTestId('sheet')).toBeNull()
    expect(hidden('app')).toBe(false)
  })

  it('a modal under another is hidden too, until that one is gone', async () => {
    await render(
      <StrictMode>
        {host(
          <Modal defaultOpen name='outer'>
            <Modal defaultOpen name='inner' />
          </Modal>,
        )}
      </StrictMode>,
    )
    expect([hidden('app'), hidden('outer'), hidden('inner')]).toEqual([true, true, false])

    await pressBack()
    await fireEvent.press(screen.getByTestId('inner ended'))
    expect([hidden('app'), hidden('outer')]).toEqual([true, false])
  })

  it('a toast hides nothing', async () => {
    await render(
      host(
        <OverlayPortal layer='toast'>
          <View testID='toast' />
        </OverlayPortal>,
      ),
    )
    expect(hidden('app')).toBe(false)
  })

  it('shows the app again when an open modal unmounts', async () => {
    const { rerender } = await render(host(<Modal defaultOpen name='sheet' />))
    await rerender(host(null))

    expect(hidden('app')).toBe(false)
    expect(modalStack.size).toBe(0)
  })

  it('keeps the context it was written in', async () => {
    await render(
      host(
        <Name value='Ada'>
          <OverlayPortal layer='modal'>
            <Greeting />
          </OverlayPortal>
        </Name>,
      ),
    )

    expect(screen.getByText('Ada')).toBeTruthy()
  })

  it('without an OverlayHost says what to do', async () => {
    await expect(async () => {
      await render(<OverlayPortal layer='modal'>{null}</OverlayPortal>)
    }).rejects.toThrow('OverlayHost')
  })
})

describe('useCloseModal', () => {
  it.each([
    ['close', 'close'],
    ['close with a reason', 'trigger'],
  ])('closes the modal it is in: %s', async (testID, reason) => {
    const outer = jest.fn()
    const inner = jest.fn()
    await render(
      host(
        <Modal defaultOpen name='outer' onOpenChange={outer}>
          <Modal allowDismissing={false} defaultOpen name='inner' onOpenChange={inner}>
            <CloseButton />
          </Modal>
        </Modal>,
      ),
    )
    await fireEvent.press(screen.getByTestId(testID))

    expect(inner.mock.calls).toEqual([[false, reason]])
    expect(outer).not.toHaveBeenCalled()
  })

  it('outside a modal says what to do', async () => {
    await expect(async () => {
      await render(host(<CloseButton />))
    }).rejects.toThrow('inside a')
  })
})
