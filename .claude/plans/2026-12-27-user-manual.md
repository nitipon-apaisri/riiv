# User manual

**Status:** done

Goal: a short English manual for someone who knows a Mac but not this app, ready for 0.1.0. Branch: `chore/user-manual`, from `develop`. The text and look are in the [design](https://claude.ai/artifact/CkJKNrXUTzTagns2qa8vNn).

## 1. Start

- [x] Create the branch and save this plan as `.claude/plans/2026-12-27-user-manual.md`.

## 2. Pictures

- [x] `scripts/manual-pictures.mjs`, run with `pnpm manual:pictures`. It opens the built app with its own empty data folder and sends the window made-up statuses, so nothing about this Mac shows. The app itself gets no demo mode.
- [x] Four pictures in `docs/manual/`: the list with numbered marks, the Edit form, the Backup page, and the plain list for the README.

## 3. Text

- [x] `docs/MANUAL.md` with the seven sections and the words from the design. Check every button name against the app.
- [x] `README.md`: short introduction, picture, links to the download and the manual. The developer notes stay. Remove what is out of date: the built-in terminal, and editing `catalog.json` to keep a link after a reset.

## 4. Help menu

- [x] `src/main/index.ts`: a Help menu with "Mac In Time Manual". It opens one fixed address, `https://github.com/nitipon-apaisri/mac-in-time/blob/main/docs/MANUAL.md`.
- [x] One end-to-end test: the menu item opens exactly that address, recorded and not really opened.

## 5. Keep it correct

- [x] In `2026-12-26-first-release.md`: shorten the README step, and add "read the manual against the changelog and retake the pictures" to what `docs/RELEASING.md` must hold.
- [x] In the same plan: retake the pictures after the logo check, because they show company logos, and follow the manual's install steps word for word in the clean Mac test.
- [x] Log the choices in `docs/DECISIONS.md`.

## 6. Check

- [x] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, and `pnpm e2e -g "manual"`.
- [x] Look at the four pictures, and follow every link between the README and the manual.

## Known limits

- The Help link and the download link don't work until the repository is public and `main` is pushed.
- The "Open Anyway" steps stay unconfirmed until the clean Mac test.
- Left out: a website, help pages inside the app, a second language, dark pictures and the terminal, which comes with M4.
- Commit and merge only when you ask.
