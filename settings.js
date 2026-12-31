(() => {
  'use strict';
  const key = 'autoEnabled';
  let value, revision = 0;
  function publish() {
    if (typeof value === 'boolean') document.dispatchEvent(new CustomEvent('youtube-autopip:enabled', {detail: value}));
  }
  document.addEventListener('youtube-autopip:request-settings', publish);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !Object.hasOwn(changes, key)) return;
    revision++; value = changes[key].newValue !== false; publish();
  });
  const initial = revision;
  chrome.storage.local.get({[key]: true}).then(result => {
    if (initial !== revision) return;
    value = result[key] !== false; publish();
  }).catch(error => console.warn('[YouTube AutoPiP] Storage:', error));
})();
