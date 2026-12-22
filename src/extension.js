// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

const THEME = 'AppFileIcons';
const CHANGES_DELAY_MS = 1000;
const RELOAD_DELAY_MS = 300;

const OOXML = 'application/vnd.openxmlformats-officedocument';
const ODF = 'application/vnd.oasis.opendocument';
const DOCUMENT_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.ms-excel',
    'application/vnd.ms-powerpoint',
    `${OOXML}.wordprocessingml.document`,
    `${OOXML}.spreadsheetml.sheet`,
    `${OOXML}.presentationml.presentation`,
    `${ODF}.text`,
    `${ODF}.spreadsheet`,
    `${ODF}.presentation`,
];

export default class AppFileIcons extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._interface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._thumbnailers = new Gio.Settings({schema_id: 'org.gnome.desktop.thumbnailers'});

        this._saveBaseTheme();
        this._updateThumbnails();

        this._settings.connectObject(
            'changed::logo-size', () => this._queueGeneration(),
            'changed::hide-thumbnails', () => this._updateThumbnails(),
            this);

        // If the user picks another theme, it becomes the new base
        this._interface.connectObject('changed::icon-theme', () => {
            if (this._reloadId)
                return;
            if (this._saveBaseTheme())
                this._queueGeneration();
        }, this);

        // Applications installed, removed or updated
        this._appsMonitor = Gio.AppInfoMonitor.get();
        this._appsMonitor.connectObject('changed', () => this._queueGeneration(), this);

        // Default application changes
        const defaults = Gio.File.new_build_filenamev([GLib.get_user_config_dir(), 'mimeapps.list']);
        this._defaultsMonitor = defaults.monitor_file(Gio.FileMonitorFlags.NONE, null);
        this._defaultsMonitor.connectObject('changed', () => this._queueGeneration(), this);

        // Logos the user adds to or removes from the extension's folder
        const logos = Gio.File.new_build_filenamev([GLib.get_user_data_dir(), 'app-file-icons']);
        this._logosMonitor = logos.monitor_directory(Gio.FileMonitorFlags.NONE, null);
        this._logosMonitor.connectObject('changed', () => this._queueGeneration(), this);

        // Reuse the icons already generated (e.g. when unlocking the screen)
        const index = GLib.build_filenamev([GLib.get_user_data_dir(), 'icons', THEME, 'index.theme']);
        if (GLib.file_test(index, GLib.FileTest.EXISTS))
            this._interface.set_string('icon-theme', THEME);
        this._queueGeneration();
    }

    disable() {
        this._settings.disconnectObject(this);
        this._interface.disconnectObject(this);
        this._appsMonitor.disconnectObject(this);
        this._defaultsMonitor.disconnectObject(this);
        this._defaultsMonitor.cancel();
        this._logosMonitor.disconnectObject(this);
        this._logosMonitor.cancel();

        if (this._generationId)
            GLib.Source.remove(this._generationId);
        if (this._reloadId)
            GLib.Source.remove(this._reloadId);
        this._generationId = null;
        this._reloadId = null;

        this._process?.force_exit();
        this._process = null;

        if (this._interface.get_string('icon-theme') === THEME)
            this._interface.set_string('icon-theme', this._settings.get_string('base-theme'));
        this._restoreThumbnails();

        this._appsMonitor = null;
        this._defaultsMonitor = null;
        this._logosMonitor = null;
        this._thumbnailers = null;
        this._interface = null;
        this._settings = null;
    }

    _saveBaseTheme() {
        const current = this._interface.get_string('icon-theme');
        if (current === THEME)
            return false;
        this._settings.set_string('base-theme', current);
        return true;
    }

    // Group consecutive changes into a single run
    _queueGeneration() {
        if (this._generationId)
            GLib.Source.remove(this._generationId);
        this._generationId = GLib.timeout_add(GLib.PRIORITY_LOW, CHANGES_DELAY_MS, () => {
            this._generationId = null;
            this._generate().catch(error => console.error(`${this.uuid}: ${error.message}`));
            return GLib.SOURCE_REMOVE;
        });
    }

    // GTK cannot be used inside the Shell, so another process generates the theme
    async _generate() {
        this._process?.force_exit();
        const process = Gio.Subprocess.new([
            'gjs', '-m', `${this.path}/generator.js`,
            THEME,
            this._settings.get_string('base-theme'),
            `${this._settings.get_int('logo-size')}`,
        ], Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);
        this._process = process;

        const [stdout, stderr] = await process.communicate_utf8_async(null, null);

        // Disabled or replaced by a newer run while waiting
        if (this._process !== process)
            return;
        this._process = null;

        if (!process.get_successful())
            throw new Error(`failed to generate the icons: ${stderr}`);
        this._activateTheme(stdout.trim() === 'changed');
    }

    _activateTheme(changed) {
        if (this._interface.get_string('icon-theme') !== THEME) {
            this._interface.set_string('icon-theme', THEME);
            return;
        }
        if (!changed || this._reloadId)
            return;

        // Toggle the theme so that running applications reload their icons
        this._reloadId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, RELOAD_DELAY_MS, () => {
            this._interface.set_string('icon-theme', THEME);
            this._reloadId = null;
            return GLib.SOURCE_REMOVE;
        });
        this._interface.set_string('icon-theme', this._settings.get_string('base-theme'));
    }

    _updateThumbnails() {
        if (!this._settings.get_boolean('hide-thumbnails')) {
            this._restoreThumbnails();
            return;
        }
        const current = this._thumbnailers.get_strv('disable');
        const missing = DOCUMENT_TYPES.filter(type => !current.includes(type));
        if (missing.length === 0)
            return;
        const added = this._settings.get_strv('added-thumbnails');
        this._settings.set_strv('added-thumbnails', [...new Set([...added, ...missing])]);
        this._thumbnailers.set_strv('disable', [...current, ...missing]);
    }

    _restoreThumbnails() {
        const added = this._settings.get_strv('added-thumbnails');
        if (added.length === 0)
            return;
        const current = this._thumbnailers.get_strv('disable');
        this._thumbnailers.set_strv('disable', current.filter(type => !added.includes(type)));
        this._settings.set_strv('added-thumbnails', []);
    }
}
