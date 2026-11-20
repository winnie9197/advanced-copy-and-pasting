// Golden: exact Copy AI output on test.html, as pasted from live Chrome 2026-11-19 (v0.1.2).
// Intentional format changes → update golden-ai.expected.md in the same edit.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { AdvancedCopy, NOW, load, extractAll } = require('./helpers.js');

const EXPECTED = fs.readFileSync(path.join(__dirname, 'golden-ai.expected.md'), 'utf8').trim();

describe('golden — live Chrome paste', () => {
  it('Copy AI on test.html matches the verified paste exactly', () => {
    const { doc } = load();
    assert.equal(AdvancedCopy.render(extractAll(doc), 'ai', NOW), EXPECTED);
  });
});
