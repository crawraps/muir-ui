---
'@uilim/native-ui': minor
---

The scrims of sheets and dialogs blur what is behind them, under fine noise, with high effects on Android 12 and later. Their tint is lighter there. On iOS they do so once `OverlayHost` gets `blur={BlurBackdrop}` from the new entry point `@uilim/native-ui/blur`, which needs `expo-blur`. `scrimColor`, `scrimOpacity`, `scrimBlur` and `scrimGrainOpacity` restyle them, as tokens of `bottomSheet` and `dialog`. `OverlayHost` now needs a `ThemeProvider` above it, as the setup already shows.
