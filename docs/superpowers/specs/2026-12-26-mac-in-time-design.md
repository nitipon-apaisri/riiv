# Mac In Time: design

Status: waiting for approval. This adds to `PLAN.md`, which stays the build brief. Where they differ, this document wins, and `PLAN.md` gets updated on approval.

## Why

After resetting their Mac to factory settings, the owner wants to open one app and see which of the apps they want are installed and which are still missing. The app is for one person.

It works if, on a freshly reset Mac, every item shows the right status however it was installed.

It fails, even if it runs, when:

- an installed app shows as missing, or a missing one as installed
- an app the owner relies on isn't on the list
- it needs developer tools before it can be opened

## What the owner decided

- **The list is theirs, not a starter list:** 44 apps and 33 tools, drafted from this Mac on 2026-12-26 and confirmed by them. The full list is at the end.
- **The list is built into the app.** Changing it means editing `catalog/catalog.json` and publishing a new release.
- **The app is published as a DMG on a GitHub release in a public repository**, as GitDeck is. So the list is public too.
- Everything in `PLAN.md` that this document doesn't change.

## Not doing

- Installing, updating or removing apps
- Scanning the Mac to build or edit the list inside the app
- Backing up app settings, licenses or data
- Apple notarization, and so silent updates
- Keeping links edited inside the app through a reset. A permanent change goes in `catalog.json`.

## Approaches considered

**Where the list comes from**

| Approach                                     | Trade-off                                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Drafted from this Mac, built in (picked)** | Least work and fits `PLAN.md`. Later changes need a rebuild.                                   |
| Made in the app and saved to a file          | Stays current without a rebuild, but adds a picker screen, saving and loading. Can come later. |

`brew bundle` was ruled out: Homebrew manages only three of the apps on this Mac.

**How the app gets back after a reset**

| Approach                         | Trade-off                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **GitHub release (picked)**      | Free, needs only Safari, and is the owner's existing routine. One "Open Anyway" per reset, and the list is public. |
| DMG in iCloud Drive              | Private, but has to be copied over after every change, and an old copy shows an old list.                          |
| GitHub release with notarization | No "Open Anyway", for $99 a year.                                                                                  |

## After a reset

1. In Safari, open the repository's latest release and download the DMG.
2. Drag Mac In Time to Applications and open it. macOS blocks it.
3. In System Settings, Privacy & Security, click **Open Anyway**, once.
4. The app opens on the list. Nothing else has to be installed first, Homebrew and the Command Line Tools included.
5. Pick the Missing tab and work through it: open a site, install, come back. The status updates when the window gets focus.

The README explains these steps, because it is what the owner sees on the release page.

## Changes to PLAN.md

**Categories.** Two are added: `ai` ("AI") and `chat` ("Chat and mail"). Order on screen: Essentials, Development, AI, Command line, Browsers, Chat and mail, Productivity.

**Section 9.** The starter list is replaced by the list below. Slack, TablePlus, Rectangle and Obsidian go.

**Detection.** Four cases the real list brings up:

- **Wrong Homebrew matches.** Homebrew's `orca` is a different app, and its `gather` installs the older Gather. Those two items have no Homebrew name on purpose. They are found by bundle ID.
- **Homebrew names from other taps.** Terraform, Supabase, opencode and MongoDB don't come from Homebrew's main list. Match on the short name (`terraform`), not the full one (`hashicorp/tap/terraform`).
- **Homebrew's own list can have gaps.** `brew info --json=v2 --installed` silently leaves out packages from sources Homebrew doesn't trust. On this Mac it omits MongoDB, which is installed. So an item missing from that list still goes through its other checks, and a tool whose real path is inside Homebrew's folder gets the source `homebrew`.
- **App file names differ from app names.** Numbers is `Numbers Creator Studio.app` and Gather is `GatherV2.app`. Match on bundle ID only, never on file name.

**M1.** This Mac has everything on the list, so it can't show a missing app by itself. Use a made-up item for that case. Real examples for the others: Vorssaint (Homebrew), Visual Studio Code (by hand), LINE (App Store).

**M6.** Signing with a Developer ID and notarization are dropped. The build is signed ad hoc, as GitDeck's is. Done when:

- the DMG, downloaded from the GitHub release on a clean Mac without Homebrew or the Command Line Tools, opens after one "Open Anyway"
- the list shows the right statuses there, without Apple's install popup
- the terminal works in that build

## Calls made while writing this up

These are proposals, not things the owner asked for.

- **First release after M3.** Detection, the list and links already do the whole job after a reset. The terminal and appearance settings follow in later releases. If the Mac is reset in between, the app is already useful. The Terminal rail icon and panel arrive with M4, not before.
- **Icons.** An installed app shows its own icon. A missing one uses a bundled logo when svgl has it, and otherwise a plain tile with its first letter. No logos are redrawn. Because the repository is public, check a company's logo rules before bundling its logo.
- **Homebrew's own row** shows "Installed", as in the design, instead of "Added by hand".
- **Version-specific tools.** PostgreSQL 18 and MongoDB 7 count as installed when `psql` or `mongod` is found, whatever the version. The version is shown.
- **Repository name:** `mac-in-time`. The owner creates it and pushes.

## Left to the builder

File layout inside `src/`, component breakdown, item descriptions (one short line each, as in the design), test fixtures, and the order of work inside a milestone.

## The list

Bundle IDs were read from the apps on this Mac on 2026-12-26. Homebrew names and most links come from Homebrew's records that day. Every link answered except Microsoft Teams, which blocks scripts: open that one by hand.

**Essentials**

Homebrew, Command Line Tools and Git, as they are in `catalog/catalog.json` now.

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
