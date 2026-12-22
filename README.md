# App File Icons

**English** | [Português](README.pt-BR.md)

A GNOME extension that shows each file as a sheet with the icon of the
application that opens it by default, like on Windows.

- Archives (zip, rar, 7z...) keep the system icon.
- Text files opened in your default editor use the logo of their language, if
  available, or the system icon.
- Uses the sheet from your own icon theme.
- Updates itself when you change a default application, install apps or switch
  themes.
- Adjustable logo size.
- Restores your icon theme and thumbnails when disabled.
- Available in English and Brazilian Portuguese, following the system language.

## Installation

Download `app-file-icons.shell-extension.zip` from *Releases* and run:

```bash
gnome-extensions install --force app-file-icons.shell-extension.zip
```

Log out, log back in and enable it:

```bash
gnome-extensions enable app-file-icons@luicfrr.github.io
```

To install from source, run `make install` (requires `make`, `zip` and
`gettext`).

### PDFs still show a thumbnail?

Those are old cached thumbnails. Clear them and reopen Files:

```bash
rm -rf ~/.cache/thumbnails
nautilus -q
```

## Language logos

Place `.svg` or `.png` files in `~/.local/share/app-file-icons/`, named after the
file type. Icons update on their own. Example for `.py`, using a logo from the
[Devicon](https://github.com/devicons/devicon) project:

```bash
mkdir -p ~/.local/share/app-file-icons
curl -Lo ~/.local/share/app-file-icons/python.svg \
  https://raw.githubusercontent.com/devicons/devicon/master/icons/python/python-original.svg
```

To find the name, run `gio info -a standard::content-type file`. For
`text/x-python3`, you can use `text-x-python3`, `python3` or `python`. A logo in
this folder takes priority over every other rule, except for folders, disks,
executables, `.desktop` files and unknown binaries (`application/octet-stream`),
which always keep the system icon.

## How it works

GNOME picks a file's icon from its MIME type and ignores the default application.
This extension generates the theme `~/.local/share/icons/AppFileIcons`, which
inherits your current theme and only replaces the icons of file types that have a
default application or a logo of yours.

| File | Purpose |
|---|---|
| `src/extension.js` | Enables and restores the theme, and watches for changes |
| `src/generator.js` | Generates the icons in a process separate from the Shell |
| `src/prefs.js` | Preferences window |
| `po/` | Translations |

## Translations

Run `make pot`, copy `po/app-file-icons.pot` to `po/<language>.po` and translate
it. `make pack` includes every language in `po/`.

## Compatibility

Declared for GNOME 46 to 51. Tested on GNOME 46 and on GNOME 51.2 (Fedora 45
Workstation). GNOME 47 to 50 have not been tested.

## Uninstall

```bash
gnome-extensions disable app-file-icons@luicfrr.github.io
gnome-extensions uninstall app-file-icons@luicfrr.github.io
rm -rf ~/.local/share/icons/AppFileIcons ~/.local/share/app-file-icons
```

## Use of AI

The code was generated with AI (Claude). Do not upload it to
extensions.gnome.org: the site does not accept AI-generated extensions.

## License

MIT. See [LICENSE](LICENSE).
