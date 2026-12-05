"use strict";
const STREAM='https://stream.zeno.fm/xc42490r5tzuv';
const audio=document.querySelector('#radio'), toggle=document.querySelector('#toggle'), statusEl=document.querySelector('#status'), action=document.querySelector('#action'), symbol=document.querySelector('#symbol'), recover=document.querySelector('#recover');
let wanted=false,retry=null,attempt=0,installPrompt=null,generation=0,phase='idle',lastProgress=0,lastPosition=0,started=0;
const TIMEOUT=12000;
function ui(message,state=phase){
 phase=state; action.textContent=wanted?'Detener radio':'Escuchar en vivo'; symbol.textContent=wanted?'■':'▶'; statusEl.textContent=message;
 recover.hidden=!wanted||phase==='playing';
 if('mediaSession' in navigator){try{navigator.mediaSession.playbackState=phase==='playing'?'playing':wanted?'paused':'none';}catch{}}
}
function cancelRetry(){clearTimeout(retry);retry=null;}
function healthy(){return !audio.paused&&!audio.ended&&!audio.error&&audio.readyState>=2&&Date.now()-lastProgress<TIMEOUT;}
function reconnect(delay){
 if(!wanted||retry!==null)return;
 if(navigator.onLine===false){ui('Sin Internet. La radio volverá cuando haya conexión.','waiting');return;}
 const wait=delay??Math.min(30000,2000*2**Math.min(attempt++,4));
 ui('Conexión interrumpida. Reconectando…','waiting');
 retry=setTimeout(()=>{retry=null;if(wanted){if(healthy()){ui('Estás escuchando Radio Emmanuel.','playing');}else start(true);}},wait);
}
async function start(reload=false){
 cancelRetry();wanted=true;const token=++generation;started=lastProgress=Date.now();lastPosition=0;
 ui('Conectando con Radio Emmanuel…','connecting');
 if(reload||!audio.getAttribute('src')){audio.pause();audio.removeAttribute('src');audio.load();audio.src=STREAM;audio.load();}
 try{await audio.play();}catch(e){
  if(token!==generation||!wanted)return;
  if(e.name==='NotAllowedError'){cancelRetry();ui('Toca Reconectar ahora para recuperar el audio.','blocked');}
  else reconnect();
 }
}
function stop(message='Radio detenida.'){
 wanted=false;++generation;cancelRetry();attempt=0;audio.pause();audio.removeAttribute('src');audio.load();ui(message,'idle');
}
function check(){
 if(!wanted||phase==='blocked'||navigator.onLine===false)return;
 const now=Date.now();
 if(!audio.paused&&audio.currentTime>lastPosition+0.05){lastPosition=audio.currentTime;lastProgress=now;if(phase!=='playing'&&audio.readyState>=2){cancelRetry();attempt=0;ui('Estás escuchando Radio Emmanuel.','playing');}return;}
 if(now-started>=TIMEOUT&&(audio.paused||audio.ended||audio.error||now-lastProgress>=TIMEOUT))reconnect();
}
toggle.addEventListener('click',()=>wanted?stop():start(true));
recover.addEventListener('click',()=>{attempt=0;start(true);});
audio.addEventListener('playing',()=>{if(!wanted){audio.pause();return;}cancelRetry();attempt=0;lastProgress=Date.now();lastPosition=audio.currentTime;ui('Estás escuchando Radio Emmanuel.','playing');});
audio.addEventListener('timeupdate',()=>{if(wanted&&!audio.paused&&audio.currentTime>lastPosition+0.05){lastPosition=audio.currentTime;lastProgress=Date.now();if(phase!=='playing'&&audio.readyState>=2){cancelRetry();attempt=0;ui('Estás escuchando Radio Emmanuel.','playing');}}});
audio.addEventListener('waiting',()=>{if(wanted&&phase!=='blocked')ui('Cargando audio…','waiting');});
audio.addEventListener('stalled',()=>{if(wanted&&phase!=='blocked')check();});
audio.addEventListener('pause',()=>{if(wanted&&phase==='playing'&&audio.paused){lastProgress=Date.now();ui('Audio interrumpido. Recuperando conexión…','waiting');}});
audio.addEventListener('error',()=>{if(wanted&&phase!=='blocked'&&audio.error)reconnect();});
audio.addEventListener('ended',()=>{if(wanted)reconnect();});
setInterval(check,3000);
window.addEventListener('online',()=>{if(wanted&&phase!=='blocked'&&!healthy())start(true);});
window.addEventListener('offline',()=>{if(wanted&&!healthy()){cancelRetry();ui('Sin Internet. Esperando conexión…','waiting');}});
function onReturn(){if(wanted&&phase!=='blocked')check();}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)onReturn();});
window.addEventListener('focus',onReturn);window.addEventListener('pageshow',onReturn);
if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:'Radio Emmanuel Tampa',artist:'Acercándonos más al Salvador',album:'Radio en vivo',artwork:[{src:new URL('icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]});for(const [name,fn] of [['play',()=>start(true)],['pause',()=>stop()],['stop',()=>stop()]]){try{navigator.mediaSession.setActionHandler(name,fn);}catch{}}}catch{}}
const hint=document.querySelector('#hint'), install=document.querySelector('#install');
function showHint(t){hint.hidden=false;hint.textContent=t;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{install.hidden=true;installPrompt=null;});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
install.addEventListener('click',async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;}catch{}installPrompt=null;}else if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)){showHint('En Safari: toca Compartir → Añadir a pantalla de inicio. Si aparece, activa Abrir como app web.');}else if(/Firefox/i.test(navigator.userAgent))showHint('En Firefox: abre el menú ⋮ y busca Instalar o Añadir a pantalla de inicio. Si no aparece, abre esta dirección en Chrome.');else showHint('Abre el menú de tu navegador y selecciona Instalar aplicación o Añadir a pantalla de inicio.');});
document.querySelector('#share').addEventListener('click',async()=>{const url=new URL('./',location.href).href;try{if(navigator.share){await navigator.share({title:'Radio Emmanuel Tampa',text:'Escucha Radio Emmanuel en vivo',url});}else if(navigator.clipboard){await navigator.clipboard.writeText(url);showHint('Enlace copiado.');}else showHint(url);}catch(e){if(e.name!=='AbortError')showHint(url);}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
