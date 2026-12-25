import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Pressable, Text, useColorScheme, View } from 'react-native'
import { createStyles, type Theme, ThemeProvider, useTheme } from '../../index'

const themes = { light: { palette: { primary: '#111111' } }, dark: { palette: { primary: '#222222' } } }

const build = jest.fn((theme: Theme) => ({ box: { backgroundColor: theme.palette.primary } }))
const useStyles = createStyles(build)

function Box({ id }: { id: string }) {
  return <View style={useStyles().box} testID={id} />
}

function Toggle() {
  const { mode, setScheme } = useTheme()
  return (
    <Pressable onPress={() => setScheme(mode === 'dark' ? 'light' : 'dark')}>
      <Text>toggle</Text>
    </Pressable>
  )
}

describe('createStyles', () => {
  beforeEach(() => {
    jest.mocked(useColorScheme).mockReturnValue('light')
  })

  it('builds styles once for each theme', async () => {
    await render(
      <ThemeProvider themes={themes}>
        <Box id='first' />
        <Box id='second' />
        <Toggle />
      </ThemeProvider>,
    )
    expect(build).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('second').props.style).toEqual({ backgroundColor: '#111111' })

    const toggle = screen.getByText('toggle')
    await fireEvent.press(toggle)
    expect(screen.getByTestId('first').props.style).toEqual({ backgroundColor: '#222222' })
    expect(build).toHaveBeenCalledTimes(2)

    await fireEvent.press(toggle)
    expect(screen.getByTestId('first').props.style).toEqual({ backgroundColor: '#111111' })
    expect(build).toHaveBeenCalledTimes(2)
  })
})
