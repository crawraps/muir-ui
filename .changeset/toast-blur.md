---
'@uilim/native-ui': minor
---

The `blur` of `OverlayHost` is for toasts too, on iOS and on Android 12 and later. There `BlurBackdrop.Target` goes around the app, as `expo-blur` can only blur what is in it. A component of your own needs a `Target` for that as well, and works without one on iOS.

With it, toasts blur what is behind them under fine noise while effects are high. The new tokens `containerBlur` and `containerGrainOpacity` of `toast` set the strengths. The default `containerColor` is more transparent there, and the same as before everywhere else. A preset with a solid `containerColor` should set both new tokens to 0, or it gets the noise.
