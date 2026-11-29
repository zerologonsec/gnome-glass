import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { SwitcherPopup, SwitcherList } from 'resource:///org/gnome/shell/ui/switcherPopup.js';
import { EventEmitter } from 'resource:///org/gnome/shell/misc/signals.js';
import { UIManager } from './uiManager.js';

// The part of a PopupMenu that UIManager uses, for a list of a window switcher. The list stands in for the menu's
// actor: UIManager hides that actor when its closing animation ends, and the switcher must stay shown until its
// fade-out, which only finishes on a mapped actor, has destroyed it.
class SwitcherMenu extends EventEmitter {
    actor;
    _source;
    isOpen = false;

    constructor(actor, _source) {
        super();
        this.actor = actor;
        this._source = _source;
    }

    get box() {
        return this.actor;
    }

    get sourceActor() {
        return this._source();
    }

    setOpen(open) {
        if (open === this.isOpen)
            return;
        this.isOpen = open;
        this.emit('open-state-changed', open);
    }

    // The switcher closes itself; UIManager only asks for this when it is taken down with the switcher still open.
    close() { }
}

/**
 * Glass behind the Alt+Tab and other window switchers' lists, with the other top bar menus' look and motion. The
 * list grows out of the clock, like the calendar, and the windows of an app out of its icon.
 */
export class SwitcherGlass {
    _path;
    _settings;
    _logger;
    _addedId = 0;
    _popups = new Set();
    _attached = 0;
    // Where the glass grows out of when the top bar is not shown.
    _center = null;

    constructor(_path, _settings, _logger) {
        this._path = _path;
        this._settings = _settings;
        this._logger = _logger;
    }

    setup() {
        this._center = new St.Widget({ width: 0, height: 0 });
        Main.layoutManager.uiGroup.add_child(this._center);
        // A switcher adds itself to uiGroup while it is being built, before its list exists.
        this._addedId = Main.layoutManager.uiGroup.connect('child-added', (_group, actor) => {
            if (actor instanceof SwitcherPopup)
                this._watch(actor);
        });
    }

    _glass(menu) {
        // It takes its glass down itself when the list is destroyed with the switcher.
        new UIManager(this._path, this._settings, this._logger, { menu }, false, 'enable-switcher-glass', 'panel-menu', `switcher${++this._attached}`, false, null, true).setup();
    }

    _clock(list) {
        const clock = Main.panel.statusArea.dateMenu;
        if (clock?.mapped)
            return clock;
        const box = list.get_allocation_box();
        this._center.set_position((box.x1 + box.x2) / 2, (box.y1 + box.y2) / 2);
        return this._center;
    }

    _watch(popup) {
        let menu = null;
        // The switcher is raised after a moment, so a quick Alt+Tab never shows it, and fades out before it is
        // destroyed. Until it is raised it is mapped but transparent, and UIManager would show its glass already.
        const sync = () => {
            const list = popup._switcherList;
            const shown = popup.visible && popup.opacity === 255;
            if (!menu && shown && list instanceof St.Widget) {
                menu = new SwitcherMenu(list, () => this._clock(list));
                this._glass(menu);
            }
            menu?.setOpen(shown);
        };
        popup.connect('notify::visible', sync);
        popup.connect('notify::opacity', sync);
        // The windows of the selected app, in a list of their own under the apps. It fades out and is destroyed on its
        // own; its glass goes with it.
        popup.connect('child-added', (_popup, child) => {
            const list = popup._switcherList;
            if (!(child instanceof SwitcherList) || child === list)
                return;
            const app = list._items?.[popup._selectedIndex] ?? list;
            const windows = new SwitcherMenu(child, () => app);
            this._glass(windows);
            windows.setOpen(true);
        });
        popup.connect('destroy', () => this._popups.delete(popup));
        this._popups.add(popup);
    }

    cleanup() {
        if (this._addedId)
            Main.layoutManager.uiGroup.disconnect(this._addedId);
        this._addedId = 0;
        // A switcher holds a grab; it is closed rather than left without its glass.
        for (const popup of [...this._popups])
            popup.destroy();
        this._center?.destroy();
        this._center = null;
    }
}
