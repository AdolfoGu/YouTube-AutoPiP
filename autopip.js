(() => {
  'use strict';
  if (window.__youtubeAutoPiP_RC2) return;
  let owned = null, pending = null, epoch = 0, native = 'pending', last = 'Esperando video', lastError = '', manual = false;
  let hiddenAttempt = false;
  function playing(v) { return !!v && v.isConnected && !v.paused && !v.ended && v.readyState >= 1 && v.videoWidth > 0; }
  function findVideo() {
    const primary = document.querySelector('#movie_player video.html5-main-video');
    if (playing(primary)) return primary;
    return [...document.querySelectorAll('video')].filter(playing).sort((a,b) => area(b)-area(a))[0] || null;
  }
  function area(v) { const r=v.getBoundingClientRect(); return Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0)); }
  function arm() {
    if (!findVideo() || native === 'unsupported') return;
    try { navigator.mediaSession.setActionHandler('enterpictureinpicture', () => open('native')); native = 'registered'; }
    catch(e) { native = 'unsupported'; lastError = `${e.name}: ${e.message}`; }
  }
  async function closeOwned() {
    if (!owned || document.pictureInPictureElement !== owned) return;
    try { await document.exitPictureInPicture(); last='Regreso: PiP cerrado'; }
    catch(e) { if (document.pictureInPictureElement === owned) lastError=`${e.name}: ${e.message}`; }
  }
  async function open(source) {
    if (pending) {
      // If a native grant arrives while a compatibility request is pending, try it immediately.
      if (source !== 'native' || pending.source === 'native') return pending.promise;
    }
    if (document.pictureInPictureElement || document.fullscreenElement) return;
    if (source !== 'manual' && document.visibilityState !== 'hidden') return;
    const v=findVideo();
    if (!v) { last='Sin video reproduciéndose'; return; }
    if (!document.pictureInPictureEnabled || v.disablePictureInPicture) { last='PiP no disponible para este video'; return; }
    const started=epoch, token={source};
    pending=token;
    last=`Solicitud: ${source}`; lastError='';
    token.promise=(async()=>{
      try {
        await v.requestPictureInPicture();
        if (document.pictureInPictureElement !== v) return;
        owned=v; manual=source==='manual' && document.visibilityState==='visible';
        last=`PiP abierto: ${source}`; lastError='';
        if (source!=='manual' && (started!==epoch || document.visibilityState==='visible')) await closeOwned();
      } catch(e) {
        if (pending===token && document.pictureInPictureElement!==v) { last=`Solicitud rechazada: ${source}`; lastError=`${e.name}: ${e.message}`; }
      } finally { if(pending===token) pending=null; }
    })();
    return token.promise;
  }
  async function visibility() {
    if(document.visibilityState==='hidden') {
      if (hiddenAttempt) return;
      hiddenAttempt=true; manual=false;
      if (!document.pictureInPictureElement) await open('compatibilidad');
    } else {
      epoch++; hiddenAttempt=false;
      if(!manual) await closeOwned();
      arm();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  for (const name of ['play','playing','loadedmetadata','yt-navigate-finish']) document.addEventListener(name, arm,true);
  document.addEventListener('leavepictureinpicture', e=>{if(e.target===owned){owned=null; manual=false;}},true);
  setInterval(()=>{if(document.visibilityState==='visible') arm();},3000);
  window.__youtubeAutoPiP_RC2 = {
    status:()=>({playing:!!findVideo(), native, available:!!document.pictureInPictureEnabled, pip:!!document.pictureInPictureElement, last, lastError}),
    toggle:async()=>{if(document.pictureInPictureElement){try{await document.exitPictureInPicture();last='PiP cerrado manualmente';}catch(e){lastError=`${e.name}: ${e.message}`;}}else await open('manual');return window.__youtubeAutoPiP_RC2.status();}
  };
  arm();
})();
