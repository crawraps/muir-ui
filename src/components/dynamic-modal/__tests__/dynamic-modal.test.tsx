import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, resetToDefaults, screen } from '@testing-library/react-native'
import { Activity, Fragment, type ReactElement, type ReactNode, StrictMode, useState } from 'react'
import { Dimensions, Pressable, View } from 'react-native'
import type { PanGestureActiveEvent, PanGestureConfig } from 'react-native-gesture-handler'
import {
  BottomSheetHost,
  Button,
  ConfirmDialog,
  DialogClose,
  DynamicModal,
  type DynamicModalProps,
  defaultTheme,
  type MotionStrength,
  modalStack,
  OverlayHost,
  ThemeProvider,
} from '../../../index'

type Pan = Partial<Record<'onActivate' | 'onUpdate' | 'onDeactivate', (event: PanGestureActiveEvent) => void>>
/** The last pan of a sheet's handle. */
const mockHandle: { pan?: Pan } = {}
jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual<typeof import('react-native-gesture-handler')>('react-native-gesture-handler')
  return {
    ...actual,
    usePanGesture(config: PanGestureConfig) {
      if (!config.failOffsetX) mockHandle.pan = config as Pan
      return actual.usePanGesture(config)
    },
  }
})

function App({ children, motion = 'none' }: { children?: ReactNode; motion?: MotionStrength }) {
  return (
    <ThemeProvider defaultMotionStrength={motion} key={motion}>
      <OverlayHost closeLabel='Close'>{children}</OverlayHost>
    </ThemeProvider>
  )
}

const Modal = ({ children, ...props }: DynamicModalProps) => (
  <DynamicModal label='Title' testID='modal' {...props}>
    <View testID='content' />
    {children}
  </DynamicModal>
)

function Asking({ onCancel, onOpenChange }: { onCancel(): void; onOpenChange(open: boolean, reason: string): void }) {
  const [asking, setAsking] = useState(true)
  return (
    <Modal defaultOpen onOpenChange={onOpenChange}>
      <ConfirmDialog cancelLabel='No' confirmLabel='Yes' onCancel={onCancel} onConfirm={() => undefined} onOpenChange={setAsking} open={asking} testID='confirm' />
    </Modal>
  )
}

/** A question written beside the modal it is about. */
function Beside({ modal, onCancel }: { modal: DynamicModalProps; onCancel?(): void }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <Modal {...modal}>
        <Pressable onPress={() => setAsking(true)} testID='ask' />
      </Modal>
      <ConfirmDialog cancelLabel='No' confirmLabel='Yes' onCancel={onCancel} onConfirm={() => undefined} onOpenChange={setAsking} open={asking} testID='confirm' />
    </>
  )
}

const TEXT = 'Some text'

async function draw() {
  for (let frame = 0; frame < 4; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}

async function wait(time: number) {
  await act(async () => jest.advanceTimersByTime(time))
  await draw()
}

async function show(ui: ReactElement) {
  const { rerender } = await render(ui)
  await draw()
  return async (next: ReactElement) => {
    await rerender(next)
    await draw()
  }
}

const original = Dimensions.get('window')
async function resize(width: number) {
  await act(async () => {
    const size = { width, height: 800, scale: 1, fontScale: 1 }
    ;(Dimensions as unknown as { set(sizes: object): void }).set({ window: size, screen: size })
  })
  await draw()
}

async function layout(testID: string, height: number) {
  await fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height } } })
  await draw()
}
/** A sheet opens once it is laid out. */
async function arrange() {
  await layout('modal', 800)
  await layout('content', 200)
}

async function press(name: string, index = 0) {
  await fireEvent.press(screen.getAllByRole('button', { name })[index]!)
  await draw()
}

const isSheet = () => screen.queryByText('Title') !== null && screen.queryByRole('header', { name: 'Title' })?.type === 'View'
/** Whether nothing in the modal hides it from screen readers. Portals are drawn in place here, in the app that the modal hides. */
const isRead = (view: ReturnType<typeof screen.getByTestId> | null): boolean =>
  !view || (view.props.importantForAccessibility !== 'no-hide-descendants' && !view.props.accessibilityElementsHidden && (view.props.testID === 'modal' || isRead(view.parent)))

type Element = ReturnType<typeof screen.getByTestId>
function above(testID: string, matches: (view: Element) => boolean) {
  let view = screen.getByTestId(testID).parent
  while (view && !matches(view)) view = view.parent
  return view!
}
/** Whether its slot is kept from screen readers. */
const isHidden = (testID: string) => above(testID, ({ props }) => props.accessibilityElementsHidden !== undefined).props.accessibilityElementsHidden
/** Where it is drawn among the slots, those of a `BottomSheetHost` below those of the `OverlayHost`. */
function depth(testID: string) {
  const slots = screen.container.queryAll(({ type }) => type === 'PortalHost').map(({ props }) => props.name)
  const index = slots.indexOf(above(testID, ({ type }) => type === 'Portal').props.hostName)
  expect(index).toBeGreaterThanOrEqual(0)
  return index
}
async function back() {
  await act(() => modalStack.closeTop())
  await draw()
}

beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
})

afterEach(async () => {
  await cleanup()
  expect(modalStack.size).toBe(0)
  await resize(original.width)
  jest.useRealTimers()
  resetToDefaults()
})

describe('DynamicModal', () => {
  it('is a sheet on a compact window, with the label drawn as a title and read once', async () => {
    await resize(400)
    await show(
      <App>
        <Modal defaultOpen sheetTokens={{ containerColor: '#123456' }} tokens={{ containerColor: '#654321', titleColor: '#abcdef' }} />
      </App>,
    )
    expect(isSheet()).toBe(true)
    expect(screen.getByTestId('modal')).toHaveStyle({ backgroundColor: '#123456' })
    expect(screen.getByText('Title')).toHaveStyle({ fontSize: 24, color: '#abcdef' })
    expect(isRead(screen.getByText('Title'))).toBe(false)
    expect(isRead(screen.getByRole('header', { name: 'Title' }))).toBe(true)
  })

  it('is a dialog on a wider window', async () => {
    await resize(700)
    await show(
      <App>
        <Modal defaultOpen dismissButton={<View testID='cross' />} sheetTokens={{ containerColor: '#123456' }} tokens={{ containerColor: '#654321' }} />
      </App>,
    )
    expect(isSheet()).toBe(false)
    expect(screen.getByTestId('modal')).toHaveStyle({ backgroundColor: '#654321' })
    expect(screen.getByTestId('cross')).toBeTruthy()
    expect(isRead(screen.getByRole('header', { name: 'Title' }))).toBe(true)
  })

  it('gives strings a text style in both', async () => {
    for (const width of [400, 700]) {
      await resize(width)
      await show(
        <App>
          <DynamicModal defaultOpen>{TEXT}</DynamicModal>
        </App>,
      )
      expect(screen.getByText(TEXT)).toHaveStyle({ fontSize: 16, color: defaultTheme.palette['on-surface'] })
      await cleanup()
    }
  })

  it.each<[ReactNode, string]>([
    [false, ''],
    ['', ''],
    [0, '0'],
  ])('draws %j in both as %j', async (children, text) => {
    for (const width of [400, 700]) {
      await resize(width)
      await show(
        <App>
          <DynamicModal defaultOpen testID='modal'>
            {children}
          </DynamicModal>
        </App>,
      )
      expect(screen.getByTestId('modal')).toHaveTextContent(text)
      await cleanup()
    }
  })

  it('stays open across the change, and reports nothing', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await resize(400)
    await show(
      <App>
        <Modal onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} trigger={<Button>Open</Button>} />
      </App>,
    )
    await press('Open')
    await arrange()
    expect(onOpenChange.mock.calls).toEqual([[true, 'trigger']])
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    for (const width of [700, 400, 700]) {
      await resize(width)
      if (width === 400) await arrange()
      expect(isSheet()).toBe(width === 400)
      expect(modalStack.size).toBe(1)
    }
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(1)

    await act(() => modalStack.closeTop())
    await draw()
    expect(screen.queryByTestId('modal')).toBeNull()
    expect(onOpenChange.mock.calls.slice(1)).toEqual([[false, 'back']])
    expect(onOpenChangeComplete.mock.calls.slice(1)).toEqual([[false]])
  })

  it('still reports the end of an opening or a closing that the change cut short', async () => {
    const onOpenChangeComplete = jest.fn()
    const app = (open: boolean) => (
      <App motion='full'>
        <Modal onOpenChangeComplete={onOpenChangeComplete} open={open} />
      </App>
    )
    await resize(400)
    const rerender = await show(app(true))
    await resize(700)
    expect(onOpenChangeComplete).not.toHaveBeenCalled()
    await wait(3000)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await rerender(app(false))
    await wait(20)
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(1)
    await resize(400)
    await wait(3000)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByTestId('modal')).toBeNull()

    await resize(700)
    expect(onOpenChangeComplete).toHaveBeenCalledTimes(2)
  })

  it('stays as it is when the parent refuses to close it', async () => {
    const onOpenChange = jest.fn()
    await resize(700)
    await show(
      <App>
        <Modal onOpenChange={onOpenChange} open />
      </App>,
    )
    await press('Close', 1)
    await resize(400)
    expect(onOpenChange.mock.calls).toEqual([[false, 'close']])
    expect(modalStack.size).toBe(1)
  })

  it('DialogClose closes both', async () => {
    for (const width of [400, 700]) {
      await resize(width)
      await show(
        <App>
          <Modal allowDismissing={false} defaultOpen>
            <DialogClose>
              <Pressable testID='done' />
            </DialogClose>
          </Modal>
        </App>,
      )
      await fireEvent.press(screen.getByTestId('done'))
      await draw()
      expect(screen.queryByTestId('modal')).toBeNull()
      await cleanup()
    }
  })

  it('keeps a ConfirmDialog that is open in it above it', async () => {
    const onCancel = jest.fn()
    const onOpenChange = jest.fn()
    await resize(400)
    await show(
      <App>
        <Asking onCancel={onCancel} onOpenChange={onOpenChange} />
      </App>,
    )
    for (const width of [700, 400, 700]) {
      await resize(width)
      expect(modalStack.size).toBe(2)
    }
    expect(onCancel).not.toHaveBeenCalled()

    await act(() => modalStack.closeTop())
    await draw()
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('confirm')).toBeNull()
    expect(screen.getByTestId('modal')).toBeTruthy()
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(() => modalStack.closeTop())
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
  })

  describe.each([
    ['over the page', Fragment, Fragment],
    ['over the page in Strict Mode', StrictMode, Fragment],
    ['in a BottomSheetHost', Fragment, BottomSheetHost],
    ['in a BottomSheetHost in Strict Mode', StrictMode, BottomSheetHost],
  ])('%s', (_, Mode, Host) => {
    const app = (children: ReactNode) => (
      <Mode>
        <App>
          <Host>{children}</Host>
        </App>
      </Mode>
    )

    it.each([400, 700])('keeps its place below a ConfirmDialog that is open beside it, from %i wide', async start => {
      const onCancel = jest.fn()
      const onOpenChange = jest.fn()
      const onOpenChangeComplete = jest.fn()
      await resize(start)
      await show(app(<Beside modal={{ trigger: <Button>Open</Button>, onOpenChange, onOpenChangeComplete }} onCancel={onCancel} />))
      await press('Open')
      await arrange()
      await fireEvent.press(screen.getByTestId('ask'))
      await draw()
      const confirm = depth('confirm')

      for (const width of [1100 - start, start, 1100 - start]) {
        await resize(width)
        if (width === 400) await arrange()
        expect(isSheet()).toBe(width === 400)
        expect(depth('confirm')).toBe(confirm)
        expect(depth('modal')).toBeLessThan(confirm)
        expect(isHidden('confirm')).toBe(false)
        // The sheets of a `BottomSheetHost` are hidden with the page
        if (Host === Fragment || width === 700) expect(isHidden('modal')).toBe(true)
        expect(modalStack.size).toBe(2)
      }
      expect(onCancel).not.toHaveBeenCalled()

      await back()
      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(screen.queryByTestId('confirm')).toBeNull()
      expect(isHidden('modal')).toBe(false)
      expect(onOpenChange.mock.calls).toEqual([[true, 'trigger']])
      expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

      await back()
      expect(screen.queryByTestId('modal')).toBeNull()
      expect(onOpenChange.mock.calls.slice(1)).toEqual([[false, 'back']])
      expect(onOpenChangeComplete.mock.calls.slice(1)).toEqual([[false]])
      expect(modalStack.size).toBe(0)
    })

    it('opens above what is open already, also after a change', async () => {
      await resize(400)
      const both = (open: boolean) =>
        app(
          <>
            <Modal open={open} />
            <DynamicModal open testID='other' />
          </>,
        )
      const rerender = await show(both(true))
      expect(depth('modal')).toBeLessThan(depth('other'))
      await rerender(both(false))
      await resize(700)
      await rerender(both(true))
      expect(depth('modal')).toBeGreaterThan(depth('other'))
      expect([isHidden('modal'), isHidden('other')]).toEqual([false, true])
      await resize(400)
      expect(depth('modal')).toBeGreaterThan(depth('other'))
      expect([isHidden('modal'), isHidden('other')]).toEqual([false, true])
    })

    it('keeps a ConfirmDialog in it above it', async () => {
      const onCancel = jest.fn()
      await resize(400)
      await show(app(<Asking onCancel={onCancel} onOpenChange={() => undefined} />))
      for (const width of [700, 400, 700]) {
        await resize(width)
        expect(depth('modal')).toBeLessThan(depth('confirm'))
        expect(isHidden('confirm')).toBe(false)
      }
      await back()
      expect(onCancel).toHaveBeenCalledTimes(1)
      expect(isHidden('modal')).toBe(false)
    })

    it('leaves nothing behind when it unmounts right after a change', async () => {
      const onOpenChange = jest.fn()
      const other = <DynamicModal key='other' open testID='other' />
      const modal = <Modal key='modal' onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChange} open />
      await resize(400)
      const rerender = await show(app([other, modal]))
      onOpenChange.mockClear()
      await resize(700)
      onOpenChange.mockClear()
      await rerender(app([other]))
      expect(modalStack.size).toBe(1)
      expect(isHidden('other')).toBe(false)
      expect(onOpenChange).not.toHaveBeenCalled()
    })
  })

  it('leaves its place when a change cuts its closing short', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await resize(700)
    await show(
      <App motion='full'>
        <BottomSheetHost>
          <DynamicModal defaultOpen testID='other' />
          <Modal defaultOpen onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} />
        </BottomSheetHost>
      </App>,
    )
    await wait(3000)
    await back()
    await wait(20)
    expect(screen.getByTestId('modal')).toBeTruthy()
    await resize(400)
    expect(screen.queryByTestId('modal')).toBeNull()
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(isHidden('other')).toBe(false)
    expect(modalStack.size).toBe(1)
  })

  it('previews back only as a sheet', async () => {
    const onOpenChange = jest.fn()
    await resize(700)
    await show(
      <App motion='full'>
        <Modal defaultOpen onOpenChange={onOpenChange} />
      </App>,
    )
    expect(modalStack.previewTop()).toBeNull()
    await resize(400)
    await arrange()
    const preview = modalStack.previewTop()
    expect(preview).not.toBeNull()
    await resize(700)
    expect(modalStack.previewTop()).toBeNull()

    // A turn during the gesture does not lose its end
    await act(() => preview?.commit())
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
  })

  it('opens as a sheet again after a drag that ended as the window changed', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await resize(400)
    await show(
      <App>
        <Modal defaultOpen onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} trigger={<Button>Open</Button>} />
      </App>,
    )
    await arrange()
    const pan = mockHandle.pan!
    await act(async () => {
      pan.onActivate?.({ translationY: 0 } as never)
      pan.onUpdate?.({ translationY: 200 } as never)
    })
    await resize(700)
    await act(async () => pan.onDeactivate?.({ translationY: 200, velocityY: 0, canceled: false } as never))
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'drag']])
    expect(screen.queryByTestId('modal')).toBeNull()

    await resize(400)
    await press('Open')
    await arrange()
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false], [true]])
  })

  it.each([
    [400, 700],
    [700, 400],
  ])('reports its opening once when an Activity hides it at %i wide and shows it at %i', async (from, to) => {
    const onOpenChangeComplete = jest.fn()
    const app = (mode: 'visible' | 'hidden', open = true) => (
      <App>
        <Activity mode={mode}>
          <Modal onOpenChangeComplete={onOpenChangeComplete} open={open} />
        </Activity>
      </App>
    )
    await resize(from)
    const rerender = await show(app('visible'))
    if (from === 400) await arrange()
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await rerender(app('hidden'))
    await resize(to)
    await rerender(app('visible'))
    if (to === 400) await arrange()
    expect(isSheet()).toBe(to === 400)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await rerender(app('visible', false))
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
  })

  it.each([400, 700])('is gone when it opened and closed again while an Activity hid it, %i wide', async width => {
    const app = (mode: 'visible' | 'hidden', open: boolean) => (
      <App>
        <Activity mode={mode}>
          <Modal open={open} />
        </Activity>
      </App>
    )
    await resize(width)
    const rerender = await show(app('visible', true))
    if (width === 400) await arrange()
    await rerender(app('visible', false))
    expect(screen.queryByTestId('modal')).toBeNull()

    await rerender(app('hidden', false))
    await rerender(app('hidden', true))
    await rerender(app('hidden', false))
    await rerender(app('visible', false))
    expect(screen.queryByTestId('modal')).toBeNull()
  })
})
