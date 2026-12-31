# Scrim Blur and Noise Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scrims of sheets, dialogs and dynamic modals blur what is behind them and draw noise over it, with strengths set per component in the theme.

**Architecture:** On Android 12 and later, every layer behind a scrim (the app, a host's content, each modal slot) sits in a view with an animated `filter: [{ blur }]`, whose radius comes from the scrims above it. On iOS the scrim draws a component the app passes to `OverlayHost`, made with `expo-blur`. Noise is a repeating PNG tile, computed from `theme.grain` while the app is idle.

**Tech Stack:** React Native 0.88, Reanimated 4.7, react-native-teleport 1.3, `expo-blur` 58 (optional, iOS), Jest with Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-31-scrim-blur-design.md`

## Global Constraints

- The library knows no app: no app names, texts, fonts or colours, and no storage of its own.
- The failing test comes first. Tests sit in `__tests__` beside what they test.
- Never run the example on a device or emulator, publish, or push. The maintainer does.
- `expo-blur` is an optional peer dependency. Nothing goes in `dependencies`.
- Animations use Reanimated only.
- Each public prop and token has a doc comment. Every length is in dp.
- `docs/design.md`, `README.md` and `skills/native-ui/SKILL.md` change in the same commit as the API they describe.
- Without blur, a scrim looks as it does today: `palette.scrim` at `opacity.s`, no noise.
- Code style: Biome, no semicolons, single quotes, comments only for what the code cannot say.

## Review Focus

- The scheme changes while a modal is open: the new tint, blur and noise apply, and the modal's content does not mount anew (Task 4).
- A modal unmounts halfway through its animation: the app behind it is sharp again (Task 3).
- `effectsQuality` changes while a modal is open: the scrim changes to the tint and back, and the app's content does not mount anew (Task 3).
- A person picks `high` on Android 11: today's tint, not a faint one without blur (Task 2).
- Odd theme values: a fractional or zero `tileSize`, zero `octaves`, and a negative `scrimBlur` do not throw, and draw nothing where nothing makes sense (Tasks 1 and 3).

## Files

| File | Responsibility |
| --- | --- |
| Create `src/shared/overlay/lib/draw-grain.ts` | The tile's pixels, in steps |
| Create `src/shared/overlay/lib/encode-png.ts` | RGBA pixels to a PNG data URI |
| Create `src/shared/overlay/model/use-grain-tile.ts` | Runs the steps while idle and keeps the tile |
| Create `src/shared/overlay/model/scrim-effects.ts` | How scrims blur here, as a context |
| Create `src/shared/overlay/lib/blur-behind.ts` | The blur of each layer |
| Create `src/shared/overlay/ui/blurred-layer.tsx` | A view that blurs with the scrims above it |
| Create `src/blur.ts`, `src/shared/overlay/ui/blur-backdrop.tsx` | The `/blur` entry point |
| Modify `src/shared/overlay/ui/scrim.tsx`, `overlay-host.tsx`, `modal-slot-hosts.tsx`, `model/use-modal-host.ts`, `model/overlay-context.ts`, `model/properties.ts`, `index.ts` | Scrims, layers and registration |
| Modify the tokens and types of `bottom-sheet` and `dialog`, `bottom-sheet.tsx`, `bottom-sheet-host.tsx`, `dialog-frame.tsx` | The four tokens and their use |

---

### Task 1: The noise tile

**Files:**
- Create: `src/shared/overlay/lib/encode-png.ts`, `src/shared/overlay/lib/draw-grain.ts`, `src/shared/overlay/model/use-grain-tile.ts`
- Test: `src/shared/overlay/lib/__tests__/draw-grain.test.ts`, `src/shared/overlay/__tests__/use-grain-tile.test.tsx`

**Interfaces:**
- Consumes: `Grain` from `src/theming`
- Produces:
  - `encodePng(pixels: Uint8Array, size: number): string`: RGBA rows, `size` pixels square, to `data:image/png;base64,…`
  - `drawGrain(grain: Grain): Generator<void, Uint8Array | null>`: `null` when there is nothing to draw
  - `useGrainTile(grain: Grain, enabled: boolean): GrainTile | null`, with `interface GrainTile { uri: string; size: number }`

- [ ] **Step 1: Write the failing tests**

`draw-grain.test.ts`, with `drain(generator)` running it to its return value and `grain = defaultTheme.grain`:
- `the same grain gives the same tile`: two drains are equal, with a length of `160 * 160 * 4`.
- `is drawn in steps`: more than 4 yields.
- `is no more opaque than its opacity`: the highest alpha is above 0 and at most `Math.round(0.6 * 255)`.
- `its edges meet`: with `{ ...grain, frequency: 0.05, octaves: 1 }`, the mean absolute difference in red between the last and the first column is at most 1.5 times that between columns 0 and 1. The same for rows.
- `it.each` for `tileSize: 0`, `octaves: 0`, `opacity: 0`, `frequency: 0`: returns `null`.
- `tileSize: 10.4` gives `10 * 10 * 4` bytes.
- `encodePng`: decode the base64 and expect the PNG signature `89 50 4e 47 0d 0a 1a 0a`; width and height 160 in `IHDR`; `zlib.inflateSync` of the `IDAT` data gives the pixels, with a 0 before each row; each chunk's CRC equals `zlib.crc32` of its type and data. Use a size of 160, so the data needs more than one stored block.

`use-grain-tile.test.tsx`, with `globalThis.requestIdleCallback` and `cancelIdleCallback` replaced by a queue the test runs by hand:
- `is null until its steps ran while idle`, then `{ uri: expect.stringMatching(/^data:image\/png;base64,/), size: 160 }`.
- `asks for no time while not enabled`: the queue stays empty.
- `keeps the tile for a new object with the same values`, and makes another once `opacity` changes.
- `stops when it unmounts`: the queue is empty afterwards.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay -t grain`
Expected: FAIL, cannot find the modules

- [ ] **Step 3: Implement `encodePng`**

Colour type 6, 8 bits, filter 0 on each row. `IDAT` is a zlib stream of stored blocks of at most 65,535 bytes, closed by Adler-32. Build the binary string in pieces of 8,192 bytes for `btoa`.

- [ ] **Step 4: Implement `drawGrain`**

Value noise from a fixed seed, so the tile is always the same. Each of the four channels sums `octaves` layers, halving the amplitude and doubling the cells each time. A layer has `max(1, round(size * frequency * 2 ** octave))` cells across and wraps, which makes the tile seamless. Yield after each layer. With `n` as a channel's noise, 0–1, the web's formula gives:

```ts
colour = clamp(3 * n - 1)
alpha = grain.opacity * clamp((n - 0.42) * 3.4)
```

`size` is `Math.round(tileSize)`.

- [ ] **Step 5: Implement `useGrainTile`**

One step of the generator per idle callback, then `encodePng` in one of its own. Keep the last tile at module level, keyed by the four values of `grain`, so several hosts and remounts share it.

- [ ] **Step 6: Run the tests, then commit**

Run: `bun run test src/shared/overlay && bun run typecheck && bun run lint`
Expected: PASS

```bash
git add src/shared/overlay && git commit -m "feat: draw the theme's grain as a tile"
```

### Task 2: What a scrim draws

**Files:**
- Create: `src/shared/overlay/model/scrim-effects.ts`
- Modify: `src/shared/overlay/ui/scrim.tsx`, `src/shared/overlay/ui/overlay-host.tsx`, `src/shared/overlay/index.ts`
- Test: `src/shared/overlay/__tests__/scrim.test.tsx`, `src/shared/overlay/__tests__/overlay-host.test.tsx`

**Interfaces:**
- Consumes: `useGrainTile`, `GrainTile` from Task 1
- Produces:
  - `interface ScrimEffects { blurs: 'layers' | null; grain: GrainTile | null }` (Task 5 adds `'backdrop'`)
  - `ScrimEffectsContext`, by default `{ blurs: null, grain: null }`, and `useScrimEffects(): ScrimEffects`
  - `useHostEffects(): ScrimEffects`, called by `OverlayHost` only
  - `ScrimProps` gains `grainOpacity?: number`. `color` stays and is the final colour.

- [ ] **Step 1: Write the failing tests**

In `scrim.test.tsx`, the tint moves from the root to a child. Give the existing colour and progress tests a `tint()` helper that finds the view with a `backgroundColor`, and keep what they expect. Add, inside a `ScrimEffectsContext` of `{ blurs: 'layers', grain: { uri: 'data:tile', size: 160 } }`:
- `draws noise where it blurs`: with `grainOpacity={0.1}`, an `Image` with `resizeMode` `repeat`, a source of `{ uri: 'data:tile', width: 160, height: 160 }` and an opacity of 0.1, inside the tint, so it fades along.
- `draws no noise` with `blurs: null`, with `grain: null`, with `grainOpacity` 0 and without it.

In `overlay-host.test.tsx`, wrap the `host` helper in a `ThemeProvider`, as the theme is now needed there. Add a probe that shows `useScrimEffects().blurs`, with `Platform.OS` replaced as in `bottom-sheet.test.tsx:782` and `Platform.Version` likewise:

| OS, version | `defaultEffectsQuality` | `blurs` |
| --- | --- | --- |
| android 31 | `high` | `layers` |
| android 31 | `low` | `null` |
| android 30 | `high` | `null` |
| ios | `high` | `null` |

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay`
Expected: FAIL, no `ScrimEffectsContext`

- [ ] **Step 3: Implement**

`useHostEffects` reads the platform while rendering, and calls `useGrainTile(theme.grain, blurs !== null)`. `OverlayHost` provides its memoised result around everything it draws.

`Scrim`'s root is a plain view with `collapsable={false}` and the `pointerEvents` of today. In it are the animated tint, with the noise inside, and above it the `Pressable`. The tint takes touches: on Android, Gesture Handler stops at a view without a handler only if it has a background. The `Image` has `fadeDuration={0}` and is hidden from screen readers.

- [ ] **Step 4: Run the tests, then commit**

Run: `bun run test && bun run typecheck && bun run lint`
Expected: PASS, the sheets' `only the newest one shows` included

```bash
git add src/shared/overlay && git commit -m "feat: draw noise in a scrim"
```

### Task 3: Blur the layers behind a scrim

**Files:**
- Create: `src/shared/overlay/lib/blur-behind.ts`, `src/shared/overlay/ui/blurred-layer.tsx`
- Modify: `src/shared/overlay/model/overlay-context.ts`, `src/shared/overlay/model/use-modal-host.ts`, `src/shared/overlay/ui/modal-slot-hosts.tsx`, `src/shared/overlay/ui/overlay-host.tsx`, `src/shared/overlay/ui/scrim.tsx`, `src/shared/overlay/index.ts`, `src/components/bottom-sheet/ui/bottom-sheet-host.tsx`
- Test: `src/shared/overlay/lib/__tests__/blur-behind.test.ts`, `src/shared/overlay/__tests__/blurred-layer.test.tsx`

**Interfaces:**
- Consumes: `useScrimEffects` from Task 2
- Produces:
  - `blurBehind(scrims: readonly { blur: number; shown: number }[]): number[]`, a worklet. `shown` is progress times `uncovered`. Entry `i` is the blur of what lies right behind scrim `i`: the sum of `blur * shown` from `i` up. It has one more entry than there are scrims, the last 0.
  - `ModalPlaces.addScrim(index: number, scrim: { progress: SharedValue<number>; blur: number }): () => void`
  - `ModalPlaces.behind: SharedValue<number[]>`, from `blurBehind`
  - `BlurredLayer({ places, index, ...viewProps })`, where `index` is the slot whose scrim is the lowest above it: 0 for the app and a host's content, `slot + 1` for a slot
  - `ScrimProps` gains `blur?: number`, in dp

- [ ] **Step 1: Write the failing tests**

`blur-behind.test.ts`:

```ts
expect(blurBehind([])).toEqual([0])
expect(blurBehind([{ blur: 16, shown: 1 }])).toEqual([16, 0])
// A dialog half open over a sheet: the app stays as blurred as before
expect(blurBehind([{ blur: 16, shown: 0.5 }, { blur: 16, shown: 0.5 }])).toEqual([16, 8, 0])
expect(blurBehind([{ blur: 16, shown: 0 }, { blur: 24, shown: 1 }])).toEqual([24, 24, 0])
expect(blurBehind([{ blur: -4, shown: 1 }])).toEqual([0, 0])
```

`blurred-layer.test.tsx`, on Android 31, with modals made of an `OverlayPortal` around a `Scrim` with `blur={16}` and a `progress` the test sets. Read each layer's `jestAnimatedStyle.value.filter`:
- `blurs the app with the progress of a modal`: `[]` with none open, `[{ blur: 8 }]` at 0.5, `[{ blur: 16 }]` at 1, `[]` at 0.
- `blurs an older modal too, and not the newest`: with two open at 1, the app has 16, the first slot 16, the second `[]`.
- `is sharp again when a modal unmounts halfway`: from 0.5 to `[]`.
- `is sharp with low effects, and keeps what is in it`: change `setEffectsQuality` to `low` and back with a modal open. The filter goes from 16 to `[]` to 16, and the app's child mounted once.
- `paints the background behind the app only while it is blurred`: the view around the app has the theme's `background` while open, and none when closed.
- `a host blurs only its own content`: a modal placed in a `useModalHost` other than the `OverlayHost`'s leaves the app at `[]`.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay -t blur`
Expected: FAIL, no `blurBehind`

- [ ] **Step 3: Implement `blurBehind` and the registration**

In `use-modal-host.ts`, `scrims` holds `{ progress, blur } | null`. `behind` derives from it and `uncovered`, whose behaviour stays. `Scrim` passes `blurs === 'layers' ? Math.max(0, blur ?? 0) : 0`, so nothing else has to know the platform.

- [ ] **Step 4: Implement `BlurredLayer` and use it**

An `Animated.View` with `collapsable={false}`, whose animated style always has the key `filter`: `[{ blur }]` above 0, else `[]`. It is there on every platform, so a changed quality never moves or remounts what it holds.

- `OverlayHost`: the view around the app becomes one, in a plain `flex: 1` view that holds the background.
- `ModalSlotHosts`: one around each `PortalHost`, filling the parent, with `pointerEvents='box-none'`.
- `BottomSheetHost`: the view with the `insets` becomes one, with the host's own `places`.

- [ ] **Step 5: Run all tests, then commit**

Run: `bun run test && bun run typecheck && bun run lint`
Expected: PASS

```bash
git add src && git commit -m "feat: blur the layers behind a scrim on Android"
```

### Task 4: The tokens

**Files:**
- Modify: `src/components/dialog/config/tokens.ts`, `src/components/dialog/model/properties.ts`, `src/components/dialog/ui/dialog-frame.tsx`, `src/components/bottom-sheet/config/tokens.ts`, `src/components/bottom-sheet/model/properties.ts`, `src/components/bottom-sheet/ui/bottom-sheet.tsx`, `src/theming/model/types.ts`
- Modify: `docs/design.md`, `README.md`, `skills/native-ui/SKILL.md`, `example/src/showcase-frame.tsx`, `example/src/stories/bottom-sheet.stories.tsx`, `example/src/stories/dialog.stories.tsx`
- Create: a changeset (minor)
- Test: `src/components/dialog/__tests__/dialog.test.tsx`, `src/components/bottom-sheet/__tests__/bottom-sheet.test.tsx`, `src/components/dynamic-modal/__tests__/dynamic-modal.test.tsx`

**Interfaces:**
- Consumes: `useScrimEffects().blurs`, and `Scrim` with `color`, `blur` and `grainOpacity`
- Produces: `scrimColor: string`, `scrimOpacity: number`, `scrimBlur: number`, `scrimGrainOpacity: number` on `DialogTokens` and `BottomSheetTokens`. Both token hooks take a second argument, `blurs = false`.

- [ ] **Step 1: Write the failing tests**

For the dialog and the sheet, with the built-in theme, reading the tint, the app's layer and the noise:

| | Dialog | Sheet |
| --- | --- | --- |
| Android 31: tint | `rgba(0, 0, 0, 0.14)` | `rgba(0, 0, 0, 0.12)` |
| Android 31: blur | 16 | 16 |
| Android 31: noise | 0.1 | 0.07 |
| Android 31 with `low`, and iOS: tint | `rgba(0, 0, 0, 0.36)` | `rgba(0, 0, 0, 0.36)` |
| The same: blur, noise | none | none |

Also:
- `theme.components.dialog = theme => ({ scrimBlur: theme.blur.l })` gives 24, and `tokens={{ scrimBlur: 3 }}` beats it.
- An own `scrimOpacity` of 0.5 applies with blur and without.
- `scrimBlur: 0` keeps the noise, and `scrimGrainOpacity: 0` keeps the blur.
- A sheet with `scrim={false}`: transparent, no blur, no noise, and a press beside it still closes it with `scrim`.
- A sheet in a `BottomSheetHost` blurs the host's content, and not the app's layer.
- A `DynamicModal` takes `scrimBlur` from `sheetTokens` on a compact window and from `tokens` on a wide one.
- Changing the scheme with a dialog open changes the tint and the blur, and its content mounts once.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/components`
Expected: FAIL, the tint is 0.36 and there is no `scrimBlur`

- [ ] **Step 3: Implement the tokens and pass them on**

Defaults: `scrimColor` is `palette.scrim`. `scrimOpacity` is `opacity.xs` for the dialog and 0.12 for the sheet with blur, and `opacity.s` for both without. `scrimBlur` is `blur.m`. `scrimGrainOpacity` is 0.1 and 0.07. The tint is `alpha(scrimColor, scrimOpacity)`. `Scrim`'s `color` becomes required, and its default goes.

Doc comments say that `scrimOpacity`'s default is higher where scrims do not blur, and that `scrimBlur` and `scrimGrainOpacity` count only where they do.

- [ ] **Step 4: Update the docs, the example and the changeset**

- `docs/design.md`: the tokens, how Android blurs, and that `OverlayHost` needs the `ThemeProvider`. The risk about `BlurTargetView` and the plan for `/blur` on Android go.
- `README.md`, under Theme, and `SKILL.md`, under Styling: the four tokens, with the example from the spec, and when a scrim blurs.
- `types.ts`: the comment on `EffectsQuality` names Android 12.
- Example: a choice of effects, `high` or `low`, beside Scheme and Motion. Stories `Scrim` for the sheet and the dialog, with the four tokens as controls, and a story of a dialog over a sheet, over enough coloured content to judge the blur.
- Changeset, minor: scrims blur on Android 12 and later, and the four tokens.

- [ ] **Step 5: Run everything, then commit**

Run: `bun run check`
Expected: PASS

```bash
git add src docs/design.md README.md skills example .changeset && git commit -m "feat: blur and noise in the scrims of sheets and dialogs"
```

### Task 5: Blur on iOS

**Files:**
- Create: `src/blur.ts`, `src/shared/overlay/ui/blur-backdrop.tsx`
- Modify: `src/shared/overlay/model/scrim-effects.ts`, `src/shared/overlay/model/properties.ts`, `src/shared/overlay/ui/scrim.tsx`, `src/shared/overlay/ui/overlay-host.tsx`, `src/index.ts`, `package.json`, `bun.lock`, `tsconfig.json`, `example/package.json`, `example/src/showcase-frame.tsx`, `docs/design.md`, `README.md`, `skills/native-ui/SKILL.md`, the changeset
- Test: `src/shared/overlay/__tests__/blur-backdrop.test.tsx`, `scrim.test.tsx`, `overlay-host.test.tsx`

**Interfaces:**
- Consumes: Tasks 2 to 4
- Produces:
  - `interface BlurBackdropProps { radius: SharedValue<number> }`, exported from the main entry
  - `OverlayHostProps.blur?: ComponentType<BlurBackdropProps>`
  - `BlurBackdrop` from `@uilim/native-ui/blur`, and nothing else there
  - `ScrimEffects.blurs` gains `'backdrop'`, and `ScrimEffects` gains `Backdrop: ComponentType<BlurBackdropProps> | null`

- [ ] **Step 1: Write the failing tests**

- `overlay-host.test.tsx`, more rows: ios with `blur` and `high` gives `backdrop`; ios with `blur` and `low` gives `null`; android 31 with `blur` gives `layers`; android 30 with `blur` gives `null`.
- `scrim.test.tsx`: with `backdrop`, the `Backdrop` is drawn before the tint and outside it, as the system's blur fails in a view that is partly transparent. Its `radius` is 8 at a `progress` of 0.5 and a `blur` of 16. It is not drawn with a `blur` of 0, nor with `layers`.
- `blur-backdrop.test.tsx`, with `expo-blur` mocked by a view: fills its parent, takes no touches, `intensity` is 0 at a radius of 0 and 100 from 22.5 up, and `tint` is `systemUltraThinMaterialDark` or `systemUltraThinMaterialLight` by the theme's `mode`.
- The main entry does not load `expo-blur`: `jest.mock('expo-blur', () => { throw new Error() })`, then `require('../../../index')` works.

- [ ] **Step 2: Run them to see them fail**

Run: `bun run test src/shared/overlay`
Expected: FAIL, no `blur` prop

- [ ] **Step 3: Implement**

`BlurBackdrop` animates `intensity` with `useAnimatedProps` on an animated `BlurView`: `Math.min(100, (radius / 22.5) * 100)`. 22.5 is a first guess at the material's full radius, for the maintainer to correct on a device. Name it as a constant with that comment. The thin materials tint the least.

- [ ] **Step 4: Package and docs**

- `package.json`: an `./blur` export with the three conditions of `.`; `expo-blur` `>=58.0.0` in `peerDependencies`, optional in `peerDependenciesMeta`; `expo-blur` `~58.0.7` in `devDependencies` and the example.
- `tsconfig.json`: `@uilim/native-ui/blur` in `paths`.
- The example passes `blur={BlurBackdrop}`.
- `docs/design.md`: the entry point table, the prop and why the platforms differ. README: an optional install step for iOS and the prop. `SKILL.md`: the same, and that imports come from the two entry points.
- Extend the changeset.

- [ ] **Step 5: Run everything, then commit**

Run: `bun install && bun run check && git status --short`
Expected: PASS, with `publint` accepting the new export, and `lib/module/blur.js` and `lib/typescript/src/blur.d.ts` built

```bash
git add src package.json bun.lock tsconfig.json example docs/design.md README.md skills .changeset && git commit -m "feat: blur scrims on iOS with expo-blur"
```

## After the last task

Give the maintainer the spec's list "To check on a device", as nothing here could test it.
