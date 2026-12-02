import Adw from 'gi://Adw';
import Gio from 'gi://Gio';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class GitHubReviewQueuePreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        window._settings = settings;

        const page = new Adw.PreferencesPage();
        window.add(page);

        const general = new Adw.PreferencesGroup({title: 'General'});
        page.add(general);

        const interval = Adw.SpinRow.new_with_range(60, 3600, 60);
        interval.title = 'Refresh interval';
        interval.subtitle = 'Seconds between checks';
        settings.bind('refresh-interval', interval, 'value', Gio.SettingsBindFlags.DEFAULT);
        general.add(interval);

        const drafts = new Adw.SwitchRow({title: 'Count draft pull requests'});
        settings.bind('include-drafts', drafts, 'active', Gio.SettingsBindFlags.DEFAULT);
        general.add(drafts);

        const hideZero = new Adw.SwitchRow({title: 'Hide count when queue is empty'});
        settings.bind('hide-zero', hideZero, 'active', Gio.SettingsBindFlags.DEFAULT);
        general.add(hideZero);

        const advanced = new Adw.PreferencesGroup({
            title: 'Advanced',
            description: 'Search query uses GitHub issue search syntax, for example adding org:my-org.',
        });
        page.add(advanced);

        const query = new Adw.EntryRow({title: 'Search query', show_apply_button: true});
        query.text = settings.get_string('search-query');
        query.connect('apply', () => settings.set_string('search-query', query.text.trim()));
        advanced.add(query);

        const command = new Adw.EntryRow({title: 'Vicinae command', show_apply_button: true});
        command.text = settings.get_string('vicinae-command');
        command.connect('apply', () => settings.set_string('vicinae-command', command.text.trim()));
        advanced.add(command);
    }
}
