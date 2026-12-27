# Mac In Time

Mac desktop app (Electron + React + TypeScript) that lists apps and developer tools, detects which are installed, and links to their official sites. The user installs things; the app never does.

## Read first

- `PLAN.md` is the build brief: scope, data model, detection rules, interface, milestones M1 to M6.
- `docs/ui-boards/` has the screen designs. `src/renderer/src/index.css` holds the tokens taken from them.
- `docs/DECISIONS.md` logs every call that `PLAN.md` leaves open or that departs from it. Where the two differ, the decision wins.

## Workflow

- **Plan, review, approve** comes before every change, not only milestones: write the plan, let the user review it, and start once they approve. A direct instruction for one specific action is its own approval. Reading and running checks need none.
- Save each plan as `.claude/plans/YYYY-MM-DD-<topic>.md`, with a status line (waiting for review, approved, done) and a checkbox per step. Tick the boxes as the work goes.
- One milestone at a time. Finish when every "Done when" box is checked with evidence, tick them in `PLAN.md`, then stop.
- When something is ambiguous, take the default in `PLAN.md` and log the call in `docs/DECISIONS.md`.
- Say plainly what was not checked, such as anything that needs a display, a clean Mac or an App Store app.
- Before reporting work done: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, and the end-to-end tests that cover the change, not the whole suite: `pnpm e2e -g "<part of the test's name>"`, which also builds. Say which ones ran. Run `pnpm lint` before or after a build, not during one: electron-vite's temporary config file trips it.

## Code

- pnpm only.
- `package.json` `dependencies` holds only `node-pty`, which is loaded at run time. Vite bundles everything else, so it goes in `devDependencies`.
- `native/blur.m` is compiled by `pnpm build:native`, which `dev`, `build`, `e2e` and `package` run first. It needs Apple's `clang`.
- `electron` is imported only in files that need it. `src/main/detect/`, the link check and `src/shared/` stay free of it, so Vitest and scripts can run them.
- Main, preload and shared use relative imports. The renderer may use `@/` and `@shared/`.
- Keep `"type": "module"` out of `package.json`: a sandboxed preload must be CommonJS.
- Playwright files go in `e2e/`. Vitest reads only `tests/`. Launch with `colorScheme: null`, or Playwright pins the light theme, and with its own `--user-data-dir`, or the test changes the real settings.

## Guardrails

- Detection never runs `git`, `python3`, `clang` or `make` to see if they exist: on a fresh Mac that opens Apple's install popup. See "Traps" in `PLAN.md` section 6.
- Detection uses `execFile` with an argument array and a 5 second timeout. A failed check gives `error`, never `missing`.
- Only the user's keystrokes in the terminal component reach the shell. No catalog entry, button or IPC call types into it.
- Main validates all IPC input with Zod. The renderer opens a link by item ID, and main checks for `http:` or `https:` on every open.
- Windows use `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` and a strict CSP. Fonts and icons are bundled.
- A bundle ID enters `catalog/catalog.json` only after reading it from the real app: `plutil -extract CFBundleIdentifier raw -o - <app>/Contents/Info.plist`.

## UI

- shadcn/ui and Tailwind. Colors come from the tokens in `index.css`; components contain no hex values.
- Every status has a word or icon as well as a color, except a missing app: its row is faded, with a tooltip. The user can also turn the mark on the logo off. Everything works from the keyboard, and icon-only buttons have an `aria-label`.

## Already solved in GitDeck

`../git-deck` is the same stack by the same author. Read these before writing the equivalent here:

- `src/main/terminal.ts`: node-pty in Electron. pnpm can unpack its `spawn-helper` without the execute bit, and every spawn then fails with `posix_spawnp failed`.
- `src/main/shellPath.ts`: the login shell's PATH, read between two markers so shell startup output is ignored.
- `src/renderer/src/components/repo/TerminalPanel.tsx`: xterm.js in React.

## Git

- Work flows feature branch → `develop` → `stage` (testing) → `main` (release). These three take merges only, never direct commits.
- Branch from `develop`, one branch per milestone or change. Milestones and features are always `feat/<slug>`, such as `feat/m1-detection`. Bug fixes are `fix/<slug>`, tooling and docs `chore/<slug>`.
- Commit, merge and push only when the user asks. Merge with `--no-ff` and the message `🔀 (merge): <what the branch did>`.
- One logical change per commit, as `{emoji} ({type}): {imperative message}`:
  ✨ feat, 🐛 bug, ⚡️ improve, 💄 ui, ♻️ refactor, 🔧 config, ➕ ➖ ⬆️ deps, 📝 docs, ✅ test, 🚨 lint, 🔥 remove, 🔒 security, 🔖 release.
- Hooks run lint-staged and gitleaks on commit, then secrets, types and tests on push. When one fails, fix the cause. A real false positive goes in `.gitleaks.toml` with a reason.
