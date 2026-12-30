/* Pure vanilla ES6 JavaScript for the fm2 + handman web page.
 * No frameworks, no build step, safe DOM rendering (no untrusted innerHTML).
 */

(function () {
  "use strict";

  const STORAGE_KEY = "fm2_handman_community_v1";

  const FM_FILES = {
    left: [
      { name: "..", size: "UP--DIR", type: "dir", info: "Parent directory" },
      { name: "locales/", size: "DIR", type: "dir", info: "7 header-only locale files (en, fr, de, it, pt, ru, es)" },
      { name: "CLFileViewer.cpp", size: "84 KB", type: "file", info: "Chunked text, hex, and image-to-ASCII viewer" },
      { name: "DualPaneFM.cpp", size: "32 KB", type: "file", info: "Main dual-pane controller and forkpty shell" },
      { name: "FilePanel.cpp", size: "26 KB", type: "file", info: "Sorting, range select, mask select/deselect/invert" },
      { name: "CLStrings.cpp", size: "2 KB", type: "file", info: "Locale lookup dispatching to locales/*.h" },
      { name: "preview.png", size: "412 KB", type: "img", info: "Press F3 to render as ASCII art in CLFileViewer" },
      { name: "rebuild", size: "535 B", type: "exec", info: "Shell build script for fm2" }
    ],
    right: [
      { name: "..", size: "UP--DIR", type: "dir", info: "Parent directory" },
      { name: "CLCEditor.cpp", size: "52 KB", type: "file", info: "Editor loop, differential render, undo/redo" },
      { name: "CLCsyntax.cpp", size: "11 KB", type: "file", info: "Syntax highlighter" },
      { name: "CLClipCarousel.cpp", size: "4 KB", type: "file", info: "Disk-backed clipboard history (1..99)" },
      { name: "CLHPosStorage.cpp", size: "2 KB", type: "file", info: "Persistent cursor/scroll storage" },
      { name: "CLHUndoBuf.cpp", size: "6 KB", type: "file", info: "Undo/redo action history buffer" },
      { name: "build.sh", size: "358 B", type: "exec", info: "Release build and update-alternatives script" }
    ]
  };

  const VIEWER_TEXT_SAMPLE = [
    "0001 | // Chunked reader with sparse line index (pread)",
    "0002 | #include \"CLFileViewer.h\"",
    "0003 | #include \"CLStrings.h\"",
    "0004 |",
    "0005 | const LocaleViewerLabels& lbl = getViewerLabels(getAppLang());",
    "0006 | // Built-in PNM/BMP decoders with safe fork/execvp fallback",
    "0007 | // to magick, convert, python3-PIL, ffmpeg, djpeg, pngtopnm.",
    "0008 | // F2 toggles Color/Gray in image mode or Wrap in text mode.",
    "0009 | // F4 toggles Hex view; F8 inverts luminance or cycles encoding."
  ].join("\n");

  const VIEWER_ASCII_SAMPLE = [
    "  preview.png — 80x40 ASCII preview (F2 Color/Gray, F8 Invert)",
    "",
    "            ..::++====++::..",
    "        .:=+*#%@@@@@@@@%#*+=:.",
    "      :=*%@@@@@%#*++*#%@@@@@%*=",
    "     =#@@@@%+:          :+%@@@@#=",
    "    =%@@@%:   ##      ##   :%@@@%=",
    "    %@@@%     ::      ::     %@@@%",
    "    %@@@%    \\          /    %@@@%",
    "     #@@@%+   `========`   +%@@@#",
    "      =*@@@@%#*+======+*#%@@@@*=",
    "        .:=+*#%@@@@@@@@%#*+=:."
  ].join("\n");

  let state = loadState();
  let activeViewerMode = "text";

  function defaultState() {
    return {
      bugs: [],
      features: [],
      guestbook: [
        {
          id: "welcome-maintainer",
          name: "Maintainer",
          setup: "Linux · xterm-256color",
          message: "Welcome to the fm2 + handman guestbook! Drop a note about your setup, or use the Bug / Feature tabs to prepare a report.",
          createdAt: "2026-12-28T00:00:00.000Z"
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        bugs: Array.isArray(parsed.bugs) ? parsed.bugs : [],
        features: Array.isArray(parsed.features) ? parsed.features : [],
        guestbook: Array.isArray(parsed.guestbook) ? parsed.guestbook : []
      };
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota or private mode failures
    }
  }

  function makeId() {
    return "id_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  function setTextWithCopyFeedback(btn, okLabel) {
    const original = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = original;
    btn.textContent = okLabel;
    btn.classList.add("is-copied");
    window.setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("is-copied");
    }, 1600);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  // --- Terminal Preview ---
  function initTerminalPreview() {
    const leftList = document.getElementById("fm-list-left");
    const rightList = document.getElementById("fm-list-right");
    const infoEl = document.getElementById("fm-selected-info");
    const viewerName = document.getElementById("viewer-filename");
    const viewerBody = document.getElementById("viewer-body");
    const viewerModeLabel = document.getElementById("viewer-mode-label");
    const viewerModeBtn = document.getElementById("viewer-mode-btn");
    const captionEl = document.getElementById("term-caption");

    function renderPane(listEl, side, selectedIdx) {
      listEl.textContent = "";
      FM_FILES[side].forEach((entry, idx) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "fm-item";
        if (entry.type === "dir") btn.classList.add("is-dir");
        if (entry.type === "exec") btn.classList.add("is-exec");
        if (entry.type === "img") btn.classList.add("is-img");
        if (idx === selectedIdx) btn.classList.add("is-selected");

        const name = document.createElement("span");
        name.className = "fm-name";
        name.textContent = entry.name;

        const size = document.createElement("span");
        size.className = "fm-size";
        size.textContent = entry.size;

        btn.append(name, size);
        btn.addEventListener("click", () => {
          document.querySelectorAll(".fm-pane").forEach((p) => {
            p.classList.toggle("is-active", p.dataset.pane === side);
          });
          document.querySelectorAll(".fm-item").forEach((el) => el.classList.remove("is-selected"));
          btn.classList.add("is-selected");
          infoEl.textContent = entry.name + " — " + entry.info;
          if (entry.type === "img") {
            activeViewerMode = "ascii";
            viewerName.textContent = entry.name;
            updateViewer();
          } else if (entry.type === "file") {
            activeViewerMode = "text";
            viewerName.textContent = entry.name;
            updateViewer();
          }
        });

        li.appendChild(btn);
        listEl.appendChild(li);
      });
    }

    function updateViewer() {
      if (activeViewerMode === "ascii") {
        viewerBody.textContent = VIEWER_ASCII_SAMPLE;
        viewerModeLabel.textContent = "Image · ASCII mode";
        viewerModeBtn.textContent = "Text";
      } else {
        viewerBody.textContent = VIEWER_TEXT_SAMPLE;
        viewerModeLabel.textContent = "Line 1/9 · [UTF-8]";
        viewerModeBtn.textContent = "ASCII";
      }
    }

    function renderHandmanSample() {
      const codeEl = document.getElementById("hm-code");
      const lines = [
        [
          { cls: "syn-pp", text: "#include " },
          { cls: "syn-st", text: "\"CLCEditor.h\"" }
        ],
        [],
        [
          { cls: "syn-cm", text: "// Undo restores single- or multi-line deletions cleanly" }
        ],
        [
          { cls: "syn-ty", text: "void " },
          { cls: "", text: "CLCEditor::deleteSelection() {" }
        ],
        [
          { cls: "", text: "    " },
          { cls: "syn-kw", text: "if " },
          { cls: "", text: "(!m_selection.isVisible()) " },
          { cls: "syn-kw", text: "return" },
          { cls: "", text: ";" }
        ],
        [
          { cls: "", text: "    " },
          { cls: "syn-ty", text: "int " },
          { cls: "", text: "removed = eraseRange(m_selection);" }
        ],
        [
          { cls: "", text: "    makeUndoPoint(CLUndoAction::lineRemove, removed);" }
        ],
        [
          { cls: "", text: "    m_selection.state = CLSelState::none;" }
        ],
        [
          { cls: "", text: "    m_status.modified = " },
          { cls: "syn-kw", text: "true" },
          { cls: "", text: ";" }
        ],
        [
          { cls: "", text: "}" }
        ]
      ];

      codeEl.textContent = "";
      lines.forEach((tokens, idx) => {
        const lineNum = document.createElement("span");
        lineNum.className = "syn-cm";
        lineNum.textContent = String(idx + 1).padStart(2, " ") + "  ";
        codeEl.appendChild(lineNum);
        tokens.forEach((t) => {
          const span = document.createElement("span");
          if (t.cls) span.className = t.cls;
          span.textContent = t.text;
          codeEl.appendChild(span);
        });
        codeEl.appendChild(document.createTextNode("\n"));
      });
    }

    function switchTermTab(tabId) {
      document.querySelectorAll("[data-term-tab]").forEach((btn) => {
        const active = btn.dataset.termTab === tabId;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      ["fm2", "viewer", "handman"].forEach((id) => {
        const panel = document.getElementById("term-view-" + id);
        if (panel) panel.hidden = id !== tabId;
      });
      if (tabId === "fm2") captionEl.textContent = "Click any entry to preview";
      if (tabId === "viewer") captionEl.textContent = "Toggle Text / ASCII with F4";
      if (tabId === "handman") captionEl.textContent = "Syntax highlighting + persistent cursor";
    }

    document.querySelectorAll("[data-term-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTermTab(btn.dataset.termTab));
    });
    document.querySelectorAll("[data-term-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchTermTab(btn.dataset.termJump));
    });
    document.getElementById("viewer-toggle-mode").addEventListener("click", () => {
      activeViewerMode = activeViewerMode === "text" ? "ascii" : "text";
      updateViewer();
    });

    renderPane(leftList, "left", 3);
    renderPane(rightList, "right", -1);
    updateViewer();
    renderHandmanSample();
  }

  // --- Tabs: Install ---
  function initInstallTabs() {
    document.querySelectorAll("[data-install-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.installTab;
        document.querySelectorAll("[data-install-tab]").forEach((b) => {
          const active = b.dataset.installTab === target;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        ["deb", "deps"].forEach((id) => {
          const panel = document.getElementById("install-panel-" + id);
          if (panel) panel.hidden = id !== target;
        });
      });
    });

    const dlBtn = document.getElementById("deb-download-btn");
    const dlStatus = document.getElementById("deb-download-status");
    if (dlBtn && dlStatus) {
      dlBtn.addEventListener("click", async (e) => {
        const href = dlBtn.getAttribute("href");
        if (!href) return;
        e.preventDefault();
        try {
          const res = await fetch(href, { method: "HEAD" });
          if (res.ok) {
            const a = document.createElement("a");
            a.href = href;
            a.download = dlBtn.getAttribute("download") || "fm2-handman_26.1230.0521_amd64.deb";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            dlStatus.textContent = "Download started.";
            dlStatus.className = "form-feedback is-ok";
          } else {
            dlStatus.textContent = "Package binary is not uploaded yet. Place fm2-handman_26.1230.0521_amd64.deb inside web/downloads/.";
            dlStatus.className = "form-feedback is-error";
          }
        } catch (_) {
          dlStatus.textContent = "Could not verify package availability. Serve this site over HTTP or upload the .deb file to web/downloads/.";
          dlStatus.className = "form-feedback is-error";
        }
      });
    }

    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await copyText(btn.dataset.copy);
          setTextWithCopyFeedback(btn, "Copied");
        } catch (_) {
          setTextWithCopyFeedback(btn, "Select manually");
        }
      });
    });
  }

  // --- Community: Bugs, Features, Guestbook ---
  function switchCommunityTab(tabId) {
    document.querySelectorAll("[data-community-tab]").forEach((b) => {
      const active = b.dataset.communityTab === tabId;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    ["bug", "feature", "guestbook"].forEach((id) => {
      const panel = document.getElementById("community-panel-" + id);
      if (panel) panel.hidden = id !== tabId;
    });
  }

  function showFeedback(el, msg, isError) {
    el.textContent = msg;
    el.className = "form-feedback " + (isError ? "is-error" : "is-ok");
  }

  function updateCounts() {
    document.getElementById("count-bug").textContent = String(state.bugs.length);
    document.getElementById("count-feature").textContent = String(state.features.length);
    document.getElementById("count-guestbook").textContent = String(state.guestbook.length);
  }

  function bugToMarkdown(bug) {
    return [
      "## Bug: " + bug.title,
      "- **Component:** " + bug.project,
      "- **Severity:** " + bug.severity,
      bug.env ? "- **Environment:** " + bug.env : null,
      bug.author ? "- **Reported by:** " + bug.author : null,
      "- **Date:** " + formatDate(bug.createdAt),
      "",
      "### Steps to reproduce",
      bug.steps
    ].filter((line) => line !== null).join("\n");
  }

  function featureToMarkdown(feat) {
    return [
      "## Feature Request: " + feat.title,
      "- **Component:** " + feat.project,
      "- **Votes:** " + (feat.votes || 0),
      feat.author ? "- **Requested by:** " + feat.author : null,
      "- **Date:** " + formatDate(feat.createdAt),
      "",
      "### Proposal",
      feat.details
    ].filter((line) => line !== null).join("\n");
  }

  function downloadText(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function renderBugs() {
    const list = document.getElementById("bug-list");
    list.textContent = "";
    if (state.bugs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-card";
      empty.textContent = "No bug reports saved yet. Use the form to create a structured report.";
      list.appendChild(empty);
      return;
    }

    state.bugs.forEach((bug) => {
      const card = document.createElement("article");
      card.className = "entry-card";

      const meta = document.createElement("div");
      meta.className = "entry-meta";
      meta.textContent = [bug.project, bug.severity, "Open", formatDate(bug.createdAt)].join(" · ");

      const title = document.createElement("h4");
      title.className = "entry-title";
      title.textContent = bug.title;

      const body = document.createElement("p");
      body.className = "entry-body";
      body.textContent = bug.steps + (bug.env ? "\n\nEnvironment: " + bug.env : "");

      const actions = document.createElement("div");
      actions.className = "entry-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "link-btn";
      copyBtn.textContent = "Copy Markdown";
      copyBtn.addEventListener("click", async () => {
        try {
          await copyText(bugToMarkdown(bug));
          copyBtn.textContent = "Copied!";
          window.setTimeout(() => { copyBtn.textContent = "Copy Markdown"; }, 1400);
        } catch (_) {}
      });

      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "link-btn";
      dlBtn.textContent = "Download .md";
      dlBtn.addEventListener("click", () => {
        downloadText("bug-" + bug.project + ".md", bugToMarkdown(bug), "text/markdown;charset=utf-8");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "link-btn link-btn-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        state.bugs = state.bugs.filter((b) => b.id !== bug.id);
        saveState();
        updateCounts();
        renderBugs();
      });

      actions.append(copyBtn, dlBtn, delBtn);
      card.append(meta, title, body, actions);
      list.appendChild(card);
    });
  }

  function renderFeatures() {
    const list = document.getElementById("feature-list");
    list.textContent = "";
    if (state.features.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-card";
      empty.textContent = "No feature requests saved yet. Propose an improvement for fm2, handman, or the .deb package.";
      list.appendChild(empty);
      return;
    }

    const sorted = [...state.features].sort((a, b) => (b.votes || 0) - (a.votes || 0));
    sorted.forEach((feat) => {
      const card = document.createElement("article");
      card.className = "entry-card";

      const meta = document.createElement("div");
      meta.className = "entry-meta";
      meta.textContent = [
        feat.project,
        (feat.votes || 0) + (feat.votes === 1 ? " vote" : " votes"),
        feat.author || "Anonymous",
        formatDate(feat.createdAt)
      ].join(" · ");

      const title = document.createElement("h4");
      title.className = "entry-title";
      title.textContent = feat.title;

      const body = document.createElement("p");
      body.className = "entry-body";
      body.textContent = feat.details;

      const actions = document.createElement("div");
      actions.className = "entry-actions";

      const voteBtn = document.createElement("button");
      voteBtn.type = "button";
      voteBtn.className = "link-btn";
      voteBtn.textContent = "+1 Upvote (" + (feat.votes || 0) + ")";
      voteBtn.addEventListener("click", () => {
        feat.votes = (feat.votes || 0) + 1;
        saveState();
        renderFeatures();
      });

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "link-btn";
      copyBtn.textContent = "Copy Markdown";
      copyBtn.addEventListener("click", async () => {
        try {
          await copyText(featureToMarkdown(feat));
          copyBtn.textContent = "Copied!";
          window.setTimeout(() => { copyBtn.textContent = "Copy Markdown"; }, 1400);
        } catch (_) {}
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "link-btn link-btn-danger";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        state.features = state.features.filter((f) => f.id !== feat.id);
        saveState();
        updateCounts();
        renderFeatures();
      });

      actions.append(voteBtn, copyBtn, delBtn);
      card.append(meta, title, body, actions);
      list.appendChild(card);
    });
  }

  function renderGuestbook() {
    const list = document.getElementById("guestbook-list");
    list.textContent = "";
    if (state.guestbook.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-card";
      empty.textContent = "The guestbook is empty. Be the first to leave a note!";
      list.appendChild(empty);
      return;
    }

    state.guestbook.forEach((msg) => {
      const card = document.createElement("article");
      card.className = "entry-card";

      const metaParts = [msg.name];
      if (msg.setup) metaParts.push(msg.setup);
      metaParts.push(formatDate(msg.createdAt));

      const meta = document.createElement("div");
      meta.className = "entry-meta";
      meta.textContent = metaParts.join(" · ");

      const body = document.createElement("p");
      body.className = "entry-body";
      body.textContent = msg.message;

      card.append(meta, body);

      if (msg.id !== "welcome-maintainer") {
        const actions = document.createElement("div");
        actions.className = "entry-actions";
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "link-btn link-btn-danger";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          state.guestbook = state.guestbook.filter((g) => g.id !== msg.id);
          saveState();
          updateCounts();
          renderGuestbook();
        });
        actions.appendChild(delBtn);
        card.appendChild(actions);
      }

      list.appendChild(card);
    });
  }

  function initCommunity() {
    document.querySelectorAll("[data-community-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchCommunityTab(btn.dataset.communityTab));
    });

    document.querySelectorAll("[data-open-community]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchCommunityTab(btn.dataset.openCommunity);
        document.getElementById("community").scrollIntoView({ behavior: "smooth" });
      });
    });

    document.getElementById("bug-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fb = document.getElementById("bug-feedback");
      const title = form.title.value.trim();
      const steps = form.steps.value.trim();
      if (!title || !steps) {
        showFeedback(fb, "Please enter both a summary and steps to reproduce.", true);
        return;
      }
      state.bugs.unshift({
        id: makeId(),
        project: form.project.value,
        severity: form.severity.value,
        title,
        steps,
        env: form.env.value.trim(),
        author: form.author.value.trim(),
        createdAt: new Date().toISOString()
      });
      saveState();
      updateCounts();
      renderBugs();
      form.reset();
      showFeedback(fb, "Bug report saved. Use Copy Markdown or Download .md to share it.", false);
    });

    document.getElementById("feature-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fb = document.getElementById("feature-feedback");
      const title = form.title.value.trim();
      const details = form.details.value.trim();
      if (!title || !details) {
        showFeedback(fb, "Please provide a feature title and description.", true);
        return;
      }
      state.features.unshift({
        id: makeId(),
        project: form.project.value,
        title,
        details,
        author: form.author.value.trim(),
        votes: 1,
        createdAt: new Date().toISOString()
      });
      saveState();
      updateCounts();
      renderFeatures();
      form.reset();
      showFeedback(fb, "Feature request saved.", false);
    });

    document.getElementById("guestbook-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const fb = document.getElementById("gb-feedback");
      const name = form.name.value.trim();
      const message = form.message.value.trim();
      if (!name || !message) {
        showFeedback(fb, "Please enter your name and a message.", true);
        return;
      }
      state.guestbook.unshift({
        id: makeId(),
        name,
        setup: form.setup.value.trim(),
        message,
        createdAt: new Date().toISOString()
      });
      saveState();
      updateCounts();
      renderGuestbook();
      form.reset();
      showFeedback(fb, "Thanks for signing the guestbook!", false);
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
      downloadText(
        "fm2-handman-community.json",
        JSON.stringify(state, null, 2),
        "application/json;charset=utf-8"
      );
    });

    updateCounts();
    renderBugs();
    renderFeatures();
    renderGuestbook();
  }

  // --- Changelog (loaded automatically from CHANGELOG.md) ---
  function appendInlineCode(parent, text) {
    const parts = String(text).split(/(`[^`]+`)/g);
    parts.forEach((part) => {
      if (part.length >= 2 && part.startsWith("`") && part.endsWith("`")) {
        const code = document.createElement("code");
        code.textContent = part.slice(1, -1);
        parent.appendChild(code);
      } else if (part) {
        parent.appendChild(document.createTextNode(part));
      }
    });
  }

  function parseChangelogMarkdown(md) {
    const releases = [];
    let current = null;
    let group = null;

    md.replace(/\r\n/g, "\n").split("\n").forEach((rawLine) => {
      const line = rawLine.trim();
      const relMatch = line.match(/^##\s+\[?([^\]\s]+)\]?(?:\s*[-–—]\s*(.+))?$/);
      if (relMatch) {
        current = { version: relMatch[1], date: (relMatch[2] || "").trim(), groups: [] };
        group = null;
        releases.push(current);
        return;
      }
      if (!current) return;

      const grpMatch = line.match(/^###\s+(.+)$/);
      if (grpMatch) {
        group = { title: grpMatch[1].trim(), items: [] };
        current.groups.push(group);
        return;
      }

      const itemMatch = line.match(/^[-*]\s+(.+)$/);
      if (itemMatch) {
        if (!group) {
          group = { title: "Changes", items: [] };
          current.groups.push(group);
        }
        group.items.push(itemMatch[1].trim());
      }
    });
    return releases;
  }

  async function initChangelog() {
    const container = document.getElementById("changelog-list");
    if (!container) return;

    try {
      const res = await fetch("CHANGELOG.md", { cache: "no-cache" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const md = await res.text();
      const releases = parseChangelogMarkdown(md);
      container.textContent = "";

      if (releases.length === 0) {
        const empty = document.createElement("p");
        empty.className = "changelog-status";
        empty.textContent = "No changelog entries yet.";
        container.appendChild(empty);
        return;
      }

      releases.forEach((rel, idx) => {
        const card = document.createElement("article");
        card.className = "changelog-card";

        const head = document.createElement("div");
        head.className = "changelog-head";

        const ver = document.createElement("h3");
        ver.className = "changelog-version";
        ver.textContent = rel.version;
        head.appendChild(ver);

        if (idx === 0) {
          const badge = document.createElement("span");
          badge.className = "changelog-latest";
          badge.textContent = "Latest";
          head.appendChild(badge);
        }

        if (rel.date) {
          const date = document.createElement("span");
          date.className = "changelog-date";
          date.textContent = rel.date;
          head.appendChild(date);
        }

        card.appendChild(head);

        rel.groups.forEach((grp) => {
          const grpWrap = document.createElement("div");
          grpWrap.className = "changelog-group";

          const grpTitle = document.createElement("h4");
          grpTitle.textContent = grp.title;
          grpWrap.appendChild(grpTitle);

          const ul = document.createElement("ul");
          grp.items.forEach((item) => {
            const li = document.createElement("li");
            appendInlineCode(li, item);
            ul.appendChild(li);
          });
          grpWrap.appendChild(ul);
          card.appendChild(grpWrap);
        });

        container.appendChild(card);
      });
    } catch (_) {
      container.textContent = "";
      const err = document.createElement("p");
      err.className = "changelog-status";
      err.textContent = "Unable to load CHANGELOG.md. Serve this site over HTTP or deploy CHANGELOG.md next to index.html.";
      container.appendChild(err);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTerminalPreview();
    initInstallTabs();
    initCommunity();
    initChangelog();
  });
})();
