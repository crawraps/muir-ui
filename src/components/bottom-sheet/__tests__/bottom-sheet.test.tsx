import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, type RenderOptions, render, resetToDefaults, screen } from '@testing-library/react-native'
import { Activity, createContext, createRef, type ReactElement, type ReactNode, useContext, useState } from 'react'
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ViewInstance } from 'react-native'
import {
  GestureStateManager,
  type GestureTouchEvent,
  type ManualGestureConfig,
  type NativeGestureConfig,
  type PanGestureActiveEvent,
  type PanGestureConfig,
} from 'react-native-gesture-handler'
import type { KeyboardHandler } from 'react-native-keyboard-controller'
import { makeMutable } from 'react-native-reanimated'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import { BottomSheet, BottomSheetHost, type BottomSheetProps, type MotionStrength, modalStack, OverlayHost, Pane, TextField, ThemeProvider } from '../../../index'
import { useCloseModal } from '../../../shared/overlay'
import { usePaneBleed } from '../../pane'

type Callbacks = Partial<Record<'onActivate' | 'onUpdate' | 'onDeactivate', (event: PanGestureActiveEvent) => void>> & {
  [Name in 'onTouchesDown' | 'onTouchesMove']?: (event: GestureTouchEvent) => void
}
const mockPans: { handle?: Callbacks; content?: Callbacks } = {}
/** What watches a text field, and the scrolling of a sheet. */
const mockTouches: { text?: ManualGestureConfig; scroll?: NativeGestureConfig } = {}
jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual<typeof import('react-native-gesture-handler')>('react-native-gesture-handler')
  return {
    ...actual,
    usePanGesture(config: PanGestureConfig) {
      mockPans[config.failOffsetX ? 'content' : 'handle'] = config as Callbacks
      return actual.usePanGesture(config)
    },
    useManualGesture(config: ManualGestureConfig) {
      // A ripple is always on
      if ('enabled' in config) mockTouches.text = config
      return actual.useManualGesture(config)
    },
    useNativeGesture(config: NativeGestureConfig) {
      mockTouches.scroll = config
      return actual.useNativeGesture(config)
    },
  }
})

/** Its height as the library shares it: negative, and on iOS already the last one as the keyboard starts to move. */
const mockKeyboard = { height: makeMutable(0), handlers: new Set<KeyboardHandler>(), resizes: 0 }
jest.mock('react-native-keyboard-controller', () => {
  const { useLayoutEffect } = jest.requireActual<typeof import('react')>('react')
  const useResizeMode = () =>
    useLayoutEffect(() => {
      mockKeyboard.resizes += 1
      return () => {
        // The library does not count: any one that leaves turns it off
        mockKeyboard.resizes = 0
      }
    }, [])
  return {
    ...jest.requireActual<object>('react-native-keyboard-controller/jest'),
    useResizeMode,
    useKeyboardContext: () => ({ reanimated: { height: mockKeyboard.height } }),
    useReanimatedKeyboardAnimation() {
      useResizeMode()
      return { height: mockKeyboard.height }
    },
    useGenericKeyboardHandler(handler: KeyboardHandler) {
      useLayoutEffect(() => {
        mockKeyboard.handlers.add(handler)
        return () => void mockKeyboard.handlers.delete(handler)
      })
    },
  }
})

const mockHaptic = jest.fn()

const HANDLE = 52
const Name = createContext('none')

interface AppProps {
  children?: ReactNode
  motion?: MotionStrength
}

function App({ children, motion = 'none' }: AppProps) {
  return (
    <ThemeProvider defaultMotionStrength={motion} haptics={mockHaptic} key={motion}>
      <OverlayHost closeLabel='Close'>{children}</OverlayHost>
    </ThemeProvider>
  )
}

const inHost = (children: ReactNode) => (
  <App>
    <BottomSheetHost testID='host'>
      <Text testID='page'>page</Text>
      {children}
    </BottomSheetHost>
  </App>
)

const Sheet = ({ children, ...props }: BottomSheetProps) => (
  <BottomSheet testID='sheet' {...props}>
    <View testID='content' />
    {children}
  </BottomSheet>
)

function Inside() {
  const close = useCloseModal()
  return <Text onPress={() => close()}>{`${useContext(Name)} ${usePaneBleed()}`}</Text>
}

/** Its parent takes a while to close it. */
function Later({ onOpenChange, ...props }: BottomSheetProps) {
  const [open, setOpen] = useState(true)
  return (
    <Sheet
      {...props}
      onOpenChange={(next, reason) => {
        onOpenChange?.(next, reason)
        setTimeout(() => setOpen(next), 700)
      }}
      open={open}
    />
  )
}

/** Runs what waits for the UI thread, and the frames after it: there a change made by a reaction waits for the next one. */
async function draw() {
  for (let frame = 0; frame < 4; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}

/** Renders, and draws what follows from it. */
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

async function layout(testID: string, height: number, width = 400) {
  await fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } })
  await draw()
}

async function keyboard(event: keyof KeyboardHandler, height: number) {
  await act(() => {
    if (event === 'onStart') mockKeyboard.height.value = -height
    for (const handler of [...mockKeyboard.handlers]) handler[event]?.({ height, progress: 1, duration: 250, target: 1 } as never)
  })
  await draw()
}

async function openKeyboard(height: number) {
  await keyboard('onStart', height)
  await keyboard('onMove', height)
  await keyboard('onEnd', height)
  await wait(20)
}

/** The instance refs get for the view that holds what a sheet was given, by something in it. */
function holderOf(testID: string) {
  let fiber = (screen.getByTestId(testID).parent as unknown as { unstable_fiber: Fiber }).unstable_fiber
  while (!fiber.stateNode?.measureLayout) fiber = fiber.return
  return fiber.stateNode
}
interface Fiber {
  return: Fiber
  stateNode: { measureLayout?: unknown } | null
}

/** Focuses an input `y` below the start of a sheet's content, or one elsewhere. */
function focus(parent: unknown, { y = 0, height = 40 } = {}) {
  const input = {
    parentElement: { parentElement: parent },
    measureLayout: jest.fn((_: unknown, done: (...layout: number[]) => void) => done(0, y, 100, height)),
  }
  jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(input as never)
  return input
}
const scrollTo = jest.mocked(ScrollView.prototype.scrollTo)
const scroll = (event: 'scroll' | 'scrollBeginDrag' | 'scrollEndDrag', y: number) =>
  fireEvent(screen.getByTestId('content'), event, { nativeEvent: { contentOffset: { x: 0, y } } })

/** Lays the room out at 800, and the sheet with its handle at `height`. */
async function arrange(height = 300, { room = 'sheet', content = 'content' } = {}) {
  await layout(room, 800)
  await layout(content, height - HANDLE)
}

const styleOf = (testID: string) => StyleSheet.flatten([screen.getByTestId(testID).props.style, screen.getByTestId(testID).props.jestAnimatedStyle?.value])

/** How far a view is moved down. */
function moved(testID: string) {
  let view: ReturnType<typeof screen.getByTestId> | null = screen.getByTestId(testID)
  while (view && !view.props.jestAnimatedStyle?.value.transform) view = view.parent
  return view?.props.jestAnimatedStyle.value.transform[0].translateY as number
}

async function drag(from: 'handle' | 'content', translationY: number, { velocityY = 0, canceled = false } = {}) {
  await act(async () => {
    const { onActivate, onUpdate, onDeactivate } = mockPans[from]!
    onActivate?.({ translationY: 0 } as never)
    onUpdate?.({ translationY } as never)
    onDeactivate?.({ translationY, velocityY, canceled } as never)
  })
  await draw()
}

let backListeners: (() => boolean | null | undefined)[] = []
const pressBack = () => act(() => [...backListeners].reverse().some(listener => listener()))
const press = (testID: string) => fireEvent.press(screen.getByTestId(testID))
const closers = () => screen.queryAllByRole('button', { name: 'Close' })
/** The scrim is drawn under the handle, so its button comes first. */
const pressScrim = () => fireEvent.press(closers()[0]!)
async function wait(time: number) {
  await act(async () => jest.advanceTimersByTime(time))
  await draw()
}
const slots = () => screen.container.queryAll(node => node.type === 'PortalHost').length

function hidden(testID: string) {
  let view = screen.getByTestId(testID).parent
  while (view && view.props.accessibilityElementsHidden === undefined) view = view.parent
  return view?.props.accessibilityElementsHidden
}

beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
  mockKeyboard.height.value = 0
  scrollTo.mockClear()
  jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue(undefined)
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined)
  mockHaptic.mockClear()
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

describe('BottomSheet', () => {
  it('the trigger opens it, and keeps its own onPress', async () => {
    const onPress = jest.fn()
    const onOpenChange = jest.fn()
    await show(<Sheet onOpenChange={onOpenChange} trigger={<Pressable onPress={onPress} testID='trigger' />} />, { wrapper: App })
    expect(screen.queryByTestId('sheet')).toBeNull()

    await press('trigger')
    await draw()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls).toEqual([[true, 'trigger']])
    expect(screen.getByTestId('sheet')).toBeTruthy()
  })

  it('passes style, tokens, testID and ref to its root', async () => {
    const ref = createRef<ViewInstance>()
    await show(<Sheet defaultOpen ref={ref} style={{ maxWidth: 640 }} tokens={{ containerColor: '#123456', shape: 3 }} />, { wrapper: App })

    expect(screen.getByTestId('sheet')).toHaveStyle({ backgroundColor: '#123456', borderTopStartRadius: 3, borderTopEndRadius: 3, maxWidth: 640 })
    expect(screen.getByTestId('sheet')).not.toHaveStyle({ borderBottomStartRadius: 3 })
    expect(ref.current).toBeTruthy()
  })

  it('stays out of sight until it is laid out, then rises from below', async () => {
    const onOpenChangeComplete = jest.fn()
    await show(<Sheet defaultOpen onOpenChangeComplete={onOpenChangeComplete} />, { wrapper: App })
    expect(styleOf('sheet').opacity).toBe(0)
    await layout('sheet', 0)
    await layout('content', 248)
    expect(styleOf('sheet').opacity).toBe(0)
    expect(onOpenChangeComplete).not.toHaveBeenCalled()

    await layout('sheet', 800)
    expect(styleOf('sheet')).toMatchObject({ opacity: 1, height: 300 })
    expect(moved('sheet')).toBe(500)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true]])
  })

  it('does not show at rest before its opening starts', async () => {
    await show(
      <App motion='full'>
        <Sheet defaultOpen />
      </App>,
    )
    await arrange()
    expect(moved('sheet')).toBeGreaterThan(780)

    await wait(3000)
    expect(moved('sheet')).toBeCloseTo(500)
  })

  it('is as high as its content, up to the room, or as its highest snap point', async () => {
    const { rerender } = await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(1000)
    expect(styleOf('sheet').height).toBe(800)
    expect(moved('sheet')).toBe(0)

    await rerender(<Sheet defaultOpen snapPoints={[25, 50]} />)
    expect(styleOf('sheet').height).toBe(400)
    expect(moved('sheet')).toBe(600)
  })

  it('the scrim closes it, unless it cannot be dismissed', async () => {
    const onOpenChange = jest.fn()
    const { rerender } = await show(<Sheet allowDismissing={false} defaultOpen onOpenChange={onOpenChange} />, { wrapper: App })
    await arrange()
    expect(closers()).toHaveLength(0)

    await rerender(<Sheet defaultOpen onOpenChange={onOpenChange} />)
    await pressScrim()
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'scrim']])
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('back closes it, or runs onBack, also when it cannot be dismissed', async () => {
    const onBack = jest.fn()
    const onOpenChange = jest.fn()
    const { rerender } = await show(<Sheet allowDismissing={false} defaultOpen onBack={onBack} onOpenChange={onOpenChange} />, { wrapper: App })
    await arrange()
    await pressBack()
    await draw()
    expect(onBack).toHaveBeenCalledTimes(1)

    await rerender(<Sheet allowDismissing={false} defaultOpen onOpenChange={onOpenChange} />)
    await pressBack()
    await draw()
    expect(onOpenChange).not.toHaveBeenCalled()

    await rerender(<Sheet defaultOpen onOpenChange={onOpenChange} />)
    await pressBack()
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
  })

  it('the label names the sheet and is not drawn', async () => {
    await show(<Sheet defaultOpen label='Filters' />, { wrapper: App })

    expect(screen.getByRole('header', { name: 'Filters' })).toBeTruthy()
    expect(screen.queryByText('Filters')).toBeNull()
  })

  it('the handle is a button named by closeLabel while it can be dismissed', async () => {
    const onOpenChange = jest.fn()
    const { rerender } = await show(<Sheet allowDismissing={false} closeLabel='Hide' defaultOpen />, { wrapper: App })
    expect(screen.queryAllByRole('button')).toHaveLength(0)

    await rerender(<Sheet closeLabel='Hide' defaultOpen onOpenChange={onOpenChange} />)
    await arrange()
    await fireEvent.press(screen.getAllByRole('button', { name: 'Hide' }).at(-1)!)
    await draw()
    expect(onOpenChange.mock.calls).toEqual([[false, 'close']])
  })

  it('content keeps the context it was written in, but not the bleed of a pane around it', async () => {
    await show(
      <Name value='outer'>
        <Pane variant='list'>
          <Sheet defaultOpen>
            <Inside />
          </Sheet>
        </Pane>
      </Name>,
      { wrapper: App },
    )
    await fireEvent.press(screen.getByText('outer 0'))
    await draw()

    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('moves to its new height when the content grows, and stays open', async () => {
    const onOpenChange = jest.fn()
    await show(inHost(<Sheet defaultOpen onOpenChange={onOpenChange} />))
    await arrange(300, { room: 'host' })
    expect(moved('page')).toBe(-324)

    await layout('content', 420 - HANDLE)
    expect(moved('page')).toBe(-444)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('keeps to a snap point that still exists', async () => {
    const { rerender } = await show(<Sheet defaultOpen snapPoints={[25, 50]} />, { wrapper: App })
    await arrange()
    await drag('handle', -200)
    expect(moved('sheet')).toBe(400)

    await rerender(<Sheet defaultOpen snapPoints={[25]} />)
    expect(moved('sheet')).toBe(600)
  })

  it('opens empty content too, once that has a size', async () => {
    await show(<Sheet defaultOpen tokens={{ padding: 0 }} />, { wrapper: App })
    await layout('sheet', 800)
    await layout('content', 0, 0)
    expect(styleOf('sheet').opacity).toBe(0)

    await layout('content', 0)
    expect(styleOf('sheet')).toMatchObject({ opacity: 1, height: 4 })
    expect(moved('sheet')).toBe(796)
  })

  it('gives its content the overscroll of the platform at its end only', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(1000)
    const effect = () => {
      let view: ReturnType<typeof screen.getByTestId> | null = screen.getByTestId('content')
      while (view && !view.props.jestAnimatedProps) view = view.parent
      return view?.props.jestAnimatedProps.value
    }
    const off = { bounces: false, overScrollMode: 'never' }
    expect(effect()).toEqual(off)
    await scroll('scroll', 90)
    await draw()
    expect(effect()).toEqual(off)
    await scroll('scroll', 110)
    await draw()
    expect(effect()).toEqual({ bounces: true, overScrollMode: 'auto' })

    // All of it shows now
    await layout('content', 300)
    expect(effect()).toEqual(off)
  })
})

describe('the keyboard', () => {
  it('moves the sheet with every frame, not at once', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(600)
    await keyboard('onStart', 300)
    expect(moved('sheet')).toBe(200)
    await keyboard('onMove', 120)
    expect(moved('sheet')).toBe(80)
    await keyboard('onMove', 260)
    expect(styleOf('sheet').height).toBe(540)
    await keyboard('onEnd', 300)
    expect(styleOf('sheet').height).toBe(500)
    expect(moved('sheet')).toBe(0)

    await keyboard('onInteractive', 150)
    expect(moved('sheet')).toBe(50)
  })

  it('is above it from the start when it opens with the keyboard up', async () => {
    mockKeyboard.height.value = -300
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange()

    expect(moved('sheet')).toBe(200)
  })

  it('keeps the resize mode while the app runs, whatever sheets come and go', async () => {
    const at = (second: boolean) => (
      <App>
        <Sheet defaultOpen />
        {second && <BottomSheet defaultOpen />}
      </App>
    )
    const { rerender } = await show(at(true))
    expect(mockKeyboard.resizes).toBe(1)
    await rerender(at(false))
    expect(mockKeyboard.resizes).toBe(1)
  })

  it('scrolls the focused input into sight once it is up', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(1000)
    const input = focus(holderOf('content'), { y: 700 })
    await keyboard('onStart', 300)
    await keyboard('onMove', 300)
    await wait(20)
    expect(scrollTo).not.toHaveBeenCalled()

    await keyboard('onEnd', 300)
    await wait(20)
    expect(input.measureLayout.mock.calls[0]![0]).toBe(holderOf('content'))
    // 448 of the content show: the input ends at 740, and stays 16 clear
    expect(scrollTo.mock.calls).toEqual([[{ y: 308, animated: false }]])
  })

  it('leaves the content alone when the input shows, or the keyboard goes', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(1000)
    focus(holderOf('content'), { y: 100 })
    await openKeyboard(300)
    focus(holderOf('content'), { y: 900 })
    await openKeyboard(0)

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('goes up to the lowest snap point that can show the input', async () => {
    await show(<Sheet defaultOpen snapPoints={[20, 60, 100]} />, { wrapper: App })
    await arrange(400)
    focus(holderOf('content'), { y: 150 })
    await openKeyboard(300)
    expect(moved('sheet')).toBe(200)
    expect(scrollTo).not.toHaveBeenCalled()
    expect(mockHaptic).not.toHaveBeenCalled()

    focus(holderOf('content'), { y: 280 })
    await openKeyboard(300)
    expect(moved('sheet')).toBe(0)
  })

  it('does not take over from a finger that scrolls or drags', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })
    await arrange(1000)
    focus(holderOf('content'), { y: 700 })
    await scroll('scrollBeginDrag', 0)
    await openKeyboard(300)
    await scroll('scrollEndDrag', 0)
    expect(scrollTo).not.toHaveBeenCalled()

    await keyboard('onStart', 300)
    await drag('handle', 10)
    await keyboard('onEnd', 300)
    await wait(20)
    expect(scrollTo).not.toHaveBeenCalled()

    await openKeyboard(300)
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  it('leaves an input elsewhere alone, also in a sheet written in this one', async () => {
    await show(
      <Sheet defaultOpen>
        <BottomSheet defaultOpen>
          <View testID='inner' />
        </BottomSheet>
      </Sheet>,
      { wrapper: App },
    )
    await arrange(1000)
    focus(null, { y: 700 })
    await openKeyboard(300)
    const inner = holderOf('inner') as { parentElement?: unknown }
    inner.parentElement = holderOf('content')
    focus(inner, { y: 700 })
    await openKeyboard(300)

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('goes as the closing starts, if the sheet has the focus', async () => {
    const at = (open: boolean) => (
      <App motion='full'>
        <Sheet open={open} />
      </App>
    )
    const { rerender } = await show(at(true))
    await arrange()
    focus(null)
    await rerender(at(false))
    expect(Keyboard.dismiss).not.toHaveBeenCalled()

    await rerender(at(true))
    focus(holderOf('content'))
    expect(Keyboard.dismiss).not.toHaveBeenCalled()
    await rerender(at(false))
    expect(screen.getByTestId('sheet')).toBeTruthy()
    expect(Keyboard.dismiss).toHaveBeenCalledTimes(1)
  })

  it('stays when the parent refuses to close the sheet', async () => {
    await show(<Sheet open />, { wrapper: App })
    await arrange()
    focus(holderOf('content'))
    await pressScrim()
    await draw()

    expect(Keyboard.dismiss).not.toHaveBeenCalled()
  })
})

describe('over the page', () => {
  it('reaches below the safe area, and keeps its content above that and the keyboard', async () => {
    await show(
      <SafeAreaInsetsContext value={{ top: 40, bottom: 30, left: 0, right: 0 }}>
        <Sheet defaultOpen />
      </SafeAreaInsetsContext>,
      { wrapper: App },
    )
    await arrange()
    expect(styleOf('sheet').height).toBe(330)
    expect(moved('sheet')).toBe(470)

    await openKeyboard(300)
    expect(styleOf('sheet').height).toBe(330)
    expect(moved('sheet')).toBe(200)

    await layout('content', 1000)
    expect(styleOf('sheet').height).toBe(460 + 30)
    expect(screen.getByTestId('content').parent?.parent?.parent?.props.contentContainerStyle).toEqual({ paddingBottom: 30 })
    expect(moved('sheet')).toBe(40)
  })
})

describe('scrims', () => {
  /** Their opacities, oldest first: nothing else is animated by that alone. */
  const dims = () =>
    screen.container.queryAll(node => Object.keys(node.props.jestAnimatedStyle?.value ?? {}).join() === 'opacity').map(node => node.props.jestAnimatedStyle.value.opacity)
  it.each([
    ['over the page', 'first'],
    ['in a host', 'host'],
  ])('only the newest one shows %s', async (place, room) => {
    const at = (second: boolean) => {
      const sheets = (
        <>
          <BottomSheet open testID='first'>
            <View testID='content' />
          </BottomSheet>
          <BottomSheet open={second} testID='second'>
            <View testID='second content' />
          </BottomSheet>
        </>
      )
      return <App>{place === 'in a host' ? <BottomSheetHost testID='host'>{sheets}</BottomSheetHost> : sheets}</App>
    }
    const { rerender } = await show(at(false))
    await arrange(300, { room })
    expect(dims()).toEqual([1])

    await rerender(at(true))
    if (room !== 'host') await layout('second', 800)
    await layout('second content', 100)
    expect(dims()).toEqual([0, 1])

    await rerender(at(false))
    expect(dims()).toEqual([1])
  })
})

describe('dragging', () => {
  it('closes once when let go at the bottom, with a haptic', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await show(<Sheet defaultOpen onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} />, { wrapper: App })
    await arrange()
    await drag('content', 100)
    expect(mockHaptic).not.toHaveBeenCalled()
    expect(moved('sheet')).toBe(500)

    await drag('content', 200)
    expect(onOpenChange.mock.calls).toEqual([[false, 'drag']])
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(mockHaptic.mock.calls).toEqual([['select']])
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('goes on with a flick, unless the touch stopped before it lifted', async () => {
    await show(<Sheet defaultOpen snapPoints={[25, 50]} />, { wrapper: App })
    await arrange()
    await act(async () => {
      const { onActivate, onUpdate, onDeactivate } = mockPans.handle!
      onActivate?.({ translationY: 0 } as never)
      onUpdate?.({ translationY: -40 } as never)
      jest.advanceTimersByTime(150)
      onDeactivate?.({ translationY: -40, velocityY: -900, canceled: false } as never)
    })
    expect(moved('sheet')).toBe(600)

    await drag('handle', -5, { velocityY: -900 })
    await drag('handle', -40, { velocityY: -100 })
    await drag('handle', -40, { velocityY: -900, canceled: true })
    expect(moved('sheet')).toBe(600)

    await drag('handle', -40, { velocityY: -900 })
    expect(moved('sheet')).toBe(400)
  })

  it('stretches past its lowest point when it cannot be dismissed, and never closes', async () => {
    const onOpenChange = jest.fn()
    await show(<Sheet allowDismissing={false} defaultOpen onOpenChange={onOpenChange} />, { wrapper: App })
    await arrange()
    await act(async () => {
      mockPans.handle!.onActivate?.({ translationY: 0 } as never)
      mockPans.handle!.onUpdate?.({ translationY: 200 } as never)
    })
    expect(moved('sheet')).toBeCloseTo(500 + (200 * 300 * 0.15) / (300 + 0.15 * 200))

    await act(async () => mockPans.handle!.onDeactivate?.({ translationY: 200, velocityY: 2000, canceled: false } as never))
    expect(moved('sheet')).toBe(500)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(mockHaptic).not.toHaveBeenCalled()
  })

  it('rises again when open stays true', async () => {
    const onOpenChange = jest.fn()
    await show(<Sheet onOpenChange={onOpenChange} open />, { wrapper: App })
    await arrange()
    await drag('handle', 200)
    expect(onOpenChange.mock.calls).toEqual([[false, 'drag']])
    expect(moved('sheet')).toBe(500)

    await drag('handle', 200)
    expect(onOpenChange).toHaveBeenCalledTimes(2)
    expect(moved('sheet')).toBe(500)
  })

  it('rises again, then closes, when the parent closes it later', async () => {
    const onOpenChange = jest.fn()
    const onOpenChangeComplete = jest.fn()
    await show(
      <App motion='full'>
        <Later onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete} />
      </App>,
    )
    await arrange()
    await wait(3000)
    await drag('handle', 200)
    await wait(690)
    expect(moved('sheet')).toBeLessThan(800)

    // The parent closes it, and it goes down
    await wait(20)
    await wait(3000)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('only takes a pull down from the content, and leaves the rest to the scrolling', async () => {
    await show(<Sheet defaultOpen />, { wrapper: App })

    expect(mockPans.content).toMatchObject({ activeOffsetY: 4, failOffsetY: -4, failOffsetX: [-8, 8], maxPointers: 1 })
  })

  it('leaves scrolled content to the scrolling altogether', async () => {
    const fail = jest.spyOn(GestureStateManager, 'fail').mockImplementation(() => undefined)
    await show(<Sheet defaultOpen />, { wrapper: App })
    const touch = () => act(async () => mockPans.content!.onTouchesDown?.({ handlerTag: 7 } as never))
    await touch()
    expect(fail).not.toHaveBeenCalled()

    await fireEvent.scroll(screen.getByTestId('content'), { nativeEvent: { contentOffset: { x: 0, y: 30 } } })
    await touch()
    expect(fail).toHaveBeenCalledWith(7)
    fail.mockRestore()
  })

  describe('with a text that scrolls', () => {
    const PAN = 7
    const SCROLL = 8
    const fail = jest.fn<(tag: number) => void>()
    let restore: (() => void)[] = []
    beforeEach(() => {
      const spy = jest.spyOn(GestureStateManager, 'fail').mockImplementation(fail)
      restore = [() => spy.mockRestore()]
    })
    afterEach(() => {
      for (const undo of restore) undo()
    })

    const onAndroid = () => {
      const platform = jest.replaceProperty(Platform, 'OS', 'android')
      restore.push(() => platform.restore())
    }
    const notes = (props?: object) => (
      <Sheet defaultOpen>
        <TextField defaultValue='Notes' multiline testID='notes' {...props} />
      </Sheet>
    )
    const scrollText = (y: number) => fireEvent(screen.getByTestId('notes'), 'scroll', { nativeEvent: { contentOffset: { x: 0, y } } })
    const text = (event: 'onTouchesDown' | 'onTouchesUp' | 'onTouchesCancel') => act(async () => mockTouches.text![event]?.({ handlerTag: 6 } as never))
    /** What a touch of the sheet's content stops. */
    async function stopped(event: 'onTouchesDown' | 'onTouchesMove' = 'onTouchesDown') {
      fail.mockClear()
      await act(async () => {
        mockPans.content![event]?.({ handlerTag: PAN } as never)
        mockTouches.scroll?.[event]?.({ handlerTag: SCROLL } as never)
      })
      return fail.mock.calls.map(([tag]) => tag)
    }

    it('leaves a touch to it while it is scrolled, and drags from its top', async () => {
      const onScroll = jest.fn()
      await show(notes({ onScroll }), { wrapper: App })
      expect(mockTouches.text).toMatchObject({ enabled: true })
      await text('onTouchesDown')
      expect(await stopped()).toEqual([])
      await text('onTouchesUp')

      await scrollText(30)
      expect(onScroll).toHaveBeenCalledTimes(1)
      expect(await stopped()).toEqual([])
      await text('onTouchesDown')
      expect(await stopped()).toEqual([PAN])
      // On iOS the sheet may hear of the touch before the field does
      expect(await stopped('onTouchesMove')).toEqual([PAN])

      await text('onTouchesUp')
      await scrollText(0)
      await text('onTouchesDown')
      expect(await stopped()).toEqual([])
    })

    it.each(['onTouchesUp', 'onTouchesCancel'] as const)('takes a pull again after %s', async event => {
      await show(notes(), { wrapper: App })
      await scrollText(30)
      await text('onTouchesDown')
      await text(event)

      expect(await stopped()).toEqual([])
      expect(await stopped('onTouchesMove')).toEqual([])
    })

    it('takes a pull again once the touched field is disabled', async () => {
      onAndroid()
      const { rerender } = await show(notes(), { wrapper: App })
      await scrollText(30)
      await text('onTouchesDown')
      await rerender(notes({ disabled: true }))

      expect(await stopped()).toEqual([])
    })

    it('takes a pull again once the field is gone', async () => {
      const { rerender } = await show(notes(), { wrapper: App })
      await scrollText(30)
      await text('onTouchesDown')
      await rerender(<Sheet defaultOpen />)

      expect(await stopped()).toEqual([])
    })

    it('forgets where the text was once it has another input', async () => {
      const { rerender } = await show(notes(), { wrapper: App })
      await scrollText(30)
      await text('onTouchesDown')
      await rerender(notes({ multiline: false }))
      expect(await stopped()).toEqual([])

      await rerender(notes())
      await text('onTouchesDown')
      expect(await stopped()).toEqual([])
    })

    it('remembers where the text was while the field is disabled', async () => {
      const { rerender } = await show(notes(), { wrapper: App })
      await scrollText(30)
      await rerender(notes({ disabled: true }))
      await rerender(notes())
      await text('onTouchesDown')
      expect(await stopped()).toEqual([PAN])
    })

    it('does not let go of a drag that has begun', async () => {
      await show(notes(), { wrapper: App })
      await arrange()
      await wait(3000)
      await scrollText(30)
      await act(async () => mockPans.content!.onActivate?.({ translationY: 0 } as never))
      await text('onTouchesDown')

      expect(await stopped('onTouchesMove')).toEqual([])
    })

    it('leaves the choice between text and sheet to Android', async () => {
      onAndroid()
      const { rerender } = await show(notes(), { wrapper: App })
      expect(await stopped()).toEqual([])
      await text('onTouchesDown')
      expect(await stopped()).toEqual([SCROLL])

      // A text that cannot be edited does not scroll there
      await rerender(notes({ readOnly: true }))
      expect(mockTouches.text).toMatchObject({ enabled: false })
    })

    it('does not watch a single line', async () => {
      await show(notes({ multiline: false }), { wrapper: App })
      expect(mockTouches.text).toMatchObject({ enabled: false })
    })
  })
})

describe('closing', () => {
  const changes: [string, (rerender: (motion: MotionStrength) => Promise<void>) => Promise<unknown>][] = [
    ['a new layout', () => arrange(420)],
    ['a new room', () => layout('sheet', 500)],
    ['the keyboard', () => openKeyboard(300)],
    ['a finger still on it', () => act(async () => mockPans.handle!.onUpdate?.({ translationY: 20 } as never))],
    ['its end', () => drag('handle', 20)],
  ]
  it.each(changes)('ends although it is interrupted by %s', async (_, interrupt) => {
    const onOpenChangeComplete = jest.fn()
    const at = (open: boolean) => (
      <App motion='full'>
        <Sheet onOpenChangeComplete={onOpenChangeComplete} open={open} />
      </App>
    )
    const { rerender } = await show(at(true))
    await arrange()
    await wait(3000)
    await act(async () => mockPans.handle!.onActivate?.({ translationY: 0 } as never))
    await rerender(at(false))
    await wait(50)
    await interrupt(async () => undefined)
    await wait(3000)

    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('turns around when it is opened again', async () => {
    const onOpenChangeComplete = jest.fn()
    const at = (open: boolean) => (
      <App motion='full'>
        <Sheet onOpenChangeComplete={onOpenChangeComplete} open={open} />
      </App>
    )
    const { rerender } = await show(at(true))
    await arrange()
    await wait(3000)
    await rerender(at(false))
    await wait(50)
    await rerender(at(true))
    await wait(3000)

    expect(moved('sheet')).toBeCloseTo(500)
    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [true]])
  })

  it('ends after its screen was hidden in the middle of it', async () => {
    const onOpenChangeComplete = jest.fn()
    const at = (open: boolean, mode: 'visible' | 'hidden' = 'visible') => (
      <App motion='full'>
        <Activity mode={mode}>
          <Sheet onOpenChangeComplete={onOpenChangeComplete} open={open} />
        </Activity>
      </App>
    )
    const { rerender } = await show(at(true))
    await arrange()
    await wait(3000)
    await rerender(at(false))
    await wait(50)
    await rerender(at(false, 'hidden'))
    await wait(3000)
    await rerender(at(false))

    expect(onOpenChangeComplete.mock.calls).toEqual([[true], [false]])
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('ends at once when it was never laid out', async () => {
    const { rerender } = await show(<Sheet open />, { wrapper: App })
    await rerender(<Sheet open={false} />)

    expect(screen.queryByTestId('sheet')).toBeNull()
  })
})

describe('the back gesture', () => {
  it('moves the sheet down by a fifth of its height, and closes it or lets it return', async () => {
    const onOpenChange = jest.fn()
    await show(
      <App motion='full'>
        <Sheet defaultOpen onOpenChange={onOpenChange} />
      </App>,
    )
    await arrange()
    await wait(3000)
    const preview = modalStack.previewTop()
    await act(() => preview?.progress(0.5))
    await draw()
    expect(moved('sheet')).toBeCloseTo(530)
    await act(() => preview?.cancel())
    await wait(3000)
    expect(moved('sheet')).toBeCloseTo(500)

    await act(() => modalStack.previewTop()?.commit())
    expect(onOpenChange.mock.calls).toEqual([[false, 'back']])
    await wait(3000)
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('leaves the sheet where the finger did until it closes, and lets it return when it does not', async () => {
    const at = (props: BottomSheetProps) => (
      <App motion='full'>
        <Sheet {...props} />
      </App>
    )
    const onBack = jest.fn()
    const { rerender } = await show(at({ open: true, onBack }))
    await arrange()
    await wait(3000)
    const commit = async () => {
      const preview = modalStack.previewTop()
      await act(() => preview?.progress(1))
      await draw()
      await act(() => preview?.commit())
      await wait(50)
    }
    await commit()
    expect(onBack).toHaveBeenCalledTimes(1)
    expect(moved('sheet')).toBeCloseTo(560)
    await wait(3000)
    expect(moved('sheet')).toBeCloseTo(500)

    // Refused
    await rerender(at({ open: true }))
    await commit()
    expect(moved('sheet')).toBeCloseTo(560)
    await wait(3000)
    expect(moved('sheet')).toBeCloseTo(500)

    await commit()
    await rerender(at({ open: false }))
    expect(moved('sheet')).toBeGreaterThanOrEqual(560)
    await wait(3000)
    expect(screen.queryByTestId('sheet')).toBeNull()
  })

  it('does not take the sheet from a finger', async () => {
    await show(
      <App motion='full'>
        <Sheet defaultOpen onBack={() => undefined} />
      </App>,
    )
    await arrange()
    await wait(3000)
    const preview = modalStack.previewTop()
    await draw()
    await act(async () => {
      mockPans.handle!.onActivate?.({ translationY: 0 } as never)
      mockPans.handle!.onUpdate?.({ translationY: 100 } as never)
    })
    await act(() => preview?.progress(0.1))
    await act(() => preview?.commit())
    await wait(3000)

    expect(moved('sheet')).toBeCloseTo(600)
  })

  it('shows nothing without full motion, or when turned off', async () => {
    const { rerender } = await show(<Sheet defaultOpen />, { wrapper: App })
    expect(modalStack.previewTop()).toBeNull()

    await rerender(
      <App motion='full'>
        <Sheet backPreview={false} defaultOpen />
      </App>,
    )
    expect(modalStack.previewTop()).toBeNull()
  })
})

describe('BottomSheetHost', () => {
  it('pads by its insets, and passes the other props on', async () => {
    const ref = createRef<ViewInstance>()
    await show(
      <BottomSheetHost contentStyle={{ gap: 7 }} insets={{ top: 1, bottom: 2, start: 3, end: 4 }} ref={ref} style={{ margin: 5 }} testID='host'>
        <View testID='page' />
      </BottomSheetHost>,
      { wrapper: App },
    )

    expect(screen.getByTestId('host')).toHaveStyle({ margin: 5 })
    expect(screen.getByTestId('page').parent).toHaveStyle({ gap: 7 })
    expect(screen.getByTestId('page').parent?.parent?.parent).toHaveStyle({ paddingTop: 1, paddingBottom: 2, paddingStart: 3, paddingEnd: 4 })
    expect(ref.current).toBeTruthy()
  })

  it('lifts its content and returns it when the parent of an open sheet unmounts', async () => {
    const { rerender } = await show(inHost(<Sheet defaultOpen />))
    await arrange(300, { room: 'host' })
    expect(moved('page')).toBe(-324)
    expect(moved('sheet')).toBe(500)
    expect(screen.getByTestId('sheet')).toHaveStyle({ borderRadius: 16 })

    await rerender(inHost(null))
    expect(modalStack.size).toBe(0)
    expect(moved('page')).toBe(0)
    expect(closers()).toHaveLength(0)
    expect(hidden('page')).toBe(false)
  })

  it('has the room between its insets, and follows the keyboard only while a sheet is open', async () => {
    const at = (children: ReactNode) => (
      <App>
        <BottomSheetHost insets={{ top: 40, bottom: 60 }} testID='host'>
          <View testID='page' />
          {children}
        </BottomSheetHost>
      </App>
    )
    const { rerender } = await show(at(null))
    await layout('host', 900)
    await openKeyboard(300)
    expect(moved('page')).toBe(0)

    await rerender(at(<Sheet defaultOpen />))
    await layout('content', 248)
    expect(moved('page')).toBe(-(324 + 240))
    expect(moved('sheet')).toBe(800 - 240 - 300)
  })

  it('stacks its sheets, with only the newest within reach', async () => {
    const at = (second: boolean) =>
      inHost(
        <>
          <Sheet defaultOpen />
          <BottomSheet open={second} testID='second'>
            <View testID='second content' />
          </BottomSheet>
        </>,
      )
    const { rerender } = await show(at(false))
    await arrange(300, { room: 'host' })
    expect(hidden('page')).toBe(true)
    expect(hidden('sheet')).toBe(false)

    await rerender(at(true))
    await layout('second content', 176 - HANDLE)
    expect(moved('page')).toBe(-524)
    expect(moved('sheet')).toBe(300)
    expect(moved('second')).toBe(624)
    expect(hidden('sheet')).toBe(true)
    // The older scrim is no button any more
    expect(closers()).toHaveLength(3)

    await rerender(at(false))
    expect(moved('page')).toBe(-324)
    expect(hidden('sheet')).toBe(false)
    expect(hidden('page')).toBe(true)
  })

  it('frees its content as the closing starts', async () => {
    const at = (open: boolean) => (
      <App motion='full'>
        <BottomSheetHost testID='host'>
          <View testID='page' />
          <Sheet open={open} />
        </BottomSheetHost>
      </App>
    )
    const { rerender } = await show(at(true))
    await arrange(300, { room: 'host' })
    await wait(3000)
    await rerender(at(false))
    await wait(50)

    expect(screen.getByTestId('sheet')).toBeTruthy()
    expect(hidden('page')).toBe(false)
    expect(closers()).toHaveLength(1)
  })

  it('leaves the app outside it alone', async () => {
    await show(
      <App>
        <View testID='outside' />
        <BottomSheetHost>
          <Sheet defaultOpen />
        </BottomSheetHost>
      </App>,
    )

    expect(hidden('outside')).toBe(false)
  })

  it('in another host adds no slots: its sheets go to the outer one', async () => {
    await show(inHost(null))
    const alone = slots()
    await cleanup()
    await show(
      inHost(
        <BottomSheetHost testID='inner'>
          <Sheet defaultOpen />
        </BottomSheetHost>,
      ),
    )
    expect(slots()).toBe(alone + 1)
    await arrange(300, { room: 'host' })

    expect(moved('page')).toBe(-324)
  })
})
