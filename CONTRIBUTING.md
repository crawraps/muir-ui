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

## Releases

Merged changesets collect in a release pull request, which GitHub Actions keeps up to date. When the maintainer merges it, `release.yaml` checks the package, stages it on npm and tags the commit. The version becomes public once the maintainer approves it on npm.

Staging is off until the repository variable `NPM_STAGING` is `true`. Before that, the maintainer publishes by hand with `npm publish` and pushes the tag `v<version>`.

If a version is staged but its `tag` job failed, the next push to `main` would stage it again. Choose "Re-run failed jobs" on that run, which GitHub allows for 30 days: it only tags. Or tag the commit of that run by hand:

```sh
git push origin <commit>:refs/tags/v<version>
```
