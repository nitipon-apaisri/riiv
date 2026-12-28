# Soft edges on the list

**Status:** approved on 2026-12-28. Done, except the two open checks

Goal: scrolling the list feels less flat. The owner tried the effects in the app on 2026-12-28 and chose soft edges only.

## What the user sees

- The list dissolves over the last 56 px, about one row, at the top and at the bottom. The rows don't move, and the panel behind them stays solid.
- An edge is soft only when there is more behind it. At the very top, at the very bottom and in a list too short to scroll, nothing is faded.
- A row reached by keyboard stops clear of the soft part.
- It works in all four layouts. Settings doesn't change.

## Approaches

|                              | For                                  | Against                                            |
| ---------------------------- | ------------------------------------ | -------------------------------------------------- |
| **Soft edges (chosen)**      | Calm, adds depth, a few lines of CSS | The rows don't move                                |
| Rows grow in and shrink away | The most motion                      | Rows at an edge are part faded and smaller at rest |
| Rows pop in once             | Lively the first time                | Flat after that, and needs code to track rows      |

A scroll library was ruled out: it would replace the Mac's own trackpad momentum.

## Calls made here, to correct if wrong

- With Reduce Motion it stays on, because nothing moves.
- With Increase Contrast it is off, because it makes text fainter.
- No setting to turn it off.

## Steps

### 1. The freeze, first and by itself: `fix/slide-freeze`, from `develop`

Sorting, hiding or moving while rows still slide locks the app for about 0.8 s, also without soft edges. `glide.ts` finds and cancels animations row by row, and the page is restyled for each.

- [x] **Test first** (`e2e/app.spec.ts`): sort twice, the second time in mid-slide. It must take less than 300 ms. Measured: about 800 ms before, 40 ms after.
- [x] **Fix** (`glide.ts`): find all animations, then cancel them.

### 2. Soft edges: `feat/soft-edges`, from `develop` after the fix is merged

- [x] **Tests first** (`e2e/app.spec.ts`):
  - Top, middle and end of the list have the right soft edges, in all four layouts.
  - A list made short by a search, after scrolling, has none. Settings has none, nor has Increase Contrast.
  - With Tab, no control ends up in the soft part.
- [x] **Page** (`App.tsx`): the panel's background moves to an element around `<main>`, or the panel would fade too.
- [x] **Styles** (`index.css`): the mask, with its edges driven by the scroll position.
- [x] **Existing test:** "changes move, briefly" counts every animation and can't read one paced by scrolling. It leaves those out.
- [x] **Remove the trial:** the moving rows, the ⌥0, ⌥1 and ⌥2 switch, and the branch `spike/scroll-motion`.
- [x] **Decisions** (`docs/DECISIONS.md`): the choice, the calls above and the freeze.

## Checks

- [x] `pnpm lint`, `format:check`, `typecheck`, `test`, and the end-to-end tests for the list, layouts, sorting, hiding, dragging, Settings and motion.
- [x] Late frames while scrolling, with and without it, in all four layouts.
- [x] Look at it in light and dark.
- [ ] Look at it in a see-through window over a real wallpaper, and at the lower edge in the smallest window at 150% zoom. The pictures taken by script don't show the wallpaper, and cut that window off.
- [ ] By the owner: a real trackpad.

## Not included

- Moving rows, and any effect in Settings or in forms.
- New pictures for the manual, unless the soft edge shows in them.
- The changelog, which is written at the release.
