# One button with a menu in the icon grid

**Status:** approved on 2026-12-27. Done

Goal: in the icon grid the name of an app stays visible while it is pointed at. The look is version B of the [design](https://claude.ai/artifact/M3F65ebTdDbKnc1yNLE1x6). Branch: `feat/icon-grid-menu`, from `develop`.

Today the three buttons take the place of the name, so it disappears just when the app is pointed at.

## Steps

- [x] **Button** (`ItemRow.tsx`, icon grid only): one 24 px "…" button at the top left of the app, shown on hover and keyboard focus. The logo, the status dot and the name stay as they are. The code that hides the name goes.
- [x] **Menu:** "Open the site" (or "Add link" when there is none), "Edit" and "Hide", each with its icon and word. They do the same as the buttons in the other layouts.
- [x] **Opening and closing:** the browser's own `popover`, placed below the button and moved to another side when there is no room. It closes on a choice, a click elsewhere or Escape. No new dependency.
- [x] **Keyboard:** Return or Space opens the menu and Tab goes through it. Option with the arrows still moves the app, now from the "…" button. After Edit is closed the keyboard is back on "…", and after Hide it is on "…" of the next app.
- [x] **Icon** (`Icon.tsx`): three dots in a row.
- [x] **Docs:** an entry in `docs/DECISIONS.md`, which replaces its line about buttons in place of the name.

## Checks

- [x] End-to-end, the test `apps can be moved, hidden and reached by keyboard in the layout icon-grid`: use the menu there. The tests for Cards and Table stay as they are.
- [x] End-to-end, one new test for the icon grid: the name stays visible on hover, the menu stays inside the window for an app at the right and bottom edges, Escape closes it and gives the keyboard back, and Edit opens the form.
- [x] `pnpm lint`, `format:check`, `typecheck` and `test`. Then screenshots in light, dark and a see-through window, with the menu open and closed, and with real app icons.

## Choices

- **A click on the app itself does nothing,** as now. Opening the site that way would look like starting the app.
- **Order:** Open the site first, because it is used most, and Hide last. The other layouts keep their order.
- **Cost:** every action takes two clicks in this layout, not one.

**Not included:** the menu on a right-click, arrow keys inside the menu, and any change to List, Cards or Table.
