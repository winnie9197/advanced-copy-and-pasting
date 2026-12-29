# Advanced-copying

## Installation
Open `chrome://extensions` → turn on Developer mode.

**Load unpacked** → pick the folder (the one with `manifest.json`). 
Works on any Chromium browser.


## Usage
Three ways to copy: **Copy as Markdown** · **Copy code** · **Copy plain.**
Two ways to paste: **Ctrl-V** · **Shift-Ctrl-V** (both following convention, or equivalents across devices).

Shortcuts:
- `Alt+Shift+C` — Copy as Markdown
- `Alt+Shift+X` — Copy code
- `Alt+Shift+P` — Copy plain

## Test clipboard

  

| Step | Action | Expect |
| --- | --- | --- |
| 1 | Select the article (heading through table). Right-click → **Copy as Markdown** | Paste into a text editor: YAML frontmatter (`title`, `source`, `clipped`), `# Fixture heading`, list, fenced `js` block, pipe table, `![red dot](...)`. No “Skip this chrome” / footer. |
| 2 | Select only the code block. **Copy code** (menu or `Alt+Shift+X`) | Paste is raw source with indentation, no fences required. |
| 3 | Same selection. **Copy plain** (`Alt+Shift+P`) | Paragraphs / links as `text (url)`, no YAML. |
| 4 | Click in the page with **no selection**. **Copy as Markdown** | Whole article (not nav/footer). Same Markdown shape as step 1. |
| 5 | Paste into Obsidian or a Markdown note | Frontmatter + GFM render. |
| 6 | Paste into Claude / Cursor / Slack | `text/plain` is the Markdown/plain string. |


## I/O (0–1)


| In | Out (`ClipboardItem`) |
| --- | --- |
| Selection, else `article` / `main` / `[role=main]` | `text/plain` always |
| Headings, lists, links, `pre`/`code`, simple tables, image alt+src | `text/html` second |
| Skip nav/header/footer/script | Profiles: AI = GFM + frontmatter; code; plain |
  

Not in this build: OCR, PDF, RTF, clipboard-read fallback, wikilink toggle.


## License
Distributed under the MIT License. See [`LICENSE`](./LICENSE) for more information.