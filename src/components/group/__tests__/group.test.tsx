import { describe, expect, it } from '@jest/globals'
import { render, screen } from '@testing-library/react-native'
import { createRef, Fragment, useState } from 'react'
import { View, type ViewInstance } from 'react-native'
import { type Corners, Group, ThemeProvider, useCorners, useGroupShare } from '../../../index'
import { CornersReset } from '../../../shared/corners'

function Tile({ id }: { id: string }) {
  return <View style={[useCorners(99), useGroupShare()]} testID={id} />
}

let mounts = 0

function Counted() {
  useState(() => mounts++)
  return null
}

function shareOf(id: string) {
  return screen.getByTestId(id).props.style[1]
}

function corners(topStart: number, topEnd: number, bottomStart: number, bottomEnd: number): Corners {
  return { borderTopStartRadius: topStart, borderTopEndRadius: topEnd, borderBottomStartRadius: bottomStart, borderBottomEndRadius: bottomEnd }
}

describe('Group', () => {
  it('skips null and false children', async () => {
    await render(
      <Group>
        <Tile id='a' />
        {null}
        <Tile id='b' />
        {false}
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('a')).toHaveStyle(corners(12, 4, 12, 4))
    expect(screen.getByTestId('b')).toHaveStyle(corners(4, 12, 4, 12))
  })

  it('looks into fragments', async () => {
    await render(
      <Group orientation='vertical'>
        <Fragment key='pair'>
          <Tile id='a' />
          <Tile id='b' />
        </Fragment>
        <Tile id='c' />
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('a')).toHaveStyle(corners(12, 12, 4, 4))
    expect(screen.getByTestId('b')).toHaveStyle(corners(4, 4, 4, 4))
    expect(screen.getByTestId('c')).toHaveStyle(corners(4, 4, 12, 12))
  })

  it('keeps the state of its children when a sibling appears', async () => {
    const content = (shown: boolean) => (
      <Group>
        {shown && <Tile id='a' />}
        <Fragment key='counted'>
          <Counted />
        </Fragment>
      </Group>
    )
    const { rerender } = await render(content(false), { wrapper: ThemeProvider })
    await rerender(content(true))

    expect(screen.getByTestId('a')).toBeTruthy()
    expect(mounts).toBe(1)
  })

  it('a child outside a group keeps its shape', async () => {
    await render(<Tile id='a' />, { wrapper: ThemeProvider })

    expect(screen.getByTestId('a')).toHaveStyle(corners(99, 99, 99, 99))
    expect(shareOf('a')).toBeUndefined()
  })

  it('a reset hides the group from what is inside its child', async () => {
    await render(
      <Group>
        <Tile id='a' />
        <CornersReset>
          <Tile id='b' />
        </CornersReset>
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(shareOf('a')).toEqual({ flex: 1 })
    expect(screen.getByTestId('b')).toHaveStyle(corners(99, 99, 99, 99))
    expect(shareOf('b')).toBeUndefined()
  })

  it('gives each child an even share unless it is uneven', async () => {
    const { rerender } = await render(
      <Group>
        <Tile id='a' />
      </Group>,
      { wrapper: ThemeProvider },
    )
    expect(shareOf('a')).toEqual({ flex: 1 })

    await rerender(
      <Group orientation='vertical'>
        <Tile id='a' />
      </Group>,
    )
    expect(shareOf('a')).toEqual({ flexGrow: 1 })

    await rerender(
      <Group uneven>
        <Tile id='a' />
      </Group>,
    )
    expect(shareOf('a')).toBeUndefined()

    await rerender(
      <Group orientation='vertical' uneven>
        <Tile id='a' />
      </Group>,
    )
    expect(shareOf('a')).toBeUndefined()
  })

  it('takes its own share inside another group, and gives its children its own corners and share', async () => {
    await render(
      <Group>
        <Group orientation='vertical' testID='inner'>
          <Tile id='a' />
          <Tile id='b' />
        </Group>
        <Group style={{ flex: 2 }} testID='wide' />
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('inner')).toHaveStyle({ flex: 1 })
    expect(screen.getByTestId('wide')).toHaveStyle({ flex: 2 })
    expect(screen.getByTestId('a')).toHaveStyle(corners(12, 12, 4, 4))
    expect(screen.getByTestId('b')).toHaveStyle(corners(4, 4, 12, 12))
    expect(shareOf('a')).toEqual({ flexGrow: 1 })
  })

  it('draws no view around its children', async () => {
    await render(
      <Group testID='group'>
        <Tile id='a' />
        <Tile id='b' />
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('group').children).toEqual([screen.getByTestId('a'), screen.getByTestId('b')])
  })

  it('takes its shapes and gap from tokens, and passes style, testID and ref to its root', async () => {
    const ref = createRef<ViewInstance>()
    await render(
      <Group ref={ref} style={{ margin: 5 }} testID='group' tokens={{ outerShape: 20, innerShape: 1, gap: 6 }}>
        <Tile id='a' />
        <Tile id='b' />
      </Group>,
      { wrapper: ThemeProvider },
    )

    expect(screen.getByTestId('group')).toHaveStyle({ flexDirection: 'row', alignItems: 'stretch', gap: 6, margin: 5 })
    expect(screen.getByTestId('a')).toHaveStyle(corners(20, 1, 20, 1))
    expect(ref.current).toBeTruthy()
  })
})
