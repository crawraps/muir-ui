import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, resetToDefaults, screen } from '@testing-library/react-native'
import { Activity, type ReactElement, type ReactNode, StrictMode, useEffect } from 'react'
import { AccessibilityInfo, AppState, Dimensions, StyleSheet, Text, View } from 'react-native'
import type { PanGestureActiveEvent, PanGestureConfig } from 'react-native-gesture-handler'
import type { KeyboardHandler } from 'react-native-keyboard-controller'
import Animated, { makeMutable, useAnimatedStyle } from 'react-native-reanimated'
import { SafeAreaInsetsContext } from 'react-native-safe-area-context'
import {
  type BlurBackdropProps,
  createToastManager,
  Dialog,
  defaultTheme,
  type MotionStrength,
  OverlayHost,
  type Theme,
  type ThemeContextValue,
  ThemeProvider,
  Toaster,
  type ToasterProps,
  type ToastManager,
  useTheme,
  useToastManager,
} from '../../../index'
import { alpha } from '../../../shared/color'

type Pan = Record<'onActivate' | 'onUpdate' | 'onDeactivate', (event: PanGestureActiveEvent) => void> & { enabled: boolean }
/** The swipe of each toast that was drawn, by the function that is its own. */
const mockPans: Pan[] = []
jest.mock('react-native-gesture-handler', () => {
  const actual = jest.requireActual<typeof import('react-native-gesture-handler')>('react-native-gesture-handler')
  return {
    ...actual,
    usePanGesture(config: PanGestureConfig) {
      mockPans.push(config as unknown as Pan)
      return actual.usePanGesture(config)
    },
  }
})

const mockKeyboard = { height: makeMutable(0), handlers: new Set<KeyboardHandler>(), settled: 0, listeners: new Set<() => void>() }
jest.mock('react-native-keyboard-controller', () => {
  const { useLayoutEffect, useSyncExternalStore } = jest.requireActual<typeof import('react')>('react')
  return {
    ...jest.requireActual<object>('react-native-keyboard-controller/jest'),
    useResizeMode: () => undefined,
    useKeyboardState: <T,>(selector: (state: { height: number }) => T) =>
      useSyncExternalStore(
        listener => {
          mockKeyboard.listeners.add(listener)
          return () => void mockKeyboard.listeners.delete(listener)
        },
        () => selector({ height: mockKeyboard.settled }),
      ),
    useKeyboardContext: () => ({ reanimated: { height: mockKeyboard.height } }),
    useGenericKeyboardHandler(handler: KeyboardHandler) {
      useLayoutEffect(() => {
        mockKeyboard.handlers.add(handler)
        return () => void mockKeyboard.handlers.delete(handler)
      })
    },
  }
})

const colors = defaultTheme.palette
const { compact, wide } = defaultTheme.layout.margin
const mockHaptic = jest.fn()

let manager: ToastManager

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
const toaster = (props?: Partial<ToasterProps>, motion?: MotionStrength) => (
  <App motion={motion}>
    <Toaster manager={manager} {...props} />
  </App>
)

function Child({ seen }: { seen(manager: ToastManager): void }) {
  seen(useToastManager())
  return null
}

const Blur = ({ radius }: BlurBackdropProps) => <Animated.View style={useAnimatedStyle(() => ({ width: radius.get() }))} testID='blur' />

let quality: ThemeContextValue
function Quality() {
  quality = useTheme()
  return null
}
function Mounts({ onMount }: { onMount(): void }) {
  useEffect(() => onMount(), [onMount])
  return null
}

/** Runs what waits for the UI thread, and the frames after it. */
async function draw() {
  for (let frame = 0; frame < 4; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}
async function show(ui: ReactElement = toaster()) {
  const { rerender, unmount } = await render(ui)
  await draw()
  return {
    unmount,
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
async function run<T>(change: () => T): Promise<T> {
  let result: T | undefined
  await act(async () => {
    result = change()
  })
  await draw()
  return result as T
}

type Element = ReturnType<typeof screen.getByTestId>
function above(view: Element | null, matches: (view: Element) => boolean) {
  let parent = view
  while (parent && !matches(parent)) parent = parent.parent
  return parent!
}
const animated = (view: Element) => StyleSheet.flatten([view.props.style, view.props.jestAnimatedStyle?.value])
/** A toast by a text in it. */
const rootOf = (text: string) => above(screen.getByText(text), ({ props }) => props.jestAnimatedStyle?.value.transform !== undefined)
const contentOf = (text: string) => above(screen.getByText(text), ({ props }) => props.onLayout !== undefined)
/** What the toasts are laid out in, by one of them. */
const roomOf = (text: string) => above(rootOf(text).parent, ({ props }) => props.onLayout !== undefined)
const styleOf = (text: string) => animated(rootOf(text))
/** The colour behind the content of a toast, which fades for the whole of it. */
const fillOf = (text: string) => animated(rootOf(text).queryAll(view => animated(view)?.backgroundColor !== undefined)[0]!)
const placeOf = (text: string) => {
  const { transform, height } = styleOf(text)
  return { y: Math.round(transform[0].translateY), scale: Number(transform[1].scale.toFixed(3)), height, opacity: fillOf(text).opacity }
}
/** Portals draw in place here, so only the toast itself says something. */
function isReachable(text: string) {
  const { pointerEvents, importantForAccessibility, accessibilityElementsHidden } = rootOf(text).props
  const hidden = [pointerEvents === 'none', importantForAccessibility === 'no-hide-descendants', accessibilityElementsHidden]
  expect(new Set(hidden).size).toBe(1)
  return !hidden[0]
}

async function layout(view: Element, height: number, width = 368) {
  await fireEvent(view, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } })
  await draw()
}
/** Adds a toast by its title, and lays it out. */
async function add(title: string, options: Parameters<ToastManager['add']>[0] = {}, height = 50) {
  const id = await run(() => manager.add({ title, ...options }))
  await layout(contentOf(title), height)
  return id
}
async function press(text: string) {
  await fireEvent.press(screen.getByText(text))
  await draw()
}
async function pressButton(name: string) {
  await fireEvent.press(screen.getAllByRole('button', { name }).at(-1)!)
  await draw()
}
const closers = () => screen.queryAllByRole('button', { name: 'Close' })
/** The swipe of the toast drawn last. */
const pan = () => mockPans.at(-1)!
const swipeTo = (translationY: number, from = pan()) =>
  run(() => {
    from.onActivate({ translationY: 0 } as never)
    from.onUpdate({ translationY } as never)
  })
const letGo = (translationY: number, { velocityY = 0, canceled = false } = {}, from = pan()) => run(() => from.onDeactivate({ translationY, velocityY, canceled } as never))
async function swipe(translationY: number, end?: { velocityY?: number; canceled?: boolean }) {
  await swipeTo(translationY)
  await letGo(translationY, end)
}
async function keyboard(height: number) {
  await act(() => {
    for (const handler of [...mockKeyboard.handlers]) handler.onMove?.({ height, progress: 1, duration: 250, target: 1 } as never)
    mockKeyboard.settled = height
    for (const listener of [...mockKeyboard.listeners]) listener()
  })
  await draw()
}

const announced = jest.mocked(AccessibilityInfo.announceForAccessibilityWithOptions)
type Listener = (value: never) => void
const listeners = { reader: new Set<Listener>(), app: new Set<Listener>() }
const listen = (to: Set<Listener>) =>
  ((_: string, listener: Listener) => {
    to.add(listener)
    return { remove: () => void to.delete(listener) }
  }) as never
async function setAppState(state: string) {
  Object.assign(AppState, { currentState: state })
  await run(() => {
    for (const listener of listeners.app) listener(state as never)
  })
}

const window = Dimensions.get('window')
beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
  manager = createToastManager()
  mockPans.length = 0
  mockHaptic.mockClear()
  mockKeyboard.height.value = 0
  mockKeyboard.settled = 0
  announced.mockReset()
  jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockReturnValue(Promise.resolve(false))
  jest.mocked(AccessibilityInfo.addEventListener).mockImplementation(listen(listeners.reader))
  jest.mocked(AppState.addEventListener).mockImplementation(listen(listeners.app))
  Object.assign(AppState, { currentState: 'active' })
  Dimensions.set({ window: { ...window, width: 400, height: 800, fontScale: 1 } })
})
afterEach(async () => {
  await cleanup()
  expect(listeners.reader.size + listeners.app.size).toBe(0)
  Dimensions.set({ window })
  jest.useRealTimers()
  resetToDefaults()
})

describe('time', () => {
  it('closes itself after 5000 ms', async () => {
    const onClose = jest.fn()
    await show()
    await add('Saved', { onClose })
    await wait(4900)
    expect(screen.queryByText('Saved')).toBeTruthy()
    await wait(100)
    expect(screen.queryByText('Saved')).toBeNull()
    expect(manager.toasts).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it.each<[string, Partial<ToasterProps>, number | undefined]>([
    ['the toast', { timeout: 1000, presets: { info: { timeout: 1000 } } }, 0],
    ['its preset', { timeout: 1000, presets: { info: { timeout: 0 } } }, undefined],
    ['the Toaster', { timeout: 0 }, undefined],
  ])('stays with a timeout of 0 on %s', async (_, props, timeout) => {
    await show(toaster(props))
    await add('Saved', { type: 'info', timeout })
    await wait(60_000)
    expect(manager.toasts).toHaveLength(1)
  })

  it('an option beats its preset, and a preset beats the Toaster', async () => {
    await show(toaster({ timeout: 3000, presets: { info: { timeout: 2000 }, plain: { timeout: undefined } } }))
    await run(() => {
      manager.add({ id: 'option', type: 'info', timeout: 1000 })
      manager.add({ id: 'preset', type: 'info', timeout: undefined })
      manager.add({ id: 'toaster', type: 'plain' })
    })
    const left = () => manager.toasts.map(({ id }) => id)
    await wait(1000)
    expect(left()).toEqual(['toaster', 'preset'])
    await wait(1000)
    expect(left()).toEqual(['toaster'])
    await wait(1000)
    expect(left()).toEqual([])
  })

  it('an updated toast starts its time again', async () => {
    await show()
    const id = await add('Saving')
    await wait(4000)
    await run(() => manager.update(id, { title: 'Saved' }))
    await wait(4000)
    expect(manager.toasts).toHaveLength(1)
    await wait(1000)
    expect(manager.toasts).toHaveLength(0)
  })

  it('unstable presets and renders do not start it again', async () => {
    const ui = () => toaster({ presets: { info: { haptic: 'select' } } })
    const { rerender } = await show(ui())
    await add('Saved', { type: 'info' })
    await wait(3000)
    await rerender(ui())
    await wait(2000)
    expect(manager.toasts).toHaveLength(0)
    expect(mockHaptic).toHaveBeenCalledTimes(1)
  })

  it('time stops while the stack is expanded', async () => {
    await show()
    await add('first')
    await add('second')
    await wait(3000)
    await press('second')
    await wait(20_000)
    expect(manager.toasts).toHaveLength(2)
    await press('second')
    await wait(1500)
    expect(manager.toasts).toHaveLength(2)
    await wait(500)
    expect(manager.toasts).toHaveLength(0)
  })

  it('stops while a finger is on a toast, also during a swipe', async () => {
    await show()
    await add('Saved')
    await wait(3000)
    await fireEvent(rootOf('Saved'), 'touchStart')
    await wait(9000)
    await swipeTo(-20)
    // React Native takes the touch back once the swipe starts
    await fireEvent(rootOf('Saved'), 'touchCancel')
    await wait(9000)
    expect(manager.toasts).toHaveLength(1)
    await letGo(-20)
    await wait(1500)
    expect(manager.toasts).toHaveLength(1)
    await wait(500)
    expect(manager.toasts).toHaveLength(0)
  })

  it('goes on for the others when a touched toast is closed', async () => {
    await show()
    await add('first')
    const id = await add('second')
    await fireEvent(rootOf('second'), 'touchStart')
    await run(() => manager.close(id))
    await wait(5000)
    expect(manager.toasts).toHaveLength(0)
  })

  it('goes on when a touched toast is pushed out of the drawn ones, and comes back', async () => {
    await show(toaster({ timeout: 0 }))
    await add('a', { timeout: 5000 })
    await fireEvent(rootOf('a'), 'touchStart')
    const ids: string[] = []
    // The platform may never tell of the touch's end, as its view is gone
    for (const title of ['b', 'c', 'd', 'e']) ids.push(await run(() => manager.add({ title })))
    expect(screen.queryByText('a')).toBeNull()
    await run(() => {
      for (const id of ids) manager.close(id)
    })
    expect(screen.getByText('a')).toBeTruthy()
    await wait(5000)
    expect(manager.toasts).toHaveLength(0)
  })

  it('stops while the app is in the background', async () => {
    await show()
    await add('Saved')
    await wait(3000)
    await setAppState('background')
    await wait(20_000)
    expect(manager.toasts).toHaveLength(1)
    await setAppState('active')
    await wait(2000)
    expect(manager.toasts).toHaveLength(0)
  })

  it.each(['in one go', 'before the Toaster mounts'])('a toast that was never shown waits for it: four added %s', async when => {
    const four = () => {
      for (const title of ['a', 'b', 'c', 'd']) manager.add({ title, type: 'info' })
    }
    const ui = toaster({ presets: { info: { haptic: 'tick' } } })
    if (when === 'in one go') {
      await show(ui)
      await run(four)
    } else {
      four()
      await show(ui)
    }
    const heard = () => announced.mock.calls.map(([text]) => text).sort()
    expect(heard()).toEqual(['b', 'c', 'd'])
    expect(mockHaptic).toHaveBeenCalledTimes(3)
    await wait(5000)
    expect(manager.toasts.map(({ title }) => title)).toEqual(['a'])
    expect(heard()).toEqual(['a', 'b', 'c', 'd'])
    expect(mockHaptic).toHaveBeenCalledTimes(4)
    await wait(4900)
    expect(manager.toasts).toHaveLength(1)
    await wait(100)
    expect(manager.toasts).toHaveLength(0)
  })

  it('a toast that add makes new while it is pushed back waits too', async () => {
    await show(toaster({ timeout: 0 }))
    await add('a', { id: 'a', timeout: 1000 })
    for (const title of ['b', 'c', 'd']) await run(() => manager.add({ id: title, title }))
    await run(() => manager.add({ id: 'a', title: 'new' }))
    await wait(9000)
    expect(manager.toasts).toHaveLength(4)
    await run(() => manager.close('d'))
    await wait(1000)
    expect(manager.toasts.map(({ id }) => id)).toEqual(['c', 'b'])
  })

  it('goes on for one that was shown and is pushed back', async () => {
    await show()
    for (const title of ['a', 'b', 'c', 'd', 'e', 'f']) await run(() => manager.add({ title, timeout: title === 'a' ? 1000 : 0 }))
    expect(screen.queryByText('a')).toBeNull()
    await wait(1000)
    expect(manager.toasts).toHaveLength(5)
  })

  it('no timer survives an unmount', async () => {
    const { unmount } = await show()
    await add('Saved')
    await unmount()
    jest.advanceTimersByTime(9000)
    expect(manager.toasts).toHaveLength(1)
  })
})

describe('the manager and its Toaster', () => {
  it('shows toasts added before it mounts', async () => {
    manager.add({ title: 'early' })
    await wait(9000)
    await show()
    expect(screen.getByText('early')).toBeTruthy()
    await wait(5000)
    expect(manager.toasts).toHaveLength(0)
  })

  it('gives the manager to its children, and only to them', async () => {
    const seen = jest.fn()
    await show(toaster({ children: <Child seen={seen} /> }))
    expect(seen).toHaveBeenCalledWith(manager)

    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    await expect(render(<Child seen={seen} />)).rejects.toThrow('Toaster')
    error.mockRestore()
  })

  it('draws a closed toast as last shown until it has left, also when its id is used again', async () => {
    await show(toaster({ timeout: 0 }, 'full'))
    const id = await add('old')
    await wait(2000)
    await run(() => manager.close(id))
    expect(manager.toasts).toHaveLength(0)
    expect(screen.getByText('old')).toBeTruthy()
    expect(isReachable('old')).toBe(false)

    await run(() => manager.add({ id, title: 'new' }))
    expect(screen.getByText('old')).toBeTruthy()
    expect(screen.getByText('new')).toBeTruthy()
    await wait(3000)
    expect(screen.queryByText('old')).toBeNull()
    expect(screen.getByText('new')).toBeTruthy()
  })

  it('follows a change of manager, placement and presets', async () => {
    const { rerender } = await show()
    await add('mine', { type: 'info' })
    const other = createToastManager()
    other.add({ title: 'other', type: 'info' })
    await rerender(toaster({ manager: other, placement: 'bottom', presets: { info: { tokens: { shape: 3 } } } }))
    expect(screen.queryByText('mine')).toBeNull()
    expect(styleOf('other')).toMatchObject({ bottom: 0, borderRadius: 3 })
    expect(manager.toasts).toHaveLength(1)
  })

  it('works in Strict Mode', async () => {
    const onClose = jest.fn()
    await show(<StrictMode>{toaster({ presets: { info: { haptic: 'reject' } } })}</StrictMode>)
    await add('Saved', { type: 'info', onClose })
    expect(mockHaptic).toHaveBeenCalledTimes(1)
    expect(announced).toHaveBeenCalledTimes(1)
    await wait(5000)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('ends what a hidden screen interrupted', async () => {
    const ui = (mode: 'visible' | 'hidden') => (
      <App motion='full'>
        <Activity mode={mode}>
          <Toaster manager={manager} timeout={0} />
        </Activity>
      </App>
    )
    const { rerender } = await show(ui('visible'))
    await add('stays')
    const id = await add('goes')
    await run(() => manager.close(id))
    await rerender(ui('hidden'))
    await wait(3000)
    await rerender(ui('visible'))
    await wait(3000)
    expect(screen.queryByText('goes')).toBeNull()
    expect(placeOf('stays').y).toBe(compact)
    // Not the fill's: in Jest, Reanimated shows a view's first style again after its screen was hidden
    expect(animated(contentOf('stays')).opacity).toBe(1)
  })

  it('keeps the heights while its screen is hidden', async () => {
    const ui = (mode: 'visible' | 'hidden') => (
      <App>
        <Activity mode={mode}>
          <Toaster manager={manager} timeout={0} />
        </Activity>
      </App>
    )
    const { rerender } = await show(ui('visible'))
    await add('first', {}, 50)
    await add('second', {}, 80)
    await rerender(ui('hidden'))
    await rerender(ui('visible'))
    await press('second')
    expect(placeOf('first').y).toBe(compact + 80 + defaultTheme.spacing.xs)
  })
})

describe('haptic', () => {
  const presets = { info: { haptic: 'select' }, done: { haptic: 'reject' } } as const

  it('a preset plays its haptic once per toast', async () => {
    const { rerender, unmount } = await show(toaster({ presets, timeout: 0 }))
    const id = await add('Saved', { type: 'info' })
    await run(() => manager.update(id, { title: 'Saved again', type: 'done' }))
    await rerender(toaster({ presets: { ...presets }, timeout: 0 }))
    await unmount()
    await show(toaster({ presets }))
    expect(mockHaptic.mock.calls).toEqual([['select']])
  })

  it('plays again when add replaces a toast', async () => {
    await show(toaster({ presets }))
    await add('Saved', { id: 'a', type: 'info' })
    await run(() => manager.add({ id: 'a', type: 'done' }))
    expect(mockHaptic.mock.calls).toEqual([['select'], ['reject']])
    expect(announced.mock.calls.map(([text]) => text)).toEqual(['Saved', 'Saved'])
  })

  it('does not play without one', async () => {
    await show(toaster({ presets }))
    await add('Saved', { type: 'other' })
    await run(() => manager.add({}))
    expect(mockHaptic).not.toHaveBeenCalled()
  })
})

describe('buttons', () => {
  it('the action runs and closes the toast', async () => {
    const calls: string[] = []
    await show()
    await add('Deleted', { action: { label: 'Undo', onPress: () => calls.push('action') }, onClose: () => calls.push('close') })
    const button = screen.getByRole('button', { name: 'Undo' })
    await act(async () => {
      // Two presses before React draws again
      button.props.onClick()
      button.props.onClick()
    })
    await draw()
    expect(calls).toEqual(['action', 'close'])
    expect(manager.toasts).toHaveLength(0)
  })

  it('an action that throws still closes the toast, and one that adds another keeps that', async () => {
    await show()
    await add('broken', {
      action: {
        label: 'Undo',
        onPress() {
          throw new Error('broken')
        },
      },
    })
    await expect(pressButton('Undo')).rejects.toThrow('broken')
    await draw()
    expect(manager.toasts).toHaveLength(0)

    const id = await add('again', {
      action: {
        label: 'Retry',
        onPress() {
          manager.close(id)
          manager.add({ id, title: 'new' })
        },
      },
    })
    await pressButton('Retry')
    expect(manager.toasts.map(({ title }) => title)).toEqual(['new'])
  })

  it('an action that adds its toast again keeps it, and one that updates it closes it', async () => {
    const onClose = jest.fn()
    const onPress = jest.fn<() => void>().mockImplementationOnce(() => void manager.add({ id: 'a', title: 'Trying again' }))
    onPress.mockImplementationOnce(() => manager.update('a', { title: 'Updated' }))
    await show()
    await add('Failed', { id: 'a', onClose, action: { label: 'Retry', onPress } })
    const button = screen.getByRole('button', { name: 'Retry' })
    await act(async () => {
      // The second is meant for the toast that was replaced
      button.props.onClick()
      button.props.onClick()
    })
    await draw()
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(manager.toasts.map(({ title }) => title)).toEqual(['Trying again'])
    expect(onClose).not.toHaveBeenCalled()

    await pressButton('Retry')
    expect(onPress).toHaveBeenCalledTimes(2)
    expect(manager.toasts).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('the close button is named by closeLabel, and closes the toast', async () => {
    const onClose = jest.fn()
    const { rerender } = await show(toaster({ closeLabel: 'Shut' }))
    await add('Saved', { onClose })
    expect(screen.getByRole('button', { name: 'Shut' })).toBeTruthy()
    await rerender(toaster())
    await pressButton('Close')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(manager.toasts).toHaveLength(0)
  })

  it('there is none when the toast does not allow dismissing, and no swipe', async () => {
    const { rerender } = await show(toaster({ allowDismissing: false }))
    await add('Saved', { type: 'info' })
    expect(closers()).toHaveLength(0)
    expect(pan().enabled).toBe(false)

    await rerender(toaster({ allowDismissing: false, presets: { info: { allowDismissing: true } } }))
    expect(closers()).toHaveLength(1)
    expect(pan().enabled).toBe(true)
  })

  it('both have 48 to touch, and take no height from a toast of one line', async () => {
    await show()
    await add('Deleted', { action: { label: 'Undo', onPress: () => undefined } })
    const { gap, padding } = animated(contentOf('Deleted'))
    let between = 0
    for (const button of screen.getAllByRole('button')) {
      const { minHeight, minWidth, marginVertical, marginEnd = 0 } = StyleSheet.flatten(button.props.style)
      const { top, bottom, left, right } = button.props.hitSlop
      expect(minHeight + top + bottom).toBeGreaterThanOrEqual(48)
      expect(minWidth + left + right).toBeGreaterThanOrEqual(48)
      expect(minHeight + marginVertical * 2).toBeLessThanOrEqual(20)
      // The same on both sides, so that it holds in RTL too
      expect(left).toBe(right)
      between += left
      // Android cuts what reaches out of the toast
      expect(right - marginEnd).toBeLessThanOrEqual(padding)
      expect(48).toBeLessThanOrEqual(20 + padding * 2)
    }
    expect(between).toBeLessThanOrEqual(gap)
  })

  it('the toast itself is no element that hides them from screen readers', async () => {
    await show()
    await add('Saved')
    for (let view = closers()[0]!.parent; view; view = view.parent) expect(view.props.accessible).not.toBe(true)
  })
})

describe('content', () => {
  it('gives strings and numbers their styles, and draws other nodes as they are', async () => {
    await show()
    await add('Saved', { description: ['Files: ', 3] })
    await run(() => manager.add({ title: <View testID='node' />, description: 0 }))
    expect(screen.getByText('Saved')).toHaveStyle({ fontSize: 14, lineHeight: 20, color: colors['on-surface'] })
    expect(screen.getByText('Files: 3')).toHaveStyle({ fontSize: 12, color: colors['on-surface-variant'] })
    expect(screen.getByTestId('node')).toBeTruthy()
    expect(screen.getByText('0')).toBeTruthy()
  })

  it.each([false, null, undefined, ''])('draws nothing for %j', async nothing => {
    await show(toaster({ allowDismissing: false }))
    await add('Saved', { description: nothing })
    expect(rootOf('Saved')).toHaveTextContent('Saved')
    expect(screen.getByText('Saved').parent!.children).toHaveLength(1)
  })

  it('takes tokens from the theme, then from its preset', async () => {
    const theme = { components: { toast: { shape: 1, padding: 2, titleColor: '#111111' } } }
    await show(
      <ThemeProvider defaultMotionStrength='none' themes={{ light: theme, dark: theme }}>
        <OverlayHost closeLabel='Close'>
          <Toaster manager={manager} presets={{ info: { tokens: { shape: 3, containerColor: '#222222', actionColor: '#333333', titleColor: undefined } } }} />
        </OverlayHost>
      </ThemeProvider>,
    )
    await add('Saved', { type: 'info', action: { label: 'Undo', onPress: () => undefined } })
    expect(styleOf('Saved')).toMatchObject({ borderRadius: 3 })
    expect(fillOf('Saved').backgroundColor).toBe('#222222')
    expect(animated(contentOf('Saved'))).toMatchObject({ padding: 2 })
    expect(screen.getByText('Saved')).toHaveStyle({ color: '#111111' })
    expect(screen.getByText('Undo')).toHaveStyle({ color: '#333333' })
  })

  it('cuts a long text, so that three toasts fit on the screen and the buttons stay', async () => {
    await show()
    await add('Title', { description: 'Text' })
    await layout(roomOf('Title'), 800)
    const { maxHeight } = animated(contentOf('Title'))
    expect(maxHeight * 3 + 8 * 2 + compact * 2).toBeLessThanOrEqual(800)
    const lines = [screen.getByText('Title').props.numberOfLines, screen.getByText('Text').props.numberOfLines]
    expect(lines[0]).toBeGreaterThan(1)
    expect(lines[0] * 20 + lines[1] * 16).toBeLessThanOrEqual(maxHeight - 32)

    await act(async () => Dimensions.set({ window: { ...window, width: 800, height: 300, fontScale: 3 } }))
    await layout(roomOf('Title'), 300)
    expect(screen.getByText('Title').props.numberOfLines).toBe(1)
    expect(screen.getByText('Text').props.numberOfLines).toBe(1)
  })
})

describe('behind a toast', () => {
  const solid = { containerColor: '#222222', containerBlur: 0, containerGrainOpacity: 0 }
  const look = (text: string) => ({
    color: fillOf(text).backgroundColor,
    blur: rootOf(text).queryAll(view => view.props.testID === 'blur')[0]?.props.jestAnimatedStyle.value.width,
    noise: rootOf(text)
      .queryAll(view => view.type === 'Image')
      .map(noise => StyleSheet.flatten(noise.props.style).opacity)[0],
  })
  const plain = { color: alpha(colors.background, defaultTheme.opacity.xl), blur: undefined, noise: undefined }
  const frosted = { color: alpha(colors.background, defaultTheme.opacity.s), blur: 16, noise: 0.15 }

  interface FrostedAppProps {
    blur?: typeof Blur
    toast?: (theme: Theme) => object
  }
  const frostedApp = ({ blur = Blur, toast }: FrostedAppProps = {}) => {
    const theme = { palette: colors, components: toast && { toast } }
    return (
      <ThemeProvider defaultEffectsQuality='high' defaultMotionStrength='none' themes={{ light: theme, dark: theme }}>
        <OverlayHost blur={blur} closeLabel='Close'>
          <Toaster manager={manager} presets={{ solid: { tokens: solid } }} timeout={0}>
            <Quality />
          </Toaster>
        </OverlayHost>
      </ThemeProvider>
    )
  }

  const original = { request: globalThis.requestIdleCallback, cancel: globalThis.cancelIdleCallback }
  beforeEach(() => {
    // The noise is drawn while the app is idle
    globalThis.requestIdleCallback = callback => setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 50 }), 0) as never
    globalThis.cancelIdleCallback = handle => clearTimeout(handle as never)
  })
  afterEach(async () => {
    await cleanup()
    globalThis.requestIdleCallback = original.request
    globalThis.cancelIdleCallback = original.cancel
  })

  it('is a nearly opaque colour where nothing blurs', async () => {
    await show(toaster({ timeout: 0 }))
    await add('a')

    expect(look('a')).toEqual(plain)
  })

  it('is a blur under a light colour and noise where that works', async () => {
    await show(frostedApp())
    await add('a')
    await wait(500)

    expect(look('a')).toEqual(frosted)
    // They are cut to its shape
    expect(styleOf('a')).toMatchObject({ overflow: 'hidden', borderRadius: defaultTheme.shape.medium })
  })

  it('takes its tokens from the theme, then from its preset', async () => {
    await show(frostedApp({ toast: theme => ({ containerBlur: theme.blur.l, containerGrainOpacity: 0.3 }) }))
    await add('a')
    await add('b', { type: 'solid' })
    await wait(500)

    expect(look('a')).toEqual({ ...frosted, blur: 24, noise: 0.3 })
    expect(look('b')).toEqual({ color: '#222222', blur: undefined, noise: undefined })
  })

  it('changes with an update and with the effects, and the content stays mounted', async () => {
    const onMount = jest.fn()
    await show(frostedApp())
    const id = await add('a', { description: <Mounts onMount={onMount} /> })
    await wait(500)
    await run(() => manager.update(id, { type: 'solid' }))
    expect(look('a')).toEqual({ color: '#222222', blur: undefined, noise: undefined })
    await run(() => manager.update(id, { type: 'other' }))
    expect(look('a')).toEqual(frosted)

    await run(() => quality.setEffectsQuality('low'))
    expect(look('a')).toEqual(plain)
    await run(() => quality.setEffectsQuality('high'))
    await wait(500)
    expect(look('a')).toEqual(frosted)
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it('does not blur for the one that waits out of sight', async () => {
    await show(frostedApp())
    for (const title of ['a', 'b', 'c', 'd']) await add(title)
    await wait(500)

    expect(['a', 'b', 'c', 'd'].map(title => look(title).blur)).toEqual([0, 16, 16, 16])
  })

  it('fades the content with it', async () => {
    await show(frostedApp())
    for (const title of ['a', 'b', 'c', 'd']) await add(title)
    await press('d')

    expect(['a', 'b'].map(title => animated(contentOf(title)).opacity)).toEqual([0, 1])
  })
})

describe('announcement', () => {
  it('a toast is announced', async () => {
    await show(toaster({ presets: { error: { priority: 'high' } } }))
    await add('Saved', { description: <Text>Your file</Text> })
    await add('Failed', { type: 'error' })
    await add('Fine', { type: 'error', priority: 'low' })
    expect(announced.mock.calls).toEqual([
      ['Saved Your file', { queue: true }],
      ['Failed', { queue: false }],
      ['Fine', { queue: true }],
    ])
  })

  it('again when its text changes, and not for anything else', async () => {
    const { rerender, unmount } = await show(toaster({ timeout: 0 }))
    const id = await add('Saving')
    await run(() => manager.update(id, { timeout: 0 }))
    await rerender(toaster({ timeout: 0, placement: 'bottom' }))
    expect(announced).toHaveBeenCalledTimes(1)
    await run(() => manager.update(id, { title: 'Saved' }))
    expect(announced.mock.calls[1]![0]).toBe('Saved')
    await unmount()
    await show(toaster({ timeout: 0 }))
    expect(announced).toHaveBeenCalledTimes(2)
  })

  it('has nothing to say without a text', async () => {
    await show()
    await run(() => manager.add({ title: <View />, description: '' }))
    expect(announced).not.toHaveBeenCalled()
  })
})

describe('stack', () => {
  const three = async () => {
    await add('a', {}, 70)
    await add('b', {}, 60)
    await add('c', {}, 50)
  }

  it('collapsed, the newest covers the others, which are as tall and show no content', async () => {
    await show(toaster({ timeout: 0 }))
    await three()
    expect(placeOf('c')).toEqual({ y: compact, scale: 1, height: 50, opacity: 1 })
    expect(placeOf('b')).toEqual({ y: compact + 13, scale: 0.9, height: 50, opacity: 1 })
    expect(placeOf('a')).toEqual({ y: compact + 26, scale: 0.8, height: 50, opacity: 1 })
    expect(animated(contentOf('c')).opacity).toBe(1)
    expect(animated(contentOf('b')).opacity).toBe(0)
    expect(['a', 'b', 'c'].map(isReachable)).toEqual([false, false, true])
  })

  it('a press spreads it, and another closes it', async () => {
    await show(toaster({ timeout: 0 }))
    await three()
    await press('c')
    expect(placeOf('b')).toEqual({ y: compact + 58, scale: 1, height: 60, opacity: 1 })
    expect(placeOf('a')).toEqual({ y: compact + 126, scale: 1, height: 70, opacity: 1 })
    expect(['a', 'b', 'c'].map(isReachable)).toEqual([true, true, true])
    await press('a')
    expect(placeOf('a').scale).toBe(0.8)
  })

  it('hangs from the bottom', async () => {
    await show(toaster({ timeout: 0, placement: 'bottom' }))
    await three()
    await press('c')
    expect(placeOf('c').y).toBe(-compact)
    expect(placeOf('b').y).toBe(-compact - 58)
  })

  it('is not spread by a single toast, nor by the buttons, and closes with fewer than two', async () => {
    await show(toaster({ timeout: 0 }))
    await add('a')
    await press('a')
    const id = await add('b')
    expect(placeOf('a').scale).toBe(0.9)
    await press('b')
    expect(placeOf('a').scale).toBe(1)
    await run(() => manager.close(id))
    await add('c')
    expect(placeOf('a').scale).toBe(0.9)
    await add('d')
    await pressButton('Close')
    expect(placeOf('c').scale).toBe(1)
    expect(placeOf('a').scale).toBe(0.9)
  })

  it('moves as a toast grows', async () => {
    await show(toaster({ timeout: 0 }))
    await three()
    await layout(contentOf('b'), 90)
    await press('c')
    expect(placeOf('a').y).toBe(compact + 50 + 8 + 90 + 8)
  })

  it('does not show or make room for a toast before it is measured', async () => {
    await show(toaster({ timeout: 0 }))
    await add('a')
    await run(() => manager.add({ title: 'b' }))
    expect(placeOf('b').opacity).toBe(0)
    expect(placeOf('a')).toEqual({ y: compact, scale: 1, height: 50, opacity: 1 })
    // Android lays it out once before it has a width
    await layout(contentOf('b'), 400, 32)
    expect(placeOf('b').opacity).toBe(0)
    await layout(contentOf('b'), 50)
    expect(placeOf('b').opacity).toBe(1)
    expect(placeOf('a').scale).toBe(0.9)
  })

  it('shows at most three, and the next once there is room', async () => {
    await show(toaster({ timeout: 0 }))
    await three()
    const id = await add('d')
    expect(placeOf('a').opacity).toBe(0)
    await press('d')
    expect(isReachable('a')).toBe(false)
    await run(() => manager.close(id))
    expect(placeOf('a').opacity).toBe(1)
    expect(isReachable('a')).toBe(true)
  })

  it('stays spread while a screen reader runs', async () => {
    jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockReturnValue(Promise.resolve(true))
    await show()
    await three()
    expect(['a', 'b', 'c'].map(isReachable)).toEqual([true, true, true])
    await press('c')
    await run(() => {
      for (const listener of listeners.reader) listener(false as never)
    })
    expect(isReachable('a')).toBe(false)
  })

  it('its time goes on while a screen reader keeps it spread', async () => {
    jest.mocked(AccessibilityInfo.isScreenReaderEnabled).mockReturnValue(Promise.resolve(true))
    await show()
    await three()
    await wait(5000)
    expect(manager.toasts).toHaveLength(0)
  })

  it('a toast enters through its edge, and leaves through it', async () => {
    await show(toaster({ timeout: 0 }, 'full'))
    const id = await add('a')
    expect(placeOf('a').opacity).toBe(1)
    expect(placeOf('a').y).toBeLessThan(-40)
    await wait(2000)
    expect(placeOf('a').y).toBe(compact)
    await run(() => manager.close(id))
    await wait(100)
    expect(placeOf('a').y).toBeLessThan(compact)
    await wait(2000)
    expect(screen.queryByText('a')).toBeNull()
  })
})

describe('swipe', () => {
  it('through its edge closes it', async () => {
    const onClose = jest.fn()
    await show()
    await add('Saved', { onClose })
    await swipe(-41)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(manager.toasts).toHaveLength(0)
  })

  it('goes down at the bottom, where a flick is enough', async () => {
    await show(toaster({ placement: 'bottom' }))
    await add('Saved')
    await swipe(-90)
    expect(manager.toasts).toHaveLength(1)
    await swipe(15, { velocityY: 600 })
    expect(manager.toasts).toHaveLength(0)
  })

  it('follows the finger, resists the other way, and settles back', async () => {
    await show()
    await add('Saved')
    await swipeTo(-30)
    expect(placeOf('Saved').y).toBe(compact - 30)
    await letGo(-30)
    expect(placeOf('Saved').y).toBe(compact)
    await swipeTo(100)
    expect(placeOf('Saved').y).toBe(compact + 10)
    await letGo(100)
    expect(placeOf('Saved').y).toBe(compact)
  })

  it('settles back when it is cancelled, however far it was', async () => {
    await show()
    await add('Saved')
    await swipe(-200, { velocityY: -900, canceled: true })
    expect(manager.toasts).toHaveLength(1)
    expect(placeOf('Saved').y).toBe(compact)
  })

  it('one let go just as add makes the toast new leaves that at its place', async () => {
    await show()
    const id = await add('Saved')
    await swipeTo(-50)
    const held = pan()
    await run(() => {
      manager.add({ id, title: 'new' })
      held.onDeactivate({ translationY: -50, velocityY: 0, canceled: false } as never)
    })
    expect(manager.toasts).toHaveLength(1)
    expect(placeOf('new').y).toBe(compact)
  })

  it('one let go just as it was closed leaves from where it is', async () => {
    await show(toaster({}, 'full'))
    const id = await add('Saved')
    await wait(1000)
    const held = pan()
    await run(() => {
      held.onActivate({ translationY: 0 } as never)
      held.onUpdate({ translationY: -50 } as never)
    })
    const y = placeOf('Saved').y
    await run(() => {
      // Not drawn leaving yet
      manager.close(id)
      held.onDeactivate({ translationY: -50, velocityY: 0, canceled: false } as never)
    })
    expect(manager.toasts).toHaveLength(0)
    let last = y
    while (screen.queryByText('Saved')) {
      last = placeOf('Saved').y
      await wait(5)
    }
    // All of its way out, on top of what the finger moved it
    expect(last).toBeLessThan(y - 50)
  })

  it('a toast closed under the finger leaves from where it is', async () => {
    await show(toaster({ timeout: 0 }, 'full'))
    const id = await add('Saved')
    await wait(2000)
    await swipeTo(-30)
    await run(() => manager.close(id))
    const y = placeOf('Saved').y
    expect(y).toBeLessThanOrEqual(compact - 29)
    const held = pan()
    await run(() => held.onUpdate({ translationY: 0 } as never))
    await letGo(0, {}, held)
    expect(placeOf('Saved').y).toBeLessThanOrEqual(y)
    await wait(2000)
    expect(screen.queryByText('Saved')).toBeNull()
  })
})

describe('position', () => {
  const insets = { top: 40, bottom: 30, left: 10, right: 0 }
  const inset = (props?: Partial<ToasterProps>) => <SafeAreaInsetsContext value={insets}>{toaster(props)}</SafeAreaInsetsContext>

  it('keeps the compact margin from the safe areas on a phone', async () => {
    await show(inset())
    await add('Saved')
    expect(styleOf('Saved')).toMatchObject({ top: 0, width: '100%' })
    expect(placeOf('Saved').y).toBe(40 + compact)
    expect(animated(roomOf('Saved'))).toMatchObject({ start: 10 + compact, end: 10 + compact, alignItems: 'center' })
  })

  it('has the width of a pane and the wide margin from medium', async () => {
    Dimensions.set({ window: { ...window, width: 800, height: 1000, fontScale: 1 } })
    await show(inset({ placement: 'bottom' }))
    await add('Saved')
    expect(styleOf('Saved')).toMatchObject({ bottom: 0, width: defaultTheme.layout.paneMin })
    expect(placeOf('Saved').y).toBe(-30 - wide)
  })

  it('stays above the keyboard, whose height has the safe area in it', async () => {
    await show(inset({ placement: 'bottom' }))
    await add('Saved')
    await keyboard(300)
    expect(placeOf('Saved').y).toBe(-300 - compact)
    await keyboard(0)
    expect(placeOf('Saved').y).toBe(-30 - compact)
  })

  it('a spread stack of long toasts fits above the keyboard too', async () => {
    await show(inset({ placement: 'bottom', timeout: 0 }))
    await add('Saved')
    await layout(roomOf('Saved'), 800)
    await keyboard(300)
    const height = () => animated(contentOf('Saved')).maxHeight
    expect(height() * 3 + 8 * 2 + 300 + 40 + compact * 2).toBeLessThanOrEqual(800)
    // Less than the safe area below, which it has in it
    await keyboard(20)
    expect(height() * 3 + 8 * 2 + 30 + 40 + compact * 2).toBe(800)
  })

  it('leaves each text a line where there is hardly any room', async () => {
    await show(inset({ placement: 'bottom' }))
    await add('Title', { description: 'Text' })
    await layout(roomOf('Title'), 360)
    await keyboard(250)
    expect(animated(contentOf('Title')).maxHeight).toBe(16 * 2 + 20 + 4 + 16)
  })

  it('lets touches beside a toast through, and hides nothing', async () => {
    await show(
      <App>
        <Dialog defaultOpen label='Dialog' />
        <Toaster manager={manager} />
      </App>,
    )
    await add('Saved')
    for (let view = rootOf('Saved').parent; view; view = view.parent) expect(['box-none', undefined]).toContain(view.props.pointerEvents)
    expect(roomOf('Saved').props.pointerEvents).toBe('box-none')
    expect(isReachable('Saved')).toBe(true)
  })
})
