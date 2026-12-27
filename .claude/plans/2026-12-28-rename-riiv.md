# Rename the app to RIIV

**Status:** approved on 2026-12-28. Done

Goal: "Mac In Time" becomes "RIIV" everywhere a user sees it, `riiv` in technical names, and nobody loses their list. Branch: `feat/rename-riiv`, from `develop`.

- Tagline: "Bring your Mac back to life."
- Description: "Set up your Mac after a reset. RIIV lists your apps and developer tools, shows which ones are missing, and links to each one's site. You install them yourself."
- Bundle ID: `io.github.nitipon-apaisri.riiv`.

## Steps

- [x] **Settings** (`src/main/store.ts`, `src/main/index.ts`): on a launch without `settings.json`, copy the one from the `mac-in-time` folder beside RIIV's own. The original stays.
- [x] **Exported lists** (`src/main/backup.ts`): write `riiv`, read `riiv` and `mac-in-time`.
- [x] **Tests:** the copy, no overwriting, an old export, and one end-to-end test that starts with old settings.
- [x] **Names in the app:** window title, Help menu, import errors, export file name.
- [x] **Package and DMG:** `package.json`, `electron-builder.yml`, and the DMG picture, drawn again.
- [x] **Docs:** README, manual, `AGENTS.md`, `PLAN.md`, `docs/RELEASING.md`, the agents, and an entry in `docs/DECISIONS.md`.
- [x] **GitHub repository,** added by the owner on 2026-12-28: renamed to `riiv`, with the links to it and the local remote.

## Not changed

The logo, the project folder, old plans, the first design, the UI boards, and the 0.1.0 release.

## Checks

- [x] `pnpm lint`, `format:check`, `typecheck` and `test`.
- [x] End-to-end: old settings, the Help menu, the guide, export and import.
- [x] The built app: its name, bundle ID, DMG name and picture.
