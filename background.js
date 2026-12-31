'use strict';
const patterns=['https://www.youtube.com/*','https://youtube.com/*'];
const allowed=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['youtube.com','www.youtube.com'].includes(u.hostname)&&!u.port&&!u.username&&!u.password;}catch{return false;}};
const sessions=new Map();
// Cache only completed restores. A worker restart starts with an empty cache.
const idle=new Set();
// Keep failed cleanup attempts separate from active operations. Never attach over them.
const unreleased=new Set();
let disabledClean=false, preferenceGeneration=0;
const SCAN_DELAY=350, SETTLE_DELAY=1100, COMMAND_LIMIT=4000, SESSION_LIMIT=12000;
const results=new Set(['opened','existing','ineligible','attempted','ready','denied','failed','not-opened','cancelled','timeout','detached','close-failed','restored']);
const EXPRESSION=`(async()=>{if(location.protocol!=='https:'||!['youtube.com','www.youtube.com'].includes(location.hostname)||location.port||window!==top)return 'cancelled';const v=document.querySelector('#movie_player video.html5-main-video');if(document.pictureInPictureElement)return 'existing';if(!v||!v.isConnected||v.paused||v.ended||v.readyState<1||!v.videoWidth||v.disablePictureInPicture||!document.pictureInPictureEnabled||document.fullscreenElement)return 'ineligible';try{await v.requestPictureInPicture();return document.pictureInPictureElement===v?'opened':'not-opened';}catch(e){return e.name==='NotAllowedError'?'denied':'failed';}})()`;
async function enabled(){const p=await chrome.storage.local.get({secureMinimizeEnabled:false,autoEnabled:true});return p.secureMinimizeEnabled===true&&p.autoEnabled!==false;}
async function target(id){const t=await chrome.tabs.get(id);if(t.incognito||!allowed(t.url)||t.pendingUrl)return null;const w=await chrome.windows.get(t.windowId);return {url:t.url,windowId:t.windowId,minimized:t.active===true&&w.type==='normal'&&w.state==='minimized'};}
async function call(id,method,args=[],doc){const target=doc?{tabId:id,documentIds:[doc]}:{tabId:id,frameIds:[0]};const [r]=await chrome.scripting.executeScript({target,world:'ISOLATED',func:(m,a)=>window.__autoPiPSecure?.[m]?.(...a),args:[method,args]});return r;}
async function note(id,result){try{const s=sessions.get(id);if(s?.invalidated)return;await chrome.storage.session.set({['lab:'+id]:results.has(result)?result:'failed'});if(s?.invalidated)await chrome.storage.session.remove('lab:'+id);}catch{}}
async function check(s){const t=await target(s.id);if(s.cancelled||!t?.minimized||t.url!==s.url||t.windowId!==s.windowId||!await enabled())throw new Error('cancelled');return t;}
async function detach(s){
  if(s.detaching)return s.detaching;
  if(!s.attached)return true;
  s.attached=false;
  s.detaching=(async()=>{for(let i=0;i<2;i++){try{await chrome.debugger.detach({tabId:s.id});return true;}catch{}}return false;})();
  return s.detaching;
}
function cancel(s){if(!s)return;s.cancelled=true;s.wakeCancel();void detach(s);}
async function command(s,method,params={}){
  // Only the four fixed call sites below can invoke CDP; no page/runtime message input.
  if(!['Runtime.enable','Page.getFrameTree','Page.createIsolatedWorld','Runtime.evaluate'].includes(method))throw new Error('cancelled');
  await check(s);if(s.cancelled)throw new Error('cancelled');let timer;
  const budget=Math.min(COMMAND_LIMIT,s.deadline-Date.now());
  if(budget<=0)throw new Error('timeout');
  try{return await Promise.race([chrome.debugger.sendCommand({tabId:s.id},method,params),s.cancelSignal.then(()=>{throw new Error('cancelled');}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),budget);})]);}finally{clearTimeout(timer);}
}
async function handle(id){
  if(sessions.has(id)||unreleased.has(id))return;
  let wakeCancel;
  const cancelSignal=new Promise(resolve=>{wakeCancel=resolve;});
  const s={id,attached:false,cancelled:false,contexts:new Map(),cancelSignal,wakeCancel,deadline:Date.now()+SESSION_LIMIT};sessions.set(id,s);
  let prepared=false,doc,result='failed';
  try{
    const t=await target(id);if(!t)return;
    if(!t.minimized||!await enabled()){
      const restored=await call(id,'restore');
      if(restored?.result==='restored'&&!s.cancelled)idle.add(id);
      else if(restored?.result==='close-failed'){idle.delete(id);await note(id,'close-failed');}
      return;
    }
    idle.delete(id);
    s.url=t.url;s.windowId=t.windowId;
    const p=await call(id,'prepare');doc=p?.documentId;
    if(p?.result!=='ready'){if(p?.result!=='attempted')await note(id,p?.result);return;}
    prepared=true;if(typeof doc!=='string'||!doc)throw new Error('cancelled');
    await check(s);await chrome.debugger.attach({tabId:id},'1.3');s.attached=true;
    await command(s,'Runtime.enable');
    const frame=(await command(s,'Page.getFrameTree'))?.frameTree?.frame;
    if(!frame||frame.url!==s.url||!allowed(frame.url))throw new Error('cancelled');
    const world=await command(s,'Page.createIsolatedWorld',{frameId:frame.id,worldName:'YouTubeAutoPiP.Security.RC9'});
    const context=s.contexts.get(world?.executionContextId);
    if(!context||context.auxData?.frameId!==frame.id||context.auxData?.isDefault!==false||context.name!=='YouTubeAutoPiP.Security.RC9'||typeof context.uniqueId!=='string'||!context.uniqueId)throw new Error('cancelled');
    const current=(await command(s,'Page.getFrameTree'))?.frameTree?.frame;
    if(current?.id!==frame.id||current?.loaderId!==frame.loaderId||current?.url!==frame.url)throw new Error('cancelled');
    const verified=await call(id,'verify',[],doc);if(verified?.documentId!==doc||verified?.result!=='ready')throw new Error('cancelled');
    const r=await command(s,'Runtime.evaluate',{expression:EXPRESSION,uniqueContextId:context.uniqueId,userGesture:true,awaitPromise:true,returnByValue:true,allowUnsafeEvalBlockedByCSP:false});
    result=r?.exceptionDetails?'failed':r?.result?.value;
    if(!results.has(result))result='failed';
    await note(id,result);
  }catch(e){result=['cancelled','timeout'].includes(e?.message)?e.message:'failed';await note(id,result);}
  finally{
    const detached=await detach(s);
    if(!detached&&!s.tabRemoved){unreleased.add(id);await note(id,'failed');}
    if(prepared&&doc){try{await call(id,'finish',[result],doc);const t=await target(id);if(s.cancelled||!t?.minimized||!await enabled()){
      const restored=await call(id,'restore',[],doc);if(restored?.result==='restored'&&!s.cancelled)idle.add(id);else if(restored?.result==='close-failed')await note(id,'close-failed');
    }}catch{}}
    sessions.delete(id);
  }
}
chrome.debugger.onEvent.addListener((source,method,params)=>{const s=sessions.get(source.tabId);if(!s||!s.attached)return;if(method==='Runtime.executionContextCreated'){const c=params?.context;if(c?.name==='YouTubeAutoPiP.Security.RC9')s.contexts.set(c.id,c);}else if(method==='Runtime.executionContextDestroyed')s.contexts.delete(params?.executionContextId);else if(method==='Runtime.executionContextsCleared')s.contexts.clear();});
chrome.debugger.onDetach.addListener(source=>{unreleased.delete(source.tabId);const s=sessions.get(source.tabId);if(s&&s.attached){s.attached=false;s.cancelled=true;s.wakeCancel();void note(s.id,'detached');}});
// One snapshot per pass; no injections into tabs already confirmed idle.
// Privileged operations still re-read the actual tab, window and preference.
async function scanPass(){
  // Retrying detach never attaches or evaluates code, even after navigation or disabling.
  for(const id of [...unreleased]){try{await chrome.debugger.detach({tabId:id});unreleased.delete(id);}catch{}}
  const generation=preferenceGeneration;
  const on=await enabled();
  if(!on&&disabledClean&&!sessions.size)return;
  if(on)disabledClean=false;
  const [tabs,windows]=await Promise.all([chrome.tabs.query({url:patterns}),on?chrome.windows.getAll({windowTypes:['normal']}):Promise.resolve([])]);
  const valid=tabs.filter(t=>Number.isInteger(t.id)&&!t.incognito&&allowed(t.url));
  const ids=new Set(valid.map(t=>t.id));
  for(const id of idle)if(!ids.has(id))idle.delete(id);
  const minimized=new Set(windows.filter(w=>w.state==='minimized').map(w=>w.id));
  const work=valid.filter(t=>sessions.has(t.id)||(on&&t.active===true&&minimized.has(t.windowId))||!idle.has(t.id));
  await Promise.allSettled(work.map(t=>handle(t.id)));
  if(!on&&generation===preferenceGeneration&&!sessions.size&&valid.every(t=>idle.has(t.id)))disabledClean=true;
}
let running=null,rerun=false;
function scan(){
  if(running){rerun=true;return running;}
  running=(async()=>{try{do{rerun=false;try{await scanPass();}catch{}}while(rerun);}finally{running=null;}})();
  return running;
}
let timer,lateTimer;
function schedule(){
  // A continuous burst cannot indefinitely postpone the first pass.
  if(timer===undefined)timer=setTimeout(()=>{timer=undefined;void scan();},SCAN_DELAY);
  clearTimeout(lateTimer);lateTimer=setTimeout(()=>void scan(),SETTLE_DELAY);
}
chrome.windows.onFocusChanged.addListener(schedule);chrome.windows.onBoundsChanged.addListener(schedule);
chrome.tabs.onActivated.addListener(schedule);chrome.tabs.onAttached.addListener(id=>{idle.delete(id);disabledClean=false;schedule();});
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.status==='loading'||Object.hasOwn(change,'url')){idle.delete(id);const s=sessions.get(id);if(s)s.invalidated=true;cancel(s);void chrome.storage.session.remove('lab:'+id).catch(()=>{});}});
chrome.tabs.onRemoved.addListener(id=>{idle.delete(id);unreleased.delete(id);const s=sessions.get(id);if(s){s.invalidated=true;s.tabRemoved=true;}cancel(s);void chrome.storage.session.remove('lab:'+id).catch(()=>{});});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(Object.hasOwn(changes,'secureMinimizeEnabled')||Object.hasOwn(changes,'autoEnabled'))){preferenceGeneration++;disabledClean=false;if((Object.hasOwn(changes,'secureMinimizeEnabled')&&changes.secureMinimizeEnabled.newValue!==true)||changes.autoEnabled?.newValue===false)for(const s of sessions.values())cancel(s);schedule();}});
