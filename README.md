# @uilim/native-ui

Material 3 components for React Native, themed entirely by your app and animated with Reanimated.

Version 0.1 has buttons, groups, a text field, lists, panes, loaders, bottom sheets, dialogs and toasts. Selection controls come next. The API can still change in any `0.x` version; the [design](docs/design.md) describes the scope and the reasons.

Works with React Native 0.88 and up on the New Architecture, with or without Expo.

## Install

```sh
npx expo install @uilim/native-ui react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context react-native-svg react-native-keyboard-controller react-native-teleport
```

Then rebuild the app, since most of these have native code. Expo Go does not include `react-native-teleport`, so use a [development build](https://docs.expo.dev/develop/development-builds/introduction/).

Without Expo, install the same packages with your package manager, run `pod install` in `ios`, and add the Worklets plugin to `babel.config.js`, last. Expo adds it for you.

```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets/plugin'],
}
```

To blur what is behind toasts, and on iOS what is behind sheets and dialogs, also install `expo-blur`. It needs [Expo's modules](https://docs.expo.dev/bare/installing-expo-modules/), and is optional: behind sheets and dialogs Android blurs without it.

```sh
npx expo install expo-blur
```

## Set up

Wrap the app once, in this order:

```tsx
import { OverlayHost, ThemeProvider, useTheme } from '@uilim/native-ui'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <OverlayHost closeLabel='Close'>
          <Page>
            <Home />
          </Page>
        </OverlayHost>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

function Page({ children }: { children: ReactNode }) {
  const { theme } = useTheme()
  return <View style={{ flex: 1, backgroundColor: theme.palette.background }}>{children}</View>
}
```

- The library does not paint the page: `Page` does, with the theme's background. A navigator draws its screens over it, so there give the screens that colour, such as with `contentStyle` in the `screenOptions` of a native stack.
- Expo Router already has a `SafeAreaProvider`. Leave yours out there, and put the other two in the root layout.
- `OverlayHost` draws sheets, dialogs and toasts above the app. It contains Gesture Handler's `GestureHandlerRootView` and Keyboard Controller's `KeyboardProvider`, so do not add your own.
- `closeLabel` names the close buttons for screen readers. The library has no texts of its own.
- **Android's keyboard no longer resizes your screens** inside `OverlayHost`. Sheets and dialogs move by themselves; for screens with inputs, use Keyboard Controller's `KeyboardAwareScrollView` or `KeyboardAvoidingView`. Keep `softwareKeyboardLayoutMode` at `resize` in the app config, which is Expo's default (`adjustResize` in a manifest of your own).

## Use

### Button

```tsx
import { Button } from '@uilim/native-ui'

function Save({ saving, onSave }: { saving: boolean; onSave(): void }) {
  return (
    <Button variant='filled' pending={saving} onPress={onSave}>
      Save
    </Button>
  )
}
```

`variant` is `filled`, `tonal`, `outlined` (the default) or `text`.

### Bottom sheet

In a `BottomSheetHost`, an open sheet pushes the screen's content up. Without a host it covers the page. Let the host reach the bottom of the screen and give it the safe areas as `insets`.

```tsx
import { BottomSheet, BottomSheetHost, Button, DialogClose, TextField } from '@uilim/native-ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

function Home() {
  const { top, bottom } = useSafeAreaInsets()
  return (
    <BottomSheetHost insets={{ top, bottom, start: 16, end: 16 }}>
      <BottomSheet label='New note' trigger={<Button>Add a note</Button>}>
        <TextField label='Title' />
        <DialogClose>
          <Button variant='filled'>Done</Button>
        </DialogClose>
      </BottomSheet>
    </BottomSheetHost>
  )
}
```

### Dialog

```tsx
import { Button, ConfirmDialog, useTheme } from '@uilim/native-ui'
import { useState } from 'react'

function DeleteNote({ onDelete }: { onDelete(): void }) {
  const { theme } = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <ConfirmDialog
      label='Delete the note?'
      description='You cannot undo this.'
      confirmLabel='Delete'
      cancelLabel='Keep'
      open={open}
      onOpenChange={setOpen}
      onConfirm={onDelete}
      trigger={<Button tokens={{ labelColor: theme.palette.error }}>Delete</Button>}
    />
  )
}
```

`Dialog` takes any content, and `DynamicModal` is a sheet on phones and a dialog on wider windows. All of them work with a `trigger`, with `open` and `onOpenChange`, or both. To close one, pass `false`: `undefined` leaves it as it is.

### Toast

The manager can live outside React. Give it one `Toaster`, inside the `OverlayHost`.

```tsx
import { createToastManager, Toaster } from '@uilim/native-ui'

export const toasts = createToastManager()

// Next to your screens, inside OverlayHost
const toaster = <Toaster manager={toasts} />

// Anywhere
toasts.add({ title: 'Note deleted', action: { label: 'Undo', onPress: restoreNote } })
```

A toast stays for 5 seconds. Set `timeout` for another time, or to 0 to keep it.

With high effects and the `blur` of `OverlayHost`, toasts are frosted on iOS and on Android 12 and later. The tokens `containerBlur` and `containerGrainOpacity` set how much they blur and how strong the noise is, in the theme's `components.toast` or in a preset. For a solid toast, set both to 0:

```tsx
const presets = {
  error: { tokens: { containerColor: '#8c1d18', titleColor: '#ffffff', containerBlur: 0, containerGrainOpacity: 0 } },
}

const toaster = <Toaster manager={toasts} presets={presets} />
```

## Theme

```tsx
import { createStyles, ThemeProvider, typeStyle, useTheme } from '@uilim/native-ui'
import { Text } from 'react-native'

const themes = {
  light: { palette: { primary: '#6750a4', background: '#fef7ff', 'on-background': '#1d1b20' /* and the rest */ } },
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

- Themes are partial. Whatever you leave out comes from the built-in theme, which is dark, so a light theme needs its whole palette. Define them outside a component, so styles are built only once.
- Every length is in density-independent pixels.
- Pass `storage` to keep the person's choice of scheme, motion, effects and haptics. It must be synchronous, like MMKV.
- To use your own fonts, load them, then name one for each weight in `typeface.fonts`.

Each component also has typed `tokens`: for one component as a prop, or for all of them in the theme.

```tsx
// One button
const square = <Button tokens={{ shape: 8 }}>Square</Button>

// Every button in this theme
const dark = { components: { button: { shape: 8 } } }
```

### What is behind a sheet or a dialog

It blurs, under a light tint and fine noise. Set how much for each of them, with a step of the theme's scales or a number:

```tsx
import type { Theme } from '@uilim/native-ui'

const themes = {
  dark: {
    components: {
      dialog: (theme: Theme) => ({ scrimBlur: theme.blur.l }),
      bottomSheet: (theme: Theme) => ({ scrimBlur: theme.blur.s, scrimGrainOpacity: 0 }),
    },
  },
}
```

- The tokens are `scrimColor`, `scrimOpacity`, `scrimBlur` and `scrimGrainOpacity`. The noise itself is the theme's `grain`.
- Android blurs from version 12 on. iOS needs `expo-blur` and `<OverlayHost blur={BlurBackdrop}>`, with `BlurBackdrop` from `@uilim/native-ui/blur`. The strength there comes close to `scrimBlur`, but is not exact.
- Without blur, and with `effectsQuality` at `low`, there is only a tint, a darker one.

## See it

CI builds an Android app that shows every component. Open the newest green run of the [Android workflow](https://github.com/crawraps/uilim-native-ui/actions/workflows/android.yaml), signed in to GitHub, and download `showcase-android`.

## For coding agents

The package ships a guide for agents that build an app with it: `node_modules/@uilim/native-ui/skills/native-ui/SKILL.md`. Point your `AGENTS.md` or a skill of your own at that file.

## License

MIT
