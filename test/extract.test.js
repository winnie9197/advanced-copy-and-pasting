const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AdvancedCopy, load, extractAll } = require('./helpers.js');

describe('extract — US1 sources', () => {
  it('skips nav and footer', () => {
    const { doc } = load();
    const data = extractAll(doc);
    const text = data.nodes.map((n) => n.v).join(' ');
    assert.equal(text.includes('Skip this chrome'), false);
    assert.equal(text.includes('Skip footer'), false);
  });

  it('captures heading, list, link, fenced code, table, image', () => {
    const { doc } = load();
    const data = extractAll(doc);
    const types = data.nodes.map((n) => n.t);
    assert.ok(types.includes('h'));
    assert.ok(types.includes('li'));
    assert.ok(types.includes('a'));
    assert.ok(types.includes('code'));
    assert.ok(types.includes('table'));
    assert.ok(types.includes('img'));

    const code = data.nodes.find((n) => n.t === 'code');
    assert.equal(code.lang, 'js');
    assert.equal(code.v, 'const n = 1;\nconsole.log(n);');

    const table = data.nodes.find((n) => n.t === 'table');
    assert.deepEqual(table.rows[0], ['Col A', 'Col B']);
    assert.deepEqual(table.rows[1], ['one', 'two']);

    const img = data.nodes.find((n) => n.t === 'img');
    assert.equal(img.alt, 'red dot');
    assert.ok(img.src.startsWith('data:image/gif'));
  });

  it('records title and url', () => {
    const { doc } = load();
    const data = extractAll(doc);
    assert.equal(data.title, 'Advanced Copying — fixture');
    assert.equal(data.url, 'http://127.0.0.1:8765/test.html');
  });

  it('extractRange uses only the selected subtree', () => {
    const { doc } = load();
    const pre = doc.querySelector('pre');
    const range = doc.createRange();
    range.selectNodeContents(pre);
    const data = AdvancedCopy.extractRange(range, doc);
    assert.equal(data.nodes.length, 1);
    assert.equal(data.nodes[0].t, 'code');
  });

  it("partial selection inside a code block keeps indentation (US2)", () => {
    const { doc } = load(
      "<title>t</title><article><pre><code class=\"language-py\">def f():\n    if x:\n        return 1\n</code></pre></article>"
    );
    const t = doc.querySelector("code").firstChild;
    const range = doc.createRange();
    range.setStart(t, 0);
    range.setEnd(t, 30);
    const data = AdvancedCopy.extractRange(range, doc);
    assert.equal(AdvancedCopy.render(data, "code"), "def f():\n    if x:\n        ret");
    assert.equal(data.nodes[0].lang, "py");
  });
});
