chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.action === 'extract') {
    const data = AdvancedCopy.extractNow();
    sendResponse(AdvancedCopy.payload(data, msg.profile || 'ai'));
    return;
  }
  if (msg?.action === 'toast') showToast(msg.message);
});

function showToast(text) {
  const id = '__ac_toast__';
  document.getElementById(id)?.remove();
  const el = document.createElement('div');
  el.id = id;
  el.textContent = text;
  Object.assign(el.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    padding: '8px 14px',
    background: 'rgba(30,30,30,0.9)',
    color: '#fff',
    fontSize: '13px',
    fontFamily: 'system-ui,sans-serif',
    borderRadius: '6px',
    zIndex: '2147483647',
    pointerEvents: 'none',
    transition: 'opacity 0.3s',
    opacity: '1',
  });
  document.documentElement.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; }, 1500);
  setTimeout(() => { el.remove(); }, 1850);
}
