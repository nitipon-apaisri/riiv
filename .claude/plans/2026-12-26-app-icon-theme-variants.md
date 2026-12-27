# App icon and theme variants

**Status:** approved on 2026-12-26, with background colors. Built and committed

Goal: the owner can choose the app's icon and its background color in Settings, as in GitDeck. Branch: `feat/icon-and-variants`, from `develop`. It adds to the Settings page and changes nothing else in the app.

## Approaches

**Theme variants**

| Approach                                   | Trade-off                                                                                                                                                                           |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Background colors per theme (proposed)** | System, Light and Dark stay, and each theme keeps its own color, also under System. The dark ones are already drawn in `docs/ui-boards/App.dc.html`. Buttons and checks stay amber. |
| Accent colors per theme, GitDeck's five    | Changes buttons, checks and progress bars, not the background. Needs new colors checked on every background, and moves away from the amber and orange of the logo.                  |
| One more theme, GitDeck's Warm             | Least to build, but our Light is already warm, so there would be little new. It also can't follow the Mac: System only picks Light or Dark.                                         |

**App icon**

| Approach                                     | Trade-off                                                                                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dock icon while the app runs, as GitDeck** | One Electron call. Finder, Launchpad and the Dock after quitting keep Cream.                                                                          |
| Change the icon of the app file too          | Stays after quitting, but writes into the installed app. That can break its signature, may need the user's permission, and is lost with every update. |

## What it will look like

```
 Appearance

 Theme                                    [ System | Light | Dark ]
 ------------------------------------------------------------------
 Light background                                  (✓) Cream
                                                   ( ) White
 ------------------------------------------------------------------
 Dark background            (✓) Graphite  ( ) Charcoal  ( ) Midnight
                            ( ) Pine      ( ) Black     ( ) Brown
 ------------------------------------------------------------------
 App icon
 Changes the Dock icon while the app is open. Finder keeps the
 original.
   [✓ Cream ]  [ Graphite ]  [ Amber         ]
   [ Orange ]  [ Brown    ]  [ Overlap       ]
   [ Eclipse]  [ Three circles ]  [ Two squares ]
 ------------------------------------------------------------------
 Window opacity ...
```

Each background shows a swatch of its color, and each icon its picture. The chosen one has a check mark, so color is never the only sign.

## Steps

**Saved settings**

- [x] `lookSchema` gains `light` (`cream`, `white`), `dark` (`graphite`, `charcoal`, `midnight`, `pine`, `black`, `brown`) and `icon` (the nine icons). Defaults are today's look: Cream, Graphite and the Cream icon.
- [x] The places that list the look's fields by name: `store.ts`, `backup.ts` (export and import), `ipc.ts`, and the renderer's `store.ts`. A value the app doesn't know becomes the default in the settings file, as `blur` does now. An export from before this change still imports.
- [x] Tests first, in `store.test.ts` and `backup.test.ts`: the three settings are kept, exported and imported, old files get the defaults.

**Background colors**

- [x] Tokens in `index.css` for each background: window, popover, muted text, and the denser panel for see-through windows. Dark window and text colors come from the board. White starts from GitDeck's Light. Brown's text colors are the board's base ones.
- [x] A test reads the tokens and checks that text and muted text keep 4.5:1 on the window, panels and popovers, and on see-through panels at 50% opacity over a white and a black wallpaper.
- [x] The window opens in the chosen color, with no flash of Graphite or Cream first.

- [x] A small preview of the list in each background's own colors, as in GitDeck. Asked for by the owner after trying it.

**App icon**

- [x] Main sets the Dock icon at launch, on every change and after an import. Main and the interface use the pictures already in `docs/app-icon/`, so the repo gets no second copy.
- [x] A Dock icon that can't be set is logged and never stops the app from opening.

**Settings page**

- [x] The three rows above, as native radio buttons, so the arrow keys work without extra code. They follow the page's soft style and its fill for keyboard focus.
- [x] An e2e test: choose a background and an icon by keyboard, restart, and both are still chosen. It also checks that main was asked to set that icon.

**Finish**

- [x] `docs/DECISIONS.md` and the settings list in `PLAN.md`.
- [x] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test` and `pnpm e2e`.
- [x] `pnpm package`, then check that the packaged app can read the pictures, because they sit inside `app.asar` there.
- [ ] **Owner:** see the Dock icon change. The Dock on this Mac hides itself, so it was not in the screenshot.
- [x] Screenshots of Settings and the list in all eight backgrounds, solid and see-through.
- [x] **Owner:** try it before anything is committed.

## Left out

- Accent colors and the font choice from GitDeck.
- The user's own picture as the app icon.
- **Reset to default** stays as it is: it resets opacity, blur and zoom, not the theme, background or icon.
