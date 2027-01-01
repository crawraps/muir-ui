---
name: native-ui
description: '@uilim/native-ui components and theme in a React Native app. Use when building or styling a screen with them, opening a sheet, dialog or toast, setting up OverlayHost, or wiring back and the keyboard to overlays.'
---

# Building with @uilim/native-ui

This file ships with the installed version. For the exact props and defaults, read the doc comments in the package's `src/components/<name>/model/properties.ts`, with the token defaults beside it in `config/tokens.ts`. The props that sheets and dialogs share are in `src/shared/overlay/model/properties.ts`, and the theme's types in `src/theming/model/types.ts`. `DynamicModal` has no tokens of its own: it takes those of the dialog and the sheet. What `src/index.ts` exports is all there is, but for `BlurBackdrop`: import from `@uilim/native-ui`, and that one from `@uilim/native-ui/blur`.

## Setup

Check this before the first component; the package's README has the install steps.

```tsx
<SafeAreaProvider>
  <ThemeProvider themes={themes} storage={storage} haptics={haptics}>
    <OverlayHost closeLabel='Close'>
      <Page>{app}</Page>
    </OverlayHost>
  </ThemeProvider>
</SafeAreaProvider>
```

```tsx
function Page({ children }: { children: ReactNode }) {
  const { theme } = useTheme()
  return <View style={{ flex: 1, backgroundColor: theme.palette.background }}>{children}</View>
}
```

- The library does not paint the page. `Page` does, from inside `ThemeProvider`. A navigator draws its screens over it, so there set the same colour on the screens, such as with `contentStyle` in the `screenOptions` of a native stack.
- Expo Router brings the `SafeAreaProvider`. `OverlayHost` brings `GestureHandlerRootView` and `KeyboardProvider`.
- Anything pressable needs `OverlayHost` above it, or a `GestureHandlerRootView` where there is none, such as in a test screen.
- To blur behind toasts, and behind sheets and dialogs on iOS, install `expo-blur` and set `<OverlayHost blur={BlurBackdrop}>`, imported from `@uilim/native-ui/blur`. Sheets and dialogs on Android need neither. Leave both out in an app without Expo's modules.
- Without Expo, `react-native-worklets/plugin` is the last Babel plugin.

## Choosing a component

| For | Use |
| --- | --- |
| The one main action of a view | `Button variant='filled'` |
| Other actions | `Button`: `tonal`, `outlined` (default), `text` for the least |
| Related buttons or fields side by side | `Group` |
| One line or more of text | `TextField`, with `multiline` and `rows` |
| Rows that show something, or hold a control | `List` with `ListItem` |
| Rows that act, or go to a screen | `ListButton`, `ListLink` with `onPress` |
| A padded area of a screen | `Pane`; `variant='list'` for a page of lists |
| A task or choices, on a phone | `BottomSheet` |
| A short interruption that needs an answer | `ConfirmDialog` |
| The same, with content of your own | `Dialog` |
| A sheet on phones and a dialog from 600 dp | `DynamicModal` |
| News that needs no answer | a toast |
| Waiting | `pending` on the button that started it, else `Spinner`, or `Flame` for a whole screen |

Put a switch or a second button of a row in a `ListItem`: VoiceOver cannot reach a control inside `ListButton` or `ListLink`.

## Styling

Use the first of these that reaches what you need:

1. `variant`.
2. `theme.components.<name>`, for every one in the app: an object, or a function of the theme.
3. The `tokens` prop, for one. It wins over the theme, which wins over the variant.

`style` is for layout: margin, width, position. Colours, radii and padding are tokens.

```tsx
const themes = {
  dark: {
    components: {
      button: { shape: 8 },
      pane: (theme: Theme) => ({ containerColor: theme.palette['surface-container-low'] }),
    },
  },
}
```

For your own views, call `createStyles` at module level and take colours, spacing, shape and type from the theme:

```tsx
const useStyles = createStyles(theme => ({
  title: { ...typeStyle(theme, 'title', 'large'), color: theme.palette['on-surface'] },
}))
```

- Keep `themes` at module level. A new object on each render builds every style again.
- Themes merge over the built-in dark one, so a light theme needs its whole palette.
- Lengths are in dp. Use `start` and `end`.
- `useWindowClass()` with `isCompactWindow()` tells phones from wider windows.

### Scrims

What is behind an open sheet or dialog blurs, under a light tint and noise. The tokens `scrimColor`, `scrimOpacity`, `scrimBlur` (in dp) and `scrimGrainOpacity` of `bottomSheet` and `dialog` restyle that. `DynamicModal` takes them in `sheetTokens` and `tokens`.

```tsx
components: {
  dialog: (theme: Theme) => ({ scrimBlur: theme.blur.l }),
  bottomSheet: (theme: Theme) => ({ scrimBlur: theme.blur.s }),
}
```

- Scrims blur with `effectsQuality` at `high`, on Android 12 and later and on iOS with the host's `blur`. Elsewhere they are only a tint, darker by default. A `scrimOpacity` of your own counts in both cases, so check it without blur too.
- `scrimBlur: 0` turns off the blur only, and `scrimGrainOpacity: 0` the noise only. `scrim={false}` on a sheet turns off all of it.

### Text

React Native does not pass text styles down. Strings directly in `Button`, `Dialog`, `DynamicModal`, list rows, `TextField`'s `description` and toasts get a style. Everywhere else, `BottomSheet` and `Pane` included, wrap text in `Text` with a style and colour, or React Native does not draw it, and logs an error in development. In a `Button`, an icon gets its colour from `useLabelColor()`.

### Groups

`Group` gives each child its corners and an even share. A child of your own takes both, the share before its own style:

```tsx
function Tile({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <View style={[useCorners(12), useGroupShare(), style]}>{children}</View>
}
```

- In a vertical group, override the share with `flexGrow`, since that is what it sets. `uneven` turns shares off.
- If the child's root is a `ScrollView`, turn a `flex` it gets into `flexGrow`.
- Leave a child out with a condition in the group. One that renders `null` by itself still counts, and the corners come out wrong.

## Sheets and dialogs

Each works with a `trigger`, with `open` and `onOpenChange`, or both.

```tsx
<BottomSheet label='Filters' open={open} onOpenChange={setOpen}>
  <TextField label='Name' />
  <DialogClose>
    <Button variant='filled' onPress={apply}>Apply</Button>
  </DialogClose>
</BottomSheet>
```

- **Close with `open={false}`.** `undefined` makes it uncontrolled, and it stays as it was. Write `open={item != null}`.
- **Close from inside with `DialogClose`** around a button. The button's `onPress` runs first. Despite its name it also closes a `BottomSheet` and a `DynamicModal`, and it works with `allowDismissing={false}`.
- **Refuse a close** by leaving `open` at `true`. To guard changes, ask on every close, whatever the reason:

```tsx
function Rename({ saved, onSave }: { saved: string; onSave(name: string): void }) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  const [name, setName] = useState(saved)
  const dirty = name !== saved

  function change(next: boolean) {
    if (!next && dirty) setAsking(true)
    else setOpen(next)
  }
  function save() {
    onSave(name)
    setOpen(false)
  }
  function discard() {
    setName(saved)
    setOpen(false)
  }

  return (
    <>
      <BottomSheet label='Rename' open={open} onOpenChange={change} trigger={<Button>Rename</Button>}>
        <TextField label='Name' value={name} onValueChange={setName} />
        <Button variant='filled' onPress={save}>Save</Button>
      </BottomSheet>
      <ConfirmDialog
        label='Discard the changes?'
        confirmLabel='Discard'
        cancelLabel='Keep editing'
        open={asking}
        onOpenChange={setAsking}
        onConfirm={discard}
      />
    </>
  )
}
```

`save` and `discard` call `setOpen(false)`, which closes without asking `onOpenChange`. Keep such a Save button out of `DialogClose`: that asks in the same press, while `dirty` is still `true`.

`onOpenChange` gets the reason second:

| Reason | From |
| --- | --- |
| `trigger` | A press on the `trigger`, which opens |
| `close` | Any button: the dialog's X, a press on the sheet's handle, `DialogClose`, both buttons of a `ConfirmDialog` |
| `scrim` | A press beside the overlay |
| `back` | Android's back, or `modalStack` |
| `drag` | The sheet dragged down |

So `close` does not mean that the person saved.

- `label` is a dialog's title. A sheet uses it only for screen readers, so draw a title yourself if it needs one.
- A sheet scrolls its content. Put no vertical `ScrollView` or `FlatList` in it; sideways ones are fine. For text of several lines use `TextField`, not a bare `TextInput`.
- `DynamicModal` stays open when the window crosses 600 dp, but its children mount anew. Keep what must survive above it: form values, and the `open` of a modal inside. A `ConfirmDialog` beside it, as in `Rename`, stays on top.
- `ConfirmDialog` runs `onOpenChange`, then `onConfirm` or `onCancel`.

### Where `BottomSheetHost` goes

In a host, a sheet pushes the content up. Without one, it covers the page. Put the host around everything that should move: the screen, and the tab bar with it.

```tsx
<BottomSheetHost insets={{ top, bottom, start: 16, end: 16 }}>
  <View style={{ flex: 1 }}>{screen}</View>
  <TabBar />
</BottomSheetHost>
```

- It has to reach the bottom of the screen, since the keyboard is measured from there. Pass safe areas and margins as `insets` instead of padding around it.
- Sheets go to the outermost host, so a screen can have its own and still sit in a layout with one.
- Dialogs ignore hosts and always open over the page.

## Back

Android's back closes the newest overlay by itself, also beside Expo Router and React Navigation: leave `back` at its default there.

Set `<OverlayHost back='external'>` only for a navigator that reads `modalStack` itself, as `@uilim/navigation` does. Without that wiring, back ignores the open overlay: it leaves the screen or the app under it, and `allowDismissing` and `onBack` have no say. The wiring asks `modalStack` before it navigates:

```tsx
function onBack(): boolean {
  if (modalStack.size === 0) return false
  modalStack.closeTop()
  return true
}
```

For the back gesture, `modalStack.previewTop()` gives `progress(0 to 1)`, `commit()` and `cancel()`. When it is `null`, call `closeTop()` as the gesture ends. `modalStack.subscribe` tells when `size` changes.

## Keyboard

`OverlayHost` stops Android from resizing the app for the keyboard. Overlays handle it themselves. On a screen:

- Use Keyboard Controller's `KeyboardAwareScrollView` or `KeyboardAvoidingView`, with `keyboardShouldPersistTaps='handled'` on the scroll view.
- For a height of your own, use its `useKeyboardState` or `useGenericKeyboardHandler`. `useKeyboardHandler` and `useReanimatedKeyboardAnimation` reset Android's soft input mode when they unmount.
- Keep `softwareKeyboardLayoutMode` at `resize`, Expo's default. The components above return to it.

## Text fields

- `value` with `onValueChange` controls it. Without `value` it keeps its own, starting with `defaultValue`.
- `error` takes the message; `null` or `undefined` clears it. iOS does not announce a new one, so move focus to the field after a failed submit.
- `required` only draws an asterisk. Check the value yourself, and say it in the `description` for screen readers.
- `ref` and `testID` reach the input. `style` reaches the root.

## Toasts

Make one manager at module level and give it one `Toaster`, inside `OverlayHost`. Call the manager from anywhere, also outside React.

```tsx
export const toasts = createToastManager()

const toaster = <Toaster manager={toasts} presets={{ error: { timeout: 0, haptic: 'reject', priority: 'high' } }} />

toasts.add({ type: 'error', title: 'Not saved', action: { label: 'Try again', onPress: save } })
```

- An option of the toast beats its preset, chosen by `type`, which beats the `Toaster`.
- `timeout` is 5000 by default, and 0 keeps the toast. The time starts once the toast is among the three that show. It stops while a press has the stack spread, while a finger is on a toast and while the app is in the background.
- `update(id, options)` changes a toast in place. It does not repeat the haptic, but screen readers announce the text each time it changes. For progress, keep `title` and `description` the same, and update them once at the end. `add` with the same `id` makes the toast count as new: the haptic and the announcement repeat, also with the same text. Both start the time again and keep what you leave out. `null` empties a text; an action cannot be removed, so close the toast and add another.
- A component as `title` or `description` brings its own `Text`, and screen readers do not announce it.
- `priority: 'high'` interrupts VoiceOver. It does nothing on Android.
- With high effects and the host's `blur`, toasts blur what is behind them under noise, on iOS and from Android 12 on. The tokens `containerBlur` and `containerGrainOpacity` set the strengths, in `theme.components.toast` or a preset's `tokens`. A preset with a solid `containerColor` sets both to 0, or it keeps the noise.

## What the app brings

The page's background, texts, icons, fonts, light colours, navigation, form state and validation, storage for the theme's settings (synchronous, such as MMKV), and the function that plays haptics. If a component is missing, build it in the app from `createStyles`, `useCorners` and theme values, with Reanimated and Gesture Handler for motion.
