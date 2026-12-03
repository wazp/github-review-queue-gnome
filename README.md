# GitHub Review Queue for GNOME

A GNOME Shell extension that shows how many open pull requests are waiting for your review, right in the top bar. It's the passive companion to the [GitHub Review Queue](https://github.com/wazp/vicinae-github-review-queue) Vicinae extension.

## Features

- PR icon and count in the top bar: dimmed when the queue is empty, accent-colored when it isn't, `!` on errors
- Menu: open the queue in Vicinae, open it on GitHub, refresh now, settings
- Refreshes on an interval (default 5 minutes) and whenever the menu is opened
- Settings: refresh interval, count drafts, hide the count at zero, custom search query (e.g. add `org:my-org`), Vicinae command ID

## Requirements

- GNOME Shell 50
- [GitHub CLI](https://cli.github.com/) at `/usr/bin/gh`, logged in (`gh auth login`). The extension never handles your token, `gh` does.
- Optional: [Vicinae](https://vicinae.com) with the [review queue extension](https://github.com/wazp/vicinae-github-review-queue), for the "Open review queue" menu item

## Install

```bash
git clone https://github.com/wazp/github-review-queue-gnome.git
cd github-review-queue-gnome
make install
```

On Wayland, log out and back in, then:

```bash
gnome-extensions enable github-review-queue@wazp
```

## Update

`make install` symlinks your clone, so updating is just:

```bash
git pull
make schemas
```

Then log out and back in (Wayland) so GNOME Shell loads the new code.

## Development

| Command | What it does |
| --- | --- |
| `make install` | Compiles schemas and symlinks the repo into your extensions folder |
| `make nested` | Starts a nested GNOME Shell for testing (GNOME 49+ `--devkit`) |
| `make logs` | Follows GNOME Shell logs for this extension |
| `make pack` | Builds a zip in `dist/` for extensions.gnome.org |
| `make uninstall` | Removes the symlink |

## Credits

The pull-request icon is the `git-pull-request` icon from [GitHub Octicons](https://github.com/primer/octicons), MIT licensed.

## License

MIT
