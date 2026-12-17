'use strict';
const STREAM = 'https://stream.zeno.fm/xc42490r5tzuv';
const audio = document.querySelector('#radio');
const toggle = document.querySelector('#toggle');
const statusEl = document.querySelector('#status');
const action = document.querySelector('#action');
const symbol = document.querySelector('#symbol');
const recover = document.querySelector('#recover');
const stopButton = document.querySelector('#stop');
const media = navigator.mediaSession;
const audioSession = navigator.audioSession;
const TIMEOUT = 12000;
let wanted = false, phase = 'idle', generation = 0, retry = null, attempts = 0;
let started = 0, lastProgress = 0, lastPosition = 0, lastRestart = 0;
let awaySince = null, interrupted = false, installPrompt = null;

function isInterrupted() {
  return interrupted || audioSession?.state === 'interrupted';
}
function render(message, state) {
  phase = state;
  action.textContent = wanted ? 'Pausar radio' : 'Escuchar en vivo';
  symbol.textContent = wanted ? 'Ⅱ' : '▶';
  statusEl.textContent = message;
  recover.hidden = !wanted;
  if (stopButton) stopButton.hidden = !wanted && state !== 'paused';
  if (media) {
    try {
      media.playbackState = state === 'idle' ? 'none' : state === 'playing' ? 'playing' : 'paused';
    } catch {}
  }
}
function cancelRetry() {
  clearTimeout(retry);
  retry = null;
}
function noteInterruption() {
  if (!wanted) return;
  cancelRetry();
  ++generation;
  interrupted = true;
  render('Audio interrumpido. Esperando a que termine la llamada…', 'interrupted');
}
function reconnect(force = false, delay) {
  if (!wanted || phase === 'blocked' || isInterrupted()) return;
  if (navigator.onLine === false) {
    cancelRetry();
    render('Sin Internet. Esperando conexión…', 'waiting');
    return;
  }
  if (retry !== null) {
    if (!force || delay === undefined) return;
    cancelRetry();
  }
  const wait = delay ?? Math.min(30000, 1500 * 2 ** Math.min(attempts++, 5));
  render('Recuperando la transmisión…', 'waiting');
  retry = setTimeout(() => {
    retry = null;
    if (!wanted || isInterrupted() || phase === 'blocked') return;
    if (!force && !audio.paused && !audio.error && audio.readyState >= 2 &&
        Date.now() - lastProgress < TIMEOUT && phase === 'playing') return;
    start(true);
  }, wait);
}
async function start(reset = true) {
  cancelRetry();
  wanted = true;
  if (audioSession?.state === 'interrupted') {
    noteInterruption();
    return;
  }
  interrupted = false;
  if (navigator.onLine === false) {
    render('Sin Internet. Esperando conexión…', 'waiting');
    return;
  }
  const token = ++generation;
  started = lastProgress = lastRestart = Date.now();
  lastPosition = 0;
  render('Conectando con Radio Emmanuel…', 'connecting');
  // Reset the media pipeline, even if the previous stream appeared to be playing.
  // Keep the same audio element so browsers can preserve its playback permission.
  if (reset || !audio.getAttribute('src')) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio.src = STREAM;
    audio.load();
  }
  audio.muted = false;
  try { await audio.play(); }
  catch (error) {
    if (token !== generation || !wanted || isInterrupted()) return;
    if (error.name === 'NotAllowedError') {
      cancelRetry();
      render('Pulsa Reconectar audio para volver a escuchar.', 'blocked');
    } else {
      reconnect(true);
    }
  }
}
function pause() {
  // A deliberate headset/button pause must not trigger automatic reconnection.
  wanted = false;
  interrupted = false;
  ++generation;
  cancelRetry();
  attempts = 0;
  audio.pause();
  render('Radio en pausa.', 'paused');
}
function stop() {
  wanted = false;
  interrupted = false;
  ++generation;
  cancelRetry();
  attempts = 0;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  render('Radio detenida.', 'idle');
}
function playRequested() {
  if (wanted && phase === 'playing' && !audio.paused && !isInterrupted()) return;
  attempts = 0;
  start(true);
}
function markProgress() {
  if (!wanted || isInterrupted() || phase === 'blocked' || audio.paused ||
      audio.readyState < 2 || audio.currentTime <= lastPosition + 0.05) return;
  lastPosition = audio.currentTime;
  lastProgress = Date.now();
  if (phase === 'connecting' || phase === 'waiting') {
    // Do not cancel a forced restart after an interruption or foreground return.
    if (retry === null) {
      attempts = 0;
      render('Estás escuchando Radio Emmanuel.', 'playing');
    }
  }
}
function watchdog() {
  if (!wanted || phase === 'blocked' || isInterrupted() || navigator.onLine === false) return;
  markProgress();
  const now = Date.now();
  if (now - started >= TIMEOUT &&
      (audio.paused || audio.ended || audio.error || now - lastProgress >= TIMEOUT)) reconnect(true);
}
toggle.addEventListener('click', () => wanted ? pause() : playRequested());
recover.addEventListener('click', () => { attempts = 0; start(true); });
stopButton?.addEventListener('click', stop);
audio.addEventListener('playing', () => {
  if (!wanted) { audio.pause(); return; }
  if (isInterrupted()) return;
  lastPosition = audio.currentTime;
  lastProgress = Date.now();
  if (retry === null) {
    attempts = 0;
    render('Estás escuchando Radio Emmanuel.', 'playing');
  }
});
audio.addEventListener('timeupdate', markProgress);
audio.addEventListener('waiting', () => {
  if (wanted && phase !== 'blocked' && !isInterrupted() && retry === null) render('Cargando audio…', 'waiting');
});
audio.addEventListener('pause', () => {
  if (!wanted || !audio.paused || phase === 'connecting' || phase === 'blocked') return;
  if (isInterrupted()) { noteInterruption(); return; }
  // A browser-initiated pause is distinct from our explicit pause/stop buttons.
  render('Audio interrumpido. Recuperando conexión…', 'waiting');
  reconnect(true, 2500);
});
audio.addEventListener('stalled', watchdog);
audio.addEventListener('error', () => { if (audio.error) reconnect(true); });
audio.addEventListener('ended', () => reconnect(true));
setInterval(watchdog, 3000);
if (audioSession) {
  try {
    audioSession.type = 'playback';
    let previousAudioState = audioSession.state;
    audioSession.addEventListener('statechange', () => {
      const previous = previousAudioState;
      previousAudioState = audioSession.state;
      if (audioSession.state === 'interrupted') {
        noteInterruption();
      } else if (interrupted) {
        interrupted = false;
        // Reopen the live stream after the platform releases audio focus.
        if (wanted) reconnect(true, 650);
      } else if (previous === 'active' && audioSession.state === 'inactive' && wanted && phase === 'playing') {
        reconnect(true, 2500);
      }
    });
  } catch {}
}
function onAway() {
  if (wanted && awaySince === null) awaySince = Date.now();
}
function onReturn() {
  if (document.hidden) return;
  const away = awaySince;
  awaySince = null;
  if (!wanted || phase === 'blocked' || isInterrupted()) return;
  // On browsers without interruption events the media clock can advance
  // silently. Reopen after a real background/focus transition, not on lock.
  if (away !== null && Date.now() - away >= 1500 && Date.now() - lastRestart > 2000) {
    reconnect(true, 400);
  } else {
    watchdog();
  }
}
document.addEventListener('visibilitychange', () => document.hidden ? onAway() : onReturn());
window.addEventListener('blur', onAway);
window.addEventListener('focus', onReturn);
window.addEventListener('pageshow', onReturn);
window.addEventListener('online', () => { if (wanted && phase !== 'blocked') reconnect(true, 200); });
window.addEventListener('offline', () => { if (wanted && !isInterrupted()) { cancelRetry(); render('Sin Internet. Esperando conexión…', 'waiting'); } });

if (media) {
  try {
    media.metadata = new MediaMetadata({
      title: 'Radio Emmanuel Tampa',
      artist: 'Acercándonos más al Salvador',
      album: 'Radio en vivo',
      artwork: [{src: new URL('icon-512.png', location.href).href, sizes: '512x512', type: 'image/png'}]
    });
  } catch {}
  const mediaActions = {
    play: playRequested,
    pause: () => {
      if (audioSession?.state === 'interrupted') { noteInterruption(); return; }
      pause();
    },
    stop
  };
  for (const [name, handler] of Object.entries(mediaActions)) {
    try { media.setActionHandler(name, handler); } catch {}
  }
}
const hint=document.querySelector('#hint'), install=document.querySelector('#install');
function showHint(t){hint.hidden=false;hint.textContent=t;}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{install.hidden=true;installPrompt=null;});
if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
install.addEventListener('click',async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;}catch{}installPrompt=null;}else if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)){showHint('En Safari: toca Compartir → Añadir a pantalla de inicio. Si aparece, activa Abrir como app web.');}else if(/Firefox/i.test(navigator.userAgent))showHint('En Firefox: abre el menú ⋮ y busca Instalar o Añadir a pantalla de inicio. Si no aparece, abre esta dirección en Chrome.');else showHint('Abre el menú de tu navegador y selecciona Instalar aplicación o Añadir a pantalla de inicio.');});
document.querySelector('#share').addEventListener('click',async()=>{const url=new URL('./',location.href).href;try{if(navigator.share){await navigator.share({title:'Radio Emmanuel Tampa',text:'Escucha Radio Emmanuel en vivo',url});}else if(navigator.clipboard){await navigator.clipboard.writeText(url);showHint('Enlace copiado.');}else showHint(url);}catch(e){if(e.name!=='AbortError')showHint(url);}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.warn));

