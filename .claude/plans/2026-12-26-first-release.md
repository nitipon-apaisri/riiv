# First release: 0.1.0

**Status:** approved on 2026-12-27. Branch: `chore/first-release`, from `develop`.

Goal: a DMG on a public GitHub release that works on a freshly reset Mac.

**Decided on 2026-12-27:** everything in the repo becomes public, the license is MIT, and the clean Mac is a virtual machine. As before: no terminal yet, Apple silicon only, no notarization.

## 1. Before anything is public

- [x] **Logos:** check the usage rules for the 37 in `catalog/icons/`, and for those in `docs/ui-boards/`. Not allowed or not found means a letter tile. Log the results in `docs/DECISIONS.md`.
- [x] **If a logo has to go,** I stop and ask you: it is also in older commits, so removing it fully means rewriting history that was never pushed.
- [x] **License:** add `LICENSE` (MIT, in the name `nitipon-apaisri`) and the field in `package.json`. The README says that logos belong to their companies.
- [x] **Changelog:** `CHANGELOG.md` with an entry for 0.1.0.
- [x] **Pictures:** run `pnpm manual:pictures` again if a logo changed.

## 2. Release tooling, cut down from GitDeck

- [x] `docs/RELEASING.md`, the `/stage` and `/release` commands and the `releaser` agent. No Intel build and no `/hotfix`.
- [x] A step in it to read the manual against the changelog and retake the pictures.
- [x] DMG name without spaces: `Mac-In-Time-0.1.0.dmg`. GitHub renames files that have them.

## 3. Trial release: 0.1.0-rc.1

- [x] Merge to `develop`, then to `stage`. Set the version, run all checks and the full end-to-end suite, and tag it. All local.
- [x] Scan the files and the whole history for secrets again, right before the push.
- [x] **You:** push `main` first, so it becomes the default branch, then `develop`, `stage` and the tag. The repo exists and is empty. I give you the exact commands. **From here on, everything is public.**
- [x] I build the DMG from the tag, publish it as a pre-release and compare checksums.

## 4. Test on a clean Mac

- [x] **You:** set up a macOS virtual machine, for example with UTM, without Homebrew or the Command Line Tools. It needs a large download and tens of GB; 142 GB is free.
- [x] **You:** download the DMG there with Safari and follow the manual word for word. Two differences in a trial: read the manual on the `stage` branch, and use the pre-release's own page, because "latest release" skips it.
- [x] It opens after one "Open Anyway", the guide opens by itself, and Apple's install popup never appears.
- [x] Nearly everything shows as missing, without errors. One app and one tool turn to installed once you install them.
- [x] A link opens in the browser.
- [ ] VoiceOver reads the category headings and says whether they are folded. No result was noted.

## 5. Release 0.1.0

- [x] Fix what the test finds, and repeat as `-rc.2` if needed.
- [ ] Merge `stage` into `main`, tag `v0.1.0`, and merge back. **You** push.
- [ ] I build and publish, download it again to check it, and open the README, manual and Help menu links.
- [x] Tick the M1 box and the M6 boxes that apply in `PLAN.md`. The terminal box waits for M4.
