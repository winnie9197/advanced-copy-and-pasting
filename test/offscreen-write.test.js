// Feature: clipboard write (offscreen.js). Runs the real script in jsdom.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'offscreen.js'), 'utf8');

function boot({ execOk = true } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><body></body>', { runScripts: 'outside-only' });
  const w = dom.window;
  const listeners = [];
  const clip = {};
  w.chrome = { runtime: { onMessage: { addListener: (f) => listeners.push(f) } } };
  // Simulate the real offscreen trap: async Clipboard API rejects (no focus).
  Object.defineProperty(w.navigator, 'clipboard', {
    value: {
      write: () => Promise.reject(new Error('Document is not focused')),
      writeText: () => Promise.reject(new Error('Document is not focused')),
    },
  });
  // Simulate execCommand('copy'): fires a copy event with a clipboardData store.
  w.document.execCommand = (cmd) => {
    if (cmd !== 'copy' || !execOk) return false;
    const e = new w.Event('copy', { cancelable: true });
    e.clipboardData = { setData: (t, v) => { clip[t] = v; } };
    w.document.dispatchEvent(e);
    return true;
  };
  w.eval(SRC);
  const send = (msg) => new Promise((res) => {
    const r = listeners[0](msg, {}, res);
    if (r !== true && !res.called) setTimeout(() => res(undefined), 10);
  });
  return { w, clip, send };
}

describe('offscreen clipboard write', () => {
  it('writes text/plain AND text/html even when navigator.clipboard is blocked', async () => {
    const { clip, send } = boot();
    const res = await send({ target: 'offscreen', action: 'write', plain: '# md', html: '<h1>md</h1>' });
    assert.deepEqual({ ...res }, { ok: true });
    assert.equal(clip['text/plain'], '# md');
    assert.equal(clip['text/html'], '<h1>md</h1>');
  });

  it('reports failure instead of silently succeeding', async () => {
    const { send } = boot({ execOk: false });
    const res = await send({ target: 'offscreen', action: 'write', plain: 'x', html: 'x' });
    assert.equal(res.ok, false);
  });

  it('cleans up the temp textarea', async () => {
    const { w, send } = boot();
    await send({ target: 'offscreen', action: 'write', plain: 'x', html: 'x' });
    assert.equal(w.document.querySelectorAll('textarea').length, 0);
  });

  it('ignores messages not addressed to offscreen', async () => {
    const { clip, send } = boot();
    const res = await send({ action: 'extract' });
    assert.equal(res, undefined);
    assert.deepEqual(clip, {});
  });
});
