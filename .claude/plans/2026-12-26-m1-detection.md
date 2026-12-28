# Mac In Time: working rule, your list, then M1 (detection)

**Status:** done 2026-12-26. The install popup check passed on a clean Mac with 0.1.0-rc.1

Approving this also approves the design in `docs/superpowers/specs/2026-12-26-mac-in-time-design.md`. Nothing below starts before that.

## 1. Make "plan, review, approve" the rule

- [x] In `AGENTS.md`, replace the plan line under Workflow: before any change, write a plan, let you review it, and start only after you approve.
- [x] It covers every change, not only milestones. Reading and running checks stay free.
- [x] Every plan is also saved in this project's `.claude/plans/`, one file per plan, so you can track them: `YYYY-MM-DD-<topic>.md`.
- [x] Each file starts with a status (waiting for review, approved, done) and has a checkbox per step, ticked as the work goes.
- [x] First file, created as soon as you approve: `.claude/plans/2026-12-26-m1-detection.md`, a copy of this plan.
- [x] These files go into git with the project, so they will be public along with the repo.
- [x] Branches, in `AGENTS.md` and `docs/DECISIONS.md`: features branch from `develop` and merge back into it, `develop` goes to `stage` for testing, and `stage` goes to `main` for release. Merges only when you ask.
- [x] `committer` refuses to commit straight to `main`, `stage` or `develop`. The other subagents need no edits.

## 2. Bring the project in line with the design

- [x] `PLAN.md`: new categories, your list in section 9, the M1 and M6 changes, first release after M3.
- [x] `src/shared/catalog.schema.ts`: add the `ai` and `chat` categories.
- [x] `catalog/catalog.json`: replace the 14 starter items with your 44 apps and 33 tools.
- [x] `docs/DECISIONS.md` and `README.md`: log the choices, close the bundle ID question, add the after-a-reset steps.

## 3. Build M1: detection, no window

- [x] Write each test first, using recorded command output: normal, empty, malformed and timed out.
- [x] `src/shared/types.ts`: the `Status` type.
- [x] `detect/homebrew.ts`: find Homebrew and read its installed packages in one call.
- [x] `detect/clt.ts`: check for the Command Line Tools with `xcode-select -p`.
- [x] `detect/apps.ts`: scan the app folders for bundle ID, version and App Store receipt.
- [x] `detect/cli.ts`: read the shell's PATH once, then find tools without ever running them.
- [x] `detect/index.ts`: run those once, match all 77 items, and set status and source. A failed check gives `error`, never `missing`.
- [x] `scripts/detect.ts` and `pnpm detect`: print the status table.

## 4. Check it

- [x] Run lint, formatting, types and tests, then `pnpm detect` on this Mac.
- [x] Compare with real examples: Vorssaint (Homebrew), VS Code (by hand), LINE (App Store), MongoDB (the one Homebrew skips), and a made-up missing item.
- [x] A test proves `git`, `python3`, `clang` and `make` are never run.
- [x] Prove on a clean Mac or virtual machine that Apple's popup stays away.
- [x] Then I stop and report. M2 gets its own plan.

## Git

- [x] Done on 2026-12-26 at your request: the repo, a first commit, and the `develop` and `stage` branches.
- [x] All of this work goes on `feat/m1-detection`, branched from `develop`. I won't push or merge.
