# Settings for the app list, and a tidier Settings page

**Status:** approved on 2026-12-27. Done

Goal: let the user turn off the source badge and the status mark on a row, and use the space in Settings better. Branch: `feat/list-settings`, from `develop`. The owner tries it before it is committed.

## Steps

- [x] **Two settings:** `badges` and `marks` in `lookSchema` (`src/shared/look.ts`) and `savedShape` (`src/main/store.ts`), both on by default. They are saved and exported with the rest of the look. Older settings and exports open with both on.
- [x] **App list,** a new part of Appearance, above App icon, with two checkboxes: "Source badge" (where an app came from, after its name) and "Status on the logo" (the installed dot, the spinner and the exclamation mark). The whole row is the checkbox's label, so it can be clicked and shows the keyboard focus.
- [x] **Preview,** asked for later: real rows above the two checkboxes, one for each kind of source, which change at once and can't be clicked.
- [x] **Rows** (`ItemRow.tsx`), in the list and in Hidden: without the badge nothing follows the name. Without the status mark the logo is whole, with no corner cut out. Screen readers still get both.
- [x] **Export and Import buttons:** an icon before the word, and no "…". An arrow up out of a tray for Export, the existing arrow down into a tray for Import. "Export 74…" in the export form loses its dots and gets the icon too.
- [x] **Settings sidebar:** 224 px wide, was 176 px. It is still a row above the page in narrow windows.
- [x] **App icon choices:** narrower cells, so five fit in a row instead of three, and nine icons take two rows instead of three. The icons stay the same size. Asked for later: no radio circle before the name. The theme and background previews don't change.
- [x] **Docs:** log the decisions in `docs/DECISIONS.md`, and add the status setting to the exception in the UI rule in `AGENTS.md`.

## Checks

- [x] Unit tests: defaults for older settings and exports, and both settings surviving an export and import (`store.test.ts`, `backup.test.ts`).
- [x] End-to-end: turn both off by keyboard, see the badge and mark go while their words stay for screen readers, and find both still off after a restart. Update the button names in the export test.
- [x] `pnpm lint`, `format:check`, `typecheck`, `test` and `e2e`. Then look at screenshots in light and dark, and at the smallest window size with 100%, 110% and 150% zoom, where the wider sidebar leaves the least room.

## Choices

- **With the status off,** a missing app is still faded and a failed check still gives its reason under the name. Only the mark on the logo goes.
- **In Appearance,** not a section of its own: two checkboxes are too little for a page.
- **Import too,** though only Export was asked for, because the two buttons sit together.
- **"Choose a file…" and "Delete…" keep their dots.**

**Not included:** hiding only one kind of status or source, and any change to the app icon pictures.
