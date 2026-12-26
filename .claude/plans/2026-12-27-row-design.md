# Cleaner rows

**Status:** approved on 2026-12-27. Done

Goal: calmer rows, and red for deleting. The look is in the [design](https://claude.ai/artifact/6suQMxpE4ZigcScWC5MNNP). Branch: `feat/row-design`, from `develop`. The owner tries it before it is committed. `2026-12-27-hide-sort-export.md` comes after it.

## Steps

- [x] **Installed:** a 10 px dot at the top right of the logo, with an "Installed" tooltip. It fades in when an app becomes installed, and appears at once with Reduce Motion on.
- [x] **Checking and "Couldn't check":** a spinner and an exclamation mark in the same corner. The reason for a failed check still replaces the description.
- [x] **Source badge after the name:** icons for Homebrew, App Store, Apple and "Added by hand", each with a tooltip and a screen reader label. No badge if the source is unknown.
- [x] **Version:** no longer shown. Detection still reads it.
- [x] **Not installed:** logo, name and description at 60%, with a "Not installed" tooltip. Full strength on hover and keyboard focus.
- [x] **Increase Contrast:** no fade, and the word "Missing" is shown.
- [x] **Link and "Add link" buttons:** hidden until hover or keyboard focus, like the pencil.
- [x] **Delete:** a red ghost trash icon in the app and category forms. The confirmation button keeps its word and turns red.
- [x] **Red:** new tokens for each theme in `index.css`, added to the contrast test for all eight backgrounds.
- [x] **Docs:** log the two exceptions in `docs/DECISIONS.md` (missing apps show no word or icon, and their faded text is under 4.5:1), and add the first to the UI rule in `AGENTS.md`.

## Checks

- [x] End-to-end tests for hover, keyboard and Increase Contrast.
- [x] `pnpm lint`, `format:check`, `typecheck`, `test` and `e2e`, then a comparison with the design in dark, light and see-through windows, and at the smallest window size.

## Watch out for

- The dot was drawn with a ring in the panel's color, which could show as a halo on a see-through window. Built as a cut in the logo instead, which has no color of its own.
