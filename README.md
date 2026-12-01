---
type: logic
---

# Advanced Copying

> Load unpacked, copy a selection, paste Markdown. Local only. No accounts.

## Why it's different

- **No LLM. No network. No keys.** Formatting isn't *guessed* by an AI — it's **read** straight from the page's own DOM tree. The browser already parsed the HTML into `<h2>`, `<pre>`, `<table>`, `<a href>`; the extension inherits that structure instead of re-inferring it from text.
- **Deterministic, not probabilistic.** DOM tag → typed node → Markdown is a pure round-trip. Same page, same output, every time. No hallucinated headings, no rewritten code, no token limits.
- **Private by construction.** Nothing you copy leaves the machine — there's no server to send it to.
- **Faster and higher-fidelity than an AI parser** for this job: code comes from the real `<pre>` bytes (indentation intact), not a model's reconstruction.
- **Honest limit:** it's only as good as the page's semantic HTML. Sites that fake headings with styled `<div>`s or render code as `<span>` soup come out flatter — there's no AI to infer intent the markup never states. That's the deliberate trade for speed, privacy, and determinism.

## Status

**v0.1.4 — sideload zip.** Chromium MV3. Load unpacked (below). Local only. No accounts.

## Product (0–1)

- **Job:** select text → one shortcut → clean paste into LLM/editor/Slack.
- **Surface:** Chromium only (Chrome, Edge, Brave, Arc) on Windows / macOS / Linux.
- **Out:** `text/plain` always + `text/html` second. Write in the **offscreen** document (`execCommand('copy')`).
- **In:** DOM `Selection` / `Range.cloneContents()`. Clipboard-read fallback is story 4, second slice.
- **Profiles:** `Copy as Markdown` · `Copy code` · `Copy plain`.
- **Not 0–1:** Safari/Firefox/iOS apps, sync, OCR, PDF, download, history, accounts, tables-as-spreadsheets, background clipboard writes.

## User stories in scope

Job: *I found text. I need it in the next tool, clean, now.* These are the 80/20 contract — not rewritten; they still gate what ships.

| ID | Story | Done when |
| --- | --- | --- |
| US1 | Select a docs/blog/GitHub slice → `Copy as Markdown` → paste into an LLM | Title, URL, headings, lists, links, fences; no nav/chrome |
| US2 | Select a snippet → `Copy code` → paste into editor/LLM | Indentation survives; lang hint only if free |
| US3 | Select messy web text → `Copy plain` | Readable paragraphs, chrome gone |
| US4 | No selection → same shortcut reads clipboard HTML/plain | Second slice, not required to start |
| US5 | Paste into Claude / Cursor / Slack | `text/plain` just works; no toast required |

v0.1 aims at US1–US3 + US5. US4 stays second slice (clipboard-read). No-selection on a page currently copies the article root (I/O “full readable page”), which is not US4.

## Run

1. Chrome or Edge → `chrome://extensions` (or `edge://extensions`).
2. Developer mode on.
3. **Load unpacked** → this folder (development), or the unzipped **v0.1.4 pack** from `npm run pack` (`manifest.json` at the folder root; JS is minified).
4. Confirm **Advanced Copying** is enabled.
5. Serve the fixture (content scripts do not run on `file://` unless you flip “Allow access to file URLs”):

```bash
cd /Users/winniehcy/Initiatives/LILO/Agent-exposed/34_Advanced_Copying
python3 -m http.server 8765
```

6. Open [http://127.0.0.1:8765/test.html](http://127.0.0.1:8765/test.html).

## Test clipboard

| Step | Action | Expect |
| --- | --- | --- |
| 1 | Select the article (heading through table). Right-click → **Copy as Markdown** | Paste into a text editor: YAML frontmatter (`title`, `source`, `clipped`), `# Fixture heading`, list, fenced `js` block, pipe table, `![red dot](...)`. No “Skip this chrome” / footer. |
| 2 | Select only the code block. **Copy code** (menu or `Alt+Shift+X`) | Paste is raw source with indentation, no fences required. |
| 3 | Same selection. **Copy plain** (`Alt+Shift+P`) | Paragraphs / links as `text (url)`, no YAML. |
| 4 | Click in the page with **no selection**. **Copy as Markdown** | Whole article (not nav/footer). Same Markdown shape as step 1. |
| 5 | Paste into Obsidian or a Markdown note | Frontmatter + GFM render. |
| 6 | Paste into Claude / Cursor / Slack | `text/plain` is the Markdown/plain string. |

Shortcuts (macOS: Option instead of Alt if the OS steals the key — set them under **Extensions → Keyboard shortcuts**):

- `Alt+Shift+C` — Copy as Markdown
- `Alt+Shift+X` — Copy code
- `Alt+Shift+P` — Copy plain

After code edits: Extensions page → refresh icon on this card, then reload `test.html`.

**Fail:** empty paste → the content script is not on that page (reload the tab after Load unpacked). Clipboard unchanged on a blank page with no article text.

## I/O (0–1)

| In | Out (`ClipboardItem`) |
| --- | --- |
| Selection, else `article` / `main` / `[role=main]` | `text/plain` always |
| Headings, lists, links, `pre`/`code`, simple tables, image alt+src | `text/html` second |
| Skip nav/header/footer/script | Profiles: Markdown = GFM + frontmatter; code; plain |

Not in this build: OCR, PDF, RTF, clipboard-read fallback, wikilink toggle.

## License & privacy

Copyright © 2026 LILO Labs. All rights reserved.

Personal use on desktop/laptop Chromium (Chrome, Edge, Brave, Arc) you control. Not licensed for organization-wide or team rollout — contact LILO Labs for that. No redistribution as a product.

No warranty. Provided as-is. No obligation to update or support.

Privacy: no data collected or transmitted. All processing is local.

## Files

| Path | Role |
| --- | --- |
| `manifest.json` | MV3 |
| `content.js` | Answers extract requests; shows toast |
| `background.js` | Menus, shortcuts, toast trigger |
| `core.js` | Extract + convert (all profiles) |
| `offscreen.js` / `offscreen.html` | Clipboard write (`execCommand`) |
| `test.html` | Fixture (dev; not required to run the extension) |
| `README.sideload.md` | Buyer README (copied into the zip as `README.md`) |
| `CHANGELOG.md` | Built versions |
| `LICENSE.txt` | Personal-use license |
