// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

// Generates the icon theme in a process separate from GNOME Shell.
// Usage: gjs -m generator.js <theme name> <base theme> <logo size in %>
// Prints "changed" or "unchanged".

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GdkPixbuf from 'gi://GdkPixbuf';
import Gtk from 'gi://Gtk?version=4.0';
import System from 'system';

const VERSION = 3;
const SIZES = [16, 24, 32, 48, 64, 96, 128, 256, 512];
const LARGEST = 512;
const GRID = 64;

// Types that must keep their regular icon (folders, disks, executables...)
const IGNORED_PREFIXES = ['inode/', 'x-content/'];
const IGNORED_TYPES = [
    'application/octet-stream',
    'application/x-desktop',
    'application/x-executable',
    'application/x-pie-executable',
    'application/x-sharedlib',
];

const [themeName, baseTheme, percentage] = System.programArgs;
const logoSize = Number(percentage) / 100;
const iconsDir = GLib.build_filenamev([GLib.get_user_data_dir(), 'icons']);
const logosDir = GLib.build_filenamev([GLib.get_user_data_dir(), 'app-file-icons']);
const target = `${iconsDir}/${themeName}`;

function openTheme(name) {
    const theme = new Gtk.IconTheme();
    theme.set_theme_name(name);
    return theme;
}

function findSheet() {
    for (const name of [baseTheme, 'Adwaita']) {
        const theme = openTheme(name);
        for (const icon of ['application-x-generic', 'text-x-generic']) {
            if (!theme.has_icon(icon))
                continue;
            const path = theme.lookup_icon(
                icon, null, LARGEST, 1, Gtk.TextDirection.NONE, 0).get_file()?.get_path();
            if (path)
                return path;
        }
    }
    throw new Error('default sheet not found; install adwaita-icon-theme');
}

function findAppIcon(theme, app) {
    const icon = app.get_icon();
    if (!icon || !(icon instanceof Gio.FileIcon || theme.has_gicon(icon)))
        return null;
    return theme.lookup_by_gicon(
        icon, LARGEST, 1, Gtk.TextDirection.NONE, 0).get_file()?.get_path() ?? null;
}

// Logo names for a type: text/x-python3 -> text-x-python3, python3, python
function logoNames(type) {
    const short = type.split('/')[1].replace(/^x-/, '');
    return [type.replaceAll('/', '-'), short, short.replace(/[\d.]+$/, '')].filter(name => name);
}

// Logos the user placed in the extension's folder, by name without suffix
function readUserLogos() {
    GLib.mkdir_with_parents(logosDir, 0o755);
    const logos = new Map();
    const files = Gio.File.new_for_path(logosDir).enumerate_children(
        'standard::name', Gio.FileQueryInfoFlags.NONE, null);
    for (const info of files) {
        const match = info.get_name().match(/^(.+)\.(svg|png)$/);
        if (match)
            logos.set(match[1], `${logosDir}/${info.get_name()}`);
    }
    files.close(null);
    return logos;
}

function findInstalledLogo(theme, type) {
    for (const name of logoNames(type)) {
        if (!theme.has_icon(name))
            continue;
        const path = theme.lookup_icon(
            name, null, LARGEST, 1, Gtk.TextDirection.NONE, 0).get_file()?.get_path();
        if (path && /\/apps\/.*\.(svg|png)$/.test(path))
            return path;
    }
    return null;
}

function isArchive(type) {
    return Gio.content_type_get_generic_icon_name(type) === 'package-x-generic';
}

function isText(type) {
    return type === 'application/x-zerosize' || Gio.content_type_is_a(type, 'text/plain');
}

// Text the system presents as a document (e.g. Markdown), not as code or plain text
function isDocument(type) {
    return Gio.content_type_get_generic_icon_name(type)?.startsWith('x-office-') ?? false;
}

// Map of file type to logo path. Types left out keep the system icon
function mapTypes() {
    const theme = openTheme(baseTheme);
    const userLogos = readUserLogos();
    const editor = Gio.AppInfo.get_default_for_type('text/plain', false);
    const iconPaths = new Map();
    const types = new Map();
    for (const type of Gio.content_types_get_registered().sort()) {
        if (IGNORED_TYPES.includes(type) || IGNORED_PREFIXES.some(p => type.startsWith(p)))
            continue;

        const name = logoNames(type).find(n => userLogos.has(n));
        if (name) {
            types.set(type, userLogos.get(name));
            continue;
        }

        const app = Gio.AppInfo.get_default_for_type(type, false);
        if (!app || isArchive(type))
            continue;

        // Text opened in the regular editor: language logo or system icon.
        // Documents without a logo, and text opened with another application
        // (e.g. HTML in the browser), use the application icon
        if (isText(type) && editor && app.equal(editor)) {
            const logo = findInstalledLogo(theme, type);
            if (logo)
                types.set(type, logo);
            if (logo || !isDocument(type))
                continue;
        }

        const id = app.get_id() ?? app.get_name();
        if (!iconPaths.has(id))
            iconPaths.set(id, findAppIcon(theme, app));
        if (iconPaths.get(id))
            types.set(type, iconPaths.get(id));
    }
    return types;
}

function modificationTime(path) {
    return Gio.File.new_for_path(path)
        .query_info('time::modified', Gio.FileQueryInfoFlags.NONE, null)
        .get_attribute_uint64('time::modified');
}

function computeSignature(sheet, types) {
    const files = [...new Set([sheet, ...types.values()])];
    const data = JSON.stringify([
        VERSION, baseTheme, percentage, [...types], files.map(a => [a, modificationTime(a)]),
    ]);
    return GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, data, -1);
}

function readText(path) {
    if (!GLib.file_test(path, GLib.FileTest.EXISTS))
        return null;
    return new TextDecoder().decode(GLib.file_get_contents(path)[1]);
}

// Non-transparent rectangle of the image
function visibleArea(image) {
    const width = image.get_width();
    const height = image.get_height();
    const whole = {x: 0, y: 0, width, height};
    if (!image.get_has_alpha())
        return whole;

    const reduced = image.scale_simple(GRID, GRID, GdkPixbuf.InterpType.BILINEAR);
    const pixels = reduced.get_pixels();
    const stride = reduced.get_rowstride();
    let [x0, y0, x1, y1] = [GRID, GRID, 0, 0];
    for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
            if (pixels[y * stride + x * 4 + 3] <= 25)
                continue;
            x0 = Math.min(x0, x);
            y0 = Math.min(y0, y);
            x1 = Math.max(x1, x + 1);
            y1 = Math.max(y1, y + 1);
        }
    }
    if (x1 === 0)
        return whole;

    const x = Math.floor(x0 * width / GRID);
    const y = Math.floor(y0 * height / GRID);
    return {
        x,
        y,
        width: Math.max(1, Math.floor(x1 * width / GRID) - x),
        height: Math.max(1, Math.floor(y1 * height / GRID) - y),
    };
}

function loadLogo(path) {
    const image = GdkPixbuf.Pixbuf.new_from_file_at_size(path, LARGEST, LARGEST);
    const {x, y, width, height} = visibleArea(image);
    return image.new_subpixbuf(x, y, width, height);
}

function compose(sheet, area, logo, size) {
    const image = sheet.copy();
    // The logo takes more room at small sizes, to stay readable
    const box = size * (size <= 32 ? logoSize + 0.06 : logoSize);
    const scale = box / Math.max(logo.get_width(), logo.get_height());
    const width = Math.max(1, Math.round(logo.get_width() * scale));
    const height = Math.max(1, Math.round(logo.get_height() * scale));

    // Slightly below the center of the sheet, to stay clear of the fold
    const f = size / LARGEST;
    const x = Math.round(area.x * f + (area.width * f - width) / 2);
    const y = Math.round(area.y * f + area.height * f * 0.56 - height / 2);
    logo.scale_simple(width, height, GdkPixbuf.InterpType.HYPER).composite(
        image, x, y, width, height, x, y, 1, 1, GdkPixbuf.InterpType.BILINEAR, 255);
    return image;
}

function removeRecursively(file) {
    const noFollow = Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS;
    if (file.query_file_type(noFollow, null) === Gio.FileType.DIRECTORY) {
        const children = file.enumerate_children('standard::name', noFollow, null);
        for (const info of children)
            removeRecursively(children.get_child(info));
        children.close(null);
    }
    if (file.query_file_type(noFollow, null) !== Gio.FileType.UNKNOWN)
        file.delete(null);
}

function writeIndex(dir) {
    const lines = [
        '[Icon Theme]',
        `Name=${themeName}`,
        'Comment=Files as sheets with the icon of their default application',
        `Inherits=${baseTheme},hicolor`,
        `Directories=${SIZES.map(t => `${t}/mimetypes`).join(',')}`,
    ];
    for (const t of SIZES)
        lines.push('', `[${t}/mimetypes]`, 'Context=MimeTypes', 'Type=Fixed', `Size=${t}`);
    GLib.file_set_contents(`${dir}/index.theme`, `${lines.join('\n')}\n`);
}

function generate(dir, sheetPath, types) {
    const logos = new Map();
    for (const path of new Set(types.values())) {
        try {
            logos.set(path, {name: `app${logos.size}.png`, image: loadLogo(path)});
        } catch (error) {
            printerr(`icon skipped: ${path}: ${error.message}`);
        }
    }

    const area = visibleArea(
        GdkPixbuf.Pixbuf.new_from_file_at_scale(sheetPath, LARGEST, LARGEST, false));
    for (const size of SIZES) {
        const sheetsDir = `${dir}/${size}/sheets`;
        const mimetypes = `${dir}/${size}/mimetypes`;
        GLib.mkdir_with_parents(sheetsDir, 0o755);
        GLib.mkdir_with_parents(mimetypes, 0o755);

        const sheet = GdkPixbuf.Pixbuf.new_from_file_at_scale(
            sheetPath, size, size, false);
        for (const {name, image} of logos.values())
            compose(sheet, area, image, size).savev(`${sheetsDir}/${name}`, 'png', [], []);
        for (const [type, path] of types) {
            if (!logos.has(path))
                continue;
            Gio.File.new_for_path(`${mimetypes}/${type.replaceAll('/', '-')}.png`)
                .make_symbolic_link(`../sheets/${logos.get(path).name}`, null);
        }
    }
    writeIndex(dir);
}

const sheetPath = findSheet();
const types = mapTypes();
const signature = computeSignature(sheetPath, types);

if (readText(`${target}/signature`) === signature) {
    print('unchanged');
} else {
    // Generate alongside and swap at the end, so the theme is never half written
    const staging = Gio.File.new_for_path(`${target}.new`);
    removeRecursively(staging);
    generate(staging.get_path(), sheetPath, types);
    GLib.file_set_contents(`${staging.get_path()}/signature`, signature);
    removeRecursively(Gio.File.new_for_path(target));
    staging.move(Gio.File.new_for_path(target), Gio.FileCopyFlags.NONE, null, null);
    print('changed');
}
