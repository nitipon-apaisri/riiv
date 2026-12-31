# RIIV manual

RIIV shows which of your apps and developer tools are on this Mac and which are missing, with a link to each one's site. It never installs anything itself. You do that, from the site or with a command in the [terminal](#install-something-with-a-command).

**The list starts empty.** You [scan your Mac](#scan-this-mac) for the apps and tools you use, add them one by one, or take [the author's own picks](#start-from-the-authors-list) all at once.

**Build your list before you reset your Mac.** An app can only be added while it's on the Mac, so afterwards it's too late to add the missing ones.

- [Before you reset your Mac](#before-you-reset-your-mac)
- [Install and open it](#install-and-open-it)
- [Your first ten minutes](#your-first-ten-minutes)
- [What the marks mean](#what-the-marks-mean)
- [How do I…](#how-do-i)
- [When something looks wrong](#when-something-looks-wrong)
- [Your data](#your-data)

## Before you reset your Mac

Do this first. A reset erases your list along with everything else.

1. Open **Settings**, the sliders at the bottom left, then **Backup**.
2. Click **Export**, untick any app you don't want to keep, and save the file.
3. Keep it somewhere the reset can't reach, such as iCloud Drive or a USB stick. Check that it's there before you reset.

![The Backup page in Settings, with the Export and Import buttons](manual/backup.png)

## Install and open it

You need a Mac with Apple silicon and macOS 15 or later. You don't need Homebrew or any other tool first.

1. In Safari, open the [latest release](https://github.com/nitipon-apaisri/riiv/releases/latest) and download the DMG file.
2. Open the file and drag RIIV to Applications.
3. Open the app. macOS blocks it, because it hasn't been through Apple's check. Close the message.
4. In System Settings, open **Privacy & Security**, scroll down and click **Open Anyway**. You do this once.

## Your first ten minutes

The app opens with a short guide the first time. To see it again, click the round plus at the bottom right, then **Getting started**. It's in the Help menu too.

**Before a reset,** or on a Mac you already use:

1. Click the round plus at the bottom right, then **Scan this Mac**. Untick what you don't want to keep track of, and click **Add**.
2. [Export your list](#before-you-reset-your-mac).

**After a reset,** with the list you exported:

1. Open **Settings**, then **Backup**, and click **Import**.
2. Click **Missing** at the top right.
3. Point at an app and click the arrow at the end of its row. Its site opens in your browser.
4. Install the app the way its site says.
5. Come back to RIIV. It checks again, and the app moves to **Installed**.

**After a reset, without an exported list,** you can [start from the author's list](#start-from-the-authors-list).

## What the marks mean

![The list, with five numbered marks that the table below explains](manual/marks.png)

| No. | What you see        | What it means                                                                                                                    |
| --- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Green dot           | The app is installed.                                                                                                            |
| 2   | Faded app           | The app isn't installed. It's no longer faded while you point at it.                                                             |
| 3   | Icon after the name | Where the app came from: Homebrew (a mug), the App Store, Apple, or added by hand (an arrow). Point at the icon to see the word. |
| 4   | Exclamation mark    | The check failed, so the app may or may not be installed. The reason is under its name.                                          |
| 5   | Buttons on a row    | Hide, edit and open the site. They appear when you point at the row or reach it with Tab.                                        |

## How do I…

### Change a link, name or category

Click the pencil on the row, make the change and click **Save**. To undo your own link, open the form again and click **Use official link**.

<img src="manual/edit.png" alt="The Edit form, with fields for name, description, category and link" width="480">

### Add an app, tool or category

Click the round plus at the bottom right, then **Add app** or **Add category**. An app has to be on this Mac already, because you choose it from Applications. A command-line tool only needs its command, such as `rg`, and can be added before it's installed.

### Scan this Mac

Click the round plus at the bottom right, then **Scan this Mac**. RIIV shows what is on your Mac but not on your list:

- **Apps** in the Applications folders, without the ones that come with macOS.
- **Command-line tools** you installed with Homebrew, without the packages they needed.

Untick what you don't want and click **Add**. An app that RIIV doesn't know goes into the category you choose, and may have no description or link yet. Click its pencil to add them. Tools installed another way, such as with npm, aren't found. Add those by their command.

### Start from the author's list

Open **Settings**, then **Backup**, and click **Add** beside **Built-in apps**. That adds 77 apps and developer tools the author uses, all at once. They aren't recommendations. To take them off again, hide or delete them one by one.

### Install something with a command

1. Click **Terminal**, the prompt at the bottom left, or press ⌃\`. It opens your own shell under the list.
2. Type or paste the command, such as `brew install ripgrep`, and press Return. If it asks for your password, nothing shows while you type it. RIIV doesn't read or store it.
3. When the command ends, RIIV checks again, and the app moves to **Installed**.

RIIV never types a command for you. ⌃\` hides the terminal, and the command keeps running. If you close the window or quit while it runs, RIIV asks first, because that could stop an install halfway.

### Remove an app from the list

**Hide**, the crossed-out eye, moves it to the **Hidden** section at the end of the list. **Delete**, the bin in the Edit form, takes it off the list. Neither one uninstalls anything.

### Bring an app back

Open **Hidden** and click the eye. A deleted app that's on this Mac can be added again with the round plus. If it isn't, and it's one of the author's picks, it comes back with [all the others](#start-from-the-authors-list).

### Change the order

Drag an app or a category. With the keyboard, press Tab until you reach its pencil, then press ⌥↑ or ⌥↓. To sort by name, or with missing apps first, use the sort button at the top right. **Sequence** goes back to your own order.

### Fold a category

Click its name, or the arrow before it, to fold it away. Click again to open it. It stays that way the next time you open the app. A search also looks in folded categories.

### Change how it looks

The moon or sun at the bottom left switches between light and dark. In **Settings**, **Appearance** has the theme, the app icon and four layouts: List, Cards, Icon grid and Table. **Window** has opacity, blur and zoom. In the icon grid, the buttons of an app are in its "…" menu.

### See what changed

Open **Settings**, then **What's new**. It lists the changes in each version, up to the one you have.

## When something looks wrong

### I installed an app, but it still shows as missing

Click **Check again**, the round arrow at the top right. If that doesn't help, make sure the app is in your Applications folder and not still in Downloads.

### I moved an app to the Trash, but it still shows as installed

Homebrew still has it on record. In the terminal, run `brew uninstall` followed by the app's Homebrew name.

### My list is suddenly empty

The settings file was damaged, so the app put it aside and started fresh. Import your last export to get your list back.

### I used Mac In Time before

RIIV is its new name. It takes your list and settings along the first time you open it, and it can import a list you exported from Mac In Time. Then move the old app to the Trash, because the new one doesn't replace it.

## Your data

- To see what's installed, RIIV reads the names, versions and icons of your apps, Homebrew's list, and which command-line tools are there. It doesn't read your documents.
- RIIV has no account and sends nothing about your Mac. Links open in your browser. Homebrew may download its own list of packages.
- RIIV doesn't ask for any permission. If macOS asks whether RIIV may use a folder, the cause is a command in the terminal, such as `ls ~/Desktop`, your shell's startup file, such as `.zshrc`, or an app on your list that is outside Applications. You can say no, but the command may then fail, or some items may show as missing.
- What you type in the terminal goes to your shell, the same as in Apple's Terminal. macOS counts what your commands do as done by RIIV. Your shell may keep a history of them, but RIIV doesn't.
- Your settings are in `~/Library/Application Support/riiv`. In Finder, choose **Go**, then **Go to Folder**, and paste that.
- An exported file holds your list, categories, links and appearance. It doesn't hold the apps themselves.
- An import replaces your list, links and appearance. The old ones stay in the settings folder, in a file that starts with `settings.before-import`.
- Only import a file you trust. Its links replace the official ones, so a bad file could send you to a fake site.
