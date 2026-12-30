# Rules

- This is a public library. It knows nothing about any app: no app names, texts, fonts or colours, and no storage of its own.
- Write the failing test first, then the code. Tests sit in `__tests__` beside what they test. Motion and gestures are checked by hand in `example/`.
- Never run the example on a device or emulator; the maintainer does that.
- Never publish to npm or create a repository on GitHub. Both are the maintainer's step.
- React, React Native and every native package are peer dependencies. Never add one to `dependencies`.
- Every animation and gesture uses Reanimated and Gesture Handler. Never use `Animated`, `LayoutAnimation`, `PanResponder` or another animation library.
- Only `src/index.ts` and the entry points in `exports` are public. Each prop there has a doc comment.
- Every length is in density-independent pixels.
- Every user-visible change gets a changeset: `bun run changeset`.

`docs/design.md` holds the scope, the public API and the decisions. Update it when they change.

`skills/native-ui/SKILL.md` ships in the package and teaches agents to build apps with it. Update it, and the README, in the same commit as the API they describe.

Releases: merging the release pull request that `release.yaml` keeps open sets the version. The workflow then stages it on npm and tags it, and the maintainer approves it there. Merging, approving and tagging by hand are the maintainer's steps.

`bun run check` runs the typecheck, lint, tests, build and `publint`.
