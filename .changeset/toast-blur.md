---
'@uilim/native-ui': minor
---

The `blur` of `OverlayHost` is for toasts too, on iOS and on Android 12 and later. There `BlurBackdrop.Target` goes around the app, as `expo-blur` can only blur what is in it. A component of your own needs a `Target` for that as well, and works without one on iOS.
