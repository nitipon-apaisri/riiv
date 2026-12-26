# Hide, sort and export choices

**Status:** approved on 2026-12-27, built and committed. Not merged yet

The look is in the [design](https://claude.ai/artifact/6suQMxpE4ZigcScWC5MNNP). Branch: `feat/hide-sort-export`, from `develop`. The owner tries it before it is committed.

## Steps

- [x] **Hide:** an eye button on the row, with no confirmation. Hidden IDs are saved with the list edits. Hidden apps are still checked, but not counted in the tabs or progress.
- [x] **Hidden section:** collapsed at the bottom of All, with a Show button on each row. Search opens it when something in it matches.
- [x] **Category form,** asked for later: its hidden apps under the name, each with a show button, and Show all.
- [x] **Edge cases:** adding a hidden app again shows it. A category with only hidden apps leaves the view, but an empty one stays. Deleting a category also moves its hidden apps.
- [x] **Sort:** a button beside Check again, which opens the Mac's own menu, with My order, Name, and Missing first (missing, couldn't check, installed). It works inside each category, is remembered, and is exported with the settings.
- [x] **Moving apps while sorted:** dragging only changes the category, and the whole category lights up. The app goes last there in My order. Option and arrows do nothing.
- [x] **Category order:** drag the heading, or press Option and an arrow on its pencil.
- [x] **Export checklist:** opens from Export…, grouped by category, with hidden apps labeled. Your choices are remembered on this Mac after a successful export, and never written to the file.
- [x] **Left-out apps:** an added one leaves no trace in the file. A built-in one is marked deleted, without your name, description or link, so Restore can bring it back.
- [x] **Old files:** settings and exports from before this change still open, with nothing hidden and My order.
- [x] **Docs:** log the decisions in `docs/DECISIONS.md`.

## Checks

- [x] Unit tests for the new list, sort, hide and export rules. End-to-end tests for hover, keyboard, hide and show, sorting, category order, and an export and import with apps left out.
- [x] `pnpm lint`, `format:check`, `typecheck`, `test` and `e2e`, then a comparison with the design in dark, light and see-through windows, and at the smallest window size.

## Watch out for

- A build from before this change can't read settings saved after it. It sets the file aside as damaged and starts fresh, so don't switch back to an old build with your real list.

**Not included:** sorting categories by name, hiding a whole category in one click, and choosing apps during import.
