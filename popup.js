'use strict';
const $=id=>document.getElementById(id);
const status=$('status'),toggle=$('toggle'),title=$('player-title'),description=$('player-description'),indicator=$('pip-indicator'),pipLabel=$('pip-label'),toggleLabel=$('toggle-label');
const enabledInput=$('enabled'),mode=$('mode'),labInput=$('lab'),labMode=$('labmode'),labStatus=$('labstatus'),theme=$('theme');
let tabId,requestId=0,busy=false,auto=true,lab=false,lastState=null;
const labels={opened:'PiP abierto',existing:'PiP ya existente',ineligible:'Sin video elegible',attempted:'Ciclo ya intentado',ready:'Preparando',denied:'Brave rechazó la apertura',failed:'Error de depuración','not-opened':'PiP no abierto',cancelled:'Operación cancelada',timeout:'Tiempo de espera agotado',detached:'Depurador desconectado','close-failed':'No se pudo cerrar PiP',restored:'Restaurado'};
function youtube(tab){try{const u=new URL(tab?.url);return Number.isInteger(tab.id)&&!tab.incognito&&u.protocol==='https:'&&['youtube.com','www.youtube.com'].includes(u.hostname)&&!u.port&&!u.username&&!u.password;}catch{return false;}}
function pill(text,state='idle'){pipLabel.textContent=text;indicator.dataset.state=state;}
function empty(heading,message){lastState=null;title.textContent=heading;description.textContent=message;status.textContent=message;pill('No disponible');toggleLabel.textContent='Abrir PiP';toggle.disabled=true;}
function render(s){if(!s||typeof s!=='object'){empty('Recarga YouTube','Actualiza la pestaña para activar la extensión.');return;}lastState=s;const pip=s.pip===true,playing=s.playing===true,available=s.available===true;
  if(pip){title.textContent='PiP abierto';description.textContent='El reproductor flotante está activo.';pill('Activo','active');}
  else if(playing&&available){title.textContent='Video listo';description.textContent=auto?'La apertura automática está habilitada.':'Modo automático desactivado. Puedes abrir PiP manualmente.';pill('Disponible','active');}
  else if(!available){title.textContent='PiP no disponible';description.textContent='Brave no ofrece PiP para este video.';pill('No disponible','warning');}
  else{title.textContent='Sin video activo';description.textContent='Reproduce un video de YouTube para comenzar.';pill('En espera');}
  toggleLabel.textContent=pip?'Cerrar PiP':'Abrir PiP';toggle.disabled=busy||!available||(!playing&&!pip);
  status.textContent=`Video activo: ${playing?'Sí':'No'}\nAPI PiP: ${available?'Disponible':'No disponible'}\nRegistro automático: ${String(s.native??'—').slice(0,80)}\nPiP abierto: ${pip?'Sí':'No'}\nÚltima acción: ${String(s.last??'—').slice(0,300)}${s.lastError?'\nError: '+String(s.lastError).slice(0,300):''}`;
}
async function invoke(command){const id=++requestId;try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(id!==requestId)return;if(!youtube(tab)){tabId=undefined;labStatus.textContent='';empty('Abre YouTube','Selecciona una pestaña de YouTube para usar el reproductor.');return;}if(command==='toggle'&&tab.id!==tabId){tabId=undefined;empty('Pestaña modificada','Actualiza el diagnóstico antes de usar PiP.');return;}tabId=tab.id;
    const [result]=await chrome.scripting.executeScript({target:{tabId:tab.id,frameIds:[0]},world:'MAIN',func:(command)=>{const api=window.__youtubeAutoPiP_RC3;return command==='toggle'?api?.toggle?.():api?.status?.();},args:[command]});if(id===requestId)render(result?.result);
  }catch{if(id===requestId){tabId=undefined;empty('No se pudo consultar','Recarga YouTube y vuelve a intentarlo.');}}}
async function labDiagnostic(){const id=tabId;if(id===undefined){labStatus.textContent='';return;}try{const key='lab:'+id,r=await chrome.storage.session.get(key);if(id===tabId)labStatus.textContent='Último intento al minimizar: '+(Object.hasOwn(labels,r[key])?labels[r[key]]:'Sin intentos');}catch{if(id===tabId)labStatus.textContent='Diagnóstico de minimización no disponible';}}
async function refresh(){if(busy)return;await invoke('status');await labDiagnostic();}
toggle.addEventListener('click',async()=>{if(busy||tabId===undefined)return;busy=true;toggle.disabled=true;try{await invoke('toggle');}finally{busy=false;if(lastState)render(lastState);}await labDiagnostic();});
$('refresh').addEventListener('click',refresh);
function renderPrefs(){enabledInput.checked=auto;mode.textContent=auto?'Activado · cambio de pestaña':'Desactivado · incluye minimización';labInput.checked=lab;labInput.disabled=enabledInput.disabled||!auto;labMode.textContent=!auto?'Modo automático desactivado':lab?'Activado · experimental':'Desactivado';if(lastState)render(lastState);}
function renderTheme(v){const value=['auto','light','dark'].includes(v)?v:'auto';theme.value=value;document.documentElement.dataset.theme=value;}
let prefRevision=0,themeRevision=0;
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'){if(Object.hasOwn(changes,'autoEnabled')||Object.hasOwn(changes,'secureMinimizeEnabled')){prefRevision++;if(Object.hasOwn(changes,'autoEnabled'))auto=changes.autoEnabled.newValue!==false;if(Object.hasOwn(changes,'secureMinimizeEnabled'))lab=changes.secureMinimizeEnabled.newValue===true;renderPrefs();}if(Object.hasOwn(changes,'popupTheme')){themeRevision++;renderTheme(changes.popupTheme.newValue);}}if(area==='session')void labDiagnostic();});
const initialPref=prefRevision,initialTheme=themeRevision;
chrome.storage.local.get({autoEnabled:true,secureMinimizeEnabled:false,popupTheme:'auto'}).then(r=>{if(initialPref===prefRevision){auto=r.autoEnabled!==false;lab=r.secureMinimizeEnabled===true;}if(initialTheme===themeRevision)renderTheme(r.popupTheme);enabledInput.disabled=false;theme.disabled=false;renderPrefs();}).catch(()=>{mode.textContent='Configuración no disponible';labMode.textContent='Configuración no disponible';});
async function setPreference(input,key,value){enabledInput.disabled=true;labInput.disabled=true;try{await chrome.storage.local.set({[key]:value});if(key==='autoEnabled')auto=value;else lab=value;}catch{input===enabledInput?mode.textContent='No se pudo guardar':labMode.textContent='No se pudo guardar';input.checked=key==='autoEnabled'?auto:lab;return;}finally{enabledInput.disabled=false;labInput.disabled=!auto;}renderPrefs();await refresh();}
enabledInput.addEventListener('change',()=>setPreference(enabledInput,'autoEnabled',enabledInput.checked));labInput.addEventListener('change',()=>{if(auto)return setPreference(labInput,'secureMinimizeEnabled',labInput.checked);renderPrefs();});
theme.addEventListener('change',async()=>{const previous=document.documentElement.dataset.theme||'auto',value=theme.value;renderTheme(value);try{await chrome.storage.local.set({popupTheme:theme.value});}catch{renderTheme(previous);}});
void refresh();
