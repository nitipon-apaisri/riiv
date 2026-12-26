# Mac In Time

A Mac desktop app for setting up a machine after a factory reset. It lists the apps and developer tools I want, checks which ones are already installed (however they were installed), and links to each one's official site. You install things yourself, from the site or in the built-in terminal.

**Status:** the app shows the list, what is installed, and a link to each site that you can change. The terminal and appearance settings come next. Milestones are in [PLAN.md](PLAN.md#10-milestones).

## After a reset

This works from the first release on.

1. In Safari, open this repository's latest release and download the DMG.
2. Drag Mac In Time to Applications and open it. macOS blocks it, because it isn't notarized.
3. In System Settings, Privacy & Security, click **Open Anyway**. You do this once.
4. Pick the Missing tab and work through it. You don't need Homebrew or any other tool first.

Links you edit inside the app are kept in `~/Library/Application Support/mac-in-time/settings.json`, which a reset erases. To keep one for good, change it in `catalog/catalog.json`.

## Develop

Needs macOS 15 or later, Node 22.12 or later, pnpm, and gitleaks (`brew install gitleaks`) for the commit hook.

```sh
pnpm install
pnpm test
pnpm dev      # opens the app
pnpm e2e      # builds it and tests it in a real window
pnpm detect   # prints what is installed on this Mac
```

`pnpm package` makes the DMG in `dist/`.

## Add an item to the list

Edit `catalog/catalog.json`, then run `pnpm test`. It checks the file against `src/shared/catalog.schema.ts`. A logo is optional: put `name.svg` in `catalog/icons/`, and `name-dark.svg` beside it if the dark theme needs its own. Read a bundle ID from the real app:

```sh
plutil -extract CFBundleIdentifier raw -o - "/Applications/Slack.app/Contents/Info.plist"
```

## Docs

- [PLAN.md](PLAN.md): the build brief
- [AGENTS.md](AGENTS.md): rules for coding agents, loaded by `CLAUDE.md`
- [docs/DECISIONS.md](docs/DECISIONS.md): choices and why
- [docs/ui-boards](docs/ui-boards/README.md): screen designs
