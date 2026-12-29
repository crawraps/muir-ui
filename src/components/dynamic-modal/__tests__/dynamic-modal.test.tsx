import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, resetToDefaults, screen } from '@testing-library/react-native'
import { type ReactElement, type ReactNode, useState } from 'react'
import { Dimensions, Pressable, View } from 'react-native'
import { Button, ConfirmDialog, DialogClose, DynamicModal, type DynamicModalProps, defaultTheme, type MotionStrength, modalStack, OverlayHost, ThemeProvider } from '../../../index'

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
})
