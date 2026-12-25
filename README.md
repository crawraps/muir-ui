# @muir/ui

Material 3 components for React Native, themed entirely by your app and animated with Reanimated.

**Early days.** The theme works; the components are next. The [design](docs/design.md) describes the scope and the public API, which can still change in any `0.x` version.

Works with React Native 0.88 and up on the New Architecture, with or without Expo.

## Install

```sh
npx expo install @muir/ui react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context react-native-svg react-native-keyboard-controller
```

Without Expo, install the same packages with your package manager.

## Theme

```tsx
import { createStyles, ThemeProvider, typeStyle, useTheme } from '@muir/ui'

const themes = {
  light: { palette: { primary: '#6750a4' } },
  dark: { palette: { primary: '#d0bcff' } },
}

export function App() {
  return (
    <ThemeProvider themes={themes}>
      <Title />
    </ThemeProvider>
  )
}

function Title() {
  const styles = useStyles()
  const { setScheme } = useTheme()
  return <Text onPress={() => setScheme('dark')} style={styles.title}>Hello</Text>
}

const useStyles = createStyles(theme => ({
  title: { ...typeStyle(theme, 'headline', 'large'), color: theme.palette['on-background'] },
}))
```

- Themes are partial. Whatever you leave out comes from the built-in theme, which is dark. Define them outside a component, so styles are built only once.
- Every length is in density-independent pixels.
- Pass `storage` to keep the person's choice of scheme, motion and effects. It must be synchronous, like MMKV.
- To use your own fonts, load them, then name one for each weight in `typeface.fonts`.

Related: `@muir/form` binds these components to a schema, and `@muir/navigation` provides matching screen transitions. Neither is needed to use this one.

## License

MIT
