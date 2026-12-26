# Settings with a sidebar

**Status:** approved on 2026-12-26, as a page inside the app. Done

Goal: Settings gets a sidebar with sections and the content next to it, as in GitDeck. No setting is added or removed. Branch: `feat/icon-and-variants`, because it builds on the page changed there and that branch isn't merged yet.

## Approaches

| Approach                                            | Trade-off                                                                                                                                                         |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A page with a sidebar inside the app (proposed)** | The rail, search and tabs stay, and a change to opacity, blur or background shows at once on the whole window. The rail and the sidebar stand next to each other. |
| A large window on top, as in GitDeck                | Closest to the picture. It covers the window whose opacity and blur are being set, and Import would open a second dialog on top of the first.                     |

## What it will look like

```
 ● ● ●             [ Search apps and tools ]        [All | Missing | Installed] (⟳)

 ☰   Settings       │  Appearance                                              ×
 ＋                 │
     ◐ Appearance   │  Theme
     ▭ Window       │  System follows your Mac.
     ⇅ Backup       │  [▞ System ] [▢ Light ] [■ Dark ]
                    │
                    │  Light background
                    │  [▢ Cream  ] [▢ White ]
                    │
                    │  Dark background
                    │  [■ Graphite ] [■ Charcoal ] [■ Midnight ]
                    │  [■ Pine     ] [■ Black    ] [■ Brown    ]
 ☾                  │
 ⚙                  │  App icon
                    │  In the Dock while the app is open. Finder keeps the original.
                    │  [ ◉ Cream ] [ ◉ Graphite ] [ ◉ Amber ] ...
```

| Section    | Holds                                                              |
| ---------- | ------------------------------------------------------------------ |
| Appearance | Theme, light background, dark background, app icon                 |
| Window     | Opacity, blur, zoom, and Reset to default, which resets just these |
| Backup     | Export, Import, and Restore deleted apps when there is one         |

## Steps

- [x] **Sidebar:** the title Settings and three sections, each with an icon and a name. Tab and the up and down arrows reach them, and a screen reader hears which one is open. Settings opens on Appearance and keeps the section while the app is open.
- [x] **Content:** a title, then each setting with its name and hint above its choices, aligned left, at most 640 px wide. Window and Backup keep their rows, with the control on the right.
- [x] **Theme as cards** with previews, like the backgrounds. Light and Dark show the background chosen for them, and System shows half of each.
- [x] **App icons** as cards with the picture above the name, so "Three circles" fits on one line.
- [x] **Close button** at the top right, which goes back to the list. My list in the rail still does the same.
- [x] **Small window with large zoom:** the sections move above the content as a row, because there is no room beside it.
- [x] The app's own style stays: no borders around cards, the chosen one has a fill and its radio button, and the keyboard focus is a fill.
- [x] `Settings.tsx` is about 300 lines, so each section gets its own file.
- [x] Tests: the e2e tests that use Settings go through the sections, and a new one walks the sections by keyboard, closes Settings and checks the smallest window at 150% zoom.
- [x] `docs/DECISIONS.md` and the Settings part of `PLAN.md`.
- [x] All checks, then the packaged app and screenshots of the three sections in light and dark, solid and see-through.
- [x] **Owner:** try it before it is committed.

## Left out

- GitDeck's other sections (Integrations, AI, Notifications, About), accent colors and fonts.
