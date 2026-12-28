# Releasing RIIV

`develop` is where work lands, `stage` is the candidate under test, and `main` is released code only. A candidate is a `vX.Y.Z-rc.N` tag on `stage`, a release is a `vX.Y.Z` tag on `main`. `/stage` and `/release` run the local steps. Pushing a tag builds nothing: the DMG is built on a Mac and attached to a GitHub release.

## Rules

- **The owner pushes.** `.claude/settings.json` denies `git push`. Hand over the exact command.
- **Never move or reuse a pushed tag.** A fix gets a new version. Check first: `git ls-remote --tags origin vX.Y.Z`. A tag that is only local can be made again.
- **Merges only** on `develop`, `stage` and `main`. The version is changed on a branch.
- **Publish only when the owner asks.** A release is public at once.

## Candidate: `/stage X.Y.Z`

1. On `develop`, with a clean tree: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, then the whole end-to-end suite, `pnpm e2e --fully-parallel --workers=3`. Run a test that fails there again on its own before calling it broken.
2. `CHANGELOG.md` has a `## X.Y.Z` entry with Contents, Fixes if there are any, and Known limits. Build it from `git log` since the last tag. The app shows this file under What's new, so an entry has only headings, paragraphs and one-line bullets.
3. Read `docs/MANUAL.md` and `README.md` against that entry. Run `pnpm manual:pictures` and look at the pictures.
4. Scan for secrets: `pnpm audit:secrets` reads the whole history. Then `pnpm audit` for known vulnerabilities in the packages. Not with `--prod`, which skips most of what the app contains.
5. `git switch -c chore/release-X.Y.Z-rc.N develop`, set the version in `package.json`, commit `🔖 (release): X.Y.Z-rc.N`.
6. `git switch stage`, merge that branch with `--no-ff` as `🔀 (merge): stage X.Y.Z-rc.N`, then `git tag -a vX.Y.Z-rc.N -m "RIIV X.Y.Z-rc.N"`.
7. Hand over: `git push origin develop stage vX.Y.Z-rc.N`.

## Release: `/release X.Y.Z`

1. `stage` is at a tested `-rc.N` tag that is on GitHub, and `develop` has nothing that `stage` lacks.
2. `git switch -c chore/release-X.Y.Z stage`, set the version, commit `🔖 (release): X.Y.Z`.
3. Merge it into `main` with `--no-ff` as `🔀 (merge): release X.Y.Z`. Tag that merge `vX.Y.Z` with `-a --cleanup=whitespace -F <notes file>`, or Git drops the headings as comments. The notes are the entry in `CHANGELOG.md`.
4. Merge `main` into `stage` and `develop` with `--no-ff` as `🔀 (merge): sync main X.Y.Z`, so the version is not lost.
5. Hand over: `git push origin main stage develop vX.Y.Z`.

## Build and publish

After the owner pushed the tag and asked to publish. Stop at the first line that fails.

1. The code is the tagged code:

   ```sh
   V=X.Y.Z
   git switch --detach "v$V"
   git ls-remote --exit-code --tags origin "v$V"
   test -z "$(git status --porcelain)"
   ```

2. `pnpm install --frozen-lockfile && pnpm package`
3. Start it once with an empty data folder and look at the window: `"dist/mac-arm64/RIIV.app/Contents/MacOS/RIIV" --user-data-dir="$(mktemp -d)"`
4. Publish. Add `--prerelease` for a `-rc.` version, or it becomes the latest release:

   ```sh
   gh release create "v$V" --verify-tag --title "RIIV $V" --notes-file <notes file> "dist/RIIV-$V-arm64.dmg"
   ```

5. Compare the upload with the local file. It must print `OK`:

   ```sh
   cd dist && gh api "repos/{owner}/{repo}/releases/tags/v$V" \
     --jq '.assets[] | "\(.digest | sub("sha256:"; ""))  \(.name)"' | shasum -a 256 -c -
   ```

6. `gh release list --limit 3` shows `Latest`, or `Pre-release` for a candidate. Go back to `develop`.

## Test a candidate on a clean Mac

In a macOS virtual machine without Homebrew or the Command Line Tools. Download the DMG with Safari, because only a browser download is blocked the way users see it. Follow the manual word for word. Two differences: read it on the `stage` branch, and use the page of the pre-release, because "latest release" skips it.

- It opens after one Open Anyway, and the guide opens by itself.
- Apple's popup to install developer tools never appears.
- Nearly everything is missing, without errors. An app and a tool turn to installed once you install them.
- A link opens in the browser.
