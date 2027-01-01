# Toast Blur and Noise Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toasts blur what is behind them, under noise, on iOS and on Android 12 and later, with strengths set by theme tokens.

**Architecture:** A toast draws the component in the `OverlayHost`'s `blur` under its own colour. On Android that component blurs a copy of one wrapped view, so the host wraps the app and its slots for modals in `BlurBackdrop.Target` and leaves the toasts outside. A toast is written inside that view and moved out natively, so it blurs only once it is measured in its slot.

**Tech Stack:** React Native 0.88, Reanimated 4.7, react-native-teleport 1.3, `expo-blur` 58 (optional), Jest with Testing Library.

**Spec:** `docs/superpowers/specs/2027-01-01-toast-blur-design.md`

## Global Constraints

- The library knows no app: no app names, texts, fonts or colours, and no storage of its own.
- The failing test comes first. Tests sit in `__tests__` beside what they test.
- Never run the example on a device or emulator, publish, or push. The maintainer does.
- `expo-blur` stays an optional peer, imported only from `/blur`. Nothing goes in `dependencies`.
- Animations use Reanimated only.
- Each public prop and token has a doc comment. Every length is in dp.
- `docs/design.md`, `README.md` and `skills/native-ui/SKILL.md` change in the same commit as the API they describe.
- With blur: `containerColor` is `palette.background` at `opacity.s`, `containerBlur` is `blur.m`, `containerGrainOpacity` is 0.15. Without: `containerColor` at `opacity.xl`, no blur, no noise.
- Scrims do not change, on any platform.
- Code style: Biome, no semicolons, single quotes, comments only for what the code cannot say.

## Review Focus

- A toast is open on the app's first frame on Android. It is then still inside the view that it blurs, which would draw itself without end and crash the app. It must not blur until it is in its slot (Task 2).
- `effectsQuality` changes while a toast is open: its look changes and back, and neither the app nor the toast mounts anew (Tasks 1 and 3).
- An Android app passes a `blur` component of its own, without a `Target`: toasts look as today and nothing is wrapped (Task 1).
- `update` gives an open toast a preset with a solid colour and both new tokens at 0: blur and noise go (Task 3).
- The fourth toast, which waits out of sight, and a negative `containerBlur` cost no blur (Task 3).

## Files

| File | Responsibility |
| --- | --- |
| Create `src/shared/overlay/model/use-in-slot.ts` | Tells when a toast has been moved to its slot |
| Create `src/shared/overlay/ui/noise.tsx` | The repeated noise, moved out of `scrim.tsx` |
| Create `src/shared/overlay/ui/blurred-fill.tsx` | Blur, colour and noise that fill a small overlay |
| Modify `src/shared/overlay/ui/blur-backdrop.tsx`, `model/properties.ts` | `Target`, and the strength on Android |
| Modify `src/shared/overlay/ui/overlay-host.tsx`, `model/scrim-effects.ts` | The wrapper, and who blurs with it |
| Modify `src/shared/overlay/ui/overlay-portal.tsx`, `index.ts` | The wait for the slot |
| Modify `src/components/toast/config/tokens.ts`, `model/properties.ts`, `model/use-toast-motion.ts`, `ui/toast.tsx` | The tokens and the look |

---

### Task 1: The source of the blur on Android

**Files:**
- Modify: `src/shared/overlay/model/properties.ts`, `src/shared/overlay/model/scrim-effects.ts`, `src/shared/overlay/ui/blur-backdrop.tsx`, `src/shared/overlay/ui/overlay-host.tsx`, `src/index.ts` if it lists the types one by one
- Test: `src/shared/overlay/__tests__/blur-backdrop.test.tsx`, `src/shared/overlay/__tests__/overlay-host.test.tsx`
- Docs: `docs/design.md`, `README.md`, `skills/native-ui/SKILL.md`, `.changeset/toast-blur.md`

**Interfaces:**
- Produces:
  - `BlurBackdropProps` gains `target?: RefObject<ViewInstance | null>`, what to blur on Android
  - `interface BlurTargetProps { ref: Ref<ViewInstance>; style: StyleProp<ViewStyle>; children: ReactNode }`
  - `type BlurComponent = ComponentType<BlurBackdropProps> & { Target?: ComponentType<BlurTargetProps> }`, the type of `OverlayHostProps['blur']`
  - `BlurBackdrop.Target`, which is `expo-blur`'s `BlurTargetView`
  - `ScrimEffects` gains `target: RefObject<ViewInstance | null> | null` and `fills: boolean`, whether something small can blur just what is behind it
  - `targetOf(Backdrop: BlurComponent | null): BlurComponent['Target'] | null`, `null` but on Android 12 and later

- [ ] **Step 1: Write the failing tests**

`blur-backdrop.test.tsx`, with `BlurTargetView` added to the mock of `expo-blur`:
- `on Android it is as strong as a filter with that radius`: with `Platform.OS` `android` and a density of 3, a radius of 16 gives `blurReductionFactor` 0.1 and an `intensity` close to 2.057, and 0 gives 0. At a density of 1, 16 gives close to 0.671.
- `on Android it blurs its target`: `blurTarget` is the ref in `target`, and `blurMethod` is `dimezisBlurViewSdk31Plus`.
- `on iOS neither is set`.

`overlay-host.test.tsx`, with a `Backdrop` that has a `Target` rendering `<View testID='target' {...props} />`:

| Platform | `blur` | Wrapped |
| --- | --- | --- |
| Android 31, `high` | with a `Target` | yes |
| Android 31, `low` | with a `Target` | yes |
| Android 31 | without a `Target`, or left out | no |
| Android 30 | with a `Target` | no |
| iOS | with a `Target` | no |

- `the wrapper holds the app and the slots for modals, and not the one for toasts`
- `the app stays mounted as the effects change`: `Mounts` ran once after `high` to `low` to `high`.
- `fills` is `true` on Android 31 with `high` and a `Target`, and on iOS with `high` and any component. It is `false` in every other row.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay`
Expected: FAIL, no `target` and no `Target`

- [ ] **Step 3: Implement**

The strength on Android, so that it equals React Native's `filter: [{ blur }]`, which scrims use:

```ts
// React Native's own conversion from a sigma to Android's radius
const sigma = radius * density
const pixels = sigma > 0.5 ? (sigma - 0.5) / 0.57735 : 0
// Expo draws a radius of `intensity / blurReductionFactor * 4`, and a tint as strong as `intensity`. The low factor keeps the tint out
const intensity = (pixels / 4) * 0.1
```

`OverlayHost` holds the ref, and wraps the app's two layers and `ModalSlotHosts` in the `Target` with `style={styles.app}`. The toast slot stays beside it. The wrapper does not depend on `effectsQuality`.

- [ ] **Step 4: Update the docs and the changeset**

`OverlayHostProps['blur']`'s comment, `docs/design.md` (the lines on `expo-blur` and Android, and the entry point table), the README and the skill say that `blur` is for toasts on Android too, and that scrims there need nothing. The changeset is `minor`.

- [ ] **Step 5: Run the tests, then commit**

Run: `bun run test && bun run typecheck && bun run lint`
Expected: PASS

```bash
git add -A src docs/design.md README.md skills .changeset && git commit -m "feat: give toasts something to blur on Android"
```

### Task 2: Wait until a toast is in its slot

**Files:**
- Create: `src/shared/overlay/model/use-in-slot.ts`
- Modify: `src/shared/overlay/ui/overlay-portal.tsx`, `src/shared/overlay/model/scrim-effects.ts`, `src/shared/overlay/index.ts`
- Test: `src/shared/overlay/__tests__/use-in-slot.test.tsx`

**Interfaces:**
- Consumes: `ScrimEffects.target` and `fills` from Task 1
- Produces:
  - `useInSlot(view: RefObject<ViewInstance | null>, waits: boolean): boolean`
  - `IN_PLACE = -10_000`, the `left` of a toast portal that waits
  - `useFills(): boolean`, for what is inside an `OverlayPortal` with `layer='toast'`: `fills`, and in its slot

- [ ] **Step 1: Write the failing tests**

With fake timers and a `measureInWindow` that the test sets:
- `is false while the view is measured in place, and true once it is in its slot`: `x` of -10000 for three frames gives `false`, then `x` of 0 with a width of 400 gives `true`.
- `a view without a size is not there yet`: `0, 0, 0, 0` gives `false`.
- `stops measuring once it is there, and as it unmounts`: no more calls in later frames.
- `does not wait where nothing is wrapped`: with `waits` `false` it is `true` at once and never measures.
- `useFills` is `false` in a toast on Android until it is in its slot, then `true`; on iOS it is `true` at once.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay -t slot`
Expected: FAIL, no `use-in-slot`

- [ ] **Step 3: Implement**

`useInSlot` measures in `requestAnimationFrame` until it is there. `waits` is `target !== null`. The toast's `Portal` gets `left: IN_PLACE` besides its opacity of 0, only if it waits. Modals keep their portal as it is.

The comment on `useInSlot` says why: teleport moves a view natively, a moment after it mounts on the app's first frame, and tells JavaScript nothing. Until then the toast is inside the view that it blurs, and would draw itself without end. Teleport measures from the slot only after the move, so a position far outside means that it has not happened. Its size is no sign, as it takes the slot's beforehand.

- [ ] **Step 4: Run the tests, then commit**

Run: `bun run test && bun run typecheck && bun run lint`
Expected: PASS

```bash
git add src/shared/overlay && git commit -m "feat: tell when a toast is in its slot"
```

### Task 3: Frosted toasts

**Files:**
- Create: `src/shared/overlay/ui/noise.tsx`, `src/shared/overlay/ui/blurred-fill.tsx`
- Modify: `src/shared/overlay/ui/scrim.tsx`, `src/shared/overlay/index.ts`, `src/components/toast/config/tokens.ts`, `src/components/toast/model/properties.ts`, `src/components/toast/model/use-toast-motion.ts`, `src/components/toast/ui/toast.tsx`, `example/src/stories/toaster.stories.tsx`
- Test: `src/shared/overlay/__tests__/blurred-fill.test.tsx`, `src/components/toast/__tests__/toaster.test.tsx`
- Docs: `docs/design.md`, `README.md`, `skills/native-ui/SKILL.md`, `.changeset/toast-blur.md`

**Interfaces:**
- Consumes: `useFills()` from Task 2, `useScrimEffects()` with `grain`, `Backdrop` and `target`
- Produces:
  - `Noise({ grain: GrainTile; opacity: number })`, moved as it is
  - `BlurredFill({ color: string; blur: number; grainOpacity: number; opacity: SharedValue<number> })`, which fills its parent
  - `ToastTokens` gains `containerBlur: number` and `containerGrainOpacity: number`
  - `useToastTokens(overrides, blurs?: boolean)`
  - `useToastMotion` returns `opacity: SharedValue<number>` too

- [ ] **Step 1: Write the failing tests**

`blurred-fill.test.tsx`:
- `draws the blur, and over it the colour with the noise`: in that order, with the blur outside the coloured view.
- `the blur's radius follows the opacity`: a blur of 16 gives 8 at 0.5 and 0 at 0, and the coloured view has the opacity itself.
- `passes the target on`
- `has no blur for 0 and for -4, and no noise for 0`
- `without fills it is only the colour`

`toaster.test.tsx`:
- `looks as before without blur`: the fill is `palette.background` at `opacity.xl`, with no blur and no noise.
- `is frosted where it can be`: on iOS with `high` and a `blur`, the fill is at `opacity.s`, the radius is 16, and the noise has an opacity of 0.15.
- `a preset and the theme restyle it`: `containerBlur` 24 from the theme, and 0 for both from a preset with its own `containerColor`, draw just that.
- `update to a solid preset takes the blur and the noise away`, without mounting the toast's content anew.
- `changes with the effects while it is open`: `high` to `low` to `high`, and the content mounted once.
- `the one that waits out of sight does not blur`: with four toasts, the oldest has a radius of 0.
- Helpers: `placeOf` reads the opacity from the fill. The expected values stay as they are.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay src/components/toast`
Expected: FAIL, no `BlurredFill`

- [ ] **Step 3: Implement**

- `BlurredFill` is the first child of the toast, under its `Pressable`. Its coloured view takes touches, for the reason given in `scrim.tsx`.
- The toast itself loses `backgroundColor` and `opacity`, and keeps its radius and `overflow: 'hidden'`, which clip the blur.
- The opacity of the content is `contentOpacity * opacity`.

- [ ] **Step 4: Stories, docs and changeset**

- Stories: `Frosted`, with a long page of coloured rows to scroll behind a stack of three that stays, and `FrostedTokens`, with sliders for `containerBlur` and `containerGrainOpacity` and a solid preset.
- `docs/design.md`: a bullet in the toast section on the look, the two defaults and the fade in parts; one on the wait for the slot; a risk for the wrapper around the app.
- README: the toast section shows the two tokens and how to make a solid toast.
- Skill: the same in the toast section, short.
- Changeset: the two tokens, the new default of `containerColor` with blur, and that a solid preset should set both to 0.

- [ ] **Step 5: Run everything, then commit**

Run: `bun run check`, then in `example/`: `STORYBOOK_ENABLED=true bunx expo export --platform android --platform ios --output-dir /tmp/opencode/export`
Expected: exit 0 for both

```bash
git add -A src example/src docs/design.md README.md skills .changeset && git commit -m "feat: blur and noise in toasts"
```

## After the last task

Give the maintainer the spec's device checklist. First on it: start the app on Android with a toast that is added before the first frame, since that is the case that could crash.
