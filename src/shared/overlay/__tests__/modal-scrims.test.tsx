import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, cleanup, configure, fireEvent, render, resetToDefaults, screen } from '@testing-library/react-native'
import { type ReactElement, type ReactNode, useEffect } from 'react'
import { Dimensions, Platform, StyleSheet, View } from 'react-native'
import {
  BottomSheet,
  BottomSheetHost,
  type BottomSheetProps,
  type DeepPartial,
  Dialog,
  type DialogProps,
  DynamicModal,
  type DynamicModalProps,
  type EffectsQuality,
  OverlayHost,
  type Theme,
  type ThemeContextValue,
  ThemeProvider,
  useTheme,
} from '../../../index'

const onMount = jest.fn()
let context: ThemeContextValue

function Content() {
  context = useTheme()
  useEffect(() => {
    onMount()
  }, [])
  return <View testID='content' />
}

const AnyDialog = (props: DialogProps) => (
  <Dialog defaultOpen testID='modal' {...props}>
    <Content />
  </Dialog>
)
const AnySheet = (props: BottomSheetProps) => (
  <BottomSheet defaultOpen testID='modal' {...props}>
    <Content />
  </BottomSheet>
)
const AnyModal = (props: DynamicModalProps) => (
  <DynamicModal defaultOpen testID='modal' {...props}>
    <Content />
  </DynamicModal>
)

interface Conditions {
  os?: 'android' | 'ios'
  quality?: EffectsQuality
  themes?: Record<string, DeepPartial<Theme>>
}

let restore: (() => void)[] = []

/** Runs what waits for the UI thread or for idle time, and the frames after it. */
async function draw() {
  for (let frame = 0; frame < 12; frame++) {
    await act(async () => {
      jest.advanceTimersByTime(1)
      ;(globalThis as unknown as { __mapperRun?(): void }).__mapperRun?.()
    })
  }
}

async function layout(testID: string, height: number) {
  await fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height } } })
  await draw()
}

/** Shows an open modal on Android 12, unless told otherwise. */
async function show(modal: ReactElement, { os = 'android', quality = 'high', themes = { light: small } }: Conditions = {}) {
  const platform = jest.replaceProperty(Platform, 'OS', os)
  const release = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(31)
  restore.push(
    () => platform.restore(),
    () => release.mockRestore(),
  )
  const app = (children: ReactNode) => (
    <ThemeProvider defaultEffectsQuality={quality} defaultMotionStrength='none' themes={themes}>
      <OverlayHost closeLabel='Close'>{children}</OverlayHost>
    </ThemeProvider>
  )
  await render(app(modal))
  await draw()
  // A sheet opens once it is laid out
  await layout(screen.queryByTestId('host') ? 'host' : 'modal', 800)
  await layout('content', 200)
}

/** Quick to draw. */
const small = { grain: { tileSize: 4 } }

/** Nothing but a scrim's tint is animated by its opacity alone. */
const tint = () => screen.container.queryAll(node => Object.keys(node.props.jestAnimatedStyle?.value ?? {}).join() === 'opacity')[0]!
const colour = () => StyleSheet.flatten(tint().props.style).backgroundColor
/** The blurs of the app, then of what else modals are drawn over. */
const blurs = () =>
  screen.container.queryAll(node => node.props.jestAnimatedStyle?.value?.filter !== undefined).map(node => node.props.jestAnimatedStyle.value.filter[0]?.blur ?? 0)
const noise = () => screen.container.queryAll(node => node.type === 'Image').map(node => StyleSheet.flatten(node.props.style).opacity)

const window = Dimensions.get('window')
const resize = (width: number) =>
  act(async () => {
    const size = { width, height: 800, scale: 1, fontScale: 1 }
    ;(Dimensions as unknown as { set(sizes: object): void }).set({ window: size, screen: size })
  })

const { requestIdleCallback, cancelIdleCallback } = globalThis

beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
  onMount.mockClear()
  globalThis.requestIdleCallback = callback => setTimeout(() => callback({ didTimeout: false, timeRemaining: () => 50 }), 0) as unknown as number
  globalThis.cancelIdleCallback = handle => clearTimeout(handle as number)
})

afterEach(async () => {
  await cleanup()
  for (const undo of restore) undo()
  restore = []
  Object.assign(globalThis, { requestIdleCallback, cancelIdleCallback })
  jest.useRealTimers()
  resetToDefaults()
  await resize(window.width)
})

describe('scrims of modals', () => {
  it.each<[string, ReactElement, string, number]>([
    ['dialog', <AnyDialog key='dialog' />, 'rgba(0, 0, 0, 0.14)', 0.1],
    ['sheet', <AnySheet key='sheet' />, 'rgba(0, 0, 0, 0.12)', 0.07],
  ])('a %s blurs what is behind it, under a light tint and noise', async (_, modal, color, grain) => {
    await show(modal)

    expect(colour()).toBe(color)
    expect(blurs()[0]).toBe(16)
    expect(noise()).toEqual([grain])
  })

  it.each<[string, ReactElement, Conditions]>([
    ['dialog on iOS', <AnyDialog key='dialog' />, { os: 'ios' }],
    ['sheet on iOS', <AnySheet key='sheet' />, { os: 'ios' }],
    ['dialog with low effects', <AnyDialog key='dialog' />, { quality: 'low' }],
    ['sheet with low effects', <AnySheet key='sheet' />, { quality: 'low' }],
  ])('a %s has a darker tint instead', async (_, modal, conditions) => {
    await show(modal, conditions)

    expect(colour()).toBe('rgba(0, 0, 0, 0.36)')
    expect(blurs().every(blur => blur === 0)).toBe(true)
    expect(noise()).toEqual([])
  })

  it.each<[string, (tokens?: object) => ReactElement]>([
    ['dialog', tokens => <AnyDialog tokens={tokens} />],
    ['bottomSheet', tokens => <AnySheet tokens={tokens} />],
  ])('the theme restyles that of every %s, and `tokens` that of one', async (name, modal) => {
    const themes = { light: { ...small, components: { [name]: (theme: Theme) => ({ scrimBlur: theme.blur.l, scrimColor: '#ff0000' }) } } }
    await show(modal(), { themes })
    expect(blurs()[0]).toBe(24)
    expect(colour()).toMatch(/^rgba\(255, 0, 0, /)

    await cleanup()
    await show(modal({ scrimBlur: 3 }), { themes })
    expect(blurs()[0]).toBe(3)
  })

  it.each<EffectsQuality>(['high', 'low'])('an opacity of its own counts with %s effects', async quality => {
    await show(<AnyDialog tokens={{ scrimOpacity: 0.5 }} />, { quality })

    expect(colour()).toBe('rgba(0, 0, 0, 0.5)')
  })

  it('the blur and the noise are turned off apart', async () => {
    await show(<AnyDialog tokens={{ scrimBlur: 0 }} />)
    expect([blurs()[0], noise()]).toEqual([0, [0.1]])

    await cleanup()
    await show(<AnyDialog tokens={{ scrimGrainOpacity: 0 }} />)
    expect([blurs()[0], noise()]).toEqual([16, []])
  })

  it('a sheet without a scrim leaves what is behind it as it is, and still closes with a press there', async () => {
    const onOpenChange = jest.fn()
    await show(<AnySheet onOpenChange={onOpenChange} scrim={false} />)
    expect(colour()).toBe('transparent')
    expect(blurs()[0]).toBe(0)
    expect(noise()).toEqual([])

    await fireEvent.press(screen.getAllByRole('button', { name: 'Close' })[0]!)
    expect(onOpenChange.mock.calls).toEqual([[false, 'scrim']])
  })

  it('a sheet in a host blurs the content of the host, and not the app', async () => {
    await show(
      <BottomSheetHost testID='host'>
        <AnySheet />
      </BottomSheetHost>,
    )

    const [app, content, ...slots] = blurs()
    expect([app, content]).toEqual([0, 16])
    expect(slots.every(blur => blur === 0)).toBe(true)
  })

  it.each([
    ['sheetTokens', 'a compact', 400, 5],
    ['tokens', 'a wide', 900, 7],
  ])('a DynamicModal takes `%s` on %s window', async (_, __, width, blur) => {
    await resize(width)
    await show(<AnyModal sheetTokens={{ scrimBlur: 5 }} tokens={{ scrimBlur: 7 }} />)

    expect(blurs()[0]).toBe(blur)
  })

  it('follows a changed scheme while it is open, and its content stays mounted', async () => {
    await show(<AnyDialog />, { themes: { light: small, dark: { ...small, palette: { scrim: '#ffffff' }, blur: { m: 9 } } } })
    expect([colour(), blurs()[0]]).toEqual(['rgba(0, 0, 0, 0.14)', 16])

    await act(() => context.setScheme('dark'))
    await draw()
    expect([colour(), blurs()[0]]).toEqual(['rgba(255, 255, 255, 0.14)', 9])
    expect(onMount).toHaveBeenCalledTimes(1)
  })
})
