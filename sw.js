const CACHE='radio-emmanuel-v1.3';
const FILES=['./','./index.html','./style.css?v=1.3','./app.js?v=1.3','./manifest.webmanifest','./logo.webp','./icon-192.png','./icon-512.png','./icon-180.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('radio-emmanuel-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin||req.headers.has('range')||req.destination==='audio')return;event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{}));}return res;}).catch(async()=>{const cached=await caches.match(req);return cached||(req.mode==='navigate'?await caches.match('./index.html'):null)||Response.error();}));});

