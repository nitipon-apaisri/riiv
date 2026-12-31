# Decisions

Newest first. Each entry: the question, the decision and why, and what is not verified.

## 2026-12-31: `tar` 8.2.2 in the build tools

`pnpm audit` found a new low warning for `tar` 8.1.12, which stopped the candidate of 0.5.0. This replaces the pin of 2026-12-28. The owner agreed.

- **The pin is now 8.2.2.** 8.2.1 fixes that warning but has another low one. Both are about Windows, and `tar` isn't in the app.
- **Only four days old,** so its code was compared with 8.2.1: one line, for Windows. It was published by the project's own automated release.

Checked: the audit is clean, and a DMG built with it is valid. Its app starts.

## 2026-12-31: Gray lines for finished categories

Chosen by the owner after a design check of the interface, which found little else to change. The plan is `.claude/plans/2026-12-31-quiet-finished-lines.md`.

- **The line under a category turns gray when all of it is installed.** Amber now means that something is still missing. This replaces "Always amber" of 2026-12-27: with 76 of 77 apps installed nearly every line was amber, so the unfinished category didn't stand out.
- **The cost,** known when choosing: on a Mac with everything installed, no line has color.
- **The gray** is the small text's color at 55%, as in the scrollbar. An empty category keeps the plain line, and so does one with nothing installed yet.
- **Messages use the curly apostrophe,** like the rest of the interface, and so does the changelog, which the app shows.

## 2026-12-29: Scan this Mac

The plan is `.claude/plans/2026-12-29-scan-mac.md`. The owner chose apps and Homebrew tools, not apps alone.

- **It only offers.** Nothing is added until the user clicks Add, and everything starts ticked.
- **Tools are the formulae installed on request,** and casks that hold only a command, such as `ngrok`. What another package pulled in is left out, and so are fonts.
- **A cask with an app is found through the app,** so an app is never offered twice.
- **Apps that come with macOS are left out,** also Safari, which is in `/Applications` as a link into `/System`. So is RIIV.
- **A built-in item gets its own name, text, link and category.** Another one gets Homebrew's text and site, or neither when Homebrew doesn't have it. Its category is Command line for a tool, and the user's choice for an app.
- **Two items are now also the same when their Homebrew type and name match,** also when adding by hand.
- **All or nothing:** one item that can't be saved stops the rest, and the form says why.
- **Letters instead of icons in the form,** because the page can only ask for the icon of an item on the list.

Not verified: a real Mac without Homebrew, and VoiceOver.

## 2026-12-28: 0.4.0 is tested

- **Tested by the owner** on a clean Mac: it passes. The list to check was the DMG's window, one Open Anyway, the guide, Apple's install popup staying away, the statuses, a link, and a command in the terminal. The entry about the terminal has the clean Mac as not verified.
- **The packaged app** of 0.4.0-rc.1 and 0.4.0 was started here with an empty data folder. The terminal ran a command.
- **0.4.0 has the same code as 0.4.0-rc.1.** Only the version differs. The owner didn't say which of the two was on the clean Mac.

Not verified: what macOS asks when `brew` replaces an app, and the soft edges with a real trackpad, over a real wallpaper, and in the smallest window at 150% zoom.

## 2026-12-28: Newer packages inside the build tools

`pnpm audit` gave 27 warnings, 21 of them high, all for `tar`, `minimatch` and `semver` inside `electron-builder`. None of them is in the app. The newest `electron-builder` 26 still asks for the old versions, and 27 is an alpha.

- **`pnpm.overrides` in `package.json` forces the fixed versions.** `tar` goes from 7 to 8 and `minimatch` to 11, which their users don't officially support.
- **`tar` is pinned to 8.1.12,** a week old, because the newest one came out today. A later warning about it needs a new pin.
- **Remove each override** once `electron-builder` asks for a fixed version itself: delete the line, run `pnpm install` and then `pnpm audit`.

Not verified: compiling a native module with `node-gyp`, which also uses `tar`. RIIV doesn't do that, because `npmRebuild` is off.

## 2026-12-28: The terminal (M4)

The plan is `.claude/plans/2026-12-28-m4-terminal.md`. The first three points were approved by the owner.

- **The content policy allows inline styles** (`style-src 'unsafe-inline'`), because xterm.js writes its colors and sizes that way. Scripts stay `'self'` and nothing can be loaded from the internet, so injected CSS could change how the page looks, but not run code or send data.
- **The panel starts closed,** and `terminalOpen` from the data model in `PLAN.md` is not saved. An open panel would start a shell on every launch.
- **Closing the window ends the shell,** not only quitting, as `PLAN.md` says. RIIV stays open without a window, and nobody would see that shell. Both ask first while a command runs.
- **The button is at the bottom of the rail,** above the theme switch. There is no Clear button: `clear` and ⌃L do that.
- **How a command's end is noticed:** after Enter, once the output is quiet for 500 ms, `ps` says which process group has the terminal. `PLAN.md` compares process names, but a script that zsh runs is called zsh too. Known limit: a shell function that is silent for longer than that counts as ended too early.
- **The shell waits for the page.** Without that, ⌃C after ten seconds of `yes` took 6 s to show, because all that output still had to be drawn. Now it takes at most 1 s.
- **⌃\` is handled in the menu and in the page.** The menu knows the key only by its character, which a Thai keyboard doesn't have there.
- **Support for screen readers in xterm.js is on only while one runs.** It keeps emoji and accents from the Mac's own menus out of the terminal. RIIV looks each time the terminal is shown.
- **The soft edges are at most a fifth of the list's height,** or they would cover most of it above the terminal in the smallest window at 150% zoom.
- **Every IPC call must come from the page itself,** not from a frame inside it.
- **node-pty ships without its Windows and Intel files.** The DMG grew by 0.1 MB. In the packaged app, started as Finder does it, the terminal works, the signature is valid, and the window's first paint comes after 0.5 to 0.8 s. The very first launch of a new build took 5.5 s.
- **The 16 colors of programs are xterm.js's own,** adjusted to 4.5:1 against the solid window. In a see-through window the dimmest ones can fall below that, over a wallpaper of about the same brightness.

Checked by the owner: a row that changes by itself after a real `brew` command (with `cowsay`), a `sudo` password, VoiceOver, and `ls ~/Desktop`, for which macOS asks for access to the folder. Not verified: what macOS asks when `brew` replaces an app, and the terminal on a clean Mac.

## 2026-12-28: Soft edges on the list

The owner found scrolling flat, tried three effects in the app and chose this one. The plan is `.claude/plans/2026-12-28-soft-edges.md`.

- **The list dissolves over 56 px, about one row,** at an edge with more behind it. At its top, at its end and when it is too short to scroll, nothing is faded. The rows themselves don't move, so nothing was built for rows that grow in or pop in. Settings has no soft edges.
- **It is a mask in CSS that follows the scroll position,** without a scroll library, which would replace the Mac's own trackpad momentum. The panel's background is now on an element around the page, or it would fade too.
- **It stays on with Reduce Motion,** because nothing moves, and is off with Increase Contrast, because it makes text fainter. There is no setting for it.
- **Found on the way:** a change while rows still slid froze the list for about 0.8 s, also without soft edges. `glide.ts` now finds all slides before it cancels any, and an end-to-end test guards it.

## 2026-12-28: Fewer icons in the rail

Asked for by the owner, before the terminal adds one more. The plan is `.claude/plans/2026-12-28-simpler-rail.md`.

- **The rail has My list, the theme switch and Settings.** M4 puts Terminal above the theme switch. A rail without My list and the theme switch was built first, and the owner asked for both back. Settings is a switch now: a second click closes it, and the list is as it was. My list also clears the search and goes to All.
- **A round button floats at the bottom right of the list,** chosen by the owner. Its menu has Add app, Add category and Getting started, each with an icon and a word. It replaces the window that first asked "Category" or "App", so adding takes one step less. The menu grows out of the button and the plus turns into a cross, in 150 ms, and not at all with Reduce Motion.
- **Getting started is in the Help menu too,** and an empty list links to it. This replaces "A book on the rail". The menu needs a message from main to the window, which the terminal needs as well.
- **What it costs:** the button covers the end of the row behind it, so that row has to be scrolled a little to use its buttons. The list ends above the button.
- **The menu doesn't replace an open form,** or what was typed there would be lost.

## 2026-12-28: 0.3.0 is tested

- **Tested by the owner** with the DMG of 0.3.0-rc.1 from GitHub, on this Mac over 0.2.0 and on a clean Mac: both pass. That covers a list that stays after the update, an empty list on a Mac that never had RIIV, and Apple's install popup staying away. The entry about the empty list has the clean Mac as not verified.
- **The packaged app** was opened with an empty data folder and with an existing settings file. What's new shows there, which its entry below lists as not verified.
- **0.3.0 has the same code as 0.3.0-rc.1.** Only the version differs.

Not verified: what saying no to a macOS permission prompt does to the list. The owner reported no prompt on the clean Mac, but didn't say that none appeared.

## 2026-12-28: The DMG says it is for Apple silicon

Approved by the owner. The file is now `RIIV-X.Y.Z-arm64.dmg`, because `RIIV-0.2.0.dmg` didn't show that it can't run on an Intel Mac. The app is still built for `arm64` only. An Intel version needs `x64` in `electron-builder.yml` and in `scripts/build-native.mjs`, and a test on a real Intel Mac. DMGs that are already published keep their names.

## 2026-12-28: The changelog is in the app

Asked for by the owner. The plan is `.claude/plans/2026-12-28-whats-new.md`.

- **"What's new" is a part of Settings.** It shows every version in `CHANGELOG.md`, newest first. The boards don't have it.
- **The text is built into the app,** so it works offline and there is one copy. The content policy blocks loading it from GitHub. A correction reaches the app only with the next release.
- **No Markdown package.** The page shows headings, paragraphs and one-line bullets, which is all the file uses. An end-to-end test fails when an entry has more than that.
- **No popup after an update,** and no check for new versions.

Not verified: the packaged app, until the next candidate.

## 2026-12-28: RIIV says what it reads, and asks for no permission

Asked by the owner: does RIIV have to ask before it looks at someone's Mac? The plan is `.claude/plans/2026-12-28-say-what-is-read.md`.

- **No permission screen.** macOS asks by itself for the places it protects, and the Applications folders and Homebrew aren't among them. A screen of our own would give RIIV no extra access.
- **The manual and step 3 of the guide say it instead:** what RIIV reads, and that it sends nothing about the Mac.
- **Homebrew's usage statistics are off for the checks** (`HOMEBREW_NO_ANALYTICS`). Homebrew reports every command, and RIIV runs one at launch and when its window gets focus. The user's own Homebrew keeps its setting.
- **Look at this again with the terminal (M4).** What is typed there counts as RIIV's, so macOS can ask for more.

Not verified: which prompts a clean Mac shows, and what saying no to one does to the list. That Homebrew reports commands comes from its source, not from watching the network.

## 2026-12-28: A new list starts empty

Asked for by the owner, who saw the 77 apps of the first Mac on another one. The plan is `.claude/plans/2026-12-28-empty-first-launch.md`. It replaces the author's picks as the start of every list.

- **The 77 stay in `catalog.json`.** The first launch marks them all as deleted. Lists that exist don't change, and exports keep their format. With an empty `catalog.json`, existing users would have lost them.
- **"Built-in apps" in Settings, Backup** adds them all at once. It replaces "Restore deleted apps", because on a new list nothing was deleted.
- **The built-in list stays at these 77.** A new item would show up on every list that started empty. A test guards the number.
- **A damaged settings file** counts as a first launch, so that list is now empty too, until the last export is imported.
- **What it costs:** an app can only be added while it is on the Mac. After a reset without an export, an empty list can't show what is missing. The guide and the manual say so. Command Line Tools and nvm can't be added by hand at all, only with the 77 or an export.
- **If the settings file can't be written** on the first launch, the 77 show, because the mark isn't saved.

Not verified: a Mac that never had RIIV, with the released app.

## 2026-12-28: The app is called RIIV

Chosen by the owner. The plan is `.claude/plans/2026-12-28-rename-riiv.md`. This is a reading of public pages, not legal advice.

- **The name check:** nothing called RIIV in the App Stores (US, Japan, Thailand) or Homebrew, and no exact trademark in a web search. The closest is RIIVOS, a live US registration (6590787) that covers downloadable software, but only for finance, business intelligence and value chain management. "Mac In Time" was allowed too, under Apple's conditions for "Mac" in a name.
- **Settings are copied, not moved.** The folder follows `name` in `package.json`, so it is now `riiv`. The first launch copies `settings.json` from the `mac-in-time` folder beside it. The original stays, and Mac In Time keeps working.
- **Exports say `riiv`,** and imports accept `mac-in-time` too, for a list saved before a reset. Mac In Time 0.1.0 can't read a list from RIIV.
- **The bundle ID** is `io.github.nitipon-apaisri.riiv`, because the owner has no riiv domain. No setting depended on the old one.
- **The repository** is `nitipon-apaisri/riiv` too. GitHub redirects the old address, which the manual link inside 0.1.0 needs, so never create a new repository called `mac-in-time`.
- **What keeps the old name:** the project folder, old plans, the first design, the UI boards, the 0.1.0 release, and a hidden label in the logo files.

Not verified: the Japanese and Thai trademark registers.

## 2026-12-28: 0.1.0 is the first release

- **Tested by the owner on a clean Mac** with the DMG of 0.1.0-rc.1 from GitHub: it works. That covers the "Open Anyway" steps of the manual, and Apple's install popup staying away, which earlier entries list as not verified.
- **0.1.0 has the same code as 0.1.0-rc.1.** Only the version and documents differ.

Not verified: VoiceOver.

## 2026-12-27: Company logos in the first release

The question: may the 37 logos in `catalog/icons/` be in a public repository and app? Each company's own page was read on 2026-12-27. This is a reading of those pages, not legal advice.

- **Not without permission (17):** Apple, AWS, Brave, Chrome, Claude, Claude Code, Cloudflare, Docker, Gemini, GitHub, Go, opencode, PostgreSQL, Stripe, Teams, Terraform and VS Code. Several allow the name in plain text and exclude the logo.
- **Allowed with conditions (7):** Discord, Figma, Git, JetBrains, Neovim, Redis and Supabase. Among the conditions are a credit, a trademark notice, a link back, or no change of color.
- **No clear answer (13):** Bun, Cursor, Homebrew, MongoDB, ngrok, Node.js, pnpm, Postman, Railway, Raycast, Steam, uv and Warp. Either no rules were found, or they don't cover this use. MongoDB, Node.js and Steam lean towards no.
- **In `docs/ui-boards/`** there were also Obsidian and Slack: not without permission.
- **Decided by the owner: no company logos at all.** Keeping the 7 allowed ones would mean credits and notices for a few logos among many letters. An installed app still shows its own icon, read from the Mac. Everything else shows its first letter, so command-line tools always do.
- **The marks for the source** followed the same rule: "Apple" is a small Mac instead of Apple's logo, and "App Store" a shopping bag.
- **The history was rewritten** before the first push, to take out the logo files, the pictures that showed them and the drawing of Apple's logo. Commits from before keep their message and date, but not their ID, and an old one may not pass its own tests. A full copy is outside the repository.

## 2026-12-27: Categories can be folded

Asked for by the owner. The plan is `.claude/plans/2026-12-27-collapse-category.md`.

- **The arrow and the name are one button.** The count and the progress line stay when a category is folded.
- **Saved with the look,** as `collapsed`, because it is how the list is drawn, like sort and layout. So it is remembered, is the same in every tab, and goes along in an export.
- **A search opens every category,** and the arrow waits until it is cleared. An app dropped on a folded category, or added to it, doesn't open it.
- **In the list layout** folding one category can move others to the other column, because the columns share the height.

## 2026-12-27: Security fixes before the first release

Approved by the owner after a review of the source, the build setup and the packaged app. The plan is `.claude/plans/2026-12-27-security-fixes.md`.

- **An export holds nothing the user typed for a deleted app.** Its name, description and link were still in the file, where the export form didn't show them. `settings.json` keeps them, so Restore on the same Mac brings them back. After an import, a restored app has its own text and link again.
- **The import form and the manual** say to import only a file you trust, because its links replace the official ones. Changed links have no mark in the list.
- **Electron's developer switches** (`runAsNode`, `NODE_OPTIONS` and `--inspect`) are off in the packaged app. Its check that the app's files are unchanged stays off: without a Developer ID signature it adds little.
- **`node-pty` is left out of the package** until M4, by one line in `electron-builder.yml`. It stays in `package.json`.
- **`.mcp.json` names a version of shadcn,** so contributors don't run whatever is newest that day.
- **`pnpm audit`** found 25 known problems on 2026-12-27, all in `tar`, `minimatch` and `semver`, which only `electron-builder` uses. None of them is in the app. Look again when `electron-builder` is updated.

## 2026-12-27: A getting started guide in the app

Asked for by the owner, with the [design](https://claude.ai/artifact/NCXKgVyednzYvZsaJmGko6). The plan is `.claude/plans/2026-12-27-getting-started.md`.

- **Four steps in a dialog,** not the whole manual, so there is no second copy of the text to keep up. The last step links to the manual.
- **A book on the rail** opens it, asked for by the owner. It replaces a second item in the Help menu, which would have needed a message from main to the window.
- **It opens by itself on the first launch,** which is a launch without `settings.json`. The app writes that file at once, so no saved setting is needed. A damaged file is set aside and counts as a first launch too, which is when Import in step 1 helps.
- **"1 of 4", not dots,** because the dialog has a place for it and screen readers can read it.
- **The pictures are the app's own parts,** drawn in the page with fixed example apps, because any app on the list can be deleted. They can't be clicked or reached with Tab. In a very low window, such as the smallest one at 150% zoom, they are left out so the buttons stay in view.

Not verified: VoiceOver.

## 2026-12-27: The user manual

Chosen by the owner, from the questions before the [design](https://claude.ai/artifact/CkJKNrXUTzTagns2qa8vNn). The plan is `.claude/plans/2026-12-27-user-manual.md`.

- **For a stranger who knows a Mac,** in English, as `docs/MANUAL.md` on GitHub. After a reset it can be read in Safari before the app opens, which help inside the app can't do.
- **It starts with exporting the list,** the only step that can't be done after the reset. It also says that the built-in list is the author's own picks.
- **Help, RIIV Manual** opens the manual on `main`, so always the one of the latest release. Its address is fixed in `src/main/index.ts` and doesn't come from the page.
- **The pictures** come from `pnpm manual:pictures`, which opens the real app with made-up statuses. On the owner's Mac nothing is missing, so a real picture couldn't show a missing app. The app itself has no demo mode.
- **At each release** the manual is read against the changelog and the pictures are taken again.

Not verified: the "Open Anyway" steps, which wait for the test on a clean Mac, and the links to GitHub, which work once the repository is public.

## 2026-12-27: One button with a menu in the icon grid

Chosen by the owner: version B of the [design](https://claude.ai/artifact/M3F65ebTdDbKnc1yNLE1x6). The plan is `.claude/plans/2026-12-27-icon-grid-menu.md`.

- **A "…" button at the top left of an app,** on hover and keyboard focus. The three buttons took the place of the name, so it was gone just when the app was pointed at.
- **The menu** has Open the site or Add link, Edit and Hide, in words. Open is first and Hide last. The other layouts keep their three buttons and their order.
- **It is the browser's `popover`,** so Escape and a click elsewhere close it, and the scrolling list can't cut it off. Its buttons are reached with Tab, not the arrow keys.
- **A click on the app itself does nothing.** Opening its site that way would look like starting the app.

## 2026-12-27: The installer window

Chosen by the owner: design D, "ASCII circles", of the [design](https://claude.ai/artifact/GuKytzeMDJwX5ZUSnu9XH9). The plan is `.claude/plans/2026-12-27-dmg-window.md`.

- **The picture** behind the icons is the two circles of the logo, drawn in characters, with an empty center for each icon. The overlap is filled with `>`, which points from the app to Applications.
- **It says how to get past the macOS block,** because the app isn't notarized and this window is the last thing people see before the first launch.
- **`scripts/dmg-background.mjs`** draws it, with the installed Google Chrome. It is run by hand and the PNGs are in git, so a release build doesn't need Chrome. The icon positions in `electron-builder.yml` belong to the picture.
- **The bottom 32 px of the picture are never seen.** electron-builder makes the window as high as the picture, and Finder counts the title bar in that height.
- **One light picture for both modes,** because a DMG can't switch pictures.

Checked in Finder on macOS 27, in light mode. Not verified: dark mode, where user reports say Finder keeps the names black, and macOS 15 and 26, whose title bar may have another height.

## 2026-12-27: A line under each category heading

Chosen by the owner: version B of the [design](https://claude.ai/artifact/5gSSY3PyGNCq9xDauKAWRB). The plan is `.claude/plans/2026-12-27-category-heading.md`.

- **The progress bar is a thin line below the name and the count,** as wide as the heading. Between the two, its length depended on both, so finished categories got bars of different lengths.
- **Always amber,** also once all of it is installed. The design had gray for that, but on a Mac with everything installed no line had any color. An empty category has the plain line.
- **In the icon grid** the line is as wide as its category, and shows which apps belong together.
- **In the table** the first row of a category has no line above it, because the progress line is there.

## 2026-12-27: Green for installed

Chosen by the owner. The dot of an installed app is green, `#4CC38A` in dark and `#19773F` in light, in the list, in the table and in the previews in Settings. It has its own token, `--installed`. Amber stays for the progress bars, the sliders and the spinner, and a failed check stays gray. `tests/tones.test.ts` checks the dot at 3:1 on every background.

## 2026-12-27: Layouts for the app list

Asked for by the owner, who chose three of the six layouts in the [design](https://claude.ai/artifact/B8smCPhskF5VHyLw4bTNoS). The plan is `.claude/plans/2026-12-27-list-layouts.md`.

- **List, Cards, Icon grid or Table,** under App list in Appearance. List is the default. The choice is saved and exported with the look.
- **The App list section** is one panel, version A of its own [design](https://claude.ai/artifact/Ms8C6amzVxE8X2smGVUNyF): a preview with real apps, then the layout, then the two options. The preview has the same height in every layout, so nothing below it moves. It shows one app for each kind of source first, then others from the list.
- **Switches** in place of the two checkboxes, only there. The export form keeps checkboxes, because they pick items from a list. The side of the knob shows the state too, not only the color.
- **Theme and background previews** are about half as wide, so all six dark backgrounds fit in one row. Light and Dark only show their own backgrounds. System shows both, because it can use both.
- **The table keeps the category headings,** unlike the design, which has one long table with a Category column. The headings are where a category is edited, moved and shows its progress.
- **The table is still a list for screen readers,** like the other layouts, so hiding, editing, links and moving are the same code. Its column titles are only for the eye, because every row says its status and source in words. The status column shows only a mark, with the word in its tooltip: a dot, a ring for a missing app, an exclamation mark or a spinner. With less room the description goes first, then the source.
- **Icon grid:** small categories share a line. The description, or why a check failed, is in the tooltip and for screen readers. The buttons are in a menu, see "One button with a menu in the icon grid".
- **Choices that don't apply** are greyed out and say why: the source badge in the icon grid, and the status on the logo in the table.
- **Moving:** where apps sit side by side a drop looks at their left and right halves, and Option with the left and right arrows works too. A drop between two apps goes between them.
- **The Hidden section** is a list in every layout, because its rows only have a Show button.
- **App pictures** are read at 48 px, not 32, so they are sharp in the icon grid.

## 2026-12-27: Settings for the app list

Asked for by the owner. The plan is `.claude/plans/2026-12-27-list-settings.md`.

- **Source badge** and **Status on the logo** can each be turned off, under App list in Appearance. Both are on by default, and are saved and exported with the look.
- **A preview** above the two choices shows real rows from the list, one for each kind of source found on this Mac. They can't be clicked, and there are none until something is installed.
- **With the status off,** the dot, the spinner and the exclamation mark all go, so an installed app has no visible word or icon. Another exception to the status rule in `AGENTS.md`, for users who choose it. A missing app is still faded, a failed check still gives its reason, and screen readers still get every status and source.
- **Export and Import** have an icon and no "…". Import was not asked for, but sits right below Export.
- **The Settings sidebar** is 224 px wide, was 176 px.
- **App icon choices** are five to a row, not three, with the icons at the same size. They have no radio circle: the fill shows the choice. Increase Contrast brings the circle back.

## 2026-12-27: Hide, sort and export choices

Asked for by the owner. Every choice below was the owner's, from the questions before the [design](https://claude.ai/artifact/6suQMxpE4ZigcScWC5MNNP).

- **Hide** keeps an app on the list but out of view. It is still checked, but not counted. Hidden apps are in a section below the list. Search finds them, and adding one again shows it. A category's form lists its own too, under the name, one by one or all at once, and showing them there needs no Save. Its look is in a [second design](https://claude.ai/artifact/C1ngMavjoRQ1XJ4SbVhEnf).
- **A category** with only hidden apps leaves the view. An empty one stays, to have somewhere to drop.
- **Sorting** changes only the view. The choices are Sequence, which is the own order, Name, and Not installed: missing apps first, then failed checks, then installed ones. The choice is saved with the look, so it is exported too.
- **The sort menu** is the Mac's own, not the one in the design, like the other menus in the app.
- **Dragging while sorted** changes only the category. The app goes last there in the user's own order.
- **Categories** can be put in any order, by the heading or with Option and the arrows on the pencil.
- **Export** asks what to leave out. An added app leaves nothing in the file. A built-in one comes with the app, so its ID is marked as deleted, without the user's name, description or link for it.
- **What was left out** is remembered in `settings.json` after a successful export, and never written to the exported file.

Known limit: a build from before this change sets the newer `settings.json` aside as damaged, because the list is checked strictly.

## 2026-12-27: Cleaner rows

Asked for by the owner. The look is in the [design](https://claude.ai/artifact/6suQMxpE4ZigcScWC5MNNP), which replaces the row on the boards.

- **Installed** is a plain dot on the logo, not a check mark at the end of the row. The logo is cut out around it, which works on every background and on a see-through window.
- **Where an app came from** is an icon after the name, with the word in its tooltip and for screen readers.
- **Version:** not shown. Detection still reads it.
- **Missing apps** are at 60% opacity until the row is pointed at or has the keyboard, and have no word or icon. Two exceptions chosen by the owner: the status rule in `AGENTS.md`, and the contrast rule of 4.5:1. The faded text has about 3 to 6:1, and less on a see-through window. The tooltip and screen readers say "Not installed".
- **Increase Contrast** turns the fade off and shows the word "Missing".
- **Every button of a row,** the link too, waits for the pointer or the keyboard.
- **Red** is new, for deleting only. It has its own color in each theme.

## 2026-12-26: Settings with a sidebar

Asked for by the owner, after GitDeck. The approaches are in `.claude/plans/2026-12-26-settings-layout.md`.

- **A page inside the app,** not a window on top as in GitDeck. That would hide the window whose opacity, blur and background are being set. Chosen by the owner. It replaces the single column on the `Settings` board.
- **Sections:** Appearance, Window and Backup. Backup was "My list", which is also the name of the button in the rail.
- **Theme** is a row of cards with previews, not three buttons. Light and Dark show the background chosen for them.
- **The sidebar is a panel of its own,** so its text keeps enough contrast when the window is see-through.
- **Narrow windows:** under 768 px, zoom included, the sections are a row above the page.

## 2026-12-26: App icon and backgrounds

Asked for by the owner, after GitDeck. The approaches are in `.claude/plans/2026-12-26-app-icon-theme-variants.md`.

- **Theme variants** are background colors, not GitDeck's accent colors. Chosen by the owner. Each theme keeps its own, so System works with them.
- **Dark:** Graphite stays the default. Charcoal, Midnight, Pine, Black and Brown, not chosen in "Dark theme" below, can now be picked. Their colors come from the board. The board has no color for forms, so theirs is a little lighter than the window, as with Graphite.
- **Light:** Cream stays the default. White is new, from GitDeck's Light, with darker small text: GitDeck's had a contrast of 3.6:1 on a see-through window over black.
- **Previews:** each background shows the list in small, in its own colors, whichever theme is on. They are always solid, also when the window is see-through.
- **Contrast:** `tests/tones.test.ts` reads the colors from `index.css` and checks text at 4.5:1 on every background, solid and at 50% opacity.
- **App icon:** all nine pictures in `docs/app-icon/`. It changes the Dock only while the app runs, as in GitDeck. Changing the app file itself could break its signature.
- **At launch** the Cream icon is not set, because it is the app's own icon and macOS can tint that one.
- **First paint:** main hands the look to the page in its address, so the window opens in the right color. This also covers opacity.
- **Reset to default** leaves the theme, backgrounds and icon alone.

Not verified: the Dock icon as seen on screen. The packaged app reads all nine pictures, and the tests record which one is set.

## 2026-12-26: Check again and motion

- **Check again** is at the top right, after the tabs, not in the rail as on the boards. Asked for by the owner.
- **Sliding rows:** the plan said View Transitions. Instead `glide.ts` measures the rows, makes the change and lets each row slide from its old place with the Web Animations API. View Transitions draw on a layer above the window, which can catch clicks and would let rows slide over the header.
- **Tabs** start at the top of the list, because each one is a new page that fades in.
- **No motion for search,** which would slow typing down, and none at all with Reduce Motion on.

Measured in the packaged app on this Mac, five launches: first paint after 0.4 to 0.9 s and all statuses after 1.0 to 1.2 s, about the same as in M2. The first launch of the new build took 3.3 s and 4.2 s, as it did then.

## 2026-12-26: Settings, export and import

- **Blur:** left out at first, then added when the owner asked for it. A small add-on, `native/blur.m`, calls the private function `CGSSetWindowBackgroundBlurRadius`. If a macOS update removes the function or the add-on can't load, the window is see-through without blur. It has no effect at 100% opacity, and Settings says so.
- **Building the add-on:** `scripts/build-native.mjs` compiles it with Apple's `clang` before every build, so building needs the Command Line Tools. Using the app doesn't.
- **Round corners:** the add-on also gives the window an almost clear background color. Without it the blur filled the square corners outside the round ones.
- **Left out:** the terminal waits for M4.
- **Theme:** Light and Dark now stay as chosen, in Settings and from the rail. Following the Mac is its own choice, System, so the M3 rule about switching back is gone.
- **Opacity:** the window is always see-through (`transparent: true`) and the page paints the background. Electron's documentation says such a window has no shadow on macOS and can't be resized. Tried on macOS 27 with Electron 45: it has both, and at 100% it looks the same except for the hairline around the edge.
- **Panels when see-through:** denser than on the boards, dark ones at 70% `#2B2C30` and light ones at 62% white. With the boards' values, small text over a white wallpaper had a contrast of about 2:1. Now all text in the panels has at least 4.5:1 at 50% opacity.
- **Menu:** Electron's own menu had Zoom In and Zoom Out, which changed the zoom without the setting knowing. The app has its own menu without them.
- **Export:** one JSON file with the list, links and appearance. It is checked before it is saved, so a file that can't be imported again is never written.
- **Import:** replaces everything after asking. The old settings stay beside the new ones as `settings.before-import-<time>.json`. The file must carry the app's marker and pass the same checks as typed input. Anything else in it is left out.

Not verified: older macOS versions, the real save and open dialogs, and a file in iCloud Drive that isn't downloaded yet.

## 2026-12-26: The editable list

The owner asked for this before the first release. It replaces "The list is built into the app" in the design document. The approaches are in `.claude/plans/2026-12-26-edit-list-settings-motion.md`.

- **After a reset:** the owner exports the list to a file and imports it again. Chosen by the owner. Comes with Settings.
- **What is saved:** only the differences from `catalog.json`, so updates to the built-in list still arrive.
- **One form for everything:** the pencil opens a form with name, description, category, link and Delete. It replaces the field inside the row from the `EditLink` board.
- **One Add button** in the rail, which first asks "Category" or "App". Chosen by the owner.
- **Soft style:** no focus ring anywhere, and no borders in forms. What has the keyboard gets a stronger fill, and a problem in a form gets an icon. Chosen by the owner. The fill is a weaker signal than a ring, under the 3:1 contrast that WCAG asks for, so Increase Contrast in the Mac's settings brings the ring back.
- **Adding an app:** only one that is on this Mac, because its bundle ID is read from it. An app outside the scanned folders is also remembered by its path. A tool needs only its command name.
- **Adding a deleted built-in item again** brings the old one back. Fields left empty keep its own text and link.
- **Dragging** changed only the category at first. Now a row goes where the line shows, in its own category or another one. Asked for by the owner. Option with the up and down arrows does the same inside a category.
- **Order:** the IDs of all items, saved from the first time the owner moves one. Items that a later version adds go last in their category. Moving an app with the form's Category menu keeps its place in that order.
- **A deleted category** comes back if a later version puts an item in it, so no item can get lost.
- **Stubs:** all 78 names that share a file with `/usr/bin/git` are now ignored without the Command Line Tools. Before, `swift` or `gcc` would have shown as installed.

## 2026-12-26: M3, links and saved settings

- **Use official link:** a button in the editor, shown only when the link differs from the list's own. The plan had no way back. Chosen by the owner.
- **The list's own link is never saved as a change,** so an unchanged item follows catalog updates.
- **Refused as well as the plan's cases:** names without a dot, such as `localhost`, as in the design, and addresses with a login in them, such as `https://apple.com@example.com`, because they can pass for another site.
- **Pencil:** not shown on a row without a link, because the plus opens the same editor.
- **Label:** "Open the site for", not "Open the official site for", because the address may be the user's own.
- **Theme:** switching back to the theme the Mac uses follows the Mac again. Without that there would be no way back to System before Settings arrives in M5.
- **Saved file:** `settings.json` in the app's data folder. A damaged one is renamed to `settings.damaged-<time>.json`, and settings from a newer version are kept.

Not verified: a real browser opening. The tests record the address instead of opening it.

## 2026-12-26: M2, the window and the list

- **Group order:** Command line is last, not fourth as in the design document. It has 30 of the 77 items and a group stays in one column, so this evens out the columns. Chosen by the owner.
- **App icons:** `nativeImage.createThumbnailFromPath`, not `app.getFileIcon` as the plan said. On macOS 27 with Electron 45, `getFileIcon` gave every app the same blank icon, and its `large` size crashed.
- **Logos:** 40 items have one from [svgl](https://svgl.app/). The other 37 show their first letter until installed, and tools without a logo always do. Accepted by the owner for now. The logos belong to their companies: check their rules before the first public release.
- **Version:** shown after the name, which the boards don't have.
- **Failed check:** the reason takes the place of the description, so it can be read without a tooltip.
- **My list:** also clears the search and goes back to All, because it is the only view so far. Look at it again in M5.

Measured in the packaged app on this Mac: first paint after about 0.5 s and all statuses after about 1.3 s. The very first launch of a new build took about 3 to 4 s, over the 1 s limit, probably macOS checking the new app.

Not verified: the window buttons' position, the Dock icon and VoiceOver, which need a person at the screen.

## 2026-12-26: The real list and M1

From the approved design, `docs/superpowers/specs/2026-12-26-mac-in-time-design.md`, which has the reasons.

- **List:** the owner's 44 apps and 33 tools replace the starter list. Categories `ai` and `chat` are new. This closes the open bundle ID question: every app's ID was read from the app itself.
- **Release:** a DMG on a public GitHub release, signed ad hoc. No notarization. The first release comes after M3.
- **Branches:** `develop` for features, `stage` for testing, `main` for releases. This replaces the "Branches" line under Project setup.
- **Source of Homebrew itself:** none, so the interface shows "Installed".
- **PATH that can't be read:** a tool that isn't in the fallback folders either gives `error`, because it could be somewhere else.
- **Extra folders:** the fallback folders are searched after the shell's PATH even when it was read, so a tool installed a moment ago counts before the user adds its folder to their shell setup.
- **Versions:** tools outside Homebrew have none, because reading it would mean running them.

Known limit: Homebrew still lists an app that was dragged to the Trash, so it shows as installed until `brew uninstall`.

Not verified: that Apple's install popup stays away on a Mac without the Command Line Tools. It needs a clean Mac or virtual machine. The app's own commands don't cause it, but reading the PATH loads the user's shell setup, and that could run `git`.

## 2026-12-26: App icon

Which app icon to use: **two overlapping circles, amber `#F4AE52` and orange `#D4621A`, on a cream `#FEF3E2` tile**. Chosen over three other directions in the [logo file](https://claude.ai/artifact/26TWcjm8LHpRthPN5YvLFX). The packaged app uses `build/icon.icns`, set in `electron-builder.yml`. `docs/app-icon/` holds the SVG source and the PNG sizes, so change those first and then replace the copy in `build/`.

Checked in M2: macOS shows it for the packaged app.

## 2026-12-26: Dark theme

Which dark background to use: **Graphite, `#1C1D20`**. Chosen over Charcoal, Midnight, Pine, Black and the original brown. Buttons, checkboxes and progress bars keep the amber `#F4AE52`, and the light theme is unchanged. This closes the dark background row in `PLAN.md` section 2. The blur control is still open.

## 2026-12-26: Project setup

Set up from `PLAN.md`, following GitDeck (`../git-deck`) where the plan is silent.

- **Rebuilding node-pty:** the plan says to rebuild it for Electron. `npmRebuild: false` instead, as in GitDeck, because node-pty 1.1 ships Node-API prebuilds for macOS that don't depend on Electron's version.
- **Signing:** ad-hoc for now, as in GitDeck, so a build runs on this Mac without an Apple Developer account. M6 changes it.
- **Architecture:** `arm64` only. Intel is best effort in the plan, so add `x64` when someone needs it.
- **TypeScript:** 5.9, as in GitDeck, not 7.
- **Branches:** `main` plus short-lived branches. GitDeck's `develop` and `stage`, its release commands and its releaser agent wait until there is something to release.
- **Rules file:** `CLAUDE.md` only imports `AGENTS.md`, so there is one copy to maintain.
- **`Item` type:** inferred from the Zod schema in `src/shared/catalog.schema.ts`, so the type and the check can't drift apart. `Status` and `Saved` come with the milestones that use them.
- **Command Line Tools paths:** the catalog lists both folders `xcode-select -p` normally prints, the standalone tools and full Xcode. `PLAN.md` section 6 step 2 is still the real check.
- **Links to check by hand:** https://brew.sh and https://developer.apple.com/xcode/resources/ both answered 200 on 2026-12-26.
