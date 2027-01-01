# @uilim/native-ui: design

A Material 3 component library for React Native whose theme is entirely the app's: colours, type, shape, spacing and motion. Components animate with Reanimated and respond to gestures.

It starts as a rebuild of little-fire's web library (`packages/frontend/ui`), keeping its behaviour and names where they make sense without a DOM.

## Scope

In: the theme, 24 components, overlays, and the preferences that affect how they look and move.

Out: navigation, forms, icons beyond the few the components draw, storage, text in any language, and anything about a specific app.

**Built in 0.1.0:** the theme, `OverlayHost`, `Button`, `Group`, `TextField`, `List` with its three rows, `Pane`, both loaders, `BottomSheet` with its host, `Dialog`, `ConfirmDialog`, `DynamicModal` and `Toaster`. The rest of this document's components and `/frost` come later.

**Built since:** blur and noise in scrims and toasts, with `/blur`.

## Entry points

| Import | Holds | Extra peers |
| --- | --- | --- |
| `@uilim/native-ui` | Theme and all components but Frost | None |
| `@uilim/native-ui/frost` | `Frost`, `useFrost` | `@shopify/react-native-skia` |
| `@uilim/native-ui/blur` | `BlurBackdrop`, for toasts, and for scrims on iOS | `expo-blur`, optional |

Required peers: `react`, `react-native`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-svg`, `react-native-keyboard-controller`, `react-native-teleport`.

Teleport moves native views to where overlays are drawn. The React tree stays as written, so a sheet's content still reads the context around it, such as a form's. A portal in JavaScript would lose that, and React Native's `Modal` opens a separate window.

Reanimated's worklets need `react-native-worklets/plugin` in the app's Babel configuration. `babel-preset-expo` adds it; other apps do it themselves.

## Theme

```tsx
<ThemeProvider themes={{ light, dark }} storage={storage} haptics={haptics}>
  <OverlayHost closeLabel='Close'>{children}</OverlayHost>
</ThemeProvider>
```

```ts
type ThemeProviderProps = {
  /** Partial themes merged over the built-in one. */
  themes?: Record<string, DeepPartial<Theme>>
  /** Which theme each mode uses. Defaults to `light` and `dark`. */
  bind?: Partial<Record<ThemeMode, string>>
  defaultMotionStrength?: MotionStrength
  /** Defaults to `low` below Android 12, where live blur is slow, and `high` elsewhere. */
  defaultEffectsQuality?: EffectsQuality
  /** Keeps the person's choices between launches. Without it they last until the app closes. */
  storage?: { get(key: string): string | null; set(key: string, value: string | null): void }
  haptics?: (kind: 'tick' | 'select' | 'reject') => void
  children?: ReactNode
}

function useTheme(): ThemeContextValue // theme, mode, scheme, motionStrength, effectsQuality, haptic and their setters
function createStyles<T extends NamedStyles<T>>(build: (theme: Theme) => T): () => T
function mergeTheme(base: Theme, partial?: DeepPartial<Theme>): Theme
function typeStyle(theme: Theme, scale: TypeScale, size: TypeScaleSize, family?: FontFamily): TextStyle
function useWindowClass(): WindowClass // by `layout.breakpoints`
function isCompactWindow(windowClass: WindowClass): boolean // compact or smaller
const defaultTheme: Theme // dark, and the base of every theme
```

- Tokens keep Material's names: `palette`, `typeface`, `shape`, `spacing`, `motion`, `blur`, `opacity`, `glass`, `grain`, `layout`. **Every length is in density-independent pixels**, never `rem`.
- `typeface.fonts` maps each family (`brand`, `plain`, `monospace`) and weight to a font name, since variable fonts are unreliable. The library ships no fonts and defaults to the system's. `typeStyle(theme, scale, size, family?)` turns a step of the type scale into a text style, with the nearest weight the family has.
- `motion` holds a `curve` of four numbers for effects, and a `bounce` for movement, which runs on springs.
- `storage` is synchronous, so the first frame already has the right theme.
- `createStyles` builds once per theme object. Apps use it too.

## Restyling a component

On the web, consumers set CSS properties such as `--button-shape`. Here each component has a typed `tokens` prop with the same names:

```tsx
<Button variant='filled' tokens={{ shape: 2, labelColor: '#fff' }}>Save</Button>
```

- Order, later wins: component defaults, `variant` defaults, `theme.components.button`, the `tokens` prop.
- `theme.components` restyles a component everywhere. It takes an object, or a function of the theme.
- A token derived from another, such as the button's `stateLayerColor` from `labelColor`, follows its final value unless it is set itself.
- React Native does not pass text colour down to children, so `Pane`, `BottomSheet` and `Dialog` have no `contentColor` token. The app colours its own `Text`.
- `style` reaches the root view and is for layout: margin, width, position.
- A component documents only its own tokens. A nested one is reached through a prop that hands it over, like the button's `spinner`.
- Every component passes `testID` and `ref` to its root, except two. `TextField` gives them to its input, like the other props of `TextInput`. `Toaster` takes neither, nor a `style`: it has no root of its own, only its children and the toasts, which are drawn in the `OverlayHost` and come and go.

## Components

| Group | Components |
| --- | --- |
| Actions | `Button`, `Group` |
| Input | `TextField`, `SegmentedInput`, `FileInput`, `Checkbox`, `RadioButton`, `Switch`, `Slider`, `Select`, `SentenceSelect`, `Dropdown` |
| Overlays | `BottomSheet`, `BottomSheetHost`, `Dialog`, `ConfirmDialog`, `DynamicModal`, `Toaster` with `createToastManager` |
| Layout | `Pane`, `List` with `ListItem`, `ListButton` and `ListLink`, `Snapper`, `StatusPanel` |
| Feedback | `Progress`, `Spinner`, `Flame`, `Frost` |

- Strings in a `Button` get the label's text style; other nodes render as they are. `useLabelColor()` gives an icon the label's colour.
- A `Button` is 44 high on purpose, a little below Material's 48: that is the approved look. It answers touches in 48, through a vertical `hitSlop` that follows from its `minHeight`, and an app's own `hitSlop` wins. Android gives a view no touches outside its parent, so a parent as tall as the button cuts that back to 44. A `TextField` is 44 high too, without the extra area.
- A `Button` mounts its spinner only while it is pending or fading out, since the spinner is many views.
- A `Group` hands its corners and an even share of its size to its children without wrapping them. `Button`, `TextField`, `Pane` and the list rows take both. An app's own child calls `useCorners(shape)`, with the radius it has outside a group, and `useGroupShare()`, placed before its own style so that style can override it.
- The share is `flex: 1` in a horizontal group and `flexGrow: 1` in a vertical one, so a child of a vertical group overrides it with `flexGrow`. A `ScrollView` has a `flexGrow` of its own that wins over a `flex` given to it, so a child whose root is one turns `flex` into `flexGrow`, as `Pane` does.
- `Pane` has two variants, `surface` and `list`, and scrolls with `scroll`. The web's `as` and `fixed` are gone: there are no elements to choose, and a fixed pane is one without `scroll`.
- `Spinner` is a grid of squares with a light running around it; `trail` sets how many are lit. `Flame` is an animated flame, and the library's one picture. Both stop with `paused` and take a `label` for screen readers.
- A list row shows a `prefix`, a `label` over a `description`, and a `postfix`. Its `testID`, `ref` and `style` reach the tile; the role and the accessibility props go to the pressable inside.
- A row that can be pressed is one element to a screen reader, so a control in it is out of VoiceOver's reach. Such a control goes in a `ListItem`.
- `List` sets no role. On Android, React Native would then name it by the text of its rows that cannot be focused: every `ListItem`, but no `ListButton` or `ListLink`. TalkBack is expected to read that name first, which no device has confirmed. On iOS React Native has no list role.
- Inputs are controlled and know nothing of forms: `value`, `onValueChange`, `onBlur`, `error`, `disabled`. A `TextField` also works without a `value`: it starts with `defaultValue`, ignores its later changes, and is emptied by `ref.current.clear()`, which does not run `onValueChange`.
- A `TextField` tells its description and error as the input's hint. Android also announces an error as it appears; iOS has no live regions, so there it is only read with the input. `required` is only drawn: the library has no word for it.
- A press anywhere on a `TextField` but its `end` focuses the input. In a `ScrollView` around it, set `keyboardShouldPersistTaps='handled'`, or a press on the label with the keyboard open only closes it. Sheets and dialogs do.
- A `multiline` field scrolls its own text. In a sheet a pull down scrolls the text back first, and drags the sheet once the text is at its top. This was read from the sources, and no device has shown it yet. React Native's own multiline `TextInput` does not have it.
- `FileInput` takes `pick: () => Promise<FileValue | null>`, so the library needs no picker. `FileValue` is `{ uri: string; name: string; size: number | null; mimeType: string | null }`.
- `Select` and `Dropdown` open a sheet on compact windows and an anchored menu from `medium`.

## Overlays

- `<OverlayHost closeLabel='Close'>` sits at the root and draws sheets, dialogs, menus and toasts above the app. Components do not use React Native's `Modal`, which opens a separate window: nothing in the app could draw above it.
- It brings Gesture Handler's root view and the providers of Keyboard Controller and Teleport, so the app adds none of them. The app does supply a `SafeAreaProvider` around it; Expo Router already has one.
- It sets Android's soft input mode to `adjustResize` while it is mounted, also with nothing open. Keyboard Controller's provider stops that mode from shrinking the app, so screens with inputs use its components, such as `KeyboardAvoidingView`. The app's manifest should name the same mode, as Expo's does by default: those components return to the manifest's when they unmount.
- A sheet follows the keyboard, scrolls its focused input into sight, going up to a higher snap point if it must, and dismisses the keyboard as it closes. Inputs in it need nothing of their own for that.
- `closeLabel` names the close buttons for screen readers, since the library has no texts of its own.
- While a dialog or a sheet is open above the app, screen readers reach only the newest one, and the toasts. One that is closing is out of their reach.
- Every dialog and sheet has a slot of its own, so they are drawn in the order they opened, also when several open at once. A few empty slots are always ready: Android moves content into a slot only once that is on the screen.
- `BottomSheet` opens over the page, or in the nearest `BottomSheetHost`. There it pushes the content and the older sheets up by its height and a gap, and hides them from screen readers. A host inside another only lays out its content, and its sheets open in the outer one.
- A `BottomSheetHost` takes the safe areas and margins as `insets` and should reach the bottom of the screen: an open sheet follows the keyboard, which is measured from there.
- `snapPoints` are the heights a sheet rests at, in percent of its room. Without them it is as tall as its content.
- A sheet scrolls its own content. A pull down at the top drags the sheet, everything else scrolls. Content may scroll sideways by itself, but not up and down, except for the text of a `multiline` `TextField`.
- `onOpenChange(open, reason)` says why: `trigger`, `close`, `scrim`, `back` or `drag`. `close` is any button: the dialog's X, a sheet's handle, `DialogClose`, both of a `ConfirmDialog`. It does not tell saving from leaving, so a guard against losing changes asks on all of them, and the parent closes with `open` once the changes are saved or discarded. There are no events to cancel, as on the web. A parent refuses a close by leaving `open` at `true`, and a sheet dragged down rises again.
- `open` is `false` to close. `undefined` makes the overlay uncontrolled, which keeps its last state.
- Behind an open sheet or dialog everything blurs, older sheets and dialogs too, under a light tint and fine noise. The tokens `scrimColor`, `scrimOpacity`, `scrimBlur` and `scrimGrainOpacity` of `bottomSheet` and `dialog` set it. That is with high effects, on Android 12 and later and on iOS with the host's `blur`. Elsewhere a scrim is a darker tint, so `scrimOpacity` has two defaults.
- On Android the blur is React Native's `filter`, on what lies below a scrim: the app or a host's content, and each slot for modals. Where one scrim takes over from another their shares add up to one, so the page does not get sharper or more blurred for a moment. Those layers are views of their own on every platform, or starting a blur would move the app into a new one and take the focus from an input.
- React Native fades a blurred view out towards its edges, so the `OverlayHost` paints `palette.background` behind the app meanwhile. It needs the `ThemeProvider` around it for that.
- On iOS React Native blurs only behind an experimental flag, so there a scrim draws the component in `<OverlayHost blur={BlurBackdrop}>` under its tint. It gets the radius as a shared value and is animated with it, since the system's blur does not work in a view that is partly transparent. `BlurBackdrop` turns the radius into `expo-blur`'s strength. Apple documents no radius, so the conversion is a guess until a device shows it.
- `expo-blur` does not blur scrims on Android: there it blurs a copy of one wrapped view, so every open modal would need a wrapper, or a dialog would hide the sheet below it.
- Toasts are above all of that, so one wrapper is enough for them. It is `BlurBackdrop.Target`, which the `OverlayHost` puts around the app and the slots for modals on Android 12 and later. It stays there with low effects, or the app would mount anew as they change. A component of an app's own may have a `Target` too.
- `BlurBackdrop` is as strong on Android as the `filter` of a scrim with the same radius. `expo-blur` adds a tint there, which is kept too weak to see, and fine noise, which cannot be turned off.
- The noise is a tile that repeats, drawn from `theme.grain` once and while the app is idle. A modal that opens earlier gets its noise late.
- `Dialog` always opens over the page, also from a sheet or a `BottomSheetHost`. It is centred between the safe areas and above the keyboard, and scrolls its focused input into sight. When the content does not fit, the body scrolls; a long title and long button labels scroll within a share of their own, so every part stays in reach.
- `DialogClose` around a button closes the modal it is in, also when `allowDismissing` is off. Despite its name that may be a `BottomSheet` or a `DynamicModal` as well.
- `ConfirmDialog` runs `onOpenChange` first, then `onConfirm` or `onCancel`: the first after its confirm button, the second after every other way of closing it. Neither runs when the parent closes it with `open`.
- `DynamicModal` is a sheet on compact windows and a dialog from `medium`. It stays open when the window changes, and keeps its place: a question that opened after it, beside it or in it, stays above it and gets back first. Its children mount anew, so what they must not lose is kept above it, the `open` of a modal among them included. The portal, the state and the entry in `modalStack` belong to the `DynamicModal`, and only the sheet or the dialog in them is swapped. In a `BottomSheetHost` it holds a slot there and one over the page, since the sheet goes to the first and the dialog to the second.
- A plain sheet in a `BottomSheetHost` that opened after a `DynamicModal` is covered when that becomes a dialog, as dialogs are drawn above the host. Back still closes the sheet first.
- `<Toaster manager={createToastManager()}>` goes inside the `OverlayHost`, once per manager. The manager works outside React and before the `Toaster` mounts, and `useToastManager()` gives it to the `Toaster`'s children.
- Three toasts show at most, the newest in front. A press spreads the stack, and another closes it. While a screen reader runs it stays spread: a role for that press would need a text, and would hide the buttons in the toast.
- `add` with the id of an open toast changes the options it is given, in place, as in Base UI. The toast counts as new: its time starts, its haptic plays and it is announced. Its `onClose` stays, unless that `add` gives another; the old one then never runs. `update` changes only what it is given too, and starts the time again, but does not repeat the haptic. A changed text is announced.
- The time of a toast starts once it is among the three that show, and goes on if newer ones push it back. In Base UI it starts with `add`, so a toast could be gone before anyone saw it. It stops while a press has the stack spread, while a finger is on a toast and while the app is in the background.
- A preset restyles its kind of toast with `tokens`, so an error can have other colours than the rest.
- A toast blurs what is behind it, under its own colour and fine noise. The tokens `containerColor`, `containerBlur` and `containerGrainOpacity` of `toast` set it. That is with high effects and the host's `blur`, on iOS and on Android 12 and later. Elsewhere a toast is nearly opaque, so `containerColor` has two defaults. A solid colour hides the blur but not the noise, so a solid toast sets both to 0.
- A toast that fades behind others does not fade as a whole, as the system's blur on iOS does not work in a view that is partly transparent. Its colour and its content fade, and the radius of its blur follows.
- On Android a toast blurs only once it is measured in its slot. It is written inside the app and moved out natively, so one that is open on the app's first frame is inside the `Target` for a moment, and blurring what it is in itself would draw without end.
- An option of a toast beats its preset in `presets`, by its `type`, and a preset beats the `Toaster`. A `timeout` of 0 keeps a toast.
- A toast is at most a third as tall as the room on the screen, so a spread stack fits. A longer text is cut, and the buttons stay. It is announced in full. The room ends at the keyboard while that is open. Each text keeps a line, so with hardly any room, as in landscape with the keyboard open, a spread stack may still reach past the edge.
- `modalStack` lists the open overlays, latest last:

```ts
type ModalStack = {
  readonly size: number
  subscribe(listener: () => void): () => void
  closeTop(): void
  /** Starts a preview of closing the top one; `null` when it has none. */
  previewTop(): { progress(progress: number): void; commit(): void; cancel(): void } | null
}
```

- An overlay leaves the stack as it starts closing, so a second press on back goes to the one below it.
- By default the library handles Android's back button itself through `BackHandler`. `<OverlayHost back='external'>` turns that off for apps whose navigator reads `modalStack`, which is also how the back gesture preview works. `@uilim/navigation` accepts it as it is.

## Decisions

- **A new API, not the web one with a different renderer.** Handlers are `onPress` and `onValueChange`; there are no class names or DOM attributes.
- **Android's ripple on both platforms**, drawn by us, so pressing looks the same everywhere.
- **Our own sheet and not `@gorhom/bottom-sheet`**: ours pushes content up instead of covering it, and joins the back preview.
- **The ripple only watches touches.** Its gesture never activates, so the press stays with React Native's `Pressable` and a scroll can start on a button. It needs a `GestureHandlerRootView` above it.
- **The showcase is Storybook,** in `example/`, with a story per variant and state. CI builds it into an APK for the maintainer to try, since most of what matters here shows only on a device.
- **npm releases are staged.** CI hands a version to npm, and the maintainer approves it there, so no workflow or agent can publish alone.
- Hover is supported for iPad pointers and Android mice, but nothing depends on it. It comes from Gesture Handler, since React Native reports `onHoverIn` only on the web. Unlike the ripple's gesture it activates, so it is told not to cancel React Native's touches.

## Risks

- Screen readers: without `Modal`, the content behind an overlay is hidden from them by hand, differently on each platform. Only a device shows whether VoiceOver and TalkBack respect it.
- `autoFocus` in an overlay that is open on the app's first frame may not bring up Android's keyboard, as its content moves into the slot afterwards. No device has confirmed it.
- Android may leave out what a view draws outside of its own window layer, such as video and maps, when it blurs the app. No device has shown it yet.
- Android's blur fades a view out towards its edges. The app has a background against it, but a sheet under a dialog and the content of a `BottomSheetHost` do not, and may look see-through along the screen's edge.
- On Android 12 and later with the host's `blur`, the whole app sits in a view of `expo-blur`. No device has shown yet that touches, gestures and the keyboard work in it as before.

## Order

1. Repository setup, theme, `createStyles`.
2. `OverlayHost`, `Button`, text input, loader: enough to try the token system before 20 components copy it.
3. Blur and noise in scrims.
4. The remaining components, then Frost and glass.
