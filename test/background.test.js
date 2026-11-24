// Feature: right-click menu + shortcuts → extract → offscreen write (background.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { mockChrome, runScript, tick } = require('./helpers.js');

const PAYLOAD = { empty: false, plain: '# hi', html: '<h1>hi</h1>' };

function boot(over = {}) {
  const chrome = mockChrome({ tabReply: () => PAYLOAD, ...over });
  runScript('background.js', { chrome });
  return chrome;
}

describe('background — context menu + commands', () => {
  it('registers 3 menus on install, for selection and page', () => {
    const c = boot();
    c.runtime.onInstalled.fns[0]();
    assert.deepEqual(c.calls.menus.map((m) => m.id), ['copy-ai', 'copy-code', 'copy-plain']);
    for (const m of c.calls.menus) assert.deepEqual(m.contexts, ['selection', 'page']);
  });

  for (const [id, profile] of [['copy-ai', 'ai'], ['copy-code', 'code'], ['copy-plain', 'plain']]) {
    it(`right-click ${id} → extract(${profile}) → offscreen write`, async () => {
      const c = boot();
      c.contextMenus.onClicked.fire({ menuItemId: id }, { id: 3 });
      await tick(); await tick();
      assert.deepEqual(c.calls.tabMsgs[0], { id: 3, m: { action: 'extract', profile } });
      assert.equal(c.calls.offscreenCreated, 1);
      assert.deepEqual(c.calls.runtimeMsgs[0], {
        target: 'offscreen', action: 'write', plain: PAYLOAD.plain, html: PAYLOAD.html,
      });
    });
  }

  it('keyboard command without tab falls back to active tab', async () => {
    const c = boot();
    c.commands.onCommand.fire('copy-code', undefined);
    await tick(); await tick();
    assert.equal(c.calls.tabMsgs[0].id, 7);
    assert.equal(c.calls.runtimeMsgs.length, 1);
  });

  it('empty payload never touches the clipboard', async () => {
    const c = boot({ tabReply: () => ({ empty: true }) });
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    await tick(); await tick();
    assert.equal(c.calls.runtimeMsgs.length, 0);
  });

  it('injects content script if tab has none, then retries', async () => {
    let n = 0;
    const c = boot({ tabReply: () => { if (n++ === 0) throw new Error('no receiver'); return PAYLOAD; } });
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    for (let i = 0; i < 5; i++) await tick();
    assert.deepEqual(c.calls.scripts[0].files, ['core.js', 'content.js']);
    assert.equal(c.calls.runtimeMsgs.length, 1);
  });

  it('sends toast to tab after successful write', async () => {
    for (const [id, label] of [['copy-ai', 'Copied as Markdown'], ['copy-code', 'Copied code'], ['copy-plain', 'Copied plain text']]) {
      const c = boot();
      c.contextMenus.onClicked.fire({ menuItemId: id }, { id: 3 });
      await tick(); await tick();
      const toasts = c.calls.tabMsgs.filter((m) => m.m.action === 'toast');
      assert.equal(toasts.length, 1, `${id} should produce one toast`);
      assert.equal(toasts[0].id, 3);
      assert.equal(toasts[0].m.message, label);
    }
  });

  it('no toast when clipboard write fails', async () => {
    const c = boot({ offscreenReply: { ok: false, error: 'blocked' } });
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    await tick(); await tick();
    const toasts = c.calls.tabMsgs.filter((m) => m.m.action === 'toast');
    assert.equal(toasts.length, 0);
  });

  it('empty payload shows "Nothing to copy" toast', async () => {
    const c = boot({ tabReply: (m) => (m.action === 'extract' ? { empty: true } : undefined) });
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    await tick(); await tick();
    const toasts = c.calls.tabMsgs.filter((m) => m.m.action === 'toast');
    assert.deepEqual(toasts.map((t) => t.m.message), ['Nothing to copy']);
    assert.equal(c.calls.runtimeMsgs.length, 0);
  });

  it('no toast when offscreen reply lacks ok', async () => {
    const c = boot({ offscreenReply: {} });
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    await tick(); await tick();
    assert.equal(c.calls.tabMsgs.filter((m) => m.m.action === 'toast').length, 0);
  });

  it('reuses an existing offscreen doc', async () => {
    const c = boot();
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    for (let i = 0; i < 4; i++) await tick();
    c.contextMenus.onClicked.fire({ menuItemId: 'copy-ai' }, { id: 3 });
    for (let i = 0; i < 4; i++) await tick();
    assert.equal(c.calls.offscreenCreated, 1);
    assert.equal(c.calls.runtimeMsgs.length, 2);
  });
});
