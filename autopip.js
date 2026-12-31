(() => {
  'use strict';
  if (window.__youtubeAutoPiP_RC3) return;
  let owned = null, pending = null, epoch = 0, native = 'pending', last = 'Esperando video', lastError = '', manual = false;
  let hiddenAttempt = false, enabled = false;
  let labCycle=0, labAttempted=false, labOwned=null, labResult='Sin intentos';
  function playing(v) { return !!v && v.isConnected && !v.paused && !v.ended && v.readyState >= 1 && v.videoWidth > 0; }
  function findVideo() {
    const primary = document.querySelector('#movie_player video.html5-main-video');
    if (playing(primary)) return primary;
    return [...document.querySelectorAll('video')].filter(playing).sort((a,b) => area(b)-area(a))[0] || null;
  }
  function area(v) { const r=v.getBoundingClientRect(); return Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0)); }
  function arm() {
    if (!enabled || !findVideo() || native === 'unsupported') return;
    try { navigator.mediaSession.setActionHandler('enterpictureinpicture', () => open('native')); native = 'registered'; }
    catch(e) { native = 'unsupported'; lastError = `${e.name}: ${e.message}`; }
  }
  async function setEnabled(value) {
    if (enabled === value) return;
    enabled = value; epoch++; hiddenAttempt = false;
    if (enabled) { arm(); last = 'Automatización activada'; return; }
    labCycle++; labAttempted=false;
    if (native === 'registered') {
      try { navigator.mediaSession.setActionHandler('enterpictureinpicture', null); native = 'pending'; } catch (_) {}
    }
    if (!manual) await closeOwned();
    last = 'Automatización desactivada';
  }
  async function closeOwned() {
    if (!owned || document.pictureInPictureElement !== owned) return;
    try { await document.exitPictureInPicture(); last='Regreso: PiP cerrado'; }
    catch(e) { if (document.pictureInPictureElement === owned) lastError=`${e.name}: ${e.message}`; }
  }
  async function open(source) {
    if (!enabled && source !== 'manual') return;
    if (pending) {
      // If a native grant arrives while a compatibility request is pending, try it immediately.
      if (source === 'lab-minimize' || pending.source === 'lab-minimize' || source !== 'native' || pending.source === 'native') return pending.promise;
    }
    if (document.pictureInPictureElement || document.fullscreenElement) return;
    if (source !== 'manual' && source !== 'lab-minimize' && document.visibilityState !== 'hidden') return;
    const v=findVideo();
    if (!v) { last='Sin video reproduciéndose'; return; }
    if (!document.pictureInPictureEnabled || v.disablePictureInPicture) { last='PiP no disponible para este video'; return; }
    const started=epoch, labStarted=labCycle, token={source};
    pending=token;
    last=`Solicitud: ${source}`; lastError='';
    token.promise=(async()=>{
      try {
        await v.requestPictureInPicture();
        if (document.pictureInPictureElement !== v) return;
        owned=v; manual=source==='manual' && document.visibilityState==='visible';
        if(source==='lab-minimize'){labOwned=v;labResult='PiP abierto mediante depuración';}
        last=`PiP abierto: ${source}`; lastError='';
        if (source!=='manual' && (!enabled || started!==epoch || (source==='lab-minimize' ? labStarted!==labCycle : document.visibilityState==='visible'))) await closeOwned();
      } catch(e) {
        if (pending===token && document.pictureInPictureElement!==v) { last=`Solicitud rechazada: ${source}`; lastError=`${e.name}: ${e.message}`; if(source==='lab-minimize')labResult=lastError; }
      } finally { if(pending===token) pending=null; }
    })();
    return token.promise;
  }
  async function visibility() {
    if (!enabled) return;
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
  // Optional lab path, called only by the extension's window observer.
  function labBegin(){
    if(!enabled||!findVideo()||document.fullscreenElement||!document.pictureInPictureEnabled)return {state:'ineligible'};
    if(labAttempted)return {state:'attempted'};
    if(pending)return {state:'busy'};
    labAttempted=true;labCycle++;
    if(document.pictureInPictureElement){
      if(owned===document.pictureInPictureElement&&!manual){labOwned=owned;labResult='PiP automático existente';}
      else labResult='PiP manual existente; no se modifica';
      return {state:'existing'};
    }
    labResult='Preparando solicitud';return {state:'ready',cycle:labCycle};
  }
  async function labOpen(cycle){
    if(!enabled||!labAttempted||cycle!==labCycle)return {state:'stale'};
    if(pending||document.pictureInPictureElement)return {state:'busy'};
    await open('lab-minimize');
    return {state:labOwned&&document.pictureInPictureElement===labOwned?'opened':'not-opened',detail:labResult};
  }
  async function labClose(){
    if(!labAttempted&&!labOwned)return {state:'idle'};
    labAttempted=false;labCycle++;
    if(labOwned&&document.pictureInPictureElement===labOwned&&owned===labOwned&&!manual)await closeOwned();
    if(document.pictureInPictureElement!==labOwned)labOwned=null;
    hiddenAttempt=false;arm();
    return {state:labOwned?'close-pending':'restored'};
  }
  document.addEventListener('youtube-autopip:enabled', e => {
    if (typeof e.detail === 'boolean') return setEnabled(e.detail);
  });
  document.addEventListener('visibilitychange', visibility);
  for (const name of ['play','playing','loadedmetadata','yt-navigate-finish']) document.addEventListener(name, arm,true);
  document.addEventListener('leavepictureinpicture', e=>{if(e.target===labOwned)labOwned=null;if(e.target===owned){owned=null; manual=false;}},true);
  setInterval(()=>{if(document.visibilityState==='visible') arm();},3000);
  window.__youtubeAutoPiP_RC3 = {
    labBegin, labOpen, labClose,
    status:()=>({enabled, labResult, labCycle, labAttempted, playing:!!findVideo(), native, available:!!document.pictureInPictureEnabled, pip:!!document.pictureInPictureElement, last, lastError}),
    toggle:async()=>{if(document.pictureInPictureElement){try{await document.exitPictureInPicture();last='PiP cerrado manualmente';}catch(e){lastError=`${e.name}: ${e.message}`;}}else await open('manual');return window.__youtubeAutoPiP_RC3.status();}
  };
  document.dispatchEvent(new Event('youtube-autopip:request-settings'));
})();
