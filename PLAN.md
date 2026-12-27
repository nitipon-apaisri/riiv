# Mac In Time: build plan

A Mac desktop app for setting up a machine after a factory reset. It lists apps and developer tools, checks which ones are already installed (however they were installed), and links to each one's official site. You install things yourself, from the site or in the built-in terminal.

Design: https://claude.ai/artifact/U6V9RumoSoReARjMHRxH6A. Why it exists, and the reasons behind the list and the release: `docs/superpowers/specs/2026-12-26-mac-in-time-design.md`.

## 1. Scope

**Version 1 does this**

- Shows a list of apps and tools, grouped by category
- Detects each item's status on launch, on window focus, after a terminal command finishes, and on Check again
- Lets the user add, edit, move and delete items and categories
- Opens each item's official site from an icon, with a link the user can add, change or clear
- Includes a real terminal in the bottom panel
- Has light and dark themes, plus window opacity, blur and zoom settings
- Exports the list, links and appearance to a file, and imports it again after a reset

**Version 1 does not do this**

- **Install anything by itself.** There is no Install button, queue or background `brew install`. The only commands that change the Mac are ones the user types in the terminal.
- Uninstall or upgrade apps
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
| Packaging  | electron-builder: ad-hoc signed DMG on a GitHub release       |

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
native/            blur.m          window blur add-on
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
  category: string // ID of a category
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
  list: {
    added: Item[]
    changed: Record<string, { name?: string; description?: string; category?: string }>
    deleted: string[] // built-in items only
    order?: string[] // item IDs, missing until an item is moved
    categories?: { id: string; label: string }[] // in screen order, missing until changed
  }
  theme: 'system' | 'light' | 'dark'
  light: 'cream' | 'white' // background
  dark: 'graphite' | 'charcoal' | 'midnight' | 'pine' | 'black' | 'brown'
  icon: string // in the Dock, default 'cream'
  opacity: number // 50 to 100, default 100
  blur: number // 0 to 64, default 49
  zoom: 80 | 90 | 100 | 110 | 125 | 150
  terminalOpen: boolean
}
```

Keep the user's links apart from the catalog, so an app update never overwrites them. The link shown is `links[id] ?? item.url`. An empty string means the user cleared it. An added item keeps its link in `links` too.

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

- `/usr/bin/git`, `python3`, `swift` and about 75 more exist on a fresh Mac as stubs, all of them the same file under different names. Running one opens Apple's install popup. Ignore any match that is the same file as `/usr/bin/git` unless step 2 passed, and never run them to find out.
- An app opened from Finder doesn't get the shell's PATH. That's why step 5 exists.
- `nvm` is a shell function, not a binary. Detect `~/.nvm/nvm.sh`.
- Homebrew's `orca` is a different app and its `gather` installs the older Gather, so those two items have no Homebrew name.
- Match Homebrew packages on the short name (`terraform`), not the full one (`hashicorp/tap/terraform`).
- `brew info --installed` silently leaves out packages from sources Homebrew doesn't trust, such as MongoDB's. Run the other checks too, and give a tool whose real path is in Homebrew's folder the source `homebrew`.
- Match apps on bundle ID, never on file name: Numbers is `Numbers Creator Studio.app`.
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

- **Header:** search in the middle, tabs on the right (All, Missing, Installed, each with a count), then Check again. No app title.
- **Left rail:** My list, Add, Terminal, then theme switch and Settings at the bottom
- **Main panel:** items grouped by category in two columns, each group with a progress bar. Order: Essentials, Development, AI, Browsers, Chat and mail, Productivity, Command line
- **Bottom panel:** Terminal

**Item row:** icon, name, description, status, and the link icon at the far right.

| Link state          | What the row shows                                               |
| ------------------- | ---------------------------------------------------------------- |
| Has a link          | Open icon. Clicking it opens the default browser                 |
| No link             | Plus icon, which opens the editor                                |
| Pointing at the row | A pencil icon also appears, to edit the item, its link included  |
| Editing             | A form with Save, Cancel and Delete. Enter saves, Escape cancels |

A row can be dragged to another place or category. Option with the up and down arrows moves it inside its category.

Saving adds `https://` if it's missing. Saving an empty field clears the link. "Use official link" appears when the user changed a built-in link. Anything that isn't a web address shows "Enter a web address, such as https://example.com" and isn't saved.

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

A page with a sidebar: Appearance (theme, backgrounds, app icon), Window (opacity, blur, zoom, reset) and Backup (export, import, restore).

- **Theme:** System, Light, Dark
- **Light background:** Cream, White
- **Dark background:** Graphite, Charcoal, Midnight, Pine, Black, Brown
- **App icon:** nine pictures from `docs/app-icon/`, in the Dock while the app runs
- **Window opacity:** 50 to 100. It stops at 50 so text stays readable.
- **Window blur radius:** 0 to 64. No effect at 100% opacity, so say so there.
- **Zoom:** 80% to 150%, using `webContents.setZoomFactor`
- **Reset to default:** resets opacity, blur and zoom
- **Export and Import:** the list, links and appearance, in one file
- **Restore deleted apps:** shown when a built-in item was deleted

**Window blur:** Electron's `vibrancy` has fixed styles and no radius. An adjustable one needs a small native add-on calling `CGSSetWindowBackgroundBlurRadius`, a private Apple function that other terminal apps also use. It can break in a macOS update, so look it up at runtime and fall back to no blur if it's missing. The window must be created with `transparent: true`.

## 9. The list

The owner's own apps and tools, confirmed on 2026-12-26. `catalog/catalog.json` is the source of truth. This is the approved starting point.

**Essentials**

Homebrew (https://brew.sh), Command Line Tools (https://developer.apple.com/xcode/resources/) and Git (`git`, https://git-scm.com).

**Development**

| id                  | Name               | Bundle ID                         | Homebrew cask        | Link                                           |
| ------------------- | ------------------ | --------------------------------- | -------------------- | ---------------------------------------------- |
| `vscode`            | Visual Studio Code | `com.microsoft.VSCode`            | `visual-studio-code` | https://code.visualstudio.com/                 |
| `cursor`            | Cursor             | `com.todesktop.230313mzl4w4u92`   | none                 | https://cursor.com                             |
| `datagrip`          | DataGrip           | `com.jetbrains.datagrip`          | `datagrip`           | https://www.jetbrains.com/datagrip/            |
| `jetbrains-toolbox` | JetBrains Toolbox  | `com.jetbrains.toolbox`           | `jetbrains-toolbox`  | https://www.jetbrains.com/toolbox-app/         |
| `docker`            | Docker Desktop     | `com.docker.docker`               | `docker-desktop`     | https://www.docker.com/products/docker-desktop |
| `warp`              | Warp               | `dev.warp.Warp-Stable`            | `warp`               | https://www.warp.dev/terminal                  |
| `bruno`             | Bruno              | `com.usebruno.app`                | `bruno`              | https://www.usebruno.com/                      |
| `postman`           | Postman            | `com.postmanlabs.mac`             | `postman`            | https://www.postman.com/                       |
| `redis-insight`     | Redis Insight      | `org.RedisLabs.RedisInsight-V2`   | `redis-insight`      | https://redis.io/insight/                      |
| `mongodb-compass`   | MongoDB Compass    | `com.mongodb.compass`             | `mongodb-compass`    | https://www.mongodb.com/products/compass       |
| `gitdeck`           | GitDeck            | `com.gitdeck.app`                 | none                 | https://github.com/nitipon-apaisri/git-deck    |
| `gitkraken`         | GitKraken          | `com.axosoft.gitkraken`           | `gitkraken`          | https://www.gitkraken.com/                     |
| `sourcetree`        | Sourcetree         | `com.torusknot.SourceTreeNotMAS`  | `sourcetree`         | https://www.sourcetreeapp.com/                 |
| `diffchecker`       | Diffchecker        | `com.checkersoftware.diffchecker` | none                 | https://www.diffchecker.com/desktop/           |
| `jsoneditor`        | JSON Editor        | `com.suykorng.JSONEditor`         | none                 | https://apps.apple.com/app/id6759851743        |
| `craft-anything`    | Craft Anything     | `ai.storyteller.craft-anything`   | `craft-anything`     | https://getartcraft.com/apps/craft-anything    |
| `homebrew-app`      | Homebrew app       | `sh.brew.app`                     | `homebrew-app`       | https://github.com/Homebrew/BrewUI             |

**AI**

| id             | Name         | Bundle ID                        | Homebrew cask   | Link                                                   |
| -------------- | ------------ | -------------------------------- | --------------- | ------------------------------------------------------ |
| `claude`       | Claude       | `com.anthropic.claudefordesktop` | `claude`        | https://claude.com/download                            |
| `gemini`       | Gemini       | `com.google.GeminiMacOS`         | `google-gemini` | https://gemini.google/                                 |
| `claude-usage` | Claude Usage | `HamedElfayome.Claude-Usage`     | none            | https://github.com/hamed-elfayome/Claude-Usage-Tracker |
| `orca`         | Orca         | `com.stablyai.orca`              | none            | https://github.com/stablyai/orca                       |
| `herdr`        | Herdr        | `dev.herdr.app`                  | `herdr-app`     | https://herdr.dev/                                     |
| `rex`          | Rex          | `com.superlogical.rex`           | `rex-app`       | https://www.superlogical.com/rex                       |

**Browsers**

| id       | Name          | Bundle ID           | Homebrew cask   | Link                           |
| -------- | ------------- | ------------------- | --------------- | ------------------------------ |
| `brave`  | Brave         | `com.brave.Browser` | `brave-browser` | https://brave.com/             |
| `chrome` | Google Chrome | `com.google.Chrome` | `google-chrome` | https://www.google.com/chrome/ |

**Chat and mail**

| id        | Name            | Bundle ID                  | Homebrew cask     | Link                                                              |
| --------- | --------------- | -------------------------- | ----------------- | ----------------------------------------------------------------- |
| `line`    | LINE            | `jp.naver.line.mac`        | none              | https://line.me                                                   |
| `teams`   | Microsoft Teams | `com.microsoft.teams2`     | `microsoft-teams` | https://www.microsoft.com/en/microsoft-teams/group-chat-software/ |
| `spark`   | Spark           | `com.readdle.SparkDesktop` | `readdle-spark`   | https://sparkmailapp.com/                                         |
| `discord` | Discord         | `com.hnc.Discord`          | `discord`         | https://discord.com/                                              |
| `gather`  | Gather          | `com.gather.GatherV2`      | none              | https://www.gather.town                                           |

**Productivity**

| id          | Name              | Bundle ID                          | Homebrew cask       | Link                                         |
| ----------- | ----------------- | ---------------------------------- | ------------------- | -------------------------------------------- |
| `raycast`   | Raycast           | `com.raycast.macos`                | `raycast`           | https://raycast.com/                         |
| `shottr`    | Shottr            | `cc.ffitch.shottr`                 | `shottr`            | https://shottr.cc/                           |
| `figma`     | Figma             | `com.figma.Desktop`                | `figma`             | https://www.figma.com/                       |
| `craft`     | Craft             | `com.lukilabs.lukiapp`             | `craft`             | https://www.craft.do/                        |
| `forklift`  | ForkLift          | `com.binarynights.ForkLift`        | `forklift`          | https://binarynights.com/                    |
| `openvpn`   | OpenVPN Connect   | `org.openvpn.client.app`           | `openvpn-connect`   | https://openvpn.net/client/                  |
| `wireguard` | WireGuard         | `com.wireguard.macos`              | none                | https://www.wireguard.com/install/           |
| `vorssaint` | Vorssaint         | `com.vorssaint.utils`              | `vorssaint`         | https://github.com/vorssaint/vorssaint-utils |
| `numbers`   | Numbers           | `com.apple.Numbers`                | none                | https://www.apple.com/numbers/               |
| `artcraft`  | ArtCraft Launcher | `ai.storyteller.artcraft-launcher` | `artcraft-launcher` | https://github.com/storytold/craft-launcher  |
| `deckcraft` | DeckCraft         | `ai.storyteller.deckcraft`         | `deckcraft`         | https://github.com/storytold/deckcraft       |
| `gridcraft` | GridCraft         | `ai.storyteller.gridcraft`         | `gridcraft`         | https://github.com/storytold/gridcraft       |
| `wordcraft` | WordCraft         | `ai.storyteller.wordcraft`         | `wordcraft`         | https://github.com/storytold/wordcraft       |
| `steam`     | Steam             | `com.valvesoftware.steam`          | `steam`             | https://store.steampowered.com/about/        |

**Command line**

| id            | Name          | Check                | Homebrew                | Link                                                                                    |
| ------------- | ------------- | -------------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `nvm`         | nvm           | path `~/.nvm/nvm.sh` | `nvm`                   | https://github.com/nvm-sh/nvm                                                           |
| `node`        | Node.js       | `node`               | `node`                  | https://nodejs.org/                                                                     |
| `pnpm`        | pnpm          | `pnpm`               | `pnpm`                  | https://pnpm.io/                                                                        |
| `bun`         | Bun           | `bun`                | `bun`                   | https://bun.com/                                                                        |
| `uv`          | uv            | `uv`                 | `uv`                    | https://docs.astral.sh/uv/                                                              |
| `go`          | Go            | `go`                 | `go`                    | https://go.dev/                                                                         |
| `claude-code` | Claude Code   | `claude`             | cask `claude-code`      | https://claude.com/product/claude-code                                                  |
| `opencode`    | opencode      | `opencode`           | `opencode-v2`           | https://opencode.ai                                                                     |
| `gh`          | GitHub CLI    | `gh`                 | `gh`                    | https://cli.github.com/                                                                 |
| `neovim`      | Neovim        | `nvim`               | `neovim`                | https://neovim.io/                                                                      |
| `ripgrep`     | ripgrep       | `rg`                 | `ripgrep`               | https://github.com/BurntSushi/ripgrep                                                   |
| `lazygit`     | lazygit       | `lazygit`            | `lazygit`               | https://github.com/jesseduffield/lazygit/                                               |
| `lazydocker`  | lazydocker    | `lazydocker`         | `lazydocker`            | https://github.com/jesseduffield/lazydocker                                             |
| `btop`        | btop          | `btop`               | `btop`                  | https://github.com/aristocratos/btop                                                    |
| `mole`        | mole          | `mole`               | `mole`                  | https://mole.fit                                                                        |
| `sem`         | sem           | `sem`                | `sem-cli`               | https://ataraxy-labs.github.io/sem/                                                     |
| `awscli`      | AWS CLI       | `aws`                | `awscli`                | https://aws.amazon.com/cli/                                                             |
| `terraform`   | Terraform     | `terraform`          | `terraform`             | https://www.terraform.io                                                                |
| `supabase`    | Supabase CLI  | `supabase`           | `supabase`              | https://supabase.com                                                                    |
| `railway`     | Railway CLI   | `railway`            | `railway`               | https://railway.com/                                                                    |
| `stripe`      | Stripe CLI    | `stripe`             | `stripe-cli`            | https://docs.stripe.com/stripe-cli                                                      |
| `livekit-cli` | LiveKit CLI   | `lk`                 | `livekit-cli`           | https://livekit.io                                                                      |
| `cloudflared` | cloudflared   | `cloudflared`        | `cloudflared`           | https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/ |
| `ngrok`       | ngrok         | `ngrok`              | cask `ngrok`            | https://ngrok.com/                                                                      |
| `k6`          | k6            | `k6`                 | `k6`                    | https://k6.io                                                                           |
| `gitleaks`    | gitleaks      | `gitleaks`           | `gitleaks`              | https://gitleaks.io/                                                                    |
| `osv-scanner` | OSV-Scanner   | `osv-scanner`        | `osv-scanner`           | https://google.github.io/osv-scanner/                                                   |
| `postgresql`  | PostgreSQL 18 | `psql`               | `postgresql@18`         | https://www.postgresql.org/                                                             |
| `redis`       | Redis         | `redis-server`       | `redis`                 | https://redis.io/                                                                       |
| `mongodb`     | MongoDB 7     | `mongod`             | `mongodb-community@7.0` | https://www.mongodb.com/try/download/community                                          |

**Icons:** for an installed app, use its real icon. For a missing one, use the bundled svgl file. When svgl has none, show a plain tile with the first letter. Check each company's logo rules before a public release.

Confirm each bundle ID against the real app before adding it. Don't guess them.

## 10. Milestones

Finish and check each one before starting the next.

**M1: Detection, no UI.** Build `detect/` and a script that prints a status table.

- [x] Done when it's correct for one Homebrew app, one hand-installed app, one App Store app and one missing app (made up, because this Mac has the whole list)
- [ ] Done when it never triggers Apple's Command Line Tools popup on a Mac without them

**M2: The list.** Window, header, rail, groups, search, tabs, both themes, Check again.

- [x] Done when the window appears within 1 second and all statuses resolve within 5 seconds

**M3: Links.** Open, add, edit, clear and save.

- [x] Done when an edited link survives a restart and a catalog update
- [x] Done when `javascript:`, `file:` and custom app addresses are refused both on save and on open

**M4: Terminal.** Session, resize, clear, hide, recheck after a command, quit warning.

- [ ] Done when `brew install ripgrep` typed there flips ripgrep to installed without pressing Check again
- [ ] Done when a `sudo` password prompt works and `vim` displays correctly
- [ ] Done when `electron-builder.yml` no longer leaves `node-pty` out, and the terminal works in the packaged app

**M5: Settings.** Opacity, blur, zoom, reset, export and import.

- [x] Done when every setting survives a restart and the text is readable at 50% opacity over a white and a black wallpaper

**M6: Release.** DMG, signed ad hoc, on a public GitHub release. The first release comes after M3 and covers what exists by then.

- [ ] Done when the DMG, downloaded from GitHub on a clean Mac without Homebrew or the Command Line Tools, opens after one "Open Anyway"
- [ ] Done when the statuses are right there and Apple's install popup never appears
- [ ] Done when the terminal works in that build (from M4 on). Native modules often fail only there.

Notarization needs a paid Apple Developer account, so it is left out.

## 11. Testing

- Unit test detection with recorded command output, including empty, malformed and timed-out results.
- Unit test link checks with hostile input.
- Test on a clean macOS virtual machine (UTM or Tart). A development Mac hides the bugs that matter here, because everything is already installed.

## 12. After version 1

1. Reorder categories in the app
2. Install missing apps from the app
3. Export and import the list as a Brewfile. Parse it as text and never run an imported one, because a Brewfile is Ruby code.
4. Ready-made lists, such as "Web developer"
5. Show available updates
