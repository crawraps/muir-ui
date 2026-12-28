import { describe, expect, it, jest } from '@jest/globals'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { type ComponentType, createElement, createRef, Fragment, type ReactNode } from 'react'
import { StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import {
  defaultTheme,
  List,
  ListButton,
  type ListButtonProps,
  ListItem,
  type ListItemProps,
  type ListItemTokens,
  ListLink,
  Pane,
  ThemeProvider,
  useCorners,
  useGroupShare,
} from '../../../index'
import { useListItemTokens } from '../config/tokens'
import { ItemAction } from '../ui/item-action'
import { ItemContent } from '../ui/item-content'

const { palette } = defaultTheme

function wrapper({ children }: { children: ReactNode }) {
  return (
    <GestureHandlerRootView>
      <ThemeProvider>{children}</ThemeProvider>
    </GestureHandlerRootView>
  )
}

function withListItem(listItem: Partial<ListItemTokens>) {
  const theme = { components: { listItem } }
  return ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <ThemeProvider themes={{ light: theme, dark: theme }}>{children}</ThemeProvider>
    </GestureHandlerRootView>
  )
}

function Inside() {
  return <View style={[useCorners(99), useGroupShare()]} testID='inside' />
}

const slots = { label: 'Label', postfix: 'Postfix', footer: <View testID='footer' />, indicator: <View testID='indicator' /> }

function Content() {
  return <ItemContent {...slots} tokens={useListItemTokens(undefined)} />
}

function Action() {
  return <ItemAction {...slots} tokens={useListItemTokens(undefined)} />
}

/** What `<>Step {count}</>` compiles to. */
function fragment(...children: ReactNode[]) {
  return createElement(Fragment, null, ...children)
}

/** The row's layout: the label sits in a column, and the column in the row. */
function contentOf(label: string) {
  return screen.getByText(label).parent?.parent
}

const ROWS: [string, ComponentType<ListItemProps>][] = [
  ['ListItem', ListItem],
  ['ListButton', ListButton],
  ['ListLink', ListLink],
]

const ACTIONS: [string, ComponentType<ListButtonProps>, 'button' | 'link'][] = [
  ['ListButton', ListButton, 'button'],
  ['ListLink', ListLink, 'link'],
]

describe('List', () => {
  it('rows round only the list ends', async () => {
    await render(
      <List>
        <ListItem label='One' testID='one' />
        <ListButton label='Two' testID='two' />
        <ListLink label='Three' testID='three' />
      </List>,
      { wrapper },
    )

    expect(screen.getByTestId('one')).toHaveStyle({ borderTopStartRadius: 12, borderTopEndRadius: 12, borderBottomStartRadius: 4, borderBottomEndRadius: 4 })
    expect(screen.getByTestId('two')).toHaveStyle({ borderTopStartRadius: 4, borderTopEndRadius: 4, borderBottomStartRadius: 4, borderBottomEndRadius: 4 })
    expect(screen.getByTestId('three')).toHaveStyle({ borderTopStartRadius: 4, borderTopEndRadius: 4, borderBottomStartRadius: 12, borderBottomEndRadius: 12 })
  })

  it('a list in a list pane reaches its edges', async () => {
    await render(
      <Pane variant='list'>
        <List testID='outer'>
          <ListItem label={<List testID='inner' />} />
        </List>
      </Pane>,
      { wrapper },
    )

    expect(screen.getByTestId('outer')).toHaveStyle({ marginHorizontal: -24 })
    expect(screen.getByTestId('inner')).toHaveStyle({ marginHorizontal: 0 })
  })

  it('its own margin wins over the one that reaches the edges', async () => {
    await render(
      <Pane variant='list'>
        <List style={{ marginHorizontal: 5 }} testID='horizontal' />
        <List style={[{ margin: 5 }]} testID='all' />
      </Pane>,
      { wrapper },
    )

    expect(screen.getByTestId('horizontal')).toHaveStyle({ marginHorizontal: 5 })
    // `marginHorizontal` beats `margin` whatever their order
    expect(screen.getByTestId('all')).toHaveStyle({ margin: 5 })
    expect(screen.getByTestId('all')).not.toHaveStyle({ marginHorizontal: -24 })
  })

  it('passes tokens, testID and ref to its group', async () => {
    const ref = createRef<ViewInstance>()
    await render(
      <List ref={ref} testID='list' tokens={{ gap: 6, outerShape: 20 }}>
        <ListItem label='One' testID='one' />
      </List>,
      { wrapper },
    )

    expect(screen.getByTestId('list')).toHaveStyle({ flexDirection: 'column', gap: 6 })
    expect(screen.getByTestId('one')).toHaveStyle({ borderTopStartRadius: 20 })
    expect(ref.current).toBeTruthy()
  })

  it('has no role, which on Android would name it by the text of the rows that cannot be pressed', async () => {
    await render(
      <List testID='list'>
        <ListItem label='One' testID='one' />
      </List>,
      { wrapper },
    )

    for (const id of ['list', 'one']) {
      expect(screen.getByTestId(id).props.role).toBeUndefined()
      expect(screen.getByTestId(id).props.accessibilityRole).toBeUndefined()
    }
  })
})

describe.each(ROWS)('%s', (_, Row) => {
  it('a string prefix or postfix is small text, a node renders as it is', async () => {
    await render(
      <>
        <Row label='Text' postfix={3} prefix='A' />
        <Row label='Node' postfix={<Text>postfix</Text>} prefix={<View testID='prefix' />} />
      </>,
      { wrapper },
    )

    for (const text of ['A', '3']) expect(screen.getByText(text)).toHaveStyle({ fontSize: 11, lineHeight: 14, color: palette['on-surface-variant'] })
    expect(screen.getByText('postfix').props.style).toBeUndefined()
    expect(screen.getByTestId('prefix')).toBeTruthy()
  })

  it('lays several nodes of a side out in a row', async () => {
    const pair = (id: string) => (
      <>
        <View testID={id} />
        <View testID={`${id} 2`} />
      </>
    )
    await render(<Row label='Label' postfix={pair('postfix')} prefix={pair('prefix')} />, { wrapper })

    for (const id of ['prefix', 'postfix']) {
      const side = screen.getByTestId(id).parent
      expect(side?.children).toEqual([screen.getByTestId(id), screen.getByTestId(`${id} 2`)])
      expect(side).toHaveStyle({ flexDirection: 'row', alignItems: 'center', gap: defaultTheme.spacing.xs, flexShrink: 0 })
      expect(side).not.toHaveStyle({ maxWidth: '50%' })
    }
  })

  it('a side that holds text shrinks and takes at most half the row', async () => {
    await render(<Row label='Label' postfix='Long postfix' prefix='Prefix' />, { wrapper })

    for (const text of ['Prefix', 'Long postfix']) {
      expect(screen.getByText(text)).toHaveStyle({ flexShrink: 1 })
      expect(screen.getByText(text).parent).toHaveStyle({ flexShrink: 1, maxWidth: '50%' })
    }
  })

  it('text beside an icon shrinks with its side', async () => {
    await render(<Row label='Label' postfix={fragment(<View testID='icon' />, 'Long postfix')} />, { wrapper })

    expect(screen.getByText('Long postfix')).toHaveStyle({ flexShrink: 1 })
    expect(screen.getByTestId('icon').parent).toHaveStyle({ flexShrink: 1, maxWidth: '50%' })
  })

  it('joins text in arrays and fragments, in every slot', async () => {
    await render(
      <Row description={['a', 'b', <View key='mark' testID='mark' />, 'c']} label={fragment('Step ', 3, fragment(' of ', 5))} postfix={fragment(3, ' min')} prefix={['#', 1]} />,
      { wrapper },
    )

    expect(screen.getByText('Step 3 of 5')).toHaveStyle({ fontSize: 16, color: palette['on-surface'] })
    for (const text of ['ab', 'c']) {
      expect(screen.getByText(text)).toHaveStyle({ fontSize: 14, color: palette['on-surface-variant'] })
      expect(screen.getByText(text).props.numberOfLines).toBe(3)
    }
    expect(screen.getByTestId('mark')).toBeTruthy()
    for (const text of ['3 min', '#1']) expect(screen.getByText(text)).toHaveStyle({ fontSize: 11 })
  })

  it('has a text style for its label and description, a node renders as it is', async () => {
    await render(
      <>
        <Row description='Description' label='Label' />
        <Row description={<Text>own description</Text>} label={<Text>own label</Text>} />
      </>,
      { wrapper },
    )

    expect(screen.getByText('Label')).toHaveStyle({ fontSize: 16, lineHeight: 24, color: palette['on-surface'] })
    expect(screen.getByText('Description')).toHaveStyle({ fontSize: 14, lineHeight: 20, color: palette['on-surface-variant'] })
    expect(screen.getByText('own label').props.style).toBeUndefined()
    expect(screen.getByText('own description').props.style).toBeUndefined()
  })

  it('a description keeps to three lines', async () => {
    await render(<Row description='Description' label='Label' />, { wrapper })

    expect(screen.getByText('Description').props.numberOfLines).toBe(3)
    expect(screen.getByText('Label').props.numberOfLines).toBeUndefined()
  })

  it('leaves out what is empty, but not a zero', async () => {
    await render(
      <>
        <Row description={false} label='Empty' postfix={null} prefix={false} />
        <Row description='' label='Blank' postfix='' prefix='' />
        <Row description='No label' label='' />
        <Row description={0} label='Zero' />
      </>,
      { wrapper },
    )

    for (const label of ['Empty', 'Blank']) {
      expect(contentOf(label)?.children).toHaveLength(1)
      expect(screen.getByText(label).parent?.children).toHaveLength(1)
    }
    expect(screen.getByText('No label').parent?.children).toHaveLength(1)
    expect(screen.getByText('0')).toHaveStyle({ fontSize: 14 })
  })

  it('shows a zero as its label, prefix and postfix', async () => {
    await render(<Row label={0} postfix={0} prefix={0} />, { wrapper })

    expect(screen.getAllByText('0').map(text => StyleSheet.flatten(text.props.style).fontSize)).toEqual([11, 16, 11])
  })

  it('a disabled row dims its content, not its tile', async () => {
    const { rerender } = await render(<Row disabled label='Label' testID='tile' />, { wrapper })
    expect(contentOf('Label')).toHaveStyle({ opacity: 0.36 })
    expect(screen.getByTestId('tile')).not.toHaveStyle({ opacity: 0.36 })

    await rerender(<Row label='Label' testID='tile' />)
    expect(contentOf('Label')).not.toHaveStyle({ opacity: 0.36 })
  })

  it('fills a tile that its list stretches', async () => {
    await render(
      <List style={{ height: 500 }}>
        <Row label='Label' testID='tile' />
      </List>,
      { wrapper },
    )
    expect(screen.getByTestId('tile')).toHaveStyle({ flexGrow: 1 })

    const tile = screen.getByTestId('tile')
    // The gesture detector around a pressable has no box of its own, so its child is laid out in the tile
    for (let view = contentOf('Label'); view && view !== tile; view = view.parent) expect(view).toHaveStyle(view.props.handlerTags ? { display: 'contents' } : { flexGrow: 1 })
  })

  it('hides its corners and share from its content', async () => {
    await render(
      <List>
        <Row label='Label' postfix={<Inside />} />
      </List>,
      { wrapper },
    )

    expect(screen.getByTestId('inside')).toHaveStyle({ borderTopStartRadius: 99, borderBottomEndRadius: 99 })
    expect(screen.getByTestId('inside')).not.toHaveStyle({ flexGrow: 1 })
  })

  it('outside a list has the corners of one that is alone in it', async () => {
    await render(<Row label='Label' testID='tile' />, { wrapper })

    expect(screen.getByTestId('tile')).toHaveStyle({ borderTopStartRadius: 12, borderTopEndRadius: 12, borderBottomStartRadius: 12, borderBottomEndRadius: 12, overflow: 'hidden' })
  })

  it('takes tokens from the theme, and its own over them', async () => {
    await render(
      <>
        <Row label='Theme' testID='theme' />
        <Row label='Own' testID='own' tokens={{ containerColor: '#123456', paddingInline: 7 }} />
      </>,
      { wrapper: withListItem({ containerColor: '#654321', minHeight: 80 }) },
    )

    expect(screen.getByTestId('theme')).toHaveStyle({ backgroundColor: '#654321' })
    expect(contentOf('Theme')).toHaveStyle({ minHeight: 80, paddingHorizontal: 24, paddingVertical: 24, gap: 16 })
    expect(screen.getByTestId('own')).toHaveStyle({ backgroundColor: '#123456' })
    expect(contentOf('Own')).toHaveStyle({ minHeight: 80, paddingHorizontal: 7 })
  })

  it('passes style, testID and ref to its tile, style over its share', async () => {
    const ref = createRef<ViewInstance>()
    await render(
      <List>
        <Row label='Label' ref={ref} style={{ margin: 5, flexGrow: 0 }} testID='tile' />
      </List>,
      { wrapper },
    )

    expect(screen.getAllByTestId('tile')).toHaveLength(1)
    expect(screen.getByTestId('tile')).toHaveStyle({ margin: 5, flexGrow: 0, backgroundColor: palette['surface-container'] })
    expect(ref.current).toBeTruthy()
  })
})

describe.each(ACTIONS)('%s', (_, Row, role) => {
  it('is pressed as a whole', async () => {
    const onPress = jest.fn()
    const onLongPress = jest.fn()
    await render(<Row label='Label' onLongPress={onLongPress} onPress={onPress} testID='tile' />, { wrapper })
    const pressable = screen.getByRole(role, { name: 'Label' })
    await fireEvent.press(pressable)
    await fireEvent(pressable, 'longPress')

    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onLongPress).toHaveBeenCalledTimes(1)
    expect(pressable).not.toBe(screen.getByTestId('tile'))
  })

  it('ignores presses while disabled, and says so', async () => {
    const onPress = jest.fn()
    const onLongPress = jest.fn()
    await render(<Row disabled label='Label' onLongPress={onLongPress} onPress={onPress} />, { wrapper })
    const pressable = screen.getByRole(role, { name: 'Label', disabled: true })
    await fireEvent.press(pressable)
    await fireEvent(pressable, 'longPress')

    expect(onPress).not.toHaveBeenCalled()
    expect(onLongPress).not.toHaveBeenCalled()
  })

  it('gives its accessibility label and hint to the pressable, not the tile', async () => {
    await render(<Row accessibilityHint='Hint' accessibilityLabel='Own' label='Label' testID='tile' />, { wrapper })

    expect(screen.getByRole(role, { name: 'Own' }).props.accessibilityHint).toBe('Hint')
    expect(screen.getByTestId('tile').props.accessibilityLabel).toBeUndefined()
    expect(screen.getByTestId('tile').props.accessibilityHint).toBeUndefined()
  })
})

describe('the slots of rows to come', () => {
  it.each([
    ['ItemContent', Content],
    ['ItemAction', Action],
  ])('%s shows a footer under the text and an indicator after the postfix', async (_, Row) => {
    await render(<Row />, { wrapper })

    expect(screen.getByText('Label').parent?.children.at(-1)).toBe(screen.getByTestId('footer'))
    expect(contentOf('Label')?.children.at(-1)).toBe(screen.getByTestId('indicator'))
  })
})
