# Layouts for the app list

**Status:** approved on 2026-12-27. Done

Goal: let the user show the list as Cards, an Icon grid or a Table, chosen in Settings with a preview. The look is in the [design](https://claude.ai/artifact/B8smCPhskF5VHyLw4bTNoS), boards 1 to 3. Branch: `feat/list-layouts`, from `develop`. The owner tries it before it is committed.

## Steps

- [x] **Setting:** `layout` in `lookSchema` (`src/shared/look.ts`) and `savedShape` (`src/main/store.ts`): `list`, `cards`, `icon-grid` or `table`. `list` is the default, also for older settings and exports. It is saved and exported with the rest of the look.
- [x] **Settings, Appearance, App list:** a "Layout" choice with a small drawing of each layout, made with the same `Choices` as the backgrounds. It comes before the preview and the two checkboxes.
- [x] **Preview:** the real apps already shown there switch to the chosen layout at once. They still can't be clicked.
- [x] **Cards:** a 40 px logo, the name with its source badge, and the whole description. As many columns as fit, at least 220 px each. The buttons are at the top right.
- [x] **Icon grid:** a 48 px logo with the name below. Small categories sit side by side. The description, or the reason a check failed, is in the tooltip and is read by screen readers. On hover and keyboard focus the buttons take the place of the name.
- [x] **Table:** one line per app: name, description, status, source and buttons. The columns line up across categories, with their titles once at the top. In a narrow window the description goes first, then the source.
- [x] **Moving apps:** in Cards and Icon grid a drop looks at the left and right half of an app, not the upper and lower, and the line is upright. Option with the left and right arrows works there too. The same goes for categories that sit side by side.
- [x] **Docs:** log the choices below in `docs/DECISIONS.md`.

## Checks

- [x] Unit tests: the default for older settings and exports, an unknown layout, and the setting surviving an export and import (`store.test.ts`, `backup.test.ts`).
- [x] End-to-end: choose each layout by keyboard, see the preview and the list change, and find the choice again after a restart. In each new layout: move an app by dragging and by keyboard, hide it, and reach its buttons with Tab.
- [x] `pnpm lint`, `format:check`, `typecheck`, `test` and `e2e`. Then screenshots of every layout in light, dark and a see-through window, with Increase Contrast, and at the smallest window size with 150% zoom.

## Choices

- **The table keeps the category headings.** The design shows one long table with a Category column. The headings are where a category is edited, moved and shows its progress, so without them the table could do less than the list.
- **One `ItemRow` for all layouts,** still a list for screen readers. Hiding, editing, links and moving stay in one place, and only the arrangement differs.
- **Checkboxes that don't apply are greyed out, with the reason:** "Source badge" in Icon grid, which has no room for it, and "Status on the logo" in Table, which has a status column. In Table, "Source badge" shows or hides the source column.
- **The Hidden section stays a list** in every layout, because its rows only have a Show button.

**Not included:** a layout button in the header, a layout per category, sorting by clicking a table column, and the Board, List and details, and Category tiles designs.
