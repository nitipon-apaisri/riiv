# A simpler rail

**Status:** approved on 2026-12-28, with the menu in the round button. Done, except the packaged app and VoiceOver

Goal: fewer icons in the rail at the left. With the terminal it would have six, all without words. Everything stays reachable. Branch: `feat/simpler-rail`, from `develop`, before `feat/m4-terminal`.

The owner chose each point on 2026-12-28. The screens are in the [design](https://claude.ai/artifact/Jzr91LzyR9kKF3dt6o4hSd).

## What the user sees

- **Add** is a round button that floats at the bottom right of the list, 40 px, in the main button color. It shows on the list and not in Settings. With the terminal open it sits above the panel. Its menu has Add app, Add category and Getting started, each with an icon. It replaces the window that first asked "Category" or "App". The menu grows out of the button and the plus turns into a cross.
- **Rail:** My list at the top, the theme switch and Settings at the bottom. M4 puts Terminal above the theme switch.
- **Settings** is a switch: a second click closes it. The list is then as it was, with the same tab and search. My list clears the search and goes to All, as before.
- **Changed while building,** by the owner: the theme switch and My list first left the rail, and came back after a look at the app. The button was 48 px.
- **Getting started** moves into that menu too, and into the Help menu, above RIIV Manual. An empty list also links to it: "New to RIIV? Getting started". It still opens by itself on the first launch.
- The header and the rows don't change.

## This reverses earlier decisions

- "A book on the rail", which the owner asked for instead of a Help menu item, because the menu needs a message from main to the window. The terminal's menu item needs the same message, so it is no longer an extra cost.
- The window that asks what to add.

## Steps

- [x] **Create the branch.** Commit nothing until asked.
- [x] **Tests first** (`e2e/app.spec.ts`):
  - Add floats at the bottom right, is missing in Settings, and with the list scrolled to its end covers no row. Checked in all four layouts and in the smallest window at 150% zoom.
  - A second click on Settings brings the list back with its tab and search, and the keyboard stays on the icon.
  - The guide opens from the Help menu and from an empty list. The link is gone once the list has an app.
  - My list clears the search and goes to All.
- [x] **Menu** (`src/main/index.ts`, `src/shared/api.ts`, `src/preload/index.ts`): "Getting Started" sends one message to the window. RIIV can be open without a window, so then it opens one first and sends the message once the page has loaded.
- [x] **Guide** (`store.ts`): the message opens it, unless a form is open, or what was typed there would be lost.
- [x] **Add** (`AddMenu.tsx`, new, for `AddChoice.tsx`): the floating button and its menu, with room under the last row so that it can be scrolled clear. It comes before the list in the page, or the keyboard would reach it only after every row.
- [x] **Rail** (`Rail.tsx`): take out Add and Getting started. Settings gets `aria-pressed`, because it's a switch now.
- [x] **Empty list** (`App.tsx`): the link, in the style of "Read the full manual".
- [x] **Icons** (`Icon.tsx`): remove the ones nothing uses anymore.
- [x] **"The plus at the left"** becomes "at the bottom right" in the empty list, step 1 of the guide, and twice in the manual.
- [x] **Manual** (`docs/MANUAL.md`): "The book at the bottom left opens it again" becomes the Help menu. Retake the pictures, because the rail is in them. Say where the theme is, if it doesn't yet.
- [x] **Decisions** (`docs/DECISIONS.md`): the points above, and what they replace.

## Checks

- [x] `pnpm lint`, `format:check`, `typecheck`, `test`, and the end-to-end tests for the guide, the empty list, the theme, Settings and search.
- [x] Point at a row behind the Add button: its own buttons must be reachable by scrolling a little.
- [x] Look at the list, Settings and an empty list in light and dark, and in the smallest window at 150% zoom.
- [x] The Help menu item with a window, without one, and while a form is open.

## Not included

- The terminal, its icon and its item in the View menu. They come with M4.
- Icons in the header and on the rows, and words beside the icons in the rail.
- A theme choice in the menu bar.
