const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AdvancedCopy, NOW, load, extractAll } = require('./helpers.js');

describe('profiles — US1 US2 US3 US5', () => {
  it('US1 Copy AI: frontmatter + GFM, no chrome', () => {
    const { doc } = load();
    const md = AdvancedCopy.render(extractAll(doc), 'ai', NOW);
    assert.match(md, /^---\n/);
    assert.match(md, /title: "?Advanced Copying — fixture"?\n/);
    assert.match(md, /source: http:\/\/127\.0\.0\.1:8765\/test\.html/);
    assert.match(md, /clipped: 2026-11-19/);
    assert.match(md, /# Fixture heading/);
    assert.match(md, /- First item/);
    assert.match(md, /\[link\]\(https:\/\/example\.com\/note\)/);
    assert.match(md, /```js\nconst n = 1;\nconsole\.log\(n\);\n```/);
    assert.match(md, /\| Col A \| Col B \|/);
    assert.match(md, /!\[red dot\]\(/);
    assert.equal(md.includes('Skip this chrome'), false);
  });

  it('US2 Copy code: indentation + language-free raw when code nodes exist', () => {
    const { doc } = load();
    const out = AdvancedCopy.render(extractAll(doc), 'code', NOW);
    assert.equal(out, 'const n = 1;\nconsole.log(n);');
    assert.equal(out.includes('```'), false);
  });

  it('US3 Copy plain: readable, links expanded, no YAML', () => {
    const { doc } = load();
    const out = AdvancedCopy.render(extractAll(doc), 'plain', NOW);
    assert.equal(out.includes('---'), false);
    assert.match(out, /link \(https:\/\/example\.com\/note\)/);
    assert.match(out, /First item/);
    assert.match(out, /Col A\tCol B/);
  });

  it('US5 html sibling exists next to plain in payload', () => {
    const { doc } = load();
    const p = AdvancedCopy.payload(extractAll(doc), 'ai', NOW);
    assert.equal(p.empty, false);
    assert.ok(p.plain.startsWith('---'));
    assert.match(p.html, /<article>/);
    assert.match(p.html, /<h1>/);
  });
});
