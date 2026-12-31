const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'autopip.js'), 'utf8');
function setup({ paused = false, disabled = false, unsupported = false } = {}) {
  const listeners = new Map();
  let handler, requests = 0, exits = 0, registrations = 0, tick;
  const doc = {
    pictureInPictureEnabled: true, pictureInPictureElement: null,
    fullscreenElement: null, visibilityState: 'visible',
    querySelector: () => video, querySelectorAll: () => [video],
    addEventListener: (name, fn) => listeners.set(name, fn),
    async exitPictureInPicture() { exits++; const target = this.pictureInPictureElement; this.pictureInPictureElement = null; listeners.get('leavepictureinpicture')?.({target}); }
  };
  const video = { paused, ended: false, isConnected: true, readyState: 4, videoWidth: 1920, currentTime: 128,
    disablePictureInPicture: disabled,
    async requestPictureInPicture() { requests++; doc.pictureInPictureElement = this; return {}; }
  };
  vm.runInNewContext(source, { document: doc, navigator: {mediaSession: {setActionHandler(name, fn) { registrations++; assert.equal(name, 'enterpictureinpicture'); if (unsupported) throw new Error('unsupported'); handler = fn; }}}, console: {debug(){},info(){}}, setInterval(fn) {tick = fn;} });
  return {doc, video, get requests(){return requests;}, get exits(){return exits;}, get registrations(){return registrations;}, get handler(){return handler;}, tick: () => tick(), fire: (name, event = {}) => listeners.get(name)?.(event), async auto(){return handler?.();}, async visible(){doc.visibilityState='visible'; listeners.get('visibilitychange')?.(); await Promise.resolve();}, hide(){doc.visibilityState='hidden'; listeners.get('visibilitychange')?.();}};
}
test('opens the same playing video, closes on return, repeats without altering time', async () => {
  const s = setup();
  for (let i=0;i<10;i++){ s.hide(); await s.auto(); assert.equal(s.doc.pictureInPictureElement,s.video); await s.visible(); assert.equal(s.doc.pictureInPictureElement,null); }
  assert.equal(s.video.currentTime,128); assert.equal(s.requests,10); assert.equal(s.exits,10);
});
test('paused video does not arm; play event arms; pause before switch prevents request', async () => {
  const s=setup({paused:true}); assert.equal(s.handler,undefined); s.video.paused=false; s.fire('play'); assert.ok(s.handler); s.video.paused=true; s.hide(); await s.auto(); assert.equal(s.requests,0);
});
test('does not close a manually opened PiP', async () => {
  const s=setup(); s.doc.pictureInPictureElement=s.video; s.hide(); await s.auto(); await s.visible(); assert.equal(s.requests,0); assert.equal(s.exits,0);
});
test('does not reopen twice during concurrent callbacks', async () => {
  const s=setup(); s.hide(); await Promise.all([s.auto(),s.auto()]); assert.equal(s.requests,1);
});
test('disabled video and fullscreen are respected', async () => {
  const s=setup({disabled:true}); s.hide(); await s.auto(); s.video.disablePictureInPicture=false; s.doc.fullscreenElement={}; await s.auto(); assert.equal(s.requests,0);
});
test('unsupported handler does not retry indefinitely', () => {
  const s=setup({unsupported:true}); s.tick(); s.fire('play'); assert.equal(s.registrations,1);
});
test('rearms after YouTube navigation, not while hidden on timer', () => {
  const s=setup(); const n=s.registrations; s.fire('yt-navigate-finish'); assert.equal(s.registrations,n+1); s.hide(); s.tick(); assert.equal(s.registrations,n+1);
});
test('return during pending open closes the newly opened window', async () => {
  const s=setup(); let finish;
  s.video.requestPictureInPicture=()=>new Promise(resolve=>{finish=()=>{s.doc.pictureInPictureElement=s.video; resolve({});};});
  s.hide(); const pending=s.auto(); await s.visible(); finish(); await pending; assert.equal(s.exits,1); assert.equal(s.doc.pictureInPictureElement,null);
});
test('manual pause in PiP remains paused on return', async () => {
  const s=setup(); s.hide(); await s.auto(); s.video.paused=true; await s.visible(); assert.equal(s.video.paused,true);
});
