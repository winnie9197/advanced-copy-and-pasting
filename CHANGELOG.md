---
type: note
---

# Changelog — Advanced Copying

> Append-only progress. Newest first.

## 2026-12-01 — v0.1.4: listing + sideload zip + release

- LICENSE.txt personal use (LILO Labs, not org-wide). Repo README matches the running extension. Buyer zip uses `README.sideload.md` (no lab paths, no `test.html`).
- `npm run pack` minifies, bundles core+content, zip name from `manifest.version`. `npm test` packs to a temp dir (does not clobber `dist/`).
- `npm run release` is the only Gumroad path: CHANGELOG/manifest/README version lock, tests, pack, inner-zip checks, `dist/SHIP.txt`.

## 2026-11-21 — v0.1.3: toast + rename

- Toast on successful copy: "Copied as Markdown" / "Copied code" / "Copied plain text". Fades at 1.5s, removed at 1.85s. Second toast replaces first. No toast on empty payload or clipboard write failure.
- Renamed "Copy AI (Markdown)" → "Copy as Markdown" in context menu and manifest command description. Command ID unchanged (preserves any existing keyboard shortcut assignments).
- 5 new tests (not 6 as first logged). 33 total.
- Follow-up fixes: manifest version bumped to 0.1.3 (was still 0.1.2). Empty copy now shows "Nothing to copy" toast. "Copied" toast only fires when the write reports `ok: true`. README: "Copy AI" renamed in all steps; Files table corrected. 34 tests pass.

## 2026-11-19 — Fix: right-click copy left old clipboard

- Root cause: `offscreen.js` used `navigator.clipboard.*` — offscreen docs never have focus, so both calls rejected silently. Now `execCommand('copy')` + copy-event `setData` (plain + html).
- `background.js` logs write failures (service worker console).
- Fix: partial selection inside `<pre>` lost indentation (US2). Now raw `range.toString()`.
- Tests: behavioral per-feature suites (`npm run test:<extract|profiles|empty|content|background|clipboard>`). 27 pass. Old clipboard test only regex-matched source.
- Live Chrome verified: Copy AI on `test.html` pasted correctly. Logged as golden test `test/golden-ai.expected.md`.

## 2026-11-19 — User stories restored in README

- They were dropped when README was replaced with run/test steps. Not a product change. Put back US1–US5 as the 80/20 contract.

## 2026-11-19 — Clipboard v0.1

- Built MV3: `manifest.json`, `content.js`, `background.js`, `test.html`.
- I/O from `input-output-types.md`: selection or article root; GFM+frontmatter / code / plain; tables + image refs; `text/plain` + `text/html`.
- Write in content script; `execCommand('copy')` if `ClipboardItem` is blocked (lost gesture).

## 2026-11-19 — Docs in this repo only

- Added `README.md` (startup: spec-now vs Load-unpacked-after-scaffold).
- Added this file + `STATUS.md`.
- No vault/Output write-back. All progress stays in this folder.

## 2026-11-19 — 0–1 spec locked (design)

- **Protocols (80/20):** Chromium MV3; in = DOM Selection/`Range.cloneContents()`; out = `text/plain` + `text/html` on one `ClipboardItem` in the content script.
- **Cut:** native mobile apps, clipboard sync, PDF, OCR, RTF, `text/markdown` MIME, download, background-script clipboard (MV3 trap).
- **Stories:** US1 AI paste, US2 code paste, US3 clean plain, US5 invisible success. US4 clipboard-read fallback = second slice.
- **Hot path:** one walk on the cloned fragment, one stringify (`parts.join`), one write. No ancestor `TreeWalker`, no HTML round-trip, no regex gauntlet, no lang-detect/table/OCR on the copy path.
- **Craft vs `grok-strategy-01`:** keep four layers + three profiles; replace ancestor walker (duplicates + extra nodes) and background clipboard hop.
- **IR:** typed nodes `h | p | code | a | li | meta`. Lists yes. Tables flatten. Images = alt only if present.
- **Done-when:** select → shortcut → paste into Claude/Cursor/Slack in one beat.
