# Say what RIIV reads on the Mac

**Status:** approved on 2026-12-28. Done, except the owner's check on a clean Mac

## Context

The owner asked whether RIIV has to ask users for permission to access their Mac. It doesn't: macOS asks by itself for protected places, and RIIV's normal checks touch none. But nothing tells users what RIIV reads. The owner chose to say it in the manual and in the first-launch guide.

**Found on the way:** RIIV itself sends nothing, but each check runs `brew info`, and Homebrew reports every command it runs to its own usage statistics unless the user turned that off (`brew.rb:146`, `utils/analytics/events.rb`). RIIV checks at launch and when its window gets focus, so it adds reports the user never asked for. One variable stops that, and makes the new text true.

Branch: `feat/say-what-is-read`, from `develop`.

## Steps

- [x] **Save this plan** as `.claude/plans/2026-12-28-say-what-is-read.md`, as `AGENTS.md` asks.
- [x] **Tests first.**
  - `tests/detect.test.ts`: `run('/usr/bin/printenv', ['HOMEBREW_NO_ANALYTICS'])` gives `1`.
  - `e2e/app.spec.ts`, the guide test: step 3 contains "sends nothing about your Mac". The test already checks that all four steps have the same height.
- [x] **Homebrew** (`src/main/detect/run.ts`): add `HOMEBREW_NO_ANALYTICS: '1'` beside `HOMEBREW_NO_AUTO_UPDATE`. It applies only to commands RIIV runs, not to the user's own Homebrew.
- [x] **Guide** (`src/renderer/src/components/Guide.tsx`), step 3, "What the marks mean". A second paragraph of one line, which has room there. Step 1 is full:
  > RIIV only looks at what’s installed. It sends nothing about your Mac.
- [x] **Manual** (`docs/MANUAL.md`), at the top of "Your data":
  > - To see what's installed, RIIV reads the names, versions and icons of your apps, Homebrew's list, and which command-line tools are there. It doesn't read your documents.
  > - RIIV has no account and sends nothing about your Mac. Links open in your browser. Homebrew may download its own list of packages.
  > - RIIV doesn't ask for any permission. If macOS asks whether RIIV may use a folder, the cause is your shell's startup file, such as `.zshrc`, or an app on your list that is outside Applications. You can say no, but some items may then show as missing.
- [x] **Decision** (`docs/DECISIONS.md`): why there is no permission screen, why Homebrew's statistics are off, and what is not verified.

## Not included

- A permission or consent screen: it would give RIIV no extra access.
- Removing Electron's unused camera, microphone and Bluetooth texts from `Info.plist`. macOS never shows them, because RIIV doesn't use those.
- The terminal (M4). Commands typed there count as RIIV's, so this text needs another look then.
- A release or changelog entry. The entry is written with the next candidate. The guide reaches users only with that release, and so does the manual, because the app links to `main`.

## Verification

- `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`.
- `pnpm e2e -g "the guide opens"`: the text, equal heights, and the buttons in view in the smallest window at 150% zoom.
- `pnpm detect`: Homebrew items are still found.
- Look at step 3 of the guide in light and dark.
- **Can't be checked here:** which prompts a clean Mac shows. By the owner, after the release.
- No commit, merge or push until the owner asks.
