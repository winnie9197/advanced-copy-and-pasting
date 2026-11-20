const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const AdvancedCopy = require('../core.js');

const FIXTURE = fs.readFileSync(path.join(__dirname, '..', 'test.html'), 'utf8');
const NOW = new Date('2026-11-19T15:00:00.000Z');

function load(html = FIXTURE, url = 'http://127.0.0.1:8765/test.html') {
  const dom = new JSDOM(html, { url, pretendToBeVisual: true });
  global.Node = dom.window.Node;
  return { dom, win: dom.window, doc: dom.window.document };
}

function select(doc, win, selector) {
  const el = selector ? doc.querySelector(selector) : doc.querySelector('article');
  const range = doc.createRange();
  range.selectNodeContents(el);
  const sel = win.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  return range;
}

function extractAll(doc) {
  return AdvancedCopy.extractRoot(doc);
}

module.exports = { AdvancedCopy, FIXTURE, NOW, load, select, extractAll };

// Minimal chrome.* mock: records calls, lets tests fire listeners.
const plain = (o) => JSON.parse(JSON.stringify(o)); // strip vm-realm prototypes

function mockChrome(over = {}) {
  const ev = () => {
    const fns = [];
    return { addListener: (f) => fns.push(f), fire: (...a) => fns.map((f) => f(...a)), fns };
  };
  const calls = { tabMsgs: [], runtimeMsgs: [], menus: [], scripts: [], offscreenCreated: 0 };
  let offscreenOpen = false;
  const chrome = {
    calls,
    runtime: {
      onInstalled: ev(), onStartup: ev(), onMessage: ev(),
      getURL: (p) => `chrome-extension://id/${p}`,
      getContexts: async () => (offscreenOpen ? [{}] : []),
      sendMessage: async (m) => { calls.runtimeMsgs.push(plain(m)); return over.offscreenReply ?? { ok: true }; },
    },
    contextMenus: {
      removeAll: (cb) => cb(), create: (m) => calls.menus.push(plain(m)), onClicked: ev(),
    },
    commands: { onCommand: ev() },
    tabs: {
      sendMessage: async (id, m) => { calls.tabMsgs.push(plain({ id, m })); return over.tabReply(m); },
      query: (_q, cb) => cb([{ id: 7 }]),
    },
    scripting: { executeScript: async (o) => calls.scripts.push(plain(o)) },
    offscreen: { createDocument: async () => { calls.offscreenCreated++; offscreenOpen = true; } },
  };
  return chrome;
}

// Run an extension script file with given globals (no module system, like Chrome does).
function runScript(file, globals) {
  const vm = require('vm');
  const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  vm.runInNewContext(src, { console, ...globals });
}

const tick = () => new Promise((r) => setTimeout(r, 0));

module.exports.mockChrome = mockChrome;
module.exports.runScript = runScript;
module.exports.tick = tick;
