import GLib from 'gi://GLib';
import Meta from 'gi://Meta';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {fitWindow} from './geometry.js';

const RECOVERY_DELAYS_MS = [350, 1400];
const WINDOW_TYPES = new Set([
    Meta.WindowType.NORMAL,
    Meta.WindowType.DIALOG,
    Meta.WindowType.MODAL_DIALOG,
    Meta.WindowType.UTILITY,
]);

export default class GnomeGlassWindowRecovery extends Extension {
    enable() {
        this._monitorCount = Main.layoutManager.monitors.length;
        this._sources = new Set();
        this._signalId = Main.layoutManager.connect('monitors-changed', () => {
            const count = Main.layoutManager.monitors.length;
            const lostMonitor = this._monitorCount > count && count === 1;
            this._monitorCount = count;
            if (lostMonitor)
                this._scheduleRecovery();
            else if (count !== 1)
                this._clearSources();
        });
    }

    _scheduleRecovery() {
        this._clearSources();
        for (const delay of RECOVERY_DELAYS_MS) {
            const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, delay, () => {
                this._sources.delete(id);
                this._recoverWindows();
                return GLib.SOURCE_REMOVE;
            });
            this._sources.add(id);
        }
    }

    _recoverWindows() {
        if (Main.layoutManager.monitors.length !== 1)
            return;

        const monitor = Main.layoutManager.primaryIndex;
        if (monitor < 0)
            return;

        for (const window of global.display.list_all_windows()) {
            try {
                if (!WINDOW_TYPES.has(window.get_window_type()) ||
                    window.is_override_redirect() ||
                    window.is_attached_dialog() ||
                    window.is_fullscreen() ||
                    window.is_maximized() ||
                    !window.allows_move())
                    continue;

                const rect = window.get_frame_rect();
                const area = window.get_work_area_for_monitor(monitor);
                const target = fitWindow(rect, area, window.allows_resize());
                if (!target)
                    continue;

                if (target.width !== rect.width || target.height !== rect.height)
                    window.move_resize_frame(true, target.x, target.y,
                        target.width, target.height);
                else
                    window.move_frame(true, target.x, target.y);
            } catch (error) {
                console.warn(`GNOME Glass: could not recover a window: ${error}`);
            }
        }
    }

    _clearSources() {
        for (const id of this._sources)
            GLib.Source.remove(id);
        this._sources.clear();
    }

    disable() {
        Main.layoutManager.disconnect(this._signalId);
        this._signalId = 0;
        this._clearSources();
        this._sources = null;
        this._monitorCount = 0;
    }
}
