**Input and Output Format Support (80/20 Scope)**

This set covers the large majority of real copy-paste flows (web articles, docs, code, AI chats, notes) while staying minimal and local. It prioritizes what people actually transfer most often and maps cleanly to Obsidian Markdown. Anything rarer is left out so the hot path stays fast and the tool stays invisible.

### Input Formats Supported

| Priority | Input Source | What Is Extracted | Notes for 80% Coverage |
|----------|--------------|-------------------|------------------------|
| Core | Selected text / DOM range | Text nodes, headings, lists, links, code blocks, basic inline formatting | Primary path. Single-pass walk. |
| Core | Full readable page / article | Main content only (title, headings, paragraphs, lists, links, code) | Lightweight content root; skip nav/footer/ads. |
| Core | Code blocks (`<pre>`, `<code>`) | Raw code + language class if present | Preserve indentation exactly. |
| Core | Simple tables | Rows and cells as structured data | Pipe-table conversion only when useful. |
| Core | Links and images (as references) | Anchor text + href; image alt + src | Images become Markdown image syntax or alt-text only. |
| Secondary | Plain text paste / clipboard text | Raw string | Fallback when no DOM selection. |
| Secondary | AI chat excerpts (ChatGPT, Claude, etc.) | Message blocks with basic role markers | Treated as structured text; no special parsers. |
| Deferred | Screenshots / images | — | OCR stays outside the main path (separate explicit action later if ever needed). |
| Deferred | PDFs, complex rich text, spreadsheets | — | Outside 80/20; users can copy text first. |

### Output Formats Supported

| Priority | Output Format | Obsidian Compatibility | Typical Use |
|----------|---------------|------------------------|-------------|
| Core | Clean Markdown (GFM) | Excellent | Default for notes, Obsidian, AI context. |
| Core | Obsidian-flavored Markdown | Native | Adds optional `[[wikilinks]]` style for internal links when source is same-origin or user prefers it; standard Markdown otherwise. |
| Core | Fenced code blocks | Native | Language hint when cheap to detect; otherwise plain fence. |
| Core | Plain text | N/A | Structure collapsed; good for terminals or strict plain destinations. |
| Core | Structured context bundle | Excellent | YAML-style frontmatter (title, url, date) + Markdown body. Drops straight into Obsidian. |
| Secondary | Minimal HTML | Partial | Only if destination needs it; not the default. |
| Deferred | Rich text / RTF, CSV, JSON | — | Not required for 80%. |

### Obsidian-Specific Handling (Inside the 20% Work)

- Headings, lists, links, code fences, and tables map directly.
- Optional frontmatter block: `title`, `source`, `clipped` (date).
- Links: default to standard Markdown `[text](url)`. User can toggle a simple “prefer wikilinks” preference that turns same-site or relative links into `[[page]]` form.
- Callouts and embeds are not auto-generated (too much inference); the user can add them after paste.
- No automatic tag or property generation beyond the basic frontmatter.

### What This Covers in Practice

- Article or docs page → Obsidian note (most common)
- Code snippet → fenced block ready for notes or another editor
- AI conversation excerpt → clean Markdown context
- List-heavy or link-heavy selection → structured Markdown
- Table → Markdown table
- Anything else → plain text fallback

This set delivers the majority of value with a single lightweight extraction pass and three output profiles. Expanding beyond it (full OCR, complex table spans, PDF, rich-text fidelity, automatic callouts) moves into the 80% of effort for the remaining 20% of cases and re-introduces the blocks the earlier constraints were meant to avoid.