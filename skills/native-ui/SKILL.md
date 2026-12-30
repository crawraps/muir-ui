---
name: native-ui
description: '@uilim/native-ui components and theme in a React Native app. Use when building or styling a screen with them, opening a sheet, dialog or toast, setting up OverlayHost, or wiring back and the keyboard to overlays.'
---

# Building with @uilim/native-ui

This file ships with the installed version. For the exact props and defaults, read the doc comments in the package's `src/components/<name>/model/properties.ts` and `config/tokens.ts`. What `src/index.ts` exports is all there is; import from `@uilim/native-ui` only.

## Setup

Check this before the first component; the package's README has the install steps.

```tsx
<SafeAreaProvider>
  <ThemeProvider themes={themes} storage={storage} haptics={haptics}>
    <OverlayHost closeLabel='Close'>{app}</OverlayHost>
  </ThemeProvider>
</SafeAreaProvider>
```

- Expo Router brings the `SafeAreaProvider`. `OverlayHost` brings `GestureHandlerRootView` and `KeyboardProvider`.
- Anything pressable needs `OverlayHost` above it, or a `GestureHandlerRootView` where there is none, such as in a test screen.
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

### Text

React Native does not pass text styles down. Strings directly in `Button`, `Dialog`, `DynamicModal`, list rows, `TextField`'s `description` and toasts get a style. Everywhere else, `BottomSheet` and `Pane` included, wrap text in `Text` with a style and colour, or React Native crashes. In a `Button`, an icon gets its colour from `useLabelColor()`.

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
- **Close from inside with `DialogClose`** around a button. The button's `onPress` runs first. It works in sheets too, and with `allowDismissing={false}`.
- **Refuse a close** by leaving `open` at `true`. The reason comes second: `trigger`, `close`, `scrim`, `back` or `drag`.

```tsx
onOpenChange={(next, reason) => {
  if (!next && reason !== 'close' && dirty) setAsking(true)
  else setOpen(next)
}}
```

- `label` is a dialog's title. A sheet uses it only for screen readers, so draw a title yourself if it needs one.
- A sheet scrolls its content. Put no vertical `ScrollView` or `FlatList` in it; sideways ones are fine. For text of several lines use `TextField`, not a bare `TextInput`.
- `DynamicModal` mounts its trigger and children anew when the window crosses 600 dp. Keep what must survive, such as form values, above it.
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

Android's back closes the newest overlay by itself. If the navigator handles back, set `<OverlayHost back='external'>` and let it ask `modalStack` before it navigates:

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
- `timeout` is 5000 by default, and 0 keeps the toast. The time starts once the toast is among the three that show. It stops while the stack is spread, while a finger is on a toast and while the app is in the background.
- `update(id, options)` changes a toast quietly, for progress. `add` with the same `id` makes it count as new: the haptic and the announcement repeat. Both start the time again and keep what you leave out. `null` empties a text; an action cannot be removed, so close the toast and add another.
- A component as `title` or `description` brings its own `Text`, and screen readers do not announce it.
- `priority: 'high'` interrupts VoiceOver. It does nothing on Android.

## What the app brings

Texts, icons, fonts, light colours, navigation, form state and validation, storage for the theme's settings (synchronous, such as MMKV), and the function that plays haptics. If a component is missing, build it in the app from `createStyles`, `useCorners` and theme values, with Reanimated and Gesture Handler for motion.
