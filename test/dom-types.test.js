const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const AdvancedCopy = require('../core.js');

const html = fs.readFileSync(path.join(__dirname, 'dom-types.html'), 'utf8');

describe('DOM types fixture — walk() vs data-expect', () => {
  it('every [data-case] matches data-expect in jsdom (Chrome still required LIVE)', () => {
    const dom = new JSDOM(html, { url: 'http://127.0.0.1:8765/test/dom-types.html' });
    global.Node = dom.window.Node;
    const cases = [...dom.window.document.querySelectorAll('[data-case]')];
    assert.ok(cases.length >= 20, 'fixture must sample many tags');
    const misses = [];
    for (const el of cases) {
      const nodes = [];
      AdvancedCopy.walk(el, nodes);
      const expect = JSON.parse(el.getAttribute('data-expect'));
      try {
        assert.deepEqual(nodes, expect);
      } catch (e) {
        misses.push(el.getAttribute('data-case') + ' ' + e.message);
      }
    }
    assert.equal(misses.join('\n'), '');
  });
});
