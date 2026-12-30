# Changelog

All notable user-facing changes to **fm2** and **handman** are documented in this file.
Versions follow the `yy.mmdd.hhmm` format.

## [26.1230.0521] - 2026-12-30

### Added
- Built-in **Calculator** dialog in the `fm2` Command menu supporting formulas with parentheses, `+`, `-`, `*`, `/`, `%`, `^`/`**`, constants (`pi`, `e`, `tau`), common math functions (`sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `ln`, `log`, `exp`, `abs`, etc.), and hexadecimal input (`0x...` and `...h`, including `aaah`).
- Results are shown in both decimal and hexadecimal; **Calculate** (default on Enter) updates the output without modifying the input, while **Evaluate** places the calculated number back into the input field for continued calculations.
- Calculator translations in all 7 interface languages (`en`, `de`, `es`, `fr`, `it`, `pt`, `ru`).

## [26.1230.0328] - 2026-12-30

### Added
- Browse archive contents directly in `fm2` panels (`zip`, `7z`, `rar`, `tar`, `tar.gz`/`tgz`, `tar.bz2`/`tbz2`, `tar.xz`/`txz`, `tar.zst`/`tzst`), including subdirectory navigation, password prompt for encrypted archives, `F3` / `Enter` file preview, and `F5` extraction to the opposite panel.
- New **Compress to archive** dialog (`Shift+F1` or `File → Compress...`) for the current file or selected files and folders with format selection, compression level, optional masked password (with reveal toggle), destination path validation (existence, directory conflicts, write permissions, and overwrite confirmation).
- Archive dialog translations in all 7 interface languages (`en`, `de`, `es`, `fr`, `it`, `pt`, `ru`).

## [26.1230.0234] - 2026-12-30

### Added
- Direct **Download** button in the `fm2` update dialog so users can download the new `.deb` package straight to `~/Downloads` (or open the website instead).

### Changed
- Softened the bottom-right update indicator (`!`) in `fm2` to black text on a dark yellow background.

## [26.1230.0051] - 2026-12-30

### Added
- Version number (`yy.mmdd.hhmm`) displayed in the `F1` help dialog in `fm2` and in a new `F1` help dialog (with keybindings) in `handman`.
- Background update check in `fm2` against the project website, showing a clickable `!` indicator in the bottom-right corner when a newer version is available and opening a dialog with a button to visit the website.
- Update notification messages in all 7 interface languages (`en`, `de`, `es`, `fr`, `it`, `pt`, `ru`).
- Changelog section on the project website.

### Fixed
- Quick jump dialog (`Ctrl+\`) in `fm2` now verifies that the selected path exists, is a directory, and can be read and opened; otherwise an error message is shown while keeping the quick jump dialog open.

### Changed
- Updated feature descriptions from "C++ syntax highlighting" to "Syntax highlighting" to reflect broader planned format support.

## [1.0.0-1] - 2026-12-28

### Added
- Initial Debian package (`fm2-handman`) bundling both `fm2` and `handman` with manual pages and `/usr/bin/editor` registration.
- `fm2`: Dual-pane TUI file manager with chunked text/hex/image-to-ASCII viewer (`F3`), recursive search (`Ctrl+F7`), directory hotlist (`Ctrl+\`), mask selection (`+`, `Ctrl++`, `-`, `*`), user menus (`F2`), starter templates (`Shift+F4`), integrated subshell (`Ctrl+O`), and 7 built-in UI locales.
- `handman`: Lightweight C++20 terminal text editor with syntax highlighting, multi-step undo/redo (including multi-line selection deletions), disk-backed clipboard carousel, persistent cursor storage, search dialog (`F7`/`Shift+F7`), and encoding switching (`F8`/`Ctrl+F8`).
