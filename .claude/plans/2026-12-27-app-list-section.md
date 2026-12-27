# A tidier App list section in Settings

**Status:** approved on 2026-12-27. Done

Goal: one panel in place of the loose drawings, preview box and checkboxes. The look is version A of the [design](https://claude.ai/artifact/Ms8C6amzVxE8X2smGVUNyF). Branch: `feat/list-layouts`, because it finishes the section that branch adds. It gets a commit of its own. The owner tries it before it is committed.

## Steps

- [x] **One panel:** the preview, the layout and the two options in a single rounded box, all of the same width, with a thin line between the rows.
- [x] **Preview:** at the top, on the window's background color, and always of the same height, so nothing below it moves when the layout changes. Only whole rows show.
- [x] **Apps in the preview:** one for each kind of source first, as now, then others from the list until it is full. Still real apps that can't be clicked. Before anything is found, the panel starts at the layout row.
- [x] **Layout row:** the word "Layout" and a picker with four parts, each with a small icon and its name. Still radio buttons, so the arrow keys work. In a narrow window the picker goes under the word.
- [x] **Source badge and Status on the logo:** switches at the end of their rows, in place of the checkboxes. The whole row can still be clicked. An option that the layout can't show stays greyed out with its reason.
- [x] **Remove** the four drawings (`LAYOUT_PICTURES`), and what `Choices` got only for this section. The other sections of Appearance don't change.
- [x] **Docs:** update "Layouts for the app list" in `docs/DECISIONS.md`.

## Checks

- [x] End-to-end: the tests that use the two checkboxes look for switches. New: the preview has the same height in all four layouts, and a switch shows when it has the keyboard.
- [x] `pnpm lint`, `format:check`, `typecheck`, `test` and `e2e`. Then screenshots of the section in all four layouts, in light, dark and a see-through window, with Increase Contrast, and at the smallest window size with 150% zoom.

## Choices

- **No drawings:** the preview already shows the layout. The cost is that a layout is only seen once it is chosen.
- **Switches only here:** no other part of Settings has an on or off option. The checkboxes in the export form stay, because there they pick items from a list.
- **A switch is also told apart by the side its knob is on,** not only by its color.

**Not included:** the other sections of Appearance, and any change to the layouts themselves.
