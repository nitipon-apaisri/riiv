# Security fixes before the first release

**Status:** done

From a review of the source, the build setup and the packaged app. Nothing serious was found: one small leak in Export, and four things to tighten. Branch: `fix/security-review`, from `develop`.

## 1. Start

- [x] Create the branch and save this plan.

## 2. Export leaves out what was typed for deleted apps

- [x] The test first: change Git's name and link, delete it, export, and check that neither is in the file.
- [x] `src/main/backup.ts`: drop the changes and links of every app that isn't in the export. The app stays marked as deleted. `settings.json` keeps the changes, so Restore on this Mac still brings them back.

## 3. Warn about lists from other people

- [x] Import form: "Only import a file you trust, because its links replace the official ones."
- [x] The same advice in `docs/MANUAL.md`, under "Your data".

## 4. Turn off Electron's developer switches

- [x] `electron-builder.yml`: turn off `runAsNode`, `enableNodeOptionsEnvironmentVariable` and `enableNodeCliInspectArguments`. Only the packaged app changes.

## 5. Leave node-pty out of the package until the terminal exists

- [x] `electron-builder.yml`: one line that excludes it. The dependency stays in `package.json`.
- [x] Add removing that line to M4 in `PLAN.md`.

## 6. Pin the shadcn version

- [x] `.mcp.json`: the current version number in place of `latest`.

## 7. Check

- [x] `pnpm audit`, for known vulnerabilities in the dependencies. Report what it finds; updates are a separate change.
- [x] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, and the end-to-end test for export and import.
- [x] `pnpm package`, then on the built app: the three switches are off, `node-pty` is gone, the signature is valid, and it opens with an empty data folder and shows the list.
- [x] Log the choices in `docs/DECISIONS.md`.

## Left out

- Marking changed links in the list.
- Electron's check that the app's files are unchanged. It adds little without a Developer ID signature.
- The email address in the commits, a separate decision for the owner before the first push.
