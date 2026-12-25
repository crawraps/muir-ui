# Contributing

You need [Bun](https://bun.sh) 1.4 and, to run the example, the usual [Expo](https://docs.expo.dev/get-started/set-up-your-environment/) setup for Android or iOS.

```sh
bun install
bun run check             # typecheck, lint, tests, build and publint
bun run --cwd example android
```

The example reads the library's source, so your changes show at once.

Before opening a pull request:

1. Open an issue first for anything larger than a fix. [The design](docs/design.md) says what is in scope.
2. Add a test that fails without your change. Check motion and gestures in the example.
3. Describe the change for users with `bun run changeset`.
