chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.action !== 'extract') return;
  const data = AdvancedCopy.extractNow();
  sendResponse(AdvancedCopy.payload(data, msg.profile || 'ai'));
});
