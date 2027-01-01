import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, renderHook, resetToDefaults, screen } from '@testing-library/react-native'
import { createContext, Fragment, type ReactNode, StrictMode, useContext, useEffect } from 'react'
import { BackHandler, Platform, Pressable, Text, View } from 'react-native'
import { type EffectsQuality, modalStack, type ThemeContextValue, ThemeProvider, useTheme } from '../../../index'
import { ModalEntry } from '../../modal-stack'
import { type BlurTargetProps, type ModalProps, ModalScope, OverlayHost, type OverlayHostProps, OverlayPortal, useCloseModal, useModalState, useOverlay } from '..'
import { useScrimEffects } from '../model/scrim-effects'

type TestModalProps = Pick<ModalProps, 'open' | 'defaultOpen' | 'onOpenChange' | 'onOpenChangeComplete' | 'onBack' | 'allowDismissing' | 'children'> & { name: string }

/** The smallest modal: what a sheet and a dialog have in common. */
function Modal({ name, allowDismissing = true, onBack, children, ...props }: TestModalProps) {
  const { open, mounted, setOpen, finishClosing } = useModalState(props)
  if (!mounted) return null
  return (
    <OverlayPortal layer='modal' open={open}>
      <ModalScope close={reason => setOpen(false, reason)}>
        <ModalEntry back={onBack} close={() => setOpen(false, 'back')} dismissible={allowDismissing} open={open} />
        <View testID={name}>
          <Pressable onPress={() => setOpen(true, 'trigger')} testID={`${name} reopen`} />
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

const Backdrop = () => null
const AndroidBackdrop = Object.assign(() => null, { Target: (props: BlurTargetProps) => <View {...props} testID='target' /> })

let theme: ThemeContextValue

function Blurs() {
  theme = useTheme()
  const { blurs, fills } = useScrimEffects()
  return (
    <>
      <Text testID='blurs'>{String(blurs)}</Text>
      <Text testID='fills'>{String(fills)}</Text>
    </>
  )
}

const host = (children: ReactNode, props: Partial<OverlayHostProps> = {}) => (
  <ThemeProvider>
    <OverlayHost closeLabel='Close' {...props}>
      <View testID='app' />
      {children}
    </OverlayHost>
  </ThemeProvider>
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

const slots = () => screen.container.queryAll(node => node.type === 'PortalHost').map(node => node.props.name as string)

/** Where a modal is drawn among the slots: a higher one is above. */
function depth(testID: string) {
  let view = screen.getByTestId(testID).parent
  while (view && view.type !== 'Portal') view = view.parent
  const index = slots().indexOf(view?.props.hostName)
  expect(index).toBeGreaterThanOrEqual(0)
  return index
}

/** Shows how often it was mounted. */
function Mounts({ onMount }: { onMount(): void }) {
  useEffect(() => onMount(), [onMount])
  return null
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
    const names = slots()
    const half = names.length / 2

    expect(new Set(names).size).toBe(names.length)
    for (const own of [names.slice(0, half), names.slice(half)]) {
      expect(own.filter(name => name.endsWith('toast'))).toEqual([own.at(-1)])
    }
  })
})

describe('how scrims blur', () => {
  it.each<['android' | 'ios', number, EffectsQuality, string, string]>([
    ['android', 31, 'high', 'no component', 'layers'],
    ['android', 31, 'high', 'a component', 'layers'],
    ['android', 31, 'low', 'no component', 'null'],
    // The person can pick high effects there too
    ['android', 30, 'high', 'no component', 'null'],
    ['android', 30, 'high', 'a component', 'null'],
    ['ios', 26, 'high', 'no component', 'null'],
    ['ios', 26, 'high', 'a component', 'backdrop'],
    ['ios', 26, 'low', 'a component', 'null'],
  ])('on %s %d with %s effects and %s to blur with: %s', async (os, version, quality, component, blurs) => {
    const platform = jest.replaceProperty(Platform, 'OS', os)
    const release = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version)
    await render(
      <ThemeProvider defaultEffectsQuality={quality}>
        <OverlayHost blur={component === 'a component' ? Backdrop : undefined} closeLabel='Close'>
          <Blurs />
        </OverlayHost>
      </ThemeProvider>,
    )

    expect(screen.getByTestId('blurs')).toHaveTextContent(blurs)
    platform.restore()
    release.mockRestore()
  })
})

describe('what small overlays blur', () => {
  let restore: (() => void)[] = []
  const on = (os: 'android' | 'ios', version: number) => {
    const platform = jest.replaceProperty(Platform, 'OS', os)
    const release = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(version)
    restore = [() => platform.restore(), () => release.mockRestore()]
  }
  afterEach(() => {
    for (const undo of restore) undo()
    restore = []
  })

  const components = { none: undefined, plain: Backdrop, 'with a target': AndroidBackdrop }

  it.each<['android' | 'ios', number, EffectsQuality, keyof typeof components, boolean, boolean]>([
    ['android', 31, 'high', 'with a target', true, true],
    // Wrapped all the same, or the app would mount anew as the effects change
    ['android', 31, 'low', 'with a target', true, false],
    ['android', 31, 'high', 'plain', false, false],
    ['android', 31, 'high', 'none', false, false],
    ['android', 30, 'high', 'with a target', false, false],
    ['ios', 26, 'high', 'with a target', false, true],
    ['ios', 26, 'high', 'plain', false, true],
    ['ios', 26, 'low', 'plain', false, false],
    ['ios', 26, 'high', 'none', false, false],
  ])('on %s %d with %s effects and a component: %s', async (os, version, quality, component, wrapped, fills) => {
    on(os, version)
    await render(
      <ThemeProvider defaultEffectsQuality={quality}>
        <OverlayHost blur={components[component]} closeLabel='Close'>
          <Blurs />
        </OverlayHost>
      </ThemeProvider>,
    )

    expect(screen.queryByTestId('target') !== null).toBe(wrapped)
    expect(screen.getByTestId('fills')).toHaveTextContent(String(fills))
  })

  it('on Android is the app and the modals, and not the toasts', async () => {
    on('android', 31)
    await render(host(null, { blur: AndroidBackdrop }))
    const target = screen.getByTestId('target')
    const inside = target.queryAll(node => node.type === 'PortalHost').map(node => node.props.name as string)

    expect(target).toContainElement(screen.getByTestId('app'))
    expect(inside).toEqual(slots().slice(0, -1))
    expect(slots().at(-1)).toMatch(/toast$/)
    expect(target).toHaveStyle({ flex: 1 })
  })

  it('on Android keeps the app mounted as the effects change', async () => {
    on('android', 31)
    const onMount = jest.fn()
    await render(
      <ThemeProvider defaultEffectsQuality='high'>
        <OverlayHost blur={AndroidBackdrop} closeLabel='Close'>
          <Mounts onMount={onMount} />
          <Blurs />
        </OverlayHost>
      </ThemeProvider>,
    )
    await act(() => theme.setEffectsQuality('low'))
    expect(screen.getByTestId('fills')).toHaveTextContent('false')
    await act(() => theme.setEffectsQuality('high'))

    expect(screen.getByTestId('fills')).toHaveTextContent('true')
    expect(onMount).toHaveBeenCalledTimes(1)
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
    expect([hidden('app'), hidden('sheet')]).toEqual([false, true])
    await fireEvent.press(screen.getByTestId('sheet ended'))
    expect(screen.queryByTestId('sheet')).toBeNull()
    expect(hidden('app')).toBe(false)
  })

  it('a modal under another is hidden too, until that one starts closing', async () => {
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
    expect([hidden('app'), hidden('outer'), hidden('inner')]).toEqual([true, false, true])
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

  it.each([
    ['plain', Fragment],
    ['Strict Mode', StrictMode],
  ])('draws modals opened together in the order of the stack: %s', async (_, Wrapper) => {
    const names = ['first', 'inner', 'innermost', 'second', 'third', 'fourth']
    await render(
      <Wrapper>
        {host(
          <>
            <Modal defaultOpen name='first' />
            <Modal defaultOpen name='second'>
              <Modal defaultOpen name='inner'>
                <Modal defaultOpen name='innermost' />
              </Modal>
            </Modal>
            <Modal defaultOpen name='third' />
            <Modal defaultOpen name='fourth' />
          </>,
        )}
      </Wrapper>,
    )
    expect(new Set(names.map(depth)).size).toBe(names.length)
    expect(depth('first')).toBeLessThan(depth('second'))
    expect(depth('second')).toBeLessThan(depth('third'))
    expect(depth('third')).toBeLessThan(depth('fourth'))
    expect(depth('second')).toBeLessThan(depth('inner'))
    expect(depth('inner')).toBeLessThan(depth('innermost'))
    expect(slots().at(-1)).toMatch(/toast$/)

    // Back goes from the top down
    const byDepth = [...names].sort((a, b) => depth(b) - depth(a))
    for (const name of byDepth) {
      expect(hidden(name)).toBe(false)
      await pressBack()
      expect(hidden(name)).toBe(true)
    }
  })

  it('keeps the order when a modal is swapped for another with one open inside', async () => {
    const inner = <Modal defaultOpen name='inner' />
    const { rerender } = await render(
      host(
        <Modal defaultOpen key='sheet' name='sheet'>
          {inner}
        </Modal>,
      ),
    )
    await rerender(
      host(
        <Modal defaultOpen key='dialog' name='dialog'>
          {inner}
        </Modal>,
      ),
    )
    expect(screen.queryByTestId('sheet')).toBeNull()
    expect(depth('dialog')).toBeLessThan(depth('inner'))
    expect([hidden('dialog'), hidden('inner')]).toEqual([true, false])
  })

  it('has slots ready before a modal opens, and uses them again', async () => {
    const { rerender } = await render(host(null))
    const ready = slots()
    for (let round = 0; round < 3; round += 1) {
      await rerender(host(<Modal defaultOpen name='sheet' />))
      expect(ready.slice(0, -1)).toContain(slots()[depth('sheet')])
      await rerender(host(null))
    }
    expect(slots().length).toBeLessThanOrEqual(ready.length + 1)
  })

  it('another modal opening and going leaves one alone', async () => {
    const onMount = jest.fn()
    const first = (
      <Modal defaultOpen key='first' name='first'>
        <Mounts onMount={onMount} />
      </Modal>
    )
    const { rerender } = await render(host([first]))
    const before = depth('first')
    await rerender(host([first, <Modal defaultOpen key='second' name='second' />]))
    expect(depth('first')).toBe(before)
    await rerender(host([first]))

    expect(depth('first')).toBe(before)
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('another close label leaves the open modals where they are', async () => {
    const modals = (first: boolean, closeLabel: string) =>
      host(
        <>
          <Modal name='first' open={first} />
          <Modal name='second' open />
        </>,
        { closeLabel },
      )
    const { rerender } = await render(modals(false, 'Close'))
    await rerender(modals(true, 'Close'))
    const before = [depth('second'), depth('first')]
    await rerender(modals(true, 'Done'))

    expect(before[0]).toBeLessThan(before[1]!)
    expect([depth('second'), depth('first')]).toEqual(before)
  })

  it('is invisible until it is in its slot', async () => {
    await render(host(<Modal defaultOpen name='sheet' />))
    const [portal] = screen.container.queryAll(node => node.type === 'Portal')

    expect(portal).toHaveStyle({ opacity: 0 })
  })

  it('a modal reopened while closing goes above the others, without remounting', async () => {
    const onMount = jest.fn()
    await render(
      host(
        <>
          <Modal defaultOpen name='first'>
            <Mounts onMount={onMount} />
          </Modal>
          <Modal defaultOpen name='second' />
        </>,
      ),
    )
    await pressBack()
    await pressBack()
    await fireEvent.press(screen.getByTestId('second reopen'))
    expect(depth('first')).toBeLessThan(depth('second'))
    await fireEvent.press(screen.getByTestId('first reopen'))

    expect(depth('second')).toBeLessThan(depth('first'))
    expect([hidden('app'), hidden('second'), hidden('first')]).toEqual([true, true, false])
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('a modal and the one inside it, reopened together, keep their order', async () => {
    const modals = (open: boolean) =>
      host(
        <Modal name='outer' open={open}>
          <Modal name='inner' open={open} />
        </Modal>,
      )
    const { rerender } = await render(modals(true))
    await rerender(modals(false))
    await rerender(modals(true))

    expect(depth('outer')).toBeLessThan(depth('inner'))
    expect([hidden('outer'), hidden('inner')]).toEqual([true, false])
  })

  it('a modal reopened with none above it stays in its slot', async () => {
    await render(host(<Modal defaultOpen name='sheet' />))
    const before = depth('sheet')
    await pressBack()
    await fireEvent.press(screen.getByTestId('sheet reopen'))

    expect(depth('sheet')).toBe(before)
    expect([hidden('app'), hidden('sheet')]).toEqual([true, false])
  })

  it('a modal that unmounts while closing leaves nothing behind', async () => {
    const onOpenChangeComplete = jest.fn()
    const { rerender } = await render(host(<Modal defaultOpen name='sheet' onOpenChangeComplete={onOpenChangeComplete} />))
    await pressBack()
    await rerender(host(null))

    expect(hidden('app')).toBe(false)
    expect(modalStack.size).toBe(0)
    expect(onOpenChangeComplete).not.toHaveBeenCalled()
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
          <OverlayPortal layer='modal' open>
            <Greeting />
          </OverlayPortal>
        </Name>,
      ),
    )

    expect(screen.getByText('Ada')).toBeTruthy()
  })

  it('without an OverlayHost says what to do', async () => {
    await expect(async () => {
      await render(
        <OverlayPortal layer='modal' open>
          {null}
        </OverlayPortal>,
      )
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
