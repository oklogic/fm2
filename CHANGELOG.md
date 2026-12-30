# Changelog

All notable changes to **fm2** and **handman** are documented in this file.
Versions follow the `yy.mmdd.hhmm` format.

## [26.1229.2223] - 2026-12-29

### Added
- Shared `yy.mmdd.hhmm` versioning across `fm2`, `handman`, the Debian package, and the website (`cpp/CommonCpp/CLVersion.h` and `web/version.txt`).
- Version display inside the `F1` help dialog in `fm2` and a new `F1` help dialog with version and keybindings in `handman`.
- Non-blocking background update check in `fm2` against the website (`version.txt` via `curl`/`wget`, with strict format validation).
- Clickable `!` update indicator in the bottom-right corner of `fm2` that opens an update dialog with a button to visit the website.
- Localized update notification strings across all 7 UI languages (`de`, `en`, `es`, `fr`, `it`, `pt`, `ru`).
- Root `pull-build-deb.sh` release script to pull updates, bump the version, detect header changes requiring a clean build, rebuild `fm2` and `handman`, build the Debian package, safely install both binaries to `/usr/local/bin/` (removing any `.prev` copy and renaming active binaries first so running executables do not block replacement), copy the `.deb` to `web/dist/downloads/`, and update `web/index.html` and `web/version.txt`.
- Safe binary replacement in `cpp/fm2/rebuild` and `cpp/handman/rebuild` using `.prev` rename before installing to `/usr/local/bin/`.
- Automatic Changelog section on the project website loaded directly from `CHANGELOG.md`.

### Fixed
- Quick jump dialog (`Ctrl+\`, `HotlistDialog`) in `fm2` now checks whether the selected target directory exists, is a directory, and is both readable and enterable; if not, an error dialog is displayed while keeping the quick jump dialog open.

### Changed
- Updated documentation wording from "C++ syntax highlighting" to generic "Syntax highlighting" across the website and README.
- Updated Debian packaging (`deb/Makefile`, `deb/build-deb.sh`, `deb/debian/rules`, `deb/debian/changelog`, man pages) to stamp and ship the `yy.mmdd.hhmm` version.

## [1.0.0-1] - 2026-12-28

### Added
- Initial Debian package (`fm2-handman`) bundling both `fm2` and `handman` with manual pages and `/usr/bin/editor` registration.
- `fm2`: Dual-pane TUI file manager with chunked text/hex/image-to-ASCII viewer (`F3`), recursive search (`Ctrl+F7`), directory hotlist (`Ctrl+\`), mask selection (`+`, `Ctrl++`, `-`, `*`), user menus (`F2`), starter templates (`Shift+F4`), integrated subshell (`Ctrl+O`), and 7 built-in UI locales.
- `handman`: Lightweight C++20 terminal text editor with syntax highlighting, multi-step undo/redo (including multi-line selection deletions), disk-backed clipboard carousel, persistent cursor storage, search dialog (`F7`/`Shift+F7`), and encoding switching (`F8`/`Ctrl+F8`).
