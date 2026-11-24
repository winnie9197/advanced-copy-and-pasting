const MENUS = [
  { id: 'copy-ai', title: 'Copy as Markdown', profile: 'ai' },
  { id: 'copy-code', title: 'Copy code', profile: 'code' },
  { id: 'copy-plain', title: 'Copy plain', profile: 'plain' },
];

const TOAST_LABELS = { ai: 'Copied as Markdown', code: 'Copied code', plain: 'Copied plain text' };

function ensureMenus() {
  chrome.contextMenus.removeAll(() => {
    for (const m of MENUS) {
      chrome.contextMenus.create({
        id: m.id,
        title: m.title,
        contexts: ['selection', 'page'],
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(ensureMenus);
chrome.runtime.onStartup.addListener(ensureMenus);

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const m = MENUS.find((x) => x.id === info.menuItemId);
  if (m && tab?.id != null) copyTab(tab.id, m.profile);
});

chrome.commands.onCommand.addListener((command, tab) => {
  const m = MENUS.find((x) => x.id === command);
  if (!m) return;
  if (tab?.id != null) {
    copyTab(tab.id, m.profile);
    return;
  }
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id != null) copyTab(tabs[0].id, m.profile);
  });
});

async function copyTab(tabId, profile) {
  const result = await extract(tabId, profile);
  if (!result) return;
  if (result.empty) {
    chrome.tabs.sendMessage(tabId, { action: 'toast', message: 'Nothing to copy' }).catch(() => {});
    return;
  }
  const res = await writeOffscreen(result.plain, result.html);
  if (res?.ok) {
    chrome.tabs.sendMessage(tabId, { action: 'toast', message: TOAST_LABELS[profile] || 'Copied' }).catch(() => {});
  }
}

async function extract(tabId, profile) {
  try {
    return await chrome.tabs.sendMessage(tabId, { action: 'extract', profile });
  } catch (_) {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['core.js', 'content.js'],
    });
    return await chrome.tabs.sendMessage(tabId, { action: 'extract', profile });
  }
}

async function writeOffscreen(plain, html) {
  await ensureOffscreen();
  const res = await chrome.runtime.sendMessage({
    target: 'offscreen',
    action: 'write',
    plain,
    html,
  });
  if (!res?.ok) console.warn('[Advanced Copying] clipboard write failed:', res?.error);
  return res;
}

async function ensureOffscreen() {
  const url = chrome.runtime.getURL('offscreen.html');
  const existing = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (existing.length) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['CLIPBOARD'],
    justification: 'Write converted Markdown to the clipboard',
  });
}
