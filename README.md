# fm2 + handman

Fast native C++20 terminal utilities for Linux with zero heavy dependencies.

🌐 **Project Page & Documentation:** https://oklogic.github.io/fm2/

## Overview

The `fm2-handman` package ships two lightweight terminal binaries built on a shared raw-mode terminal engine with full UTF-8 support:

- **fm2** — Dual-pane file manager featuring a chunked text/hex viewer (`F3`), ASCII image preview, mask-based batch selection, recursive text search (`Ctrl+F7`), and an integrated subshell (`Ctrl+O`). Includes 7 built-in interface languages.
- **handman** — Terminal text editor with C++ syntax highlighting, persistent cursor position per file, disk-backed clipboard history, multi-step undo/redo (`Ctrl+Z` / `Ctrl+R`), and encoding switching (`F8`).

## Installation (Debian / Ubuntu)

1. Download the `.deb` package:
   ```bash
   curl -fLO https://oklogic.github.io/fm2/downloads/fm2-handman_1.0.0-1_amd64.deb
```


2. Install via apt (also registers handman as an alternative for /usr/bin/editor):
    ```bash
    sudo apt install ./fm2-handman_1.0.0-1_amd64.deb
```    

Usage
    ```bash
    fm2
```

To remove the package:
    ```bash
    sudo apt remove fm2-handman
```
