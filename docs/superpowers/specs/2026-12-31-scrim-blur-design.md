# Blur and noise in scrims: design

## Why

While a sheet, a dialog or a `DynamicModal` is open, what is behind it should be blurred, under fine noise, with strengths the theme sets. The web library does this already. Here a scrim is only a flat tint: `theme.blur` and `theme.grain` exist, but nothing reads them.

## Goals

- The scrims of `BottomSheet`, `Dialog`, `ConfirmDialog` and `DynamicModal` blur what is behind them and draw noise over it.
- Everything below the newest scrim blurs, older sheets and dialogs included.
- An app sets the blur, the noise, the colour and the opacity per component.
- Apps that do not want Expo need no new package.

## Not in this change

- Toasts, `theme.glass` and `Frost`.
- Exact blur radii on iOS.
- Blur below Android 12.

## What an app sees

Four new tokens on `bottomSheet` and `dialog`, set in `theme.components`, or with `tokens` on one modal (`sheetTokens` for the sheet of a `DynamicModal`):

| Token | Dialog | Bottom sheet | Without blur |
| --- | --- | --- | --- |
| `scrimColor` | `palette.scrim` | `palette.scrim` | the same |
| `scrimOpacity` | `opacity.xs` (0.14) | 0.12 | `opacity.s` (0.36), as today |
| `scrimBlur` | `blur.m` (16) | `blur.m` (16) | not used |
| `scrimGrainOpacity` | 0.1 | 0.07 | not used |

The values are the web library's. An app picks another step of the theme's blur scale with a function:

```tsx
components: {
  dialog: theme => ({ scrimBlur: theme.blur.l }),
  bottomSheet: theme => ({ scrimBlur: theme.blur.s }),
}
```

On iOS the app also hands over the blur, from an entry point with `expo-blur` as an optional peer:

```tsx
import { BlurBackdrop } from '@uilim/native-ui/blur'

<OverlayHost blur={BlurBackdrop} closeLabel='Close'>
```

| | `effectsQuality: 'high'` | `'low'` |
| --- | --- | --- |
| Android 12 and later | Blur and noise, with nothing to install | Today's tint |
| Below Android 12 | Today's tint | Today's tint |
| iOS with `blur` | Blur and noise | Today's tint |
| iOS without `blur` | Today's tint | Today's tint |

- An app's own `scrimOpacity` applies with and without blur.
- A sheet with `scrim={false}` has no tint, blur or noise. It still catches presses, as today.
- A `scrimBlur` of 0 turns off only the blur, and a `scrimGrainOpacity` of 0 only the noise.
- Blur and noise come and go with the modal's progress, so they follow a drag and the back preview.

## Approaches

1. **React Native's `filter` on Android and `expo-blur` on iOS. Picked.** Exact radii on Android with nothing to install, and stacked modals blur correctly. It costs two code paths, and approximate radii with a slight tint on iOS.
2. **`expo-blur` on both.** One library, but Android draws a blurred copy of one wrapped view. Each open modal would need a wrapper of its own, or a dialog would hide the sheet below it.
3. **React Native's `filter` on both.** No package at all, but on iOS it needs an experimental native flag, and moves the whole app into a SwiftUI container while it is blurred.

## How it works

**Android.** The blur is put on the layers behind a scrim, not on the scrim. The layers are the app's view in the `OverlayHost`, the content in a `BottomSheetHost`, and each modal slot. A scrim reports its radius along with its progress. A layer's radius is the sum, over the scrims above it in the same host, of `radius × progress × uncovered`. `uncovered` is what newer scrims leave to it, which the tint uses already. So the blur stays steady while a dialog opens over a sheet, and does not add up.

A layer has no `filter` while nothing covers it. React Native's blur fades out towards the edges of a view, so the `OverlayHost` paints `palette.background` behind the app while it is blurred.

**iOS.** The scrim draws the `blur` component under its tint. The system's blur stops working in a view that is partly transparent, so it is a sibling of the tint, and its strength is animated instead of its opacity. It sees everything below it by itself. `BlurBackdrop` turns a radius into `expo-blur`'s strength of 1 to 100.

**Noise.** A square tile of coloured specks, `grain.tileSize` wide and seamless, repeated over the scrim. `react-native-svg` has no noise filter, so the tile is computed in JavaScript from `theme.grain`, with the web's formula for colour and transparency, and encoded as a PNG data URI. Making it all at once took 60 to 110 ms on a server, so the `OverlayHost` makes it ahead, in small steps while the app is idle, and only where scrims blur. It is kept until `grain` changes. A modal that opens before it is ready shows its noise once it is.

## Tests

Written first, beside what they test:

- Tokens: the defaults with and without blur, and an override from the theme and from `tokens`.
- Scrim: tint, noise and blur for each row of the table above, and none of them with `scrim={false}`.
- Layers: the radius with one modal, during a dialog opening over a sheet, and after closing; the older sheet blurs too; a `BottomSheetHost` blurs only its own content.
- Noise: the same `grain` gives the same tile, its edges meet, and the PNG is valid.
- Existing scrim behaviour: presses, labels, and hiding from screen readers.

## Also changes

- `docs/design.md`, the README and `skills/native-ui/SKILL.md`, in the same commit as the API.
- `package.json`: the `./blur` export and the optional `expo-blur` peer. The example installs it.
- A changeset, and stories for the tokens and for a dialog over a sheet.

## To check on a device

Tests cannot show these. The maintainer checks them in the example:

- Dragging a sheet stays smooth with blur, also over a long list.
- An input keeps its focus and keyboard when the blur starts and ends.
- The edges of the screen on Android.
- How close iOS comes to Android at the same `scrimBlur`.
- Video and maps behind a scrim, which may not blur on Android.
- How coarse the noise looks on dense screens, and whether making the tile is felt just after the app starts.

## Left to the builder

File names, how the tile is computed quickly enough, and the conversion from radius to `expo-blur`'s strength.
