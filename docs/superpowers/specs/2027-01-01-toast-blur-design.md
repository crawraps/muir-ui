# Blur and noise in toasts: design

## Why

Scrims blur what is behind a modal, but a toast is still a nearly opaque box. It should look like frosted glass, as in the web library: what is under it shows through blurred, with fine noise, clipped to its rounded shape. The rest of the screen stays sharp.

## Not in this change

- Blur below Android 12.
- `theme.glass`, `Frost`, and blur in other components.
- Scrims. They stay as they are, and need nothing installed on Android.

## What an app sees

`containerColor` of `toast` gets a second default, and there are two new tokens. They are set in `theme.components`, or with `tokens` in a preset.

| Token | With blur | Without blur |
| --- | --- | --- |
| `containerColor` | `palette.background` at `opacity.s` (36%) | at `opacity.xl` (88%), as today |
| `containerBlur` | `blur.m` (16 dp) | not used |
| `containerGrainOpacity` | 0.15 | not used |

The values are the web library's. An app's own `containerColor` applies in both cases. A `containerBlur` of 0 turns off only the blur, and a `containerGrainOpacity` of 0 only the noise. A preset with a solid colour hides the blur but still gets the noise, so it should set both to 0.

| | `effectsQuality: 'high'` | `'low'` |
| --- | --- | --- |
| Android 12 and later with `blur` | Blur and noise | As today |
| Android 12 and later without `blur` | As today | As today |
| Below Android 12 | As today | As today |
| iOS with `blur` | Blur and noise | As today |
| iOS without `blur` | As today | As today |

The setup is the same on both platforms: install `expo-blur` and pass `<OverlayHost blur={BlurBackdrop}>`. An Android app that passes it already gets frosted toasts with the update.

## Approaches

1. **`expo-blur` on Android too. Picked.** It blurs a copy of one wrapped view. That ruled it out for scrims, where every open modal would need a wrapper. Toasts are above everything, so one wrapper is enough. It costs one more native view around the app, and Expo's view adds some noise and tint of its own.
2. **An Android view of our own.** Nothing to install and exact control, but the library would ship and maintain native code for the first time. It can replace the first later without a change for apps.
3. **iOS only.** No cost, and no frosted toasts on Android.

React Native alone cannot blur only what is behind a view.

## How it works

**The source on Android.** `BlurBackdrop` carries the wrapper that `expo-blur` needs, as `BlurBackdrop.Target`. On Android 12 and later the `OverlayHost` puts it around the app and the slots for modals, and leaves the toasts outside. It is there whatever `effectsQuality` is, since adding it later would mount the app anew. A component of an app's own works without a `Target`: its toasts then blur on iOS only.

**The wait for the slot.** A toast is written inside the app and moved natively to the slot for toasts. One that is open on the app's first frame is inside the source for a moment, and a blur of what it is in itself draws without end and crashes the app. So on Android a toast blurs only once it is measured in its slot, and looks as it does today until then.

**The toast.** Its parts, from the back:

1. The blur, clipped to the toast's shape.
2. The container's colour, with the noise in it. It is the same noise as in a scrim.
3. The content.

The system's blur on iOS does not work in a view that is partly transparent. So a toast that fades in or out behind others no longer fades as a whole: its colour and content do, and the radius of its blur follows. Without blur it looks as it does today.

**Radius.** On Android it is turned into the strength that gives the same blur as a scrim with that value. `expo-blur`'s own tint is kept as weak as it allows. On iOS the conversion is the one scrims use.

**Stacks.** On iOS the front toast blurs the ones behind it too. On Android the source holds no toasts, so the front one shows only the blurred app and covers the others. Their edges look out from under it on both.

## Tests

Written first, beside what they test:

- Tokens: both defaults of `containerColor`, and overrides from the theme and a preset.
- Toast: blur and noise for each row of the table above; each turned off by 0; the fade of a toast behind others; presses, swipes and the buttons as before.
- Host: the `Target` holds the app and the modals and not the toasts; the app mounts once when `effectsQuality` changes; a component without a `Target`; iOS and older Androids get no wrapper.
- `BlurBackdrop`: the strength for a radius on Android at different densities, and its source.

## Also changes

- `docs/design.md`, the README and `skills/native-ui/SKILL.md`, in the same commit as the API.
- A changeset.
- Toaster stories with a busy page behind the toasts, over a sheet, and with the tokens.

## To check on a device

- Android: the app starts with a toast that was added before its first frame, and the toast is frosted a moment later.
- Android: touches, scrolling, sheets and the keyboard work as before inside the new wrapper.
- Scrolling stays smooth under one toast, and under a spread stack of three.
- The text is readable over busy and bright content, in light and dark.
- The blur follows a toast that is swiped, and the collapsed stack looks right at its edges.
- Expo's own noise and tint on Android do not look too strong beside ours.
- iOS: toasts behind others fade without the blur flashing.
