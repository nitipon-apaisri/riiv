# Start with an empty list

**Status:** approved on 2026-12-28. Done, except the owner's check after a release

Goal: the first launch shows an empty list instead of the author's 77 apps and tools. Nobody who already uses RIIV loses anything. Branch: `feat/empty-first-launch`, from `develop`.

## How

The 77 stay in `catalog/catalog.json`. On a launch without `settings.json`, the app saves all of them as deleted, the mark that Delete already uses. So:

- **Existing lists don't change,** also not one that comes from Mac In Time: those have a `settings.json`.
- **Adding a known app by hand** still brings back its built-in description and link when those fields are left empty.
- **Exports keep their format,** so 0.2.0 and the new version can read each other's files.
- **The button in Settings, Backup** that brings back deleted apps now also adds the 77 to a list that started empty.

Not chosen: emptying `catalog.json`. Existing users would lose all 77 on update, and their old exports hold only the changes to it.

## What a new user gives up

- **An app can only be added while it is on the Mac,** because its bundle ID is read from it. So on a Mac that was just reset, without an export, an empty list can't show which apps are missing. Command-line tools can be added by name at any time. The way out is the button that adds the 77. The guide and manual will say to build the list before the reset.
- **Command Line Tools and nvm** have no app or command to add them by. They come only with the 77, or from an export. Homebrew can be added as the command `brew`, without its built-in text and link.

## Steps

- [x] **Tests first** (`e2e/app.spec.ts`): a first launch has 0 rows and the empty message, still has 0 after a restart, and the Backup button brings all 77. Adding one known tool by its command brings its built-in link. The guide test and the import test start with 0 rows after the reset. The test for settings from Mac In Time stays as it is, and guards existing users.
- [x] **First launch** (`src/main/ipc.ts`, `load`): save every built-in ID in `list.deleted`, instead of an empty change.
- [x] **Empty list** (`src/renderer/src/App.tsx`, `Group.tsx`): on every tab, "Your list is empty. Add an app with the plus at the left, or import a list in Settings." The categories stay in view under All, so they can be renamed. While there are no apps they say "Empty" instead of "Empty. Drag an app here."
- [x] **Backup** (`src/renderer/src/components/settings/Backup.tsx`): the row is called "Built-in apps", with "Adds 77 of the author's picks that aren't on your list, with any you deleted" and the button "Add". The number is the real one. Afterwards it says "Added".
- [x] **Guide** (`src/renderer/src/components/Guide.tsx`), step 1: "It starts empty. Add your apps and tools with the plus at the left. An app has to be on this Mac when you add it." Import stays below it. All steps must keep the same height, which a test checks.
- [x] **Later additions** (`tests/catalog.test.ts`, README): a new entry in `catalog.json` would appear on lists that started empty. So the built-in list stays at these 77, a test fails when the number changes and says why, and the README section "Add an item to the list" says the same. Your own new apps go in with the plus and travel in the export.
- [x] **Docs:** the manual (its opening, the first ten minutes, adding an app, bringing an app back, and "My list went back to the original one", which becomes an empty list) and an entry in `docs/DECISIONS.md`.

## Not included

- Adding an app that isn't on the Mac.
- A choice in the guide between an empty list and the 77.
- A button that empties an existing list.
- A new release. The changelog entry comes with it.

## Checks

- [x] `pnpm lint`, `format:check`, `typecheck` and `test`.
- [x] End-to-end: the first launch, the guide, export and import, adding by hand, and settings from Mac In Time.
- [x] Looked at the empty list in all four layouts, light and dark.
- [ ] By the owner, after a release: a Mac that never had RIIV starts empty, and this Mac keeps its list.
