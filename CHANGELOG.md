# Changelog

What changed in each release, newest first. `docs/RELEASING.md` says how an entry is added.

## 0.3.0

A new list starts empty, so it holds only the apps you choose.

### Contents

- On a Mac that never had RIIV, the list starts empty. A list you already have stays as it is.
- Settings, Backup can add the 77 built-in apps and tools all at once. This replaces Restore deleted apps.
- Settings has a new page, What's new, with the changes in each version.
- The guide and the manual say what RIIV looks at on your Mac. It sends nothing about it.
- RIIV's checks no longer count in Homebrew's usage statistics.
- The name of the download says arm64, for Apple silicon.

### Known limits

- An app can only be added while it is on your Mac, so export your list before a reset.
- If the settings file is damaged, the list starts empty until you import your last export.
- For Macs with Apple silicon and macOS 15 or later. It doesn't open on an Intel Mac.
- Not notarized by Apple: macOS blocks the first launch until you click Open Anyway in System Settings.
- No automatic updates. Download a new version from GitHub.
- An imported list replaces the links in the app, so import only a file you trust.

## 0.2.0

Mac In Time is now called RIIV.

### Contents

- A new name in the app, the download and the manual. The app works as before.
- Your list and settings come along the first time you open RIIV.
- Lists exported from Mac In Time can still be imported.

### Known limits

- RIIV doesn't replace Mac In Time. Move the old app to the Trash yourself.
- Mac In Time 0.1.0 can't import a list exported from RIIV.
- For Macs with Apple silicon and macOS 15 or later.
- Not notarized by Apple: macOS blocks the first launch until you click Open Anyway in System Settings.
- No automatic updates. Download a new version from GitHub.
- An imported list replaces the links in the app, so import only a file you trust.

## 0.1.0

The first release.

### Contents

- A list of 77 apps and developer tools that shows which are installed on this Mac and which are missing, with a link to each one's site. The app never installs anything itself.
- It finds apps in the Applications folders, command-line tools, and what Homebrew installed, and checks again when you come back to the window.
- Search, tabs for missing and installed apps, sorting, and categories that fold.
- Your own list: add, change, hide, delete and reorder apps and categories, and change any link.
- Export and import, to take your list through a reset.
- Four layouts, light and dark backgrounds, a choice of app icons, and settings for opacity, blur and zoom.
- A short guide on the first launch, and a manual.

### Known limits

- For Macs with Apple silicon and macOS 15 or later.
- Not notarized by Apple: macOS blocks the first launch until you click Open Anyway in System Settings.
- No automatic updates. Download a new version from GitHub.
- An imported list replaces the links in the app, so import only a file you trust.
