# Unslop: gray lines for finished categories, one kind of apostrophe

**Status:** approved on 2026-12-31. Done

## Context

You ran `/unslop` on RIIV. The audit found **no slop**: no gradients, glows, emoji, uppercase labels, bouncy motion or filler. The cream and amber palette and the two circles already belong to this product. So this is a small polish, not a redesign. You chose both refinements:

1. **Finished categories.** A full category keeps a full-width orange line. With 76 of 77 installed, nearly every heading is orange, and the one unfinished category doesn't stand out.
2. **Punctuation.** Error messages use straight apostrophes (`Couldn't`), the rest of the interface curly ones (`can’t`).

Judged from the code and the pictures in `docs/manual/`. The app was not run, so dark mode and the Cards, Icon grid and Table layouts were read only as code.

## Direction (kept, not new)

- **Product:** shows what is and isn't installed on a Mac, for someone setting it up again.
- **Character:** warm, plain, exact.
- **World:** the two amber circles on cream.
- **Moment:** the apps' own icons carry the color.
- **Signature:** the thin progress line under each category. After this change, amber means "something is still missing here".

## Steps

- [x] Branch `feat/quiet-finished-lines` from `develop`. Save this plan as `.claude/plans/2026-12-31-quiet-finished-lines.md`.

**Gray line**

- [x] `src/renderer/src/index.css`: `progress` gets `color: var(--mark)`, and its value bar uses `background: currentColor` instead of `var(--mark)`.
- [x] `src/renderer/src/components/Group.tsx`, the `<progress>`: add `text-muted-foreground/55` when `group.installed === group.total`. That is the tone the scrollbar already uses, so no new token.
  - Unfinished stays amber, and an empty category keeps its plain line.
  - `installed` and `total` count the whole category, so a tab or search doesn't change the color.
  - The count (`5/5`) already says the same in text, so color isn't the only signal.
- [x] `e2e/app.spec.ts`: a short test with two added categories, one holding `which` (installed) and one holding a command that doesn't exist. Their lines have different colors, and the unfinished one has the `--mark` color. Reuse `launch`, `checked` and the settings shape from the test "the progress lines match…".

**Punctuation**

- [x] Change `'` to `’` in every message a user can see:
  - renderer: `store.ts`, `lib/list.ts`, `Dialog`, `ItemForm`, `Group`, `ItemRow`, `Terminal`, `ScanForm`, `CategoryForm`, `ExportForm`, `settings/Backup`
  - shared and main: `catalog.schema.ts`, `backup.ts`, `ipc.ts`, `detect/homebrew.ts`, `detect/cli.ts`, `detect/apps.ts`
  - `CHANGELOG.md`, 7 lines, because What’s new shows that file
- [x] Leave `console.error` texts and code comments as they are.
- [x] `settings/Appearance.tsx`: "System follows your Mac." loses its period, like the other one-line hints.
- [x] Update the messages expected in `tests/list.test.ts`, `tests/backup.test.ts` and `e2e/app.spec.ts` (4 places).

**Record**

- [x] `docs/DECISIONS.md`, new entry on top: finished lines are gray, chosen by the owner. It replaces "Always amber" of 2026-12-27. The known cost: on a Mac with everything installed, no line has color.

## Verification

- [x] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`
- [x] `pnpm e2e -g` for the new test, "the progress lines match", "a browser that will not open", "apps and tools can be added", "a move that cannot be saved", "an exported list comes back" and "the parts of Settings"
- [x] Search again for straight apostrophes: only comments and `console.error` are left
- [x] Look at a screenshot of the list in Cream and in Graphite, with finished, unfinished and empty categories: all three lines can be told apart

## Left out

- **The pictures in `docs/manual/`** will still show orange finished lines. `docs/RELEASING.md` already retakes them at each release.
- **The round plus covers a category's count** at some scroll positions, visible in `docs/manual/list.png`. You chose the floating button, and the list can scroll clear of it.
- **Off-grid values** such as 7, 9 and 11 px. They are used consistently, and changing them would move every row for no visible gain.
- No commit, merge or push until you ask.
