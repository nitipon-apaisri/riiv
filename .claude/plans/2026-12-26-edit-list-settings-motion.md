# Before the first release: editable list, settings, motion

**Status:** approved on 2026-12-26. All parts done

Goal: the owner can shape the list inside the app and get it back after a factory reset, set how the app looks, and the app feels lively. This comes before `2026-12-26-first-release.md`, which stays on hold.

## Approaches

**Getting the list back after a reset**

| Approach                             | Trade-off                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| **Export and import (owner's pick)** | Simplest. The owner has to remember to export.                                     |
| Keep the file in a chosen folder     | Always current, but has to handle files iCloud hasn't downloaded, and two writers. |
| Publish a new release per change     | Nothing to build, most work for the owner.                                         |

**Saving the edits**

| Approach                                  | Trade-off                                                                                   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Only the differences (builder's call)** | As links work now. App updates still reach the apps the owner didn't change.                |
| A full copy of the list                   | A little less code, but after the first edit no fix to the built-in list would ever arrive. |

## What it will look like

```
 ● ● ●            [ Search apps and tools ]     [All 77 | Missing 8 | Installed 69] (⟳)

 ☰ My list    Development ✎ ━━━━━━━━━ 15/17     Browsers ✎ ━━━━━━━━━━ 2/2
 ＋ Add       ▢ Visual Studio Code   ✎ ✓ ↗      ▢ Brave              ✎ ✓ ↗
              ▢ Cursor               ✎ ✓ ↗      ▢ Google Chrome      ✎ ✓ ↗

 ☾ Theme
 ⚙ Settings
```

```
 Add an app or tool
 (•) App   ( ) Command-line tool
 App          [ Choose from Applications… ]
 Name         [ Obsidian              ]
 Description  [ Notes                 ]
 Category     [ Productivity        ▾ ]
 Link         [ https://obsidian.md   ]
                          Cancel   Add
```

## Part 1: the editable list (`feat/edit-list`)

**Data**

- [x] Saved settings gain `list`: `added` (whole items), `changed` (name, description or category, by ID), `deleted` (IDs) and `categories` (ID and label, in order). Links stay in `links`, for added items too, so there is one path for all links.
- [x] One pure function in `src/shared/` merges the built-in list with `list`. It never loses an item: if an item's category is gone, such as a built-in one that a later version uses again, that category comes back.
- [x] Item categories become IDs instead of a fixed set. A test checks that every category in `catalog.json` exists.
- [x] Main validates every change with Zod, saves it, sends back the new list and starts a check when an app is added.

**Apps**

- [x] **Add an app:** choose it in the Mac's file dialog. Main reads the bundle ID from the app itself, and the Homebrew name from Homebrew's folder when there is one, so the source label is right.
- [x] **Add a tool:** type its command, such as `rg`. Letters, digits and `. _ + -` only, so it can't point outside the searched folders.
- [x] An app already on the list is refused by name. If it was deleted before, it comes back.
- [x] **Edit:** the pencil opens the same form, with name, description, category, link and Delete. It replaces the link field inside the row. "Use official link", the link rules and returning the keyboard to the pencil all stay.
- [x] **Delete:** asks first. An added app is gone for good, and the question says so.

**Categories**

- [x] Add from the rail: one Add button asks "Category" or "App" first (changed by the owner after trying it; it was a button at the bottom of the list). Rename and delete from a pencil beside the name.
- [x] Deleting one that has apps asks which category they go to. The last category can't be deleted.
- [x] An empty category shows under All, so there is somewhere to drop.

**Drag and drop**

- [x] Drag a row onto a category, which lights up. Built with the browser's own drag and drop, so no new dependency.
- [x] From the keyboard, the Category menu in the edit form does the same.

**Detection fix this needs**

- [x] `/usr/bin` on this Mac holds 78 names that are all the same Apple stub file, including `swift`, `gcc` and `pip3`. Detection knows only 4 of them, so on a fresh Mac an added `swift` would wrongly show as installed. Recognize them by being the same file as `/usr/bin/git`. Never run them.

**Done when**

- [x] An added app, an added tool, a rename, a move, a deletion and a new category all survive a restart
- [x] They also survive a change to the built-in list
- [x] Everything works from the keyboard

## Part 2: settings, export and import (`feat/settings`)

- [x] Settings page from the board, opened from the bottom of the rail. Searching or picking a tab goes back to the list.
- [x] **Theme:** System, Light, Dark. **Zoom:** 80% to 150%. **Window opacity:** 50 to 100, which fades the background and not the text. **Reset to default** resets opacity and zoom.
- [x] Before building opacity: Electron's documentation should be checked for what a see-through window loses on macOS, such as its shadow, and it should be tried here. If the normal 100% look gets worse, stop and ask the owner.
- [x] **Window blur:** 0 to 64, seen when the opacity is under 100. Added by the owner after trying part 2.
- [x] The window buttons stay lined up with the header at every zoom.
- [x] **Restore deleted apps:** a button, shown when a built-in app was deleted. Moved here from part 1, because Settings is its place.
- [x] **Export:** saves one file with the list, links and appearance.
- [x] **Import:** asks first, then replaces the current list, links and appearance. The old settings are kept beside the new ones as `settings.before-import-<time>.json`.
- [x] An imported file is untrusted: it must carry the app's own marker and pass the same checks as typed input, links included. If anything fails, nothing changes and the page says why.

**Done when**

- [x] Every setting survives a restart
- [x] A file exported here and imported into an empty data folder gives the same list, links and look
- [x] A damaged file, an unrelated JSON file and one with a `javascript:` link are refused without changing anything
- [x] Text is readable at 50% opacity over a white and a black wallpaper

## Part 3: Check again and motion (`feat/motion`)

- [x] **Check again** moves from the rail to the top right, after the tabs. The search stays centered.
- [x] Rows glide to their new place when they are added, moved or deleted, using the browser's own animations, so no new dependency.
- [x] The check mark draws itself when an app turns to installed, and progress bars fill smoothly.
- [x] Forms, the settings page and tabs fade in. Buttons react to a press.
- [x] Search results appear at once, because motion there would slow typing down.
- [x] Everything is 200 ms or less, never blocks a click, and is off when Reduce Motion is on.

**Done when**

- [x] With Reduce Motion on, nothing moves
- [x] First paint and check times are no worse than the ones logged for M2

## Added by the owner after part 3: the order of apps

- [x] A dragged row goes where a line shows, inside its category or in another one
- [x] Option with the up and down arrows does the same from the keyboard, and a screen reader hears the new place
- [x] The order survives a restart, and is part of the export

## For every part

- [x] Tests first for the merge, the validation and the import. End-to-end tests for each "Done when", with the file dialogs replaced.
- [x] `design-qa` review, then lint, format, types, unit and end-to-end tests
- [x] `PLAN.md` (scope, data model, M5, "After version 1") and `docs/DECISIONS.md` updated
- [x] Stop and report. The owner merges or asks for the merge, then the next part starts.

## Not in this plan

- The terminal (M4).
- Reordering categories.
- Changing how an app is detected after adding it. Delete it and add it again.
- Adding an app that isn't on this Mac. Its ID has to be read from the real app, or the status could be wrong.
- A reminder to export after changes.
