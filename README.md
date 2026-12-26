# Mac In Time

A Mac desktop app for setting up a new machine. It lists apps and developer tools, checks which ones are already installed (however they were installed), and links to each one's official site. You install things yourself, from the site or in the built-in terminal.

**Status:** project setup only. There is no app to run yet. Milestones are in [PLAN.md](PLAN.md#10-milestones).

## Develop

Needs macOS 15 or later, Node 22.12 or later, pnpm, and gitleaks (`brew install gitleaks`) for the commit hook.

```sh
pnpm install
pnpm test
```

`pnpm dev` starts working in M2, when the window exists.

## Add an item to the list

Edit `catalog/catalog.json`, then run `pnpm test`. It checks the file against `src/shared/catalog.schema.ts`. Read a bundle ID from the real app:

```sh
plutil -extract CFBundleIdentifier raw -o - "/Applications/Slack.app/Contents/Info.plist"
```

## Docs

- [PLAN.md](PLAN.md): the build brief
- [AGENTS.md](AGENTS.md): rules for coding agents, loaded by `CLAUDE.md`
- [docs/DECISIONS.md](docs/DECISIONS.md): choices and why
- [docs/ui-boards](docs/ui-boards/README.md): screen designs
