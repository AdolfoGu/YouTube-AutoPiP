(() => {
  'use strict';
  if (!document.pictureInPictureEnabled || !navigator.mediaSession?.setActionHandler) {
    console.info('[YouTube AutoPiP] Picture-in-Picture o Media Session no disponible.');
    return;
  }

  let autoVideo = null;
  let opening = false;
  let returnEpoch = 0;
  let handlerSupported = true;

  function isPlaying(video) {
    return !!video && video.isConnected && !video.paused && !video.ended &&
      video.readyState >= 1 && video.videoWidth > 0;
  }

  function activeVideo() {
    // El reproductor principal tiene prioridad; Shorts puede cambiar de elemento.
    const main = document.querySelector('#movie_player video.html5-main-video');
    if (isPlaying(main)) return main;
    return Array.from(document.querySelectorAll('video'))
      .filter(isPlaying)
      .sort((a, b) => {
        const area = v => {
          const r = v.getBoundingClientRect();
          return Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) *
            Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
        };
        return area(b) - area(a);
      })[0] || null;
  }

  async function closeOwned() {
    const video = autoVideo;
    if (!video || document.pictureInPictureElement !== video) return;
    try {
      await document.exitPictureInPicture();
    } catch (error) {
      // Chromium puede haber cerrado el PiP simultáneamente.
      if (document.pictureInPictureElement === video) {
        console.debug('[YouTube AutoPiP] No se pudo cerrar PiP:', error.name);
      }
    }
  }

  async function onAutoPiP() {
    // Este callback recibe la autorización del navegador, no de un temporizador.
    if (opening || document.pictureInPictureElement || document.fullscreenElement) return;
    const video = activeVideo();
    if (!video || video.disablePictureInPicture) return;
    const epoch = returnEpoch;
    opening = true;
    try {
      await video.requestPictureInPicture();
      if (document.pictureInPictureElement !== video) return;
      autoVideo = video;
      // Si se regresó a la pestaña mientras se abría la ventana, ciérrala.
      if (returnEpoch !== epoch && document.visibilityState === 'visible') {
        await closeOwned();
      }
    } catch (error) {
      console.debug('[YouTube AutoPiP] Solicitud PiP rechazada:', error.name);
    } finally {
      opening = false;
    }
  }

  function arm() {
    if (!handlerSupported || !activeVideo()) return;
    try {
      navigator.mediaSession.setActionHandler('enterpictureinpicture', onAutoPiP);
    } catch (error) {
      handlerSupported = false;
      console.info('[YouTube AutoPiP] Auto PiP no está disponible en esta versión/configuración:', error.name);
    }
  }

  document.addEventListener('play', arm, true);
  document.addEventListener('playing', arm, true);
  document.addEventListener('loadedmetadata', arm, true);
  document.addEventListener('yt-navigate-finish', arm, true);
  document.addEventListener('leavepictureinpicture', event => {
    if (event.target === autoVideo) autoVideo = null;
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    returnEpoch++;
    void closeOwned();
    arm();
  });

  // YouTube puede cambiar sus controladores al navegar sin recargar la página.
  // Rearmamos únicamente cuando la pestaña está visible; no sondeamos el fondo.
  setInterval(() => {
    if (document.visibilityState === 'visible') arm();
  }, 3000);
  arm();
})();
