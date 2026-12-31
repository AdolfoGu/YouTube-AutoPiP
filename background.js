// Experimental, explicitly opted-in CDP fallback. Never intentionally attaches to non-YouTube pages.
const patterns=['https://www.youtube.com/*','https://youtube.com/*'];
const allowed=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['www.youtube.com','youtube.com'].includes(u.hostname)&&!u.port;}catch{return false;}};
const active=new Set();
let timer,lateTimer;
async function preference(){const p=await chrome.storage.local.get({debugMinimizeEnabled:false,autoEnabled:true});return p.debugMinimizeEnabled===true&&p.autoEnabled!==false;}
async function target(tabId){
  const tab=await chrome.tabs.get(tabId);
  if(!allowed(tab.url))return null;
  const win=await chrome.windows.get(tab.windowId);
  return {tab, minimized:tab.active===true&&win.type==='normal'&&win.state==='minimized'};
}
async function call(tabId,method,args=[]){
  const [r]=await chrome.scripting.executeScript({target:{tabId},world:'MAIN',func:(method,args)=>window.__youtubeAutoPiP_RC3?.[method]?.(...args),args:[method,args]});
  return r?.result;
}
async function note(tabId,value){
  try{await chrome.storage.session.set({['lab:'+tabId]:String(value).slice(0,300)});}catch{}
}
async function handle(tabId){
  if(active.has(tabId))return;active.add(tabId);
  let attached=false,began=false;
  const debuggee={tabId};
  try{
    let t=await target(tabId);if(!t)return;
    if(!t.minimized||!await preference()){await call(tabId,'labClose');return;}
    const begin=await call(tabId,'labBegin');if(begin?.state!=='ready')return;
    began=true;
    t=await target(tabId);
    if(!t?.minimized||!await preference())return;
    await note(tabId,'Conectando depurador temporal');
    await chrome.debugger.attach(debuggee,'1.3');attached=true;
    t=await target(tabId);
    if(!t?.minimized||!await preference())return;
    // Fixed expression; validate the origin again inside the inspected document.
    if(!Number.isSafeInteger(begin.cycle))throw new Error('Ciclo inválido');
    const expression="(async()=>{if(location.protocol!=='https:'||!['youtube.com','www.youtube.com'].includes(location.hostname)||location.port)return {state:'wrong-origin'};return window.__youtubeAutoPiP_RC3?.labOpen("+begin.cycle+");})()";
    let timeout;
    try{
      const response=await Promise.race([
        chrome.debugger.sendCommand(debuggee,'Runtime.evaluate',{expression,userGesture:true,awaitPromise:true,returnByValue:true}),
        new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Tiempo de espera CDP agotado')),5000);})
      ]);
      if(response?.exceptionDetails)throw new Error(response.exceptionDetails.text||'Error CDP');
      const result=response?.result?.value;
      await note(tabId,result?.detail||result?.state||'Sin resultado');
    }finally{clearTimeout(timeout);}
  }catch(e){await note(tabId,e?.message||String(e));}
  finally{
    if(attached){try{await chrome.debugger.detach(debuggee);}catch{}}
    if(began){
      try{const t=await target(tabId);if(t&&(!t.minimized||!await preference()))await call(tabId,'labClose');}catch{}
    }
    active.delete(tabId);
  }
}
async function scan(){
  try{const tabs=await chrome.tabs.query({url:patterns});await Promise.allSettled(tabs.filter(t=>Number.isInteger(t.id)&&allowed(t.url)).map(t=>handle(t.id)));}catch(e){console.debug('[AutoPiP Lab]',e);}
}
function schedule(){
  clearTimeout(timer);clearTimeout(lateTimer);
  timer=setTimeout(()=>void scan(),350);
  lateTimer=setTimeout(()=>void scan(),1100);
}
chrome.windows.onFocusChanged.addListener(schedule);
chrome.windows.onBoundsChanged.addListener(schedule);
chrome.tabs.onActivated.addListener(schedule);
chrome.tabs.onAttached.addListener(schedule);
chrome.tabs.onRemoved.addListener(id=>{void chrome.storage.session.remove('lab:'+id).catch(()=>{});});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&(Object.hasOwn(changes,'debugMinimizeEnabled')||Object.hasOwn(changes,'autoEnabled')))schedule();});
