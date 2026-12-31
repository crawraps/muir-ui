import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals'
import { act, configure, render, resetToDefaults, screen } from '@testing-library/react-native'
import { type ReactNode, useEffect } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type ThemeContextValue, ThemeProvider, useTheme } from '../../../index'
import { ModalSlotHosts, OverlayHost, OverlayPortal, Scrim, useModalHost } from '..'

interface ModalProps {
  progress: SharedValue<number>
  blur?: number
}

function Modal({ progress, blur = 16 }: ModalProps) {
  return (
    <OverlayPortal layer='modal' open>
      <Scrim blur={blur} color='#000000' progress={progress} visible />
    </OverlayPortal>
  )
}

/** A part of the screen with modals of its own. */
function Room({ progress }: ModalProps) {
  const host = useModalHost()
  return (
    <>
      <OverlayPortal host={host} layer='modal' open>
        <Scrim blur={16} color='#000000' progress={progress} visible />
      </OverlayPortal>
      <View testID='room'>
        <ModalSlotHosts {...host} />
      </View>
    </>
  )
}

const onMount = jest.fn()
let theme: ThemeContextValue

function Page() {
  theme = useTheme()
  useEffect(() => {
    onMount()
  }, [])
  return <View testID='page' />
}

const app = (modals?: ReactNode) => (
  <ThemeProvider defaultEffectsQuality='high'>
    <OverlayHost closeLabel='Close'>
      <Page />
      {modals}
    </OverlayHost>
  </ThemeProvider>
)

/** The filters of the app and of the slots for modals, bottom to top. */
const filters = () => screen.container.queryAll(node => node.props.jestAnimatedStyle?.value?.filter !== undefined).map(node => node.props.jestAnimatedStyle.value.filter)

/** Runs the frames that Reanimated needs to draw a change. */
const settle = () =>
  act(async () => {
    jest.advanceTimersByTime(100)
  })
async function move(progress: SharedValue<number>, to: number) {
  await act(() => progress.set(to))
  await settle()
}

let restore: (() => void)[] = []

beforeEach(() => {
  jest.useFakeTimers()
  configure({ defaultIncludeHiddenElements: true })
  onMount.mockClear()
  const platform = jest.replaceProperty(Platform, 'OS', 'android')
  const release = jest.spyOn(Platform, 'Version', 'get').mockReturnValue(31)
  restore = [() => platform.restore(), () => release.mockRestore()]
})

afterEach(() => {
  for (const undo of restore) undo()
  jest.useRealTimers()
  resetToDefaults()
})

describe('blur behind modals', () => {
  it('follows the progress of a modal', async () => {
    const progress = makeMutable(0)
    const { rerender } = await render(app())
    expect(filters()[0]).toEqual([])

    await rerender(app(<Modal progress={progress} />))
    expect(filters()[0]).toEqual([])
    await move(progress, 0.5)
    expect(filters()[0]).toEqual([{ blur: 8 }])
    await move(progress, 1)
    expect(filters()[0]).toEqual([{ blur: 16 }])
    await move(progress, 0)
    expect(filters()[0]).toEqual([])
  })

  it('reaches an older modal too, and not the newest', async () => {
    const second = makeMutable(0)
    await render(
      app(
        <>
          <Modal progress={makeMutable(1)} />
          <Modal progress={second} />
        </>,
      ),
    )
    await settle()
    expect(filters().slice(0, 3)).toEqual([[{ blur: 16 }], [], []])

    await move(second, 0.5)
    expect(filters().slice(0, 3)).toEqual([[{ blur: 16 }], [{ blur: 8 }], []])
    await move(second, 1)
    expect(filters().slice(0, 3)).toEqual([[{ blur: 16 }], [{ blur: 16 }], []])
  })

  it('goes when a modal unmounts halfway', async () => {
    const { rerender } = await render(app(<Modal progress={makeMutable(0.5)} />))
    await settle()
    expect(filters()[0]).toEqual([{ blur: 8 }])

    await rerender(app())
    await settle()
    expect(filters()[0]).toEqual([])
  })

  it('goes with low effects and comes back, and what it is on stays mounted', async () => {
    await render(app(<Modal progress={makeMutable(1)} />))
    await settle()
    expect(filters()[0]).toEqual([{ blur: 16 }])

    await act(() => theme.setEffectsQuality('low'))
    await settle()
    expect(filters()[0]).toEqual([])
    await act(() => theme.setEffectsQuality('high'))
    await settle()
    expect(filters()[0]).toEqual([{ blur: 16 }])
    expect(onMount).toHaveBeenCalledTimes(1)
  })

  it.each([0, -4])('is none with a strength of %d', async blur => {
    await render(app(<Modal blur={blur} progress={makeMutable(1)} />))
    await settle()

    expect(filters()[0]).toEqual([])
  })

  it("has the theme's background behind the app, but only while the app is blurred", async () => {
    const progress = makeMutable(0)
    await render(app(<Modal progress={progress} />))
    // Around the app's layer: its blur fades out towards the edges
    const background = () => {
      const { jestAnimatedStyle, style } = screen.getByTestId('page').parent!.parent!.props
      return jestAnimatedStyle?.value.backgroundColor ?? StyleSheet.flatten(style).backgroundColor
    }
    expect(background()).toBe('transparent')

    await move(progress, 0.5)
    expect(background()).toBe(theme.theme.palette.background)
    await move(progress, 0)
    expect(background()).toBe('transparent')
  })

  it('stays in the host that draws the modal', async () => {
    await render(app(<Room progress={makeMutable(1)} />))
    await settle()

    expect(filters()[0]).toEqual([])
  })
})
