(() => {
  'use strict';
  if (window.__autoPiPSecure) return;
  let attempted=false, candidate=null, owned=null;
  function prepare(){
    if(attempted)return 'attempted';
    if(document.pictureInPictureElement){attempted=true;return 'existing';}
    const v=document.querySelector('#movie_player video.html5-main-video');
    if(!v||!v.isConnected||v.paused||v.ended||v.readyState<1||!v.videoWidth||v.disablePictureInPicture||!document.pictureInPictureEnabled||document.fullscreenElement)return 'ineligible';
    attempted=true;candidate=v;return 'ready';
  }
  function verify(){return candidate&&candidate.isConnected&&document.querySelector('#movie_player video.html5-main-video')===candidate&&!document.pictureInPictureElement?'ready':'ineligible';}
  function finish(result){
    if(result==='opened'&&candidate&&document.pictureInPictureElement===candidate)owned=candidate;
    candidate=null;
  }
  async function restore(){
    attempted=false;candidate=null;
    if(owned&&document.pictureInPictureElement===owned){try{await document.exitPictureInPicture();}catch{return 'close-failed';}}
    owned=null;return 'restored';
  }
  document.addEventListener('leavepictureinpicture',e=>{if(e.isTrusted&&e.target===owned)owned=null;},true);
  Object.defineProperty(window,'__autoPiPSecure',{value:Object.freeze({prepare,verify,finish,restore})});
})();
