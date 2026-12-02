UUID := github-review-queue@wazp
DEST := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)

.PHONY: schemas install uninstall pack nested logs

schemas:
	glib-compile-schemas schemas/

install: schemas
	mkdir -p $(dir $(DEST))
	ln -sfn $(CURDIR) $(DEST)
	@echo "Installed. Log out/in (Wayland), then: gnome-extensions enable $(UUID)"

uninstall:
	rm -f $(DEST)

pack:
	gnome-extensions pack --force --extra-source=icons --out-dir=dist .

nested:
	dbus-run-session gnome-shell --devkit --wayland

logs:
	journalctl -f -o cat /usr/bin/gnome-shell | grep -i --line-buffered 'github-review-queue\|JS ERROR'
