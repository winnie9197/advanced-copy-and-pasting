chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== 'offscreen' || msg.action !== 'write') return;
  try {
    write(msg.plain, msg.html);
    sendResponse({ ok: true });
  } catch (err) {
    sendResponse({ ok: false, error: String(err) });
  }
});

// Offscreen docs never have focus, so navigator.clipboard.* rejects
// ("Document is not focused"). execCommand('copy') is Chrome's supported path.
function write(plain, html) {
  const ta = document.createElement('textarea');
  ta.value = plain;
  document.body.appendChild(ta);
  ta.select();
  const onCopy = (e) => {
    e.preventDefault();
    e.clipboardData.setData('text/plain', plain);
    e.clipboardData.setData('text/html', html);
  };
  document.addEventListener('copy', onCopy);
  try {
    if (!document.execCommand('copy')) throw new Error('execCommand(copy) returned false');
  } finally {
    document.removeEventListener('copy', onCopy);
    ta.remove();
  }
}
