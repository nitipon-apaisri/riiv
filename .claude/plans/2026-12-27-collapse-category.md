# Collapse and expand a category

**Status:** approved on 2026-12-27. Done

Goal: fold away the categories you don't need right now, and find them folded the next time. Branch: `feat/collapse-category`, from `develop`.

```
⌄ Essentials ✎                 3/3
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  Git …
  Homebrew …

› Development                15/17
━━━━━━━━━━━━━━━━━━━━━━━━━━━━──────
```

## Behavior

- An arrow before the name, the same one as on Hidden. The arrow and the name are one button. Click, Enter or Space folds the category and opens it again.
- Folded, only the apps go. The name, the count and the progress line stay.
- Remembered after a restart, in all four layouts and all three tabs.
- A search shows what it finds, also in a folded category. The arrow does nothing during a search. Clearing it folds them again.
- An app dropped on a folded category goes last in it, and the category stays folded. Adding an app to it in the form keeps it folded too. The count shows the change.
- Dragging the heading and ⌥ with the arrows still move the category.

## Steps

- [x] **Setting** (`src/shared/look.ts`, `src/main/store.ts`): `collapsed`, a list of category IDs in the look, empty by default. The existing `setLook` saves it, so there is no new IPC call.
- [x] **Heading** (`Group.tsx`): the button inside the `h2`, with `aria-expanded`. Rows, or the "Empty" line, only while open. `glide` moves the rest, as for Hidden.
- [x] **Unit tests:** `collapsed` in the fixtures of `store.test.ts` and `backup.test.ts`, and an older export without it still imports.
- [x] **End-to-end**, one new test: fold and open by keyboard, still folded after a restart, a search opens it, an app dropped on it lands in it.
- [x] **Docs:** a short part in `docs/MANUAL.md`, an entry in `docs/DECISIONS.md`.

## Checks

- [x] `pnpm lint`, `format:check`, `typecheck` and `test`.
- [x] End-to-end: the new test, and those that drag, move or measure categories.
- [x] Screenshots of the four layouts with a folded category, light and dark.

## Choices

- **Saved in the look, not in the list edits.** It is how the list is drawn, like sort and layout. The edits would need a new IPC call and a new edit function. State in the component alone, as Hidden has, is the least code but forgets on every tab change.
- **It goes along in an export,** like the rest of the look.
- **In the List layout** the two columns share the height evenly, so folding one category can move others to the other column. They slide there, as they do now when an app is hidden.

**Not included:** a "collapse all" button, and remembering whether Hidden is open.
