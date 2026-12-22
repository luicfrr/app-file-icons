DOMAIN := app-file-icons
ZIP := $(DOMAIN).shell-extension.zip
LANGS := $(basename $(notdir $(wildcard po/*.po)))

.PHONY: pack install pot clean

pack:
	glib-compile-schemas --strict src/schemas
	for lang in $(LANGS); do \
		mkdir -p src/locale/$$lang/LC_MESSAGES && \
		msgfmt --check -o src/locale/$$lang/LC_MESSAGES/$(DOMAIN).mo po/$$lang.po || exit 1; \
	done
	rm -f $(ZIP)
	cd src && zip -qr ../$(ZIP) .

install: pack
	gnome-extensions install --force $(ZIP)

pot:
	xgettext --from-code=UTF-8 --language=JavaScript --package-name=$(DOMAIN) -o po/$(DOMAIN).pot src/prefs.js

clean:
	rm -rf $(ZIP) src/schemas/gschemas.compiled src/locale
