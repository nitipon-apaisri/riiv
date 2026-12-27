# Getting started guide in the app

**Status:** done

Goal: a four-step guide in a dialog, opened from a book button on the rail and by itself on the first launch. Branch: `feat/getting-started`, from `develop`. The look and words are in the [design](https://claude.ai/artifact/NCXKgVyednzYvZsaJmGko6).

## 1. Start

- [x] Create the branch and save this plan as `.claude/plans/2026-12-27-getting-started.md`.

## 2. The guide

- [x] `Guide.tsx`, in the app's own `Dialog`: "1 of 4", Skip, Back, Next and Done. Every step has the same height. Escape closes it, and Next has the keyboard at first.
- [x] The pictures are drawn with the app's own icons, logos and colors, so they follow the theme. They are `inert`: neither the mouse nor the keyboard reaches them.
- [x] **Import** in step 1 closes the guide and opens the existing "Replace your list?" form.
- [x] **Read the full manual** in step 4: a new call to the main process that takes no address. The fixed address moves to one place, shared with the Help menu.
- [x] Added after the owner tried it: a line between the text and the buttons.

## 3. Ways in

- [x] Rail: a book button, "Getting started", above the theme button, with a new icon in `Icon.tsx`.
- [x] First launch: main tells the window when there was no `settings.json`, and writes one at once. So the guide opens by itself only once, without a new saved setting. If the file can't be written, the app still starts.
- [x] A Mac that already has settings, like yours, never opens it by itself. After a damaged settings file it does open, which is when Import helps.

## 4. Tests

- [x] New end-to-end tests: the guide opens on the first launch and not on the second; all four steps work by keyboard; the book opens it again; the manual link opens the fixed address.
- [x] The other tests start with an empty data folder, so the guide would cover the window. Their shared `launch()` gets a settings file first. The export and import test keeps a real first launch, and imports from the guide.

## 5. Words and pictures

- [x] `docs/MANUAL.md`: one line that the book button opens the guide again.
- [x] Run `pnpm manual:pictures`, because the rail has a new button, and look at the four pictures.
- [x] Log the choices in `docs/DECISIONS.md`.

## 6. Check

- [x] `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm test`.
- [x] The whole end-to-end suite this once, because `launch()` is shared by every test.
- [x] Look at all four steps in the real app, in light and dark, at the smallest window size and at 150% zoom.

## Left out

- "Getting Started" in the Help menu, step dots, animation between steps, and pointing at real buttons in the window.
- Commit and merge only when you ask.
