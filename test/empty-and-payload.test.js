const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AdvancedCopy, NOW, load } = require('./helpers.js');

describe('empty payload — do not clobber clipboard', () => {
  it('empty body yields empty: true and no plain', () => {
    const { doc } = load('<!DOCTYPE html><title>x</title><body></body>', 'http://127.0.0.1/blank');
    const p = AdvancedCopy.payload(AdvancedCopy.extractRoot(doc), 'ai', NOW);
    assert.deepEqual(p, { empty: true });
  });

  it('nav-only page is empty (chrome skipped)', () => {
    const { doc } = load(
      '<!DOCTYPE html><title>x</title><body><nav>only chrome</nav></body>',
      'http://127.0.0.1/nav'
    );
    const p = AdvancedCopy.payload(AdvancedCopy.extractRoot(doc), 'ai', NOW);
    assert.equal(p.empty, true);
  });
});
