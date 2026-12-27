# The installer window

**Status:** approved on 2026-12-27. Done, except the look in dark mode

Goal: opening the DMG shows how to install the app, and how to get past the macOS block on the first launch. The look is design D, "ASCII circles", in the [design](https://claude.ai/artifact/GuKytzeMDJwX5ZUSnu9XH9#artboard-AsciiCircles), chosen by the owner. Branch: `feat/dmg-window`, from `develop`. It goes before step 3 of the first release, so that 0.1.0-rc.1 has it.

Today the DMG has electron-builder's standard picture and says nothing about the block.

## Steps

- [x] **Script** `scripts/dmg-background.mjs`: works out the two circles in characters, adds the two lines of text, and saves `build/background.png` (660 x 452) and `build/background@2x.png`. It uses the Playwright already in the project with the installed Google Chrome, and the bundled JetBrains Mono. Run by hand when the design changes, not in a build.
- [x] **`electron-builder.yml`,** a `dmg` block: the picture, 80 px icons with 13 px names, the app at 229, 157 and Applications at 455, 175, and the title "Mac In Time" with the version. A comment here and in the script says that the picture and the positions change together.
- [x] **Docs:** an entry in `docs/DECISIONS.md`.

## Checks

- [x] `pnpm package`, then open the DMG. The icons sit in the empty centers, the `>` signs are between them, no name touches a character, and both lines of text are whole.
- [ ] **Owner:** look at it in Finder in light and in dark mode. Finder should keep the names black in both.
- [x] Drag the app from the DMG to a temporary folder and check its signature with `codesign --verify`.
- [x] `pnpm lint`, `format:check`, `typecheck` and `test`. No end-to-end test covers the DMG.

## Choices

- **The PNGs are in git,** so a release build needs no Chrome. The script is kept too, unlike in GitDeck, so the picture can be changed later.
- **One light picture for both modes.** A DMG can't switch pictures, and user reports say Finder keeps the names black over one.
- **The window takes its size from the picture.** electron-builder ignores `dmg.window` when there is a picture. The title bar is part of that size, so the picture is 32 px taller than what is seen.
- **Cream,** the background of the app icon and of the light theme.

**Not included:** the DMG file name without spaces, which is in the first-release plan, a license window, and a custom icon for the DMG file.
