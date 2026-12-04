'use strict';
const STREAM='https://stream.zeno.fm/xc42490r5tzuv';
const audio=document.querySelector('#radio'), toggle=document.querySelector('#toggle'), statusEl=document.querySelector('#status'), action=document.querySelector('#action'), symbol=document.querySelector('#symbol');
let wanted=false,retry=null,attempt=0,installPrompt=null,generation=0;
function ui(message){action.textContent=wanted?'Detener radio':'Escuchar en vivo';symbol.textContent=wanted?'■':'▶';statusEl.textContent=message; if('mediaSession' in navigator){try{navigator.mediaSession.playbackState=audio.paused?'paused':'playing';}catch{}}}
function cancelRetry(){clearTimeout(retry);retry=null;}
function reconnect(){if(!wanted||retry!==null)return;const wait=Math.min(30000,2000*2**Math.min(attempt++,4));ui('Conexión interrumpida. Reconectando…');retry=setTimeout(()=>{retry=null;if(wanted)start(true);},wait);}
async function start(reload=false){cancelRetry();wanted=true;const token=++generation;ui('Conectando con Radio Emmanuel…');if(reload||!audio.getAttribute('src')){audio.src=STREAM;audio.load();}try{await audio.play();}catch(e){if(token!==generation||!wanted)return;if(e.name==='NotAllowedError'){stop('Toca Escuchar en vivo para volver a conectar.');}else reconnect();}}
function stop(message='Radio detenida.'){wanted=false;++generation;cancelRetry();attempt=0;audio.pause();audio.removeAttribute('src');audio.load();ui(message);}
toggle.addEventListener('click',()=>wanted?stop():start());
audio.addEventListener('playing',()=>{if(!wanted){audio.pause();return;}cancelRetry();attempt=0;ui('Estás escuchando Radio Emmanuel.');});
audio.addEventListener('waiting',()=>{if(wanted)ui('Cargando audio…');});
audio.addEventListener('stalled',()=>{if(wanted&&audio.paused)reconnect();});
audio.addEventListener('error',()=>{if(wanted)reconnect();});
audio.addEventListener('ended',()=>{if(wanted)reconnect();});
window.addEventListener('online',()=>{if(wanted&&audio.paused)start(true);});
if('mediaSession' in navigator){try{navigator.mediaSession.metadata=new MediaMetadata({title:'Radio Emmanuel Tampa',artist:'Acercándonos más al Salvador',album:'Radio en vivo',artwork:[{src:new URL('icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]});for(const [name,fn] of [['play',()=>start()],['pause',()=>stop()],['stop',()=>stop()]]){try{navigator.mediaSession.setActionHandler(name,fn);}catch{}}}catch{}}
const hint=document.querySelector('#hint'), install=document.querySelector('#install');
function showHint(t){hint.hidden=false;hint.textContent=t;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{install.hidden=true;installPrompt=null;});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
install.addEventListener('click',async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;}catch{}installPrompt=null;}else if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)){showHint('En Safari: toca Compartir → Añadir a pantalla de inicio. Si aparece, activa Abrir como app web.');}else showHint('Abre el menú de Chrome o Edge y selecciona Instalar aplicación o Añadir a pantalla de inicio.');});
document.querySelector('#share').addEventListener('click',async()=>{const url=new URL('./',location.href).href;try{if(navigator.share){await navigator.share({title:'Radio Emmanuel Tampa',text:'Escucha Radio Emmanuel en vivo',url});}else if(navigator.clipboard){await navigator.clipboard.writeText(url);showHint('Enlace copiado.');}else showHint(url);}catch(e){if(e.name!=='AbortError')showHint(url);}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));
