// Feature: content script message handler (content.js + core.js in page).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AdvancedCopy, load, select, runScript } = require('./helpers.js');

function boot(html) {
  const { win, doc } = load(html);
  const listeners = [];
  const chrome = { runtime: { onMessage: { addListener: (f) => listeners.push(f) } } };
  const Adv = { ...AdvancedCopy, extractNow: () => AdvancedCopy.extractNow(win) };
  runScript('content.js', { chrome, AdvancedCopy: Adv, document: doc, setTimeout: () => {} });
  const ask = (msg) => { let r; listeners[0](msg, {}, (x) => { r = x; }); return r; };
  return { win, doc, ask };
}

describe('content script', () => {
  it('extract with selection returns only the selection', () => {
    const { win, doc, ask } = boot();
    select(doc, win, 'ul');
    const r = ask({ action: 'extract', profile: 'plain' });
    assert.equal(r.empty, false);
    assert.equal(r.plain, 'First item\n\nSecond item');
  });

  it('extract without selection returns the article', () => {
    const { ask } = boot();
    const r = ask({ action: 'extract', profile: 'ai' });
    assert.match(r.plain, /# Fixture heading/);
    assert.match(r.html, /<article>/);
  });

  it('defaults profile to ai', () => {
    const { ask } = boot();
    assert.match(ask({ action: 'extract' }).plain, /^---\n/);
  });

  it('ignores unrelated messages', () => {
    const { ask } = boot();
    assert.equal(ask({ target: 'offscreen', action: 'write' }), undefined);
  });

  it('toast message creates element with correct text', () => {
    const { doc, ask } = boot();
    ask({ action: 'toast', message: 'Copied as Markdown' });
    const el = doc.getElementById('__ac_toast__');
    assert.ok(el, 'toast element created');
    assert.equal(el.textContent, 'Copied as Markdown');
  });

  it('second toast replaces first', () => {
    const { doc, ask } = boot();
    ask({ action: 'toast', message: 'First' });
    ask({ action: 'toast', message: 'Second' });
    const els = doc.querySelectorAll('#__ac_toast__');
    assert.equal(els.length, 1);
    assert.equal(els[0].textContent, 'Second');
  });
});
