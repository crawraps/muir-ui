# @uilim/native-ui

## 0.2.0

### Minor Changes

- 1e4ee94: The scrims of sheets and dialogs blur what is behind them, under fine noise, with high effects on Android 12 and later. Their tint is lighter there. On iOS they do so once `OverlayHost` gets `blur={BlurBackdrop}` from the new entry point `@uilim/native-ui/blur`, which needs `expo-blur`. `scrimColor`, `scrimOpacity`, `scrimBlur` and `scrimGrainOpacity` restyle them, as tokens of `bottomSheet` and `dialog`. `OverlayHost` now needs a `ThemeProvider` above it, as the setup already shows.

## 0.1.0

### Minor Changes

- f2e7240: The first components: `Button`, `Group`, `TextField`, `List` with its rows, `Pane`, `Spinner` and `Flame`, and over the app `BottomSheet`, `Dialog`, `ConfirmDialog`, `DynamicModal` and `Toaster`. `OverlayHost` draws those above the app. Each is restyled with typed tokens, for one component or for all of them in the theme.
