# First release: 0.1.0

**Status:** waiting for review

Goal: a DMG on a public GitHub release that works on a freshly reset Mac. Branch: `chore/first-release`, from `develop`. It follows GitDeck's release flow, because that one is proven.

## 1. Get the project ready to be public

- [ ] Logos: read the usage rules of each company whose logo is bundled. Where the rules don't allow it, or can't be found, use the letter tile. Log the result in `docs/DECISIONS.md`.
- [ ] Scan the files and the whole history for secrets and private details.
- [ ] `README.md` and `docs/MANUAL.md` come from `2026-12-27-user-manual.md`. After the logo check, run `pnpm manual:pictures` again, because the pictures show company logos.
- [ ] `CHANGELOG.md` with an entry for 0.1.0.

## 2. Release tooling, copied from GitDeck and cut down

- [ ] `docs/RELEASING.md`, the `/stage` and `/release` commands and the `releaser` agent. No Intel build, no GitHub runner and no `/hotfix` until needed.
- [ ] `docs/RELEASING.md` has a step for the manual: read it against the changelog and run `pnpm manual:pictures`.
- [ ] DMG file name without spaces, `Mac-In-Time-0.1.0.dmg`, because GitHub renames files that have them.

## 3. Test version: 0.1.0-rc.1

- [ ] Merge to `develop`, then `develop` to `stage`, set the version and tag it. All local.
- [ ] **Owner:** create the public repo `mac-in-time` on GitHub, then push the branches and the tag. I give the exact commands.
- [ ] Build the DMG here from the tagged code and publish it as a pre-release, then compare checksums.

## 4. Try it on a clean Mac

- [ ] A macOS virtual machine with nothing added: no Homebrew, no Command Line Tools.
- [ ] **Owner:** in it, download the DMG with Safari, drag it to Applications, open it and click Open Anyway.
- [ ] Do that by following `docs/MANUAL.md` word for word, and fix what is unclear or different.
- [ ] It opens after that one approval, and Apple's install popup never appears. This also closes the box left open in M1.
- [ ] Nearly everything shows as missing, with no errors. Install one app and one tool, and both turn to installed.
- [ ] A link opens in the browser.

## 5. Release 0.1.0

- [ ] Fix what the test finds and repeat with `-rc.2` if needed.
- [ ] `stage` to `main`, tag `v0.1.0`, and merge back. **Owner** pushes. I build and publish, then check the download.
- [ ] Tick the M1 box and the M6 boxes that apply. The terminal box waits for M4.

## Decisions for the owner

- [ ] **How to test on a clean Mac.** Recommended: a virtual machine on this Mac. It needs a large macOS download and tens of GB of disk; 143 GB is free. The other way is a spare Mac, or your next real reset, which would be a risky first test.
- [ ] **What becomes public.** The list of your apps, the plans in `.claude/plans/`, the design documents, and the name and email in the commits. Recommended: keep it all.
