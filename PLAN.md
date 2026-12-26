# Mac In Time: build plan

A Mac desktop app for setting up a new machine. It lists apps and developer tools, checks which ones are already installed (however they were installed), and links to each one's official site. You install things yourself, from the site or in the built-in terminal.

Design: https://claude.ai/artifact/U6V9RumoSoReARjMHRxH6A

## 1. Scope

**Version 1 does this**

- Shows a list of apps and tools, grouped by category
- Detects each item's status on launch, on window focus, after a terminal command finishes, and on Check again
- Opens each item's official site from an icon, with a link the user can add, change or clear
- Includes a real terminal in the bottom panel
- Has light and dark themes, plus window opacity, window blur and zoom settings

**Version 1 does not do this**

- **Install anything by itself.** There is no Install button, queue or background `brew install`. The only commands that change the Mac are ones the user types in the terminal.
- Uninstall or upgrade apps
- Add items to the list from inside the app (edit `catalog.json` instead)
- Ship through the Mac App Store, because sandboxing blocks the terminal and detection

## 2. Decisions still open

| Decision        | Build with this until told otherwise                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Dark background | Graphite `#1C1D20`. Others designed: Charcoal `#1D1A18`, Midnight `#101826`, Pine `#0F1D19`, Black `#000000`                |
| Blur control    | Slider from 0 to 64. If the native add-on in section 8 causes trouble, use Electron's built-in vibrancy as an on/off switch |

## 3. Stack

| Part       | Choice                                                        |
| ---------- | ------------------------------------------------------------- |
| Shell      | Electron, latest stable, via electron-vite                    |
| UI         | React, TypeScript, Tailwind, shadcn/ui                        |
| Terminal   | xterm.js (`@xterm/xterm`, `@xterm/addon-fit`) with `node-pty` |
| State      | Zustand                                                       |
| Validation | Zod, for the catalog, saved data and IPC                      |
| Storage    | One JSON file in `app.getPath('userData')`                    |
| Tests      | Vitest for detection and links, Playwright for one smoke test |
| Packaging  | electron-builder: signed, notarized DMG                       |

Target macOS 15 or later on Apple Silicon. Intel is best effort.

`node-pty` is a native module, so it must be rebuilt for Electron's version (`electron-builder install-app-deps`). Keep it out of the bundle and unpack it from the asar archive.

## 4. Architecture

```
src/
  main/
    detect/        homebrew.ts  clt.ts  apps.ts  cli.ts  index.ts
    terminal.ts    one node-pty session
    links.ts       validate and open links
    window.ts      theme, opacity, blur
    store.ts
    ipc.ts
  preload/         index.ts        typed, minimal API
  renderer/        React UI
  shared/          types.ts  catalog.schema.ts
native/            blur.mm         window blur add-on
catalog/           catalog.json  icons/
```

### Security rules

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, and a strict Content Security Policy with no remote content.
- Detection runs fixed commands with `execFile` and an argument array. Never use `shell: true`.
- **The terminal is a full shell.** Its IPC channel accepts input only from the terminal component in the app's own window. Nothing in the app types into it, not even from a catalog entry.
- **Links:** open only `http:` and `https:` addresses with `shell.openExternal`. Check this in the main process every time, not just when saving. Block all navigation and new windows inside the app.
- The renderer asks to open a link by item ID. Main looks up the address.

## 5. Data model

```ts
type Item = {
  id: string // "vscode"
  name: string
  description: string
  category: 'essentials' | 'development' | 'cli' | 'browsers' | 'productivity'
  url: string // official site, "" if unknown
  icon?: string // file in catalog/icons
  detect: {
    brew?: { type: 'formula' | 'cask'; token: string }
    bundleIds?: string[] // GUI apps
    binaries?: string[] // command-line tools
    paths?: string[] // e.g. "~/.nvm/nvm.sh"
  }
}

type Status = {
  state: 'checking' | 'installed' | 'missing' | 'error'
  source?: 'homebrew' | 'appstore' | 'manual' | 'system'
  version?: string
  path?: string
  error?: string
}

type Saved = {
  links: Record<string, string> // the user's changes only
  theme: 'system' | 'light' | 'dark'
  opacity: number // 50 to 100, default 100
  blur: number // 0 to 64, default 49
  zoom: 80 | 90 | 100 | 110 | 125 | 150
  terminalOpen: boolean
}
```

Keep the user's links apart from the catalog, so an app update never overwrites them. The link shown is `links[id] ?? item.url`. An empty string means the user cleared it.

## 6. Detection

An item is installed if **any** of its checks pass. Give each check a 5 second timeout. A failed check gives `error`, never `missing`.

**Do these once per refresh, then match every item against the results:**

1. **Homebrew:** test for `/opt/homebrew/bin/brew`, then `/usr/local/bin/brew`.
2. **Command Line Tools:** run `xcode-select -p` and check that the folder it prints exists.
3. **Homebrew packages:** run `brew info --json=v2 --installed` for formulae, casks and versions in one call.
4. **GUI apps:** scan `/Applications`, `/Applications/Utilities`, `~/Applications` and `/System/Applications` for `.app` folders. Read the bundle ID with `plutil -extract CFBundleIdentifier raw -o - <app>/Contents/Info.plist`, and the version from `CFBundleShortVersionString`.
5. **Shell PATH:** run `/bin/zsh -ilc 'printf "__PATH__%s" "$PATH"'` once and keep the text after the marker. If it fails, use the Homebrew folder, `/usr/local/bin`, `/usr/bin`, `~/.local/bin` and `~/.cargo/bin`.

**Working out the source**

- In the Homebrew results: `homebrew`
- App contains `Contents/_MASReceipt/receipt`: `appstore`
- Under `/System` or `/usr/bin`, or in the Command Line Tools: `system`
- Anything else: `manual`, shown as "Added by hand"

**When to check:** on launch, on window focus (at most every 10 seconds), on Check again, and when a terminal command ends (section 7). If a check is already running, queue one more instead of starting a second.

**Traps**

- `/usr/bin/git`, `python3`, `clang` and `make` exist on a fresh Mac as stubs. Running one opens Apple's install popup. Ignore any `/usr/bin` match for these unless step 2 passed, and never run them to find out.
- An app opened from Finder doesn't get the shell's PATH. That's why step 5 exists.
- `nvm` is a shell function, not a binary. Detect `~/.nvm/nvm.sh`.
- Don't depend on `mdfind`. Spotlight may still be indexing on a new Mac.

## 7. Terminal

- Start the user's login shell (`$SHELL -l`, or `/bin/zsh -l`) with `node-pty` in the home folder.
- One session. It keeps running while the panel is hidden, and ends when the app quits.
- Password prompts from `sudo` and Homebrew work as normal, because it is a real terminal. The app never reads or stores them.
- Fit the columns and rows to the panel whenever the panel, window or zoom changes.
- **Knowing when a command ends:** watch the shell's foreground process (`pty.process`). When it returns to the shell's own name, wait 500 ms and check again. This needs no changes to the user's shell setup.
- **Quitting with a command running:** ask first, because it could stop an install halfway.
- Panel buttons: Clear and Hide. The rail icon shows it again.
- If the shell exits, show "Session ended" and a Restart button.

## 8. Interface

Follow the design file. One window, 1280 × 840 by default.

- **Header:** search in the middle, tabs on the right (All, Missing, Installed, each with a count). No app title.
- **Left rail:** My list, Terminal, Check again, then theme switch and Settings at the bottom
- **Main panel:** items grouped by category in two columns, each group with a progress bar
- **Bottom panel:** Terminal

**Item row:** icon, name, description, status, and the link icon at the far right.

| Link state          | What the row shows                                                 |
| ------------------- | ------------------------------------------------------------------ |
| Has a link          | Open icon. Clicking it opens the default browser                   |
| No link             | Plus icon, which opens the editor                                  |
| Pointing at the row | A pencil icon also appears, to edit the link                       |
| Editing             | An address field with Save and Cancel. Enter saves, Escape cancels |

Saving adds `https://` if it's missing. Saving an empty field clears the link. Anything that isn't a web address shows "Enter a web address, such as https://example.com" and isn't saved.

**Colors**

| Use                 | Light                         | Dark                 |
| ------------------- | ----------------------------- | -------------------- |
| Window              | `#FEF3E2`                     | `#1C1D20` (Graphite) |
| Text                | `#2A1A0E`                     | `#F6F3EE`            |
| Secondary text      | `#634833`                     | `#C8CBD1`            |
| Panels              | White at 58%                  | White at 6.5%        |
| Checks and progress | `#D4621A`                     | `#F4AE52`            |
| Main button         | `#F4AE52` with `#2A1A0E` text | Same                 |

Never show status by color alone. Everything must work from the keyboard, including the pencil icon.

**Settings**

- **Theme:** System, Light, Dark
- **Window opacity:** 50 to 100. It stops at 50 so text stays readable.
- **Window blur radius:** 0 to 64. No effect at 100% opacity, so say so there.
- **Zoom:** 80% to 150%, using `webContents.setZoomFactor`
- **Reset to default:** resets opacity, blur and zoom

**Window blur:** Electron's `vibrancy` has fixed styles and no radius. An adjustable one needs a small native add-on calling `CGSSetWindowBackgroundBlurRadius`, a private Apple function that other terminal apps also use. It can break in a macOS update, so look it up at runtime and fall back to no blur if it's missing. The window must be created with `transparent: true`.

## 9. Starter list

| Category     | Items                                         | Homebrew name                                       |
| ------------ | --------------------------------------------- | --------------------------------------------------- |
| Essentials   | Homebrew, Command Line Tools, Git             | none, none, `git`                                   |
| Development  | Visual Studio Code, Docker Desktop, TablePlus | `visual-studio-code`, `docker-desktop`, `tableplus` |
| Command line | Node.js, GitHub CLI, ripgrep (binary `rg`)    | `node`, `gh`, `ripgrep`                             |
| Browsers     | Google Chrome                                 | `google-chrome`                                     |
| Productivity | Slack, Raycast, Rectangle, Obsidian           | `slack`, `raycast`, `rectangle`, `obsidian`         |

**Links to start with**

| Item               | Link                                           |
| ------------------ | ---------------------------------------------- |
| Homebrew           | https://brew.sh                                |
| Command Line Tools | https://developer.apple.com/xcode/resources/   |
| Git                | https://git-scm.com                            |
| Visual Studio Code | https://code.visualstudio.com                  |
| Docker Desktop     | https://www.docker.com/products/docker-desktop |
| TablePlus          | https://tableplus.com                          |
| Node.js            | https://nodejs.org                             |
| GitHub CLI         | https://cli.github.com                         |
| ripgrep            | https://github.com/BurntSushi/ripgrep          |
| Google Chrome      | https://www.google.com/chrome/                 |
| Slack              | https://slack.com                              |
| Raycast            | https://raycast.com                            |
| Rectangle          | https://rectangleapp.com                       |
| Obsidian           | https://obsidian.md                            |

All but the first two match the homepage in Homebrew's records on 26 December 2026. Check those two by hand.

**Icons:** for an installed app, use its real icon from `app.getFileIcon`. For a missing one, use the bundled svgl file. svgl has none for TablePlus, Rectangle or ripgrep, so use the simple ones in the design. Check each company's logo rules before a public release.

Confirm each bundle ID against the real app before adding it. Don't guess them.

## 10. Milestones

Finish and check each one before starting the next.

**M1: Detection, no UI.** Build `detect/` and a script that prints a status table.

- [ ] Done when it's correct for one Homebrew app, one hand-installed app, one App Store app and one missing app
- [ ] Done when it never triggers Apple's Command Line Tools popup on a Mac without them

**M2: The list.** Window, header, rail, groups, search, tabs, both themes, Check again.

- [ ] Done when the window appears within 1 second and all statuses resolve within 5 seconds

**M3: Links.** Open, add, edit, clear and save.

- [ ] Done when an edited link survives a restart and a catalog update
- [ ] Done when `javascript:`, `file:` and custom app addresses are refused both on save and on open

**M4: Terminal.** Session, resize, clear, hide, recheck after a command, quit warning.

- [ ] Done when `brew install ripgrep` typed there flips ripgrep to installed without pressing Check again
- [ ] Done when a `sudo` password prompt works and `vim` displays correctly

**M5: Settings.** Opacity, blur, zoom, reset.

- [ ] Done when every setting survives a restart and the text is readable at 50% opacity over a white and a black wallpaper

**M6: Release.** Icon, signing, notarization, DMG.

- [ ] Done when the DMG opens without a Gatekeeper warning on a clean Mac and the terminal works in the signed build. Native modules often fail only there.

Signing and notarization need a paid Apple Developer account. Skip M6 if the app is only for your own Macs.

## 11. Testing

- Unit test detection with recorded command output, including empty, malformed and timed-out results.
- Unit test link checks with hostile input.
- Test on a clean macOS virtual machine (UTM or Tart). A development Mac hides the bugs that matter here, because everything is already installed.

## 12. After version 1

1. Add, remove and reorder items in the app
2. Install missing apps from the app
3. Export and import the list as a Brewfile. Parse it as text and never run an imported one, because a Brewfile is Ruby code.
4. Ready-made lists, such as "Web developer"
5. Show available updates
