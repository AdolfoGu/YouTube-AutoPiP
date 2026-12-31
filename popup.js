const status=document.querySelector('#status'), toggle=document.querySelector('#toggle');
let tabId;
function render(s){if(!s){status.textContent='Recarga la pestaña de YouTube para activar la extensión.';toggle.disabled=true;return;}status.textContent=`Video activo: ${s.playing?'Sí':'No'}\nAPI PiP: ${s.available?'Disponible':'No disponible'}\nRegistro automático: ${s.native}\nCiclo CDP: ${s.labCycle} · ${s.labResult}\nPiP abierto: ${s.pip?'Sí':'No'}\nÚltima acción: ${s.last}${s.lastError?'\nError: '+s.lastError:''}`;toggle.disabled=!s.available||(!s.playing&&!s.pip);}
async function invoke(command){try{const [result]=await chrome.scripting.executeScript({target:{tabId},world:'MAIN',func:(command)=>{const api=window.__youtubeAutoPiP_RC3;return api?.[command]?.();},args:[command]});render(result?.result);}catch(e){status.textContent=`No se pudo consultar: ${e.message}`;toggle.disabled=true;}}
async function refresh(){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab?.url||!/^https:\/\/(www\.)?youtube\.com\//.test(tab.url)){status.textContent='Abre una pestaña de YouTube para consultar el estado.';toggle.disabled=true;return;}tabId=tab.id;await invoke('status');}
toggle.addEventListener('click',()=>{if(tabId!==undefined)void invoke('toggle');});document.querySelector('#refresh').addEventListener('click',refresh);void refresh();
const enabledInput=document.querySelector('#enabled'), mode=document.querySelector('#mode');
let savedEnabled=true, revision=0;
function renderMode(value){savedEnabled=value;enabledInput.checked=value;mode.textContent=value?'Activado':'Desactivado';}
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&Object.hasOwn(changes,'autoEnabled')){revision++;renderMode(changes.autoEnabled.newValue!==false);}});
const initialRevision=revision;
chrome.storage.local.get({autoEnabled:true}).then(value=>{if(revision===initialRevision)renderMode(value.autoEnabled!==false);enabledInput.disabled=false;}).catch(()=>{mode.textContent='No se pudo leer la configuración';});
enabledInput.addEventListener('change',async()=>{enabledInput.disabled=true;try{await chrome.storage.local.set({autoEnabled:enabledInput.checked});renderMode(enabledInput.checked);await refresh();}catch(e){renderMode(savedEnabled);mode.textContent='No se pudo guardar: '+e.message;}finally{enabledInput.disabled=false;}});

const labInput=document.querySelector('#lab'),labMode=document.querySelector('#labmode'),labStatus=document.querySelector('#labstatus');
function renderLab(v){labInput.checked=v;labMode.textContent=v?'Activado (experimental)':'Desactivado';}
async function labDiagnostic(){try{const [t]=await chrome.tabs.query({active:true,currentWindow:true});if(!t?.id)return;const key='lab:'+t.id;const r=await chrome.storage.session.get(key);labStatus.textContent='Último intento CDP: '+(r[key]||'Sin intentos');}catch{}}
chrome.storage.local.get({debugMinimizeEnabled:false}).then(r=>{renderLab(r.debugMinimizeEnabled===true);labInput.disabled=false;}).catch(()=>{labMode.textContent='Configuración no disponible';});
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&Object.hasOwn(changes,'debugMinimizeEnabled'))renderLab(changes.debugMinimizeEnabled.newValue===true);if(area==='session')void labDiagnostic();});
labInput.addEventListener('change',async()=>{const value=labInput.checked;labInput.disabled=true;try{await chrome.storage.local.set({debugMinimizeEnabled:value});renderLab(value);}catch(e){renderLab(!value);labMode.textContent=e.message;}finally{labInput.disabled=false;}});
document.querySelector('#refresh').addEventListener('click',labDiagnostic);void labDiagnostic();
