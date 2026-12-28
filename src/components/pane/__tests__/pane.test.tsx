import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react-native'
import { createRef } from 'react'
import { Text, View, type ViewInstance } from 'react-native'
import { defaultTheme, Group, Pane, ThemeProvider, useCorners, useGroupShare } from '../../../index'
import { usePaneBleed } from '../index'

function Bleed() {
  return <Text>{`bleed ${usePaneBleed()}`}</Text>
}

function Inside() {
  return <View style={[useCorners(99), useGroupShare()]} testID='inside' />
}

const round = (radius: number) => ({ borderTopStartRadius: radius, borderTopEndRadius: radius, borderBottomStartRadius: radius, borderBottomEndRadius: radius })

describe('Pane', () => {
  it('a list pane bleeds by its padding, a surface or nothing by 0', async () => {
    const { rerender } = await render(<Bleed />, { wrapper: ThemeProvider })
    expect(screen.getByText('bleed 0')).toBeTruthy()

    await rerender(
      <Pane variant='list'>
        <Bleed />
      </Pane>,
    )
    expect(screen.getByText('bleed 24')).toBeTruthy()

    await rerender(
      <Pane tokens={{ padding: 10 }} variant='list'>
        <Bleed />
      </Pane>,
    )
    expect(screen.getByText('bleed 10')).toBeTruthy()

    await rerender(
      <Pane variant='list'>
        <Pane>
          <Bleed />
        </Pane>
      </Pane>,
    )
    expect(screen.getByText('bleed 0')).toBeTruthy()
  })

  it('a surface has a background and round corners, a list pane only padding', async () => {
    const surface = { backgroundColor: defaultTheme.palette['surface-container'], ...round(16) }
    const { rerender } = await render(<Pane testID='pane' />, { wrapper: ThemeProvider })
    expect(screen.getByTestId('pane')).toHaveStyle({ ...surface, padding: 24 })

    await rerender(<Pane testID='pane' variant='list' />)
    expect(screen.getByTestId('pane')).toHaveStyle({ padding: 24 })
    expect(screen.getByTestId('pane')).not.toHaveStyle({ backgroundColor: surface.backgroundColor })
    expect(screen.getByTestId('pane')).not.toHaveStyle({ borderTopStartRadius: 16 })
  })

  it.each([false, true])('passes tokens, style, testID and ref to its root, with scroll %s', async scroll => {
    const ref = createRef<ViewInstance>()
    await render(
      <Pane ref={ref} scroll={scroll} style={{ margin: 5 }} testID='pane' tokens={{ containerColor: '#123456', shape: 3 }}>
        <Text>content</Text>
      </Pane>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('pane')).toHaveStyle({ backgroundColor: '#123456', ...round(3), margin: 5 })
    expect(screen.getByText('content')).toBeTruthy()
    expect(ref.current).toBeTruthy()
  })

  it('a scrolling pane grows only when its share or style says so', async () => {
    const { rerender } = await render(<Pane scroll testID='pane' />, { wrapper: ThemeProvider })
    expect(screen.getByTestId('pane')).toHaveStyle({ flexGrow: 0 })

    await rerender(<Pane scroll style={{ flex: 2 }} testID='pane' />)
    expect(screen.getByTestId('pane')).toHaveStyle({ flex: 2, flexGrow: 2 })

    await rerender(<Pane scroll style={{ flexGrow: 3 }} testID='pane' />)
    expect(screen.getByTestId('pane')).toHaveStyle({ flexGrow: 3 })

    await rerender(
      <Group>
        <Pane scroll testID='pane' />
      </Group>,
    )
    expect(screen.getByTestId('pane')).toHaveStyle({ flex: 1, flexGrow: 1 })

    await rerender(
      <Group orientation='vertical'>
        <Pane scroll testID='pane' />
      </Group>,
    )
    expect(screen.getByTestId('pane')).toHaveStyle({ flexGrow: 1 })
  })

  it('pads the scrolled content, not the scroll view around it', async () => {
    await render(
      <Pane scroll testID='pane'>
        <Text>content</Text>
      </Pane>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('pane')).not.toHaveStyle({ padding: 24 })
    expect(screen.getByTestId('pane').props.contentContainerStyle).toEqual({ padding: 24 })
  })

  it.each([false, true])('takes its corners and share from a group and hides them from its content, with scroll %s', async scroll => {
    await render(
      <Group>
        <Pane scroll={scroll} testID='pane'>
          <Inside />
        </Pane>
        <Pane scroll={scroll} style={{ flex: 2 }} testID='wide' />
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('pane')).toHaveStyle({ flex: 1, borderTopStartRadius: 12, borderTopEndRadius: 4 })
    expect(screen.getByTestId('wide')).toHaveStyle({ flex: 2 })
    expect(screen.getByTestId('inside')).toHaveStyle(round(99))
    expect(screen.getByTestId('inside')).not.toHaveStyle({ flex: 1 })
  })
})
