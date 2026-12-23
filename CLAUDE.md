# App File Icons

GNOME Shell extension that shows each file as a sheet with the icon of the
application that opens it by default. It generates the icon theme
`~/.local/share/icons/AppFileIcons`, which inherits the user's theme and only
replaces file type icons.

## Structure

- `src/extension.js`: enables and restores the theme, watches for changes
  (default apps, installed apps, theme, logos folder) and runs the generator
- `src/generator.js`: generates the PNGs in a separate `gjs` process
- `src/prefs.js`: preferences (`logo-size`, `hide-thumbnails`)
- `src/schemas/`, `src/metadata.json`, `po/`
- `Makefile`: `make pack`, `install`, `pot`, `clean`
- `.github/workflows/release.yml`: publishes a release when a `v*` tag is pushed,
  with the notes from `.github/release-notes/<tag>.md`

## Icon rules, in priority order

Folders, disks, executables, `.desktop` files and `application/octet-stream` are
skipped before any rule and keep the system icon.

1. A user logo in `~/.local/share/app-file-icons/` (e.g. `python.svg`) wins.
2. Archives (generic icon `package-x-generic`) keep the system icon.
3. Text that opens in the same app as `text/plain` uses the language logo, if one
   is installed, or the system icon. Text the system presents as a document
   (generic icon `x-office-*`, e.g. Markdown) falls through to rule 4 instead of
   using the system icon.
4. Everything else uses the theme's sheet (`application-x-generic`) with the app
   icon in the center. Types without a default app keep the system icon.

## Constraints

- GJS only. Never import Gtk, Gdk or Adw in `extension.js`, only in
  `generator.js` and `prefs.js`.
- `disable()` must undo everything: signals, timeouts, monitors, process, icon
  theme and thumbnails.
- `disable()` usually also runs when the screen locks, so do not delete the
  generated icons there.
- When changing the generator logic, bump `VERSION` in `generator.js`. Otherwise
  old icons stay cached.
- Keep the AI notice at the top of the `.js` files. Do not submit the project to
  extensions.gnome.org, which does not accept AI-generated extensions.
- Text visible in the preferences uses `_()` and must be translated in
  `po/pt_BR.po`.
- When `README.md` changes, update `README.pt-BR.md` too.
- Everything in the repository is in English, except `po/pt_BR.po` and
  `README.pt-BR.md`.
- Only list GNOME versions as tested if they were actually tested.
- The release tag must match `version-name` in `src/metadata.json`.
