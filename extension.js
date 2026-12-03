import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

Gio._promisify(Gio.Subprocess.prototype, 'communicate_utf8_async');

const GH = '/usr/bin/gh';
const GITHUB_URL = 'https://github.com/pulls/review-requested';
const QUERY = 'query($q: String!) { search(query: $q, type: ISSUE, first: 0) { issueCount } }';

const Indicator = GObject.registerClass(
class Indicator extends PanelMenu.Button {
    _init(extension) {
        super._init(0.0, extension.metadata.name);

        this._extension = extension;
        this._settings = extension.getSettings();
        this._cancellable = new Gio.Cancellable();
        this._timeoutId = 0;
        this._count = null;
        this._error = null;

        const box = new St.BoxLayout({style_class: 'panel-status-menu-box grq-box'});
        this._icon = new St.Icon({
            gicon: Gio.icon_new_for_string(`${extension.path}/icons/pull-request-symbolic.svg`),
            style_class: 'system-status-icon',
        });
        this._label = new St.Label({
            text: '',
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'grq-label',
        });
        box.add_child(this._icon);
        box.add_child(this._label);
        this.add_child(box);

        this._statusItem = new PopupMenu.PopupMenuItem('Loading…', {reactive: false});
        this.menu.addMenuItem(this._statusItem);
        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
        this.menu.addAction('Open review queue', () => this._openVicinae());
        this.menu.addAction('Open on GitHub', () => Gio.AppInfo.launch_default_for_uri(GITHUB_URL, null));
        this.menu.addAction('Refresh now', () => this._refresh());
        this.menu.addAction('Settings', () => extension.openPreferences());

        this.menu.connectObject('open-state-changed', (_menu, open) => {
            if (open)
                this._refresh();
        }, this);

        this._settings.connectObject(
            'changed::refresh-interval', () => this._schedule(),
            'changed::include-drafts', () => this._refresh(),
            'changed::search-query', () => this._refresh(),
            'changed::hide-zero', () => this._render(),
            this);

        this._render();
        this._refresh();
        this._schedule();
    }

    _schedule() {
        if (this._timeoutId)
            GLib.source_remove(this._timeoutId);

        this._timeoutId = GLib.timeout_add_seconds(
            GLib.PRIORITY_DEFAULT,
            this._settings.get_uint('refresh-interval'),
            () => {
                this._refresh();
                return GLib.SOURCE_CONTINUE;
            });
    }

    _searchQuery() {
        let q = this._settings.get_string('search-query').trim();
        if (!this._settings.get_boolean('include-drafts') && !/(^|\s)-?is:draft\b/.test(q))
            q += ' -is:draft';
        return q;
    }

    async _refresh() {
        if (this._inFlight)
            return;
        this._inFlight = true;

        try {
            const proc = Gio.Subprocess.new(
                [GH, 'api', 'graphql', '-f', `query=${QUERY}`, '-f', `q=${this._searchQuery()}`],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE);

            const [stdout, stderr] = await proc.communicate_utf8_async(null, this._cancellable);

            if (!proc.get_successful())
                throw new Error(stderr.trim() || `gh exited with status ${proc.get_exit_status()}`);

            const response = JSON.parse(stdout);
            if (response.errors?.length)
                throw new Error(response.errors.map(e => e.message).join('; '));

            this._count = response.data.search.issueCount;
            this._error = null;
        } catch (e) {
            if (e.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                return;
            this._error = e.message.split('\n')[0];
            console.warn(`[github-review-queue] ${e.message}`);
        } finally {
            this._inFlight = false;
        }

        this._render();
    }

    _render() {
        this.remove_style_class_name('grq-active');
        this.remove_style_class_name('grq-idle');
        this.remove_style_class_name('grq-error');
        this._icon.opacity = 255;

        if (this._error) {
            this.add_style_class_name('grq-error');
            this._label.text = '!';
            this._label.visible = true;
            this._statusItem.label.text = `Error: ${this._error}`;
            return;
        }

        if (this._count === null) {
            this.add_style_class_name('grq-idle');
            this._label.visible = false;
            this._statusItem.label.text = 'Loading…';
            return;
        }

        const n = this._count;
        this.add_style_class_name(n > 0 ? 'grq-active' : 'grq-idle');
        this._icon.opacity = n > 0 ? 255 : 128;
        this._label.text = String(n);
        this._label.visible = n > 0 || !this._settings.get_boolean('hide-zero');
        this._statusItem.label.text = n === 0
            ? 'Nothing awaiting your review'
            : `${n} pull request${n === 1 ? '' : 's'} awaiting your review`;
    }

    _openVicinae() {
        const vicinae = GLib.find_program_in_path('vicinae') ?? '/usr/local/bin/vicinae';
        try {
            Gio.Subprocess.new(
                [vicinae, 'cmd', 'launch', this._settings.get_string('vicinae-command')],
                Gio.SubprocessFlags.NONE);
        } catch (e) {
            console.warn(`[github-review-queue] vicinae launch failed, falling back to browser: ${e.message}`);
            Gio.AppInfo.launch_default_for_uri(GITHUB_URL, null);
        }
    }

    destroy() {
        this._cancellable.cancel();
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = 0;
        }
        this._settings = null;
        super.destroy();
    }
});

export default class GitHubReviewQueueExtension extends Extension {
    enable() {
        this._indicator = new Indicator(this);
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
