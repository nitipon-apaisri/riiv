# Decisions

Newest first. Each entry: the question, the decision and why, and what is not verified.

## 2026-12-26: App icon

Which app icon to use: **two overlapping circles, amber `#F4AE52` and orange `#D4621A`, on a cream `#FEF3E2` tile**. Chosen over three other directions in the [logo file](https://claude.ai/artifact/26TWcjm8LHpRthPN5YvLFX). The packaged app uses `build/icon.icns`, set in `electron-builder.yml`. `docs/app-icon/` holds the SVG source and the PNG sizes, so change those first and then replace the copy in `build/`.

Not verified: the icon in Finder and the Dock. `pnpm package` can't run until M2 adds the main process, so check it then.

## 2026-12-26: Dark theme

Which dark background to use: **Graphite, `#1C1D20`**. Chosen over Charcoal, Midnight, Pine, Black and the original brown. Buttons, checkboxes and progress bars keep the amber `#F4AE52`, and the light theme is unchanged. This closes the dark background row in `PLAN.md` section 2. The blur control is still open.

## 2026-12-26: Project setup

Set up from `PLAN.md`, following GitDeck (`../git-deck`) where the plan is silent.

- **Rebuilding node-pty:** the plan says to rebuild it for Electron. `npmRebuild: false` instead, as in GitDeck, because node-pty 1.1 ships Node-API prebuilds for macOS that don't depend on Electron's version.
- **Signing:** ad-hoc for now, as in GitDeck, so a build runs on this Mac without an Apple Developer account. M6 changes it.
- **Architecture:** `arm64` only. Intel is best effort in the plan, so add `x64` when someone needs it.
- **TypeScript:** 5.9, as in GitDeck, not 7.
- **Branches:** `main` plus short-lived branches. GitDeck's `develop` and `stage`, its release commands and its releaser agent wait until there is something to release.
- **Rules file:** `CLAUDE.md` only imports `AGENTS.md`, so there is one copy to maintain.
- **`Item` type:** inferred from the Zod schema in `src/shared/catalog.schema.ts`, so the type and the check can't drift apart. `Status` and `Saved` come with the milestones that use them.
- **Command Line Tools paths:** the catalog lists both folders `xcode-select -p` normally prints, the standalone tools and full Xcode. `PLAN.md` section 6 step 2 is still the real check.
- **Links to check by hand:** https://brew.sh and https://developer.apple.com/xcode/resources/ both answered 200 on 2026-12-26.

### Still open

- **Bundle IDs for TablePlus, Slack, Rectangle and Obsidian.** Not installed on this Mac, so they couldn't be read. Until they are added, a copy of these installed without Homebrew shows as missing. Visual Studio Code, Docker Desktop, Google Chrome and Raycast were read from the real apps.
- **Icons.** `catalog/icons/` doesn't exist yet and no item sets `icon`. Needed in M2.
- **Source shown for Homebrew itself.** By the plan's rules it comes out as "Added by hand", but the design shows "Installed". Settle in M1.
