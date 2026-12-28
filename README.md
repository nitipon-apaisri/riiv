<img src="docs/app-icon/icon.png" alt="" width="96">

# RIIV

**Bring your Mac back to life.**

Set up your Mac after a reset. RIIV lists your apps and developer tools, shows which ones are missing, and links to each one's site. You install them yourself, from the site or in the built-in terminal.

**[Download](https://github.com/nitipon-apaisri/riiv/releases/latest)** · **[Read the manual](docs/MANUAL.md)**

**Resetting your Mac?** [Export your list first.](docs/MANUAL.md#before-you-reset-your-mac) The reset erases it.

![The list of apps, with installed and missing ones](docs/manual/list.png)

## Download

For Macs with Apple silicon and macOS 15 or later. macOS blocks the app the first time. The [manual](docs/MANUAL.md#install-and-open-it) shows how to open it.

## Develop

Needs macOS 15 or later, Node 22.12 or later, pnpm, and gitleaks (`brew install gitleaks`) for the commit hook.

```sh
pnpm install
pnpm test
pnpm dev      # opens the app
pnpm e2e      # builds it and tests it in a real window
pnpm detect   # prints what is installed on this Mac
```

`pnpm package` makes the DMG in `dist/`. `pnpm manual:pictures` retakes the pictures of the manual and this page.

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
