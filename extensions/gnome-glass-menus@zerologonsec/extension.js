import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const POWER_KEYBINDING = 'open-power-menu';

export default class GnomeGlassMenus extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._idleId = 0;
        this._powerTimeoutId = 0;
        Main.wm.addKeybinding(
            POWER_KEYBINDING,
            this._settings,
            Meta.KeyBindingFlags.IGNORE_AUTOREPEAT,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
            () => this._openPowerMenu());

        const dateMenu = Main.panel.statusArea.dateMenu;
        const pointer = dateMenu?.menu?._boxPointer;
        if (!dateMenu || !pointer)
            return;

        this._dateMenu = dateMenu;
        this._pointer = pointer;
        this._originalSetPosition = pointer.setPosition;
        this._anchor = new Clutter.Actor({
            width: 1,
            height: 1,
            opacity: 0,
            reactive: false,
        });
        Main.uiGroup.add_child(this._anchor);

        // The panel's centre box can be offset by neighbouring indicators.
        // Anchor the popup to the monitor's geometric centre instead.
        pointer.setPosition = (sourceActor, alignment) => {
            if (sourceActor === dateMenu.container) {
                const monitor = Main.layoutManager.primaryMonitor;
                if (monitor) {
                    const [, panelY] = dateMenu.container.get_transformed_position();
                    const [, panelHeight] = dateMenu.container.get_transformed_size();
                    this._anchor.set_position(
                        monitor.x + (monitor.width - 1) / 2,
                        Math.round(panelY));
                    this._anchor.set_size(1, Math.max(1, Math.round(panelHeight)));
                    return this._originalSetPosition.call(pointer, this._anchor, 0.5);
                }
            }

            return this._originalSetPosition.call(pointer, sourceActor, alignment);
        };

        if (dateMenu.menu.isOpen)
            pointer.setPosition(dateMenu.container, dateMenu.menu._arrowAlignment);
    }

    _openPowerMenu() {
        const quickSettings = Main.panel.statusArea.quickSettings;
        const system = quickSettings?._system;
        const powerMenu = system?._systemItem?.menu ??
            system?.quickSettingsItems?.find(item => item.menu)?.menu;
        if (!quickSettings?.menu || !powerMenu) {
            console.warn('GNOME Glass: GNOME power menu is unavailable');
            return;
        }

        if (this._powerTimeoutId)
            GLib.Source.remove(this._powerTimeoutId);
        this._powerTimeoutId = 0;
        if (this._idleId)
            GLib.Source.remove(this._idleId);
        this._idleId = 0;

        if (powerMenu.isOpen) {
            Main.panel.closeQuickSettings();
            return;
        }

        // Escape closes popup menus. Open after its key event has finished,
        // then expand the native submenu once quick settings is mapped.
        this._powerTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 100, () => {
            this._powerTimeoutId = 0;
            Main.overview.hide();
            quickSettings.menu.open();
            this._idleId = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
                this._idleId = 0;
                if (quickSettings.menu.isOpen)
                    powerMenu.open();
                return GLib.SOURCE_REMOVE;
            });
            return GLib.SOURCE_REMOVE;
        });
    }

    disable() {
        Main.wm.removeKeybinding(POWER_KEYBINDING);
        if (this._powerTimeoutId)
            GLib.Source.remove(this._powerTimeoutId);
        this._powerTimeoutId = 0;
        if (this._idleId)
            GLib.Source.remove(this._idleId);
        this._idleId = 0;
        this._settings = null;

        if (!this._pointer)
            return;

        this._pointer.setPosition = this._originalSetPosition;
        if (this._dateMenu.menu.isOpen)
            this._pointer.setPosition(this._dateMenu.container,
                this._dateMenu.menu._arrowAlignment);

        this._anchor.destroy();

        this._dateMenu = null;
        this._pointer = null;
        this._originalSetPosition = null;
        this._anchor = null;
    }
}
