'use strict';
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const defaultSource=fs.readFileSync(path.join(__dirname,'..','..','background.js'),'utf8');
function worker({source=defaultSource,count=1,on=true,shared,delayEvaluate=false,detachFails=0,closeFails=0}={}){
  const data=shared||{tabs:Array.from({length:count},(_,i)=>({id:i+1,windowId:1,active:i===0,url:'https://www.youtube.com/watch?v='+i})),windows:[{id:1,type:'normal',state:'normal'}],lab:new Map(),on};
  const stats={prefs:0,queries:0,windowSnapshots:0,tabReads:0,windowReads:0,scripts:0,restores:0,prepares:0,attaches:0,detaches:0,commands:0,evaluations:0,notes:0};
  const listeners={},timers=new Map(),notes=[];let tick=0,seq=0,attached=new Set(),evaluatePending,queryPending,blockQuery=false;
  const event=n=>({addListener:f=>listeners[n]=f});
  const tab=id=>data.tabs.find(t=>t.id===id);
  const getLab=id=>{if(!data.lab.has(id))data.lab.set(id,{attempted:false,owned:false});return data.lab.get(id);};
  const chrome={storage:{local:{get:async()=>{stats.prefs++;return {secureMinimizeEnabled:data.on,autoEnabled:true};}},session:{set:async v=>{stats.notes++;notes.push(v);},remove:async()=>{}},onChanged:event('storage')},
    tabs:{get:async id=>{stats.tabReads++;if(!tab(id))throw Error('gone');return {...tab(id)};},query:async()=>{stats.queries++;if(blockQuery){blockQuery=false;await new Promise(r=>queryPending=r);}return data.tabs.map(t=>({...t}));},onActivated:event('activated'),onAttached:event('attached'),onUpdated:event('updated'),onRemoved:event('removed')},
    windows:{get:async id=>{stats.windowReads++;return {...data.windows.find(w=>w.id===id)};},getAll:async()=>{stats.windowSnapshots++;return data.windows.map(w=>({...w}));},onFocusChanged:event('focus'),onBoundsChanged:event('bounds')},
    scripting:{executeScript:async o=>{stats.scripts++;const id=o.target.tabId,m=o.args[0],l=getLab(id);let result;
      if(m==='restore'){stats.restores++;if(closeFails>0){closeFails--;result='close-failed';}else{l.attempted=false;l.owned=false;result='restored';}}
      if(m==='prepare'){stats.prepares++;if(l.attempted)result='attempted';else{l.attempted=true;result='ready';}}
      if(m==='verify')result='ready';if(m==='finish')l.owned=o.args[1][0]==='opened';return [{documentId:'doc-'+id,result}];}},
    debugger:{onEvent:event('event'),onDetach:event('detach'),attach:async({tabId})=>{stats.attaches++;attached.add(tabId);},detach:async({tabId})=>{stats.detaches++;if(detachFails>0){detachFails--;throw Error('detach failed');}attached.delete(tabId);},sendCommand:async({tabId},m)=>{stats.commands++;
      if(m==='Page.getFrameTree')return {frameTree:{frame:{id:'frame-'+tabId,loaderId:'loader-'+tabId,url:tab(tabId).url}}};
      if(m==='Page.createIsolatedWorld'){listeners.event({tabId},'Runtime.executionContextCreated',{context:{id:3,uniqueId:'unique-'+tabId,name:'YouTubeAutoPiP.Security.RC9',auxData:{frameId:'frame-'+tabId,isDefault:false}}});return {executionContextId:3};}
      if(m==='Runtime.evaluate'){stats.evaluations++;if(delayEvaluate)await new Promise(r=>evaluatePending=r);return {result:{value:'opened'}};}return {};}}};
  const ctx=vm.createContext({chrome,URL,Date:{now:()=>tick},setTimeout:(f,ms)=>{const id=++seq;timers.set(id,{f,at:tick+ms,ms});return id;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(source,ctx);
  const flush=async()=>{await new Promise(setImmediate);};
  return {stats,data,notes,listeners,attached,timers,flush,run:()=>vm.runInContext('scan()',ctx),size:()=>vm.runInContext('sessions.size',ctx),idleSize:()=>vm.runInContext('typeof idle === "undefined" ? -1 : idle.size',ctx),minimize:(v=true)=>data.windows[0].state=v?'minimized':'normal',disable:()=>{data.on=false;listeners.storage({secureMinimizeEnabled:{newValue:false}},'local');},enable:()=>{data.on=true;listeners.storage({secureMinimizeEnabled:{newValue:true}},'local');},remove:id=>{data.tabs=data.tabs.filter(t=>t.id!==id);data.lab.delete(id);listeners.removed(id);},blockNextQuery:()=>{blockQuery=true;},releaseQuery:()=>queryPending?.(),releaseEvaluate:()=>evaluatePending?.(),advance:async ms=>{tick+=ms;for(const [id,t] of [...timers])if(t.at<=tick&&timers.delete(id))t.f();await flush();}};
}
module.exports={worker};
