<div align="center">

<img src="docs/app-icon/icon.png" alt="" width="128">

# RIIV

**Bring your Mac back to life.**

**[Download](https://github.com/nitipon-apaisri/riiv/releases/latest)** · **[Read the manual](docs/MANUAL.md)**

</div>

Set up your Mac after a reset. RIIV lists your apps and developer tools, shows which ones are missing, and links to each one's site. You install them yourself, from the site or in the built-in terminal.

**Resetting your Mac?** [Export your list first.](docs/MANUAL.md#before-you-reset-your-mac) The reset erases it.

![The RIIV window with a list of apps by category, and a green dot on each installed one](docs/manual/list.png)

## Private and offline

- **No data collected.** RIIV has no account, ads or tracking, and sends nothing about your Mac.
- **Your list stays on your Mac.** It's one settings file, and you choose where an export goes.
- **No internet needed** to open RIIV, check what's installed or edit your list. You need it to open an app's site and to download apps.
- **Nothing installed behind your back.** RIIV never installs an app or types a command for you.

Homebrew, if you have it, may download its own list of packages when RIIV checks. What you run in the terminal can use the internet too. The manual says [what RIIV reads](docs/MANUAL.md#your-data).

## Security

- **Locked-down window.** The page runs in Chromium's sandbox, without access to Node, and can't load anything from the internet.
- **Checked links.** RIIV opens only `http` and `https` addresses, and checks each one again when you click it. Still, import only a list you trust, because its links replace the official ones.
- **Checked code.** Every commit is scanned for secrets, and every push for secrets, type errors and failing tests.

RIIV isn't notarized, which means Apple hasn't checked it. To make sure your download is the file on GitHub, run this and compare the result with the `sha256` beside the DMG on the [release page](https://github.com/nitipon-apaisri/riiv/releases/latest):

```sh
shasum -a 256 ~/Downloads/RIIV-*.dmg
```

## System requirements

|            |                                                       |
| ---------- | ----------------------------------------------------- |
| Mac        | Apple silicon (M1 or later). Intel Macs can't run it. |
| macOS      | 15 or later                                           |
| Disk space | About 300 MB                                          |
| Homebrew   | Not needed                                            |

macOS blocks the app the first time. The [manual](docs/MANUAL.md#install-and-open-it) shows how to open it.

## Develop

Needs macOS 15 or later, Apple's command line tools (`xcode-select --install`), Node 22.12 or later, pnpm, and gitleaks (`brew install gitleaks`) for the commit hook.

```sh
pnpm install
pnpm test
pnpm dev      # opens the app
pnpm e2e      # builds it and tests it in a real window
pnpm detect   # prints what is installed on this Mac
```

`pnpm package` makes the DMG in `dist/`. `pnpm manual:pictures` retakes the pictures of the manual. The one on this page is a screenshot taken by hand.

## Change the built-in list

A new list starts empty, and the 77 items in `catalog/catalog.json` can be added to it in Settings. Don't add new ones: they would show up on every list that started empty. `pnpm test` guards the number.

To correct an item, edit the file and run `pnpm test`. It checks the file against `src/shared/catalog.schema.ts`. Don't add logos: most companies' rules don't allow it, so the app shows an installed app's own icon or a letter. Read a bundle ID from the real app:

```sh
plutil -extract CFBundleIdentifier raw -o - "/Applications/Slack.app/Contents/Info.plist"
```

## Docs

- [docs/MANUAL.md](docs/MANUAL.md): the user manual
- [PLAN.md](PLAN.md): the build brief
- [AGENTS.md](AGENTS.md): rules for coding agents, loaded by `CLAUDE.md`
- [CHANGELOG.md](CHANGELOG.md): what changed in each release
- [docs/RELEASING.md](docs/RELEASING.md): how a release is made
- [docs/DECISIONS.md](docs/DECISIONS.md): choices and why
- [docs/ui-boards](docs/ui-boards/README.md): screen designs

## License

[MIT](LICENSE). The names of the apps on the list belong to their owners, who have nothing to do with this project.
