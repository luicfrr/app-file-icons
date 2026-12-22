// Generated with AI for personal use.
// Do NOT upload to extensions.gnome.org (EGO) unless you understand JavaScript
// and can maintain this code.

import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class AppFileIconsPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup();

        const logoSize = new Adw.SpinRow({
            title: _('Logo Size'),
            subtitle: _('As a percentage of the icon'),
            adjustment: new Gtk.Adjustment({lower: 30, upper: 65, step_increment: 1}),
        });
        settings.bind('logo-size', logoSize, 'value', Gio.SettingsBindFlags.DEFAULT);

        const hideThumbnails = new Adw.SwitchRow({
            title: _('Hide Document Thumbnails'),
            subtitle: _('Show the icon for PDF, Office and LibreOffice files'),
        });
        settings.bind('hide-thumbnails', hideThumbnails, 'active', Gio.SettingsBindFlags.DEFAULT);

        group.add(logoSize);
        group.add(hideThumbnails);
        page.add(group);
        window.add(page);
    }
}
