import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, type RenderOptions, render, resetToDefaults, screen } from '@testing-library/react-native'
import { Activity, createRef, type ReactElement, type ReactNode, useState } from 'react'
import { BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ViewInstance, type ViewStyle } from 'react-native'
import type { KeyboardHandler } from 'react-native-keyboard-controller'
import { makeMutable } from 'react-native-reanimated'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import {
  BottomSheet,
  BottomSheetHost,
  Button,
  ConfirmDialog,
  type ConfirmDialogProps,
  Dialog,
  DialogClose,
  type DialogProps,
  defaultTheme,
  type MotionStrength,
  modalStack,
  OverlayHost,
  ThemeProvider,
} from '../../../index'

const mockKeyboard = { height: makeMutable(0), handlers: new Set<KeyboardHandler>() }
jest.mock('react-native-keyboard-controller', () => {
  const { useLayoutEffect } = jest.requireActual<typeof import('react')>('react')
  return {
    ...jest.requireActual<object>('react-native-keyboard-controller/jest'),
    useResizeMode: () => undefined,
    useKeyboardContext: () => ({ reanimated: { height: mockKeyboard.height } }),
    useGenericKeyboardHandler(handler: KeyboardHandler) {
      useLayoutEffect(() => {
        mockKeyboard.handlers.add(handler)
        return () => void mockKeyboard.handlers.delete(handler)
      })
    },
  }
})

const { m, s, xs } = defaultTheme.spacing
const colors = defaultTheme.palette

function App({ children, motion = 'none' }: { children?: ReactNode; motion?: MotionStrength }) {
  return (
    <ThemeProvider defaultMotionStrength={motion} key={motion}>
      <OverlayHost closeLabel='Close'>{children}</OverlayHost>
    </ThemeProvider>
  )
}

const inMotion = (children: ReactNode) => <App motion='full'>{children}</App>

const Plain = ({ children, ...props }: DialogProps) => (
  <Dialog label='Title' testID='dialog' {...props}>
    <View testID='content' />
    {children}
  </Dialog>
)

const Confirm = (props: Partial<ConfirmDialogProps>) => (
  <ConfirmDialog cancelLabel='No' confirmLabel='Yes' defaultOpen description='Really?' label='Delete' onConfirm={() => undefined} testID='dialog' {...props} />
)

/** Its parent does what it is told. */
function Obeying({ onOpenChange, ...props }: Partial<ConfirmDialogProps>) {
  const [open, setOpen] = useState(true)
  return (
    <Confirm
      {...props}
      onOpenChange={(next, reason) => {
        onOpenChange?.(next, reason)
        setOpen(next)
      }}
      open={open}
    />
  )
}

const TEXT = 'text'
/** What draws nothing, and the number that does: each with its text. */
const FALSY: [ReactNode, string][] = [
  [false, ''],
  ['', ''],
  [0, '0'],
]

/** Runs what waits for the UI thread, and the frames after it. */
async function draw() {
  for (let frame = 0; frame < 4; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}

async function show(ui: ReactElement, options?: RenderOptions) {
  const { rerender } = await render(ui, options)
  await draw()
  return {
    async rerender(next: ReactElement) {
      await rerender(next)
      await draw()
    },
  }
}

async function wait(time: number) {
  await act(async () => jest.advanceTimersByTime(time))
  await draw()
}

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID))
  await draw()
}
async function pressButton(name: string, index = 0) {
  await fireEvent.press(screen.getAllByRole('button', { name })[index]!)
  await draw()
}
const closers = () => screen.queryAllByRole('button', { name: 'Close' })
/** The scrim is drawn under the dialog, so its button comes first. */
const pressScrim = () => pressButton('Close', 0)
const pressClose = () => pressButton('Close', 1)

let backListeners: (() => boolean | null | undefined)[] = []
async function pressBack() {
  await act(() => [...backListeners].reverse().some(listener => listener()))
  await draw()
}

async function keyboard(event: keyof KeyboardHandler, height: number) {
  await act(() => {
    for (const handler of [...mockKeyboard.handlers]) handler[event]?.({ height, progress: 1, duration: 250, target: 1 } as never)
  })
  await draw()
}

type Element = ReturnType<typeof screen.getByTestId>
const animated = (view: Element) => StyleSheet.flatten([view.props.style, view.props.jestAnimatedStyle?.value])
const dialogStyle = () => animated(screen.getByTestId('dialog'))
const moved = () => dialogStyle().transform[0].translateY as number

function above(view: Element, matches: (view: Element) => boolean) {
  let parent = view.parent
  while (parent && !matches(parent)) parent = parent.parent
  return parent
}
const scrollerOf = (view: Element) => above(view, ({ type }) => type === 'RCTScrollView')
const room = () => above(screen.getByTestId('dialog'), ({ props }) => props.onLayout !== undefined)!

async function layoutOf(view: Element, height: number) {
  await fireEvent(view, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height } } })
  await draw()
}

/** The instance refs get for the view that holds what a dialog was given. */
function holderOf(testID: string) {
  let fiber = (screen.getByTestId(testID).parent as unknown as { unstable_fiber: Fiber }).unstable_fiber
  while (!fiber.stateNode?.measureLayout) fiber = fiber.return
  return fiber.stateNode
}
interface Fiber {
  return: Fiber
  stateNode: { measureLayout?: unknown } | null
}

function focus(parent: unknown, y: number) {
  const input = {
    parentElement: { parentElement: parent },
    measureLayout: jest.fn((_: unknown, done: (...layout: number[]) => void) => done(0, y, 100, 40)),
  }
  jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(input as never)
}
const scrollTo = jest.mocked(ScrollView.prototype.scrollTo)

beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
  mockKeyboard.height.value = 0
  scrollTo.mockClear()
  jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(undefined)
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined)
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
  expect(mockKeyboard.handlers.size).toBe(0)
  jest.mocked(BackHandler.addEventListener).mockRestore()
  jest.mocked(TextInput.State.currentlyFocusedInput).mockRestore()
  jest.mocked(Keyboard.dismiss).mockRestore()
  jest.useRealTimers()
  resetToDefaults()
})

describe('Dialog', () => {
  it('the trigger opens it, and keeps its own onPress', async () => {
    const onPress = jest.fn()
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await show(<Plain onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} trigger={<Pressable onPress={onPress} testID='trigger' />} />, { wrapper: App })
    expect(screen.queryByTestId('dialog')).toBeNull()

    await press('trigger')
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls).toEqual([[true, 'trigger']])
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])
    expect(screen.getByTestId('dialog')).toBeTruthy()
  })

  it('shows its label as a header', async () => {
    await show(<Plain defaultOpen label='Settings' />, { wrapper: App })
    expect(screen.getByRole('header', { name: 'Settings' })).toHaveTextContent('Settings')
    expect(screen.getByText('Settings')).toHaveStyle({ fontSize: 24, color: colors['on-surface'] })
  })

  it('passes style, tokens, testID and ref to its root', async () => {
    const ref = createRef<ViewInstance>()
    const tokens = { containerColor: '#123456', shape: 3, width: 300, padding: 7, titleColor: '#abcdef' }
    await show(<Plain defaultOpen ref={ref} style={{ marginTop: 5 }} tokens={tokens} />, { wrapper: App })

    expect(screen.getByTestId('dialog')).toHaveStyle({ backgroundColor: '#123456', borderRadius: 3, maxWidth: 300, padding: 7, marginTop: 5 })
    expect(screen.getByText('Title')).toHaveStyle({ color: '#abcdef' })
    expect(ref.current).toBeTruthy()
  })

  it('has a close button named by closeLabel while it can be dismissed', async () => {
    const onOpenChange = jest.fn()
    const { rerender } = await show(<Plain allowDismissing={false} defaultOpen onOpenChange={onOpenChange} />, { wrapper: App })
    expect(closers()).toHaveLength(0)

    await rerender(<Plain closeLabel='Shut' defaultOpen onOpenChange={onOpenChange} />)
    expect(closers()).toHaveLength(0)
    expect(screen.getAllByRole('button', { name: 'Shut' })).toHaveLength(2)

    await rerender(<Plain defaultOpen onOpenChange={onOpenChange} />)
    await pressClose()
    expect(onOpenChange.mock.calls).toEqual([[false, 'close']])
    expect(screen.queryByTestId('dialog')).toBeNull()
  })

  it('has a close button of at least 48 by 48 to touch', async () => {
    await show(<Plain defaultOpen />, { wrapper: App })
    const { hitSlop, style } = closers()[1]!.props
    const { minWidth, minHeight } = StyleSheet.flatten(style)
    expect(minWidth + hitSlop * 2).toBeGreaterThanOrEqual(48)
    expect(minHeight + hitSlop * 2).toBeGreaterThanOrEqual(48)
  })

  it('dismissButton replaces the icon only', async () => {
    await show(<Plain defaultOpen dismissButton={<View testID='cross' />} />, { wrapper: App })
    expect(above(screen.getByTestId('cross'), ({ props }) => props.role === 'button' || props.accessibilityRole === 'button')?.props.accessibilityLabel).toBe('Close')
  })

  it.each([false, '', null])('keeps the icon when dismissButton is %j', async dismissButton => {
    await show(<Plain defaultOpen dismissButton={dismissButton} />, { wrapper: App })
    expect(JSON.stringify(closers()[1]!.toJSON()).includes('RNSVGPath')).toBe(true)
  })

  it.each(FALSY)('draws %j in it as %j', async (children, text) => {
    await show(
      <Dialog allowDismissing={false} defaultOpen testID='dialog'>
        {children}
      </Dialog>,
      { wrapper: App },
    )
    expect(screen.getByTestId('dialog')).toHaveTextContent(text)
    expect(screen.getByTestId('dialog').children).toHaveLength(text ? 1 : 0)
  })

  it('gives strings in it a text style, and leaves out what it was not given', async () => {
    await show(
      <Dialog allowDismissing={false} defaultOpen testID='dialog'>
        {['Some ', TEXT]}
      </Dialog>,
      { wrapper: App },
    )
    expect(screen.getByText('Some text')).toHaveStyle({ fontSize: 16, color: colors['on-surface'] })
    expect(screen.queryByRole('header')).toBeNull()
    expect(screen.getByTestId('dialog').children).toHaveLength(1)
  })

  it('the scrim and back close it, unless it cannot be dismissed', async () => {
    const onOpenChange = jest.fn()
    const dialog = (allowDismissing: boolean) => <Plain allowDismissing={allowDismissing} defaultOpen onOpenChange={onOpenChange} trigger={<Button testID='trigger' />} />
    const { rerender } = await show(dialog(false), { wrapper: App })
    await pressBack()
    expect(onOpenChange).not.toHaveBeenCalled()

    await rerender(dialog(true))
    await pressBack()
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
    expect(screen.queryByTestId('dialog')).toBeNull()

    await press('trigger')
    await pressScrim()
    expect(onOpenChange.mock.calls.slice(1)).toEqual([
      [true, 'trigger'],
      [false, 'scrim'],
    ])
  })

  it('stays open when the parent refuses to close it, and asks again', async () => {
    const onOpenChange = jest.fn()
    await show(<Plain onOpenChange={onOpenChange} open />, { wrapper: App })
    await pressClose()
    await pressScrim()
    expect(onOpenChange.mock.calls).toEqual([
      [false, 'close'],
      [false, 'scrim'],
    ])
    expect(dialogStyle()).toMatchObject({ opacity: 1 })
    expect(modalStack.size).toBe(1)
  })

  it('goes with its scrim and stack entry when its parent unmounts', async () => {
    const { rerender } = await show(inMotion(<Plain defaultOpen />))
    expect(modalStack.size).toBe(1)
    await rerender(inMotion(null))
    expect(modalStack.size).toBe(0)
    expect(closers()).toHaveLength(0)
  })

  it('opens a sheet written in it above it, also inside a BottomSheetHost', async () => {
    await show(
      <App>
        <BottomSheetHost testID='host'>
          <Plain defaultOpen>
            <BottomSheet defaultOpen label='Sheet' testID='sheet' />
          </Plain>
        </BottomSheetHost>
      </App>,
    )
    const slotOf = (testID: string) => above(screen.getByTestId(testID), ({ type }) => type === 'Portal')?.props.hostName
    expect(slotOf('sheet').replace(/\d+$/, '')).toBe(slotOf('dialog').replace(/\d+$/, ''))
    expect(slotOf('sheet')).not.toBe(slotOf('dialog'))
  })
})

describe('motion', () => {
  it('enters from above and leaves below', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await show(inMotion(<Plain defaultOpen onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} />))
    expect(moved()).toBeLessThan(-10)
    expect(moved()).toBeGreaterThanOrEqual(-16)
    expect(dialogStyle().opacity).toBeLessThan(0.5)

    await wait(3000)
    expect(moved()).toBeCloseTo(0)
    expect(dialogStyle().opacity).toBe(1)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await pressClose()
    await wait(50)
    expect(moved()).toBeGreaterThan(0)
    expect(modalStack.size).toBe(0)
    expect(room().props.pointerEvents).toBe('none')
    expect(closers()).toHaveLength(1)
    // Its close button is still drawn, but closes nothing twice
    await pressButton('Close')
    expect(onOpenChange).toHaveBeenCalledTimes(1)

    await wait(3000)
    expect(screen.queryByTestId('dialog')).toBeNull()
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
  })

  it('turns around when it is opened again', async () => {
    const onOpenChangeComplete = jest.fn()
    const { rerender } = await show(inMotion(<Plain onOpenChangeComplete={onOpenChangeComplete} open />))
    await wait(3000)
    await rerender(inMotion(<Plain onOpenChangeComplete={onOpenChangeComplete} open={false} />))
    await wait(50)
    const before = moved()
    expect(before).toBeGreaterThan(0)

    await rerender(inMotion(<Plain onOpenChangeComplete={onOpenChangeComplete} open />))
    expect(moved()).toBeGreaterThan(0)
    await wait(3000)
    expect(moved()).toBeCloseTo(0)
    expect(dialogStyle().opacity).toBe(1)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [true]])
    expect(modalStack.size).toBe(1)
  })

  it('ends after its screen was hidden in the middle of it', async () => {
    const onOpenChangeComplete = jest.fn()
    const page = (mode: 'visible' | 'hidden', open: boolean) =>
      inMotion(
        <Activity mode={mode}>
          <Plain onOpenChangeComplete={onOpenChangeComplete} open={open} />
        </Activity>,
      )
    const { rerender } = await show(page('visible', true))
    await wait(3000)
    await rerender(page('hidden', true))
    await rerender(page('visible', true))
    await wait(3000)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])

    await rerender(page('visible', false))
    await wait(20)
    await rerender(page('hidden', false))
    await wait(3000)
    await rerender(page('visible', false))
    await wait(3000)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByTestId('dialog')).toBeNull()
  })
})

describe('room', () => {
  const insets = { top: 20, bottom: 30, left: 0, right: 12 }
  const inInsets = (children: ReactNode) => (
    <SafeAreaInsetsContext value={insets}>
      <App>{children}</App>
    </SafeAreaInsetsContext>
  )

  it('is between the safe areas, and above the keyboard frame by frame', async () => {
    await show(inInsets(<Plain defaultOpen />))
    await layoutOf(room(), 0)
    await layoutOf(room(), 800)
    expect(animated(room())).toMatchObject({ justifyContent: 'center', paddingTop: 20 + m, paddingBottom: 30 + m, paddingHorizontal: 12 + m })
    expect(dialogStyle().maxHeight).toBe(800 - 50 - m * 2)

    await keyboard('onMove', 10)
    expect(animated(room()).paddingBottom).toBe(30 + m)
    // Its height counts from the bottom of the screen, so the safe area is a part of it
    await keyboard('onMove', 300)
    expect(animated(room()).paddingBottom).toBe(300 + m)
    expect(dialogStyle().maxHeight).toBe(800 - 320 - m * 2)
  })

  it('scrolls the body, with the buttons outside of it', async () => {
    await show(<Confirm />, { wrapper: App })
    const body = scrollerOf(screen.getByText('Really?'))
    expect(body).toBeTruthy()
    expect(scrollerOf(screen.getByText('Yes'))).not.toBe(body)
    expect(scrollerOf(screen.getByText('Delete'))).not.toBe(body)
  })

  it('keeps a third of what is inside for the title and for the buttons, and lets them scroll', async () => {
    await show(<Confirm />, { wrapper: App })
    await layoutOf(room(), 800)
    const third = (800 - m * 2 - m * 2 - s * 2 - xs) / 3
    expect(animated(scrollerOf(screen.getByText('Delete'))!).maxHeight).toBeCloseTo(third)
    expect(animated(scrollerOf(screen.getByText('Yes'))!).maxHeight).toBeCloseTo(third)
  })

  it.each<[string, ViewStyle, number]>([
    ['takes the margins of its style off', { margin: 1, marginVertical: 10, marginTop: 30 }, 800 - 40],
    ['takes margins by writing direction off', { marginBlock: 10, marginBlockEnd: 30 }, 800 - 40],
    ['is no taller for a negative margin', { marginTop: -30 }, 800],
    ['lets a smaller maxHeight count', { maxHeight: 200, marginTop: 30 }, 200 + m * 2],
    ['ignores a larger maxHeight', { maxHeight: 2000 }, 800],
    ['ignores percentages', { maxHeight: '10%', marginTop: '10%' }, 800],
  ])('%s', async (_, style, height) => {
    await show(<Confirm style={style} />, { wrapper: App })
    await layoutOf(room(), 800)
    const limit = height - m * 2
    expect(dialogStyle().maxHeight).toBe(limit)
    expect(animated(scrollerOf(screen.getByText('Yes'))!).maxHeight).toBeCloseTo((limit - m * 2 - s * 2 - xs) / 3)
  })

  it('scrolls the focused input above the keyboard', async () => {
    await show(<Plain defaultOpen />, { wrapper: App })
    await layoutOf(room(), 800)
    const body = scrollerOf(screen.getByTestId('content'))!
    await fireEvent(body, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 200 } } })
    await fireEvent(body, 'contentSizeChange', 400, 1000)
    focus(holderOf('content'), 500)

    await keyboard('onEnd', 300)
    await wait(20)
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 500 + 40 + 16 - 200, animated: false })

    scrollTo.mockClear()
    await keyboard('onEnd', 0)
    await wait(20)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('dismisses the keyboard of its input as it closes', async () => {
    await show(<Plain defaultOpen />, { wrapper: App })
    focus(holderOf('content'), 0)
    await pressScrim()
    expect(Keyboard.dismiss).toHaveBeenCalledTimes(1)
  })
})

describe('DialogClose', () => {
  it("runs the child's onPress, then closes, also when it cannot be dismissed", async () => {
    const calls: string[] = []
    await show(
      <Plain allowDismissing={false} defaultOpen onOpenChange={(open, reason) => calls.push(`${open} ${reason}`)}>
        <DialogClose>
          <Button onPress={event => calls.push(`press ${event !== undefined}`)}>Done</Button>
        </DialogClose>
      </Plain>,
      { wrapper: App },
    )
    await pressButton('Done')
    expect(calls).toEqual(['press true', 'false close'])
    expect(screen.queryByTestId('dialog')).toBeNull()
  })

  it('does nothing while its child is disabled or pending', async () => {
    await show(
      <Plain defaultOpen>
        <DialogClose>
          <Button disabled>Off</Button>
        </DialogClose>
        <DialogClose>
          <Button pending>Busy</Button>
        </DialogClose>
      </Plain>,
      { wrapper: App },
    )
    await pressButton('Off')
    await pressButton('Busy')
    expect(modalStack.size).toBe(1)
  })

  it('closes only the nearest modal, also a BottomSheet', async () => {
    const closing = (id: string) => (
      <DialogClose>
        <Pressable testID={id} />
      </DialogClose>
    )
    await show(
      <BottomSheet defaultOpen testID='sheet'>
        {closing('close sheet')}
        <Plain defaultOpen>{closing('close dialog')}</Plain>
      </BottomSheet>,
      { wrapper: App },
    )
    await press('close dialog')
    expect(screen.queryByTestId('dialog')).toBeNull()
    expect(screen.getByTestId('sheet')).toBeTruthy()
    await press('close sheet')
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('throws outside a modal', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    await expect(
      render(
        <DialogClose>
          <Pressable />
        </DialogClose>,
        { wrapper: App },
      ),
    ).rejects.toThrow('There is no modal to close here')
    error.mockRestore()
  })
})

describe('ConfirmDialog', () => {
  function track() {
    const calls: string[] = []
    return {
      calls,
      onConfirm: () => void calls.push('confirm'),
      onCancel: () => void calls.push('cancel'),
      onOpenChange: (open: boolean, reason: string) => void calls.push(`${open} ${reason}`),
    }
  }

  it('shows its description under the title, and its actions as buttons', async () => {
    await show(<Confirm description={['Really', ' ', 'delete?']} />, { wrapper: App })
    expect(screen.getByRole('header', { name: 'Delete' })).toBeTruthy()
    expect(screen.getByText('Really delete?')).toHaveStyle({ fontSize: 16, color: colors['on-surface-variant'] })
    expect(screen.getByRole('button', { name: 'Yes' })).toHaveStyle({ flex: 1, backgroundColor: colors.primary })
    expect(screen.getByRole('button', { name: 'No' })).toHaveStyle({ flex: 1, borderColor: colors.outline })
  })

  it('is announced on Android, and a plain Dialog is not', async () => {
    const { rerender } = await show(<Confirm />, { wrapper: App })
    expect(screen.getByTestId('dialog').props.accessibilityLiveRegion).toBe('assertive')
    expect(screen.getByTestId('dialog').props.accessible).toBeUndefined()
    await rerender(<Plain defaultOpen />)
    expect(screen.getByTestId('dialog').props.accessibilityLiveRegion).toBeUndefined()
  })

  it('confirms once, after onOpenChange, and does not cancel', async () => {
    const { calls, ...handlers } = track()
    await show(inMotion(<Confirm {...handlers} />))
    const yes = screen.getByRole('button', { name: 'Yes' })
    await act(async () => {
      yes.props.onClick?.({ nativeEvent: {}, stopPropagation() {} })
      yes.props.onClick?.({ nativeEvent: {}, stopPropagation() {} })
    })
    await wait(3000)
    expect(calls).toEqual(['false close', 'confirm'])
  })

  it.each([
    ['its cancel button', 'close', () => pressButton('No')],
    ['the close button', 'close', pressClose],
    ['the scrim', 'scrim', pressScrim],
    ['back', 'back', pressBack],
  ])('cancels once with %s', async (_, reason, close) => {
    const { calls, ...handlers } = track()
    await show(<Confirm {...handlers} />, { wrapper: App })
    await close()
    expect(calls).toEqual([`false ${reason}`, 'cancel'])
    expect(screen.queryByTestId('dialog')).toBeNull()
  })

  it('runs neither when it opens, or when its parent closes it', async () => {
    const { calls, ...handlers } = track()
    const { rerender } = await show(<Confirm {...handlers} defaultOpen={false} trigger={<Button testID='trigger' />} />, { wrapper: App })
    await press('trigger')
    expect(calls).toEqual(['true trigger'])
    await rerender(<Confirm {...handlers} open={false} />)
    expect(calls).toEqual(['true trigger'])
  })

  it('answers every press while its parent keeps it open, each for what was pressed', async () => {
    const { calls, ...handlers } = track()
    await show(<Confirm {...handlers} open />, { wrapper: App })
    await pressButton('Yes')
    await pressButton('No')
    await pressButton('Yes')
    expect(calls.filter(call => !call.startsWith('false'))).toEqual(['confirm', 'cancel', 'confirm'])
    expect(modalStack.size).toBe(1)
  })

  it('confirms with buttons that cannot be dismissed otherwise', async () => {
    const { calls, ...handlers } = track()
    await show(<Obeying {...handlers} allowDismissing={false} />, { wrapper: App })
    await pressBack()
    expect(closers()).toHaveLength(0)
    await pressButton('Yes')
    expect(calls).toEqual(['false close', 'confirm'])
    expect(screen.queryByText('Yes')).toBeNull()
  })

  it.each(FALSY)('draws %j as its description as %j', async (description, text) => {
    await show(<Confirm description={description} />, { wrapper: App })
    expect(screen.getByTestId('dialog')).toHaveTextContent(`Delete${text}NoYes`)
    // The title, the body if there is one, and the buttons
    expect(screen.getByTestId('dialog').children).toHaveLength(text ? 3 : 2)
  })

  it('takes any node as its description, or none', async () => {
    const { rerender } = await show(<Confirm description={<Text testID='own'>own</Text>} />, { wrapper: App })
    expect(screen.getByTestId('own').props.style).toBeUndefined()
    await rerender(<Confirm description={undefined} />)
    expect(screen.getByText('Yes')).toBeTruthy()
  })
})
