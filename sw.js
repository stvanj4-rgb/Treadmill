const CACHE_NAME = 'treadly-pwa-v47';
const ASSETS = ['./','./index.html','./manifest.json','./icon.svg','./treadly-hq.css','./treadly-hq.js','./treadly-world-ui.css','./treadly-home.js','./treadly-world.svg','./treadly-home-scene.svg','./treadly-hq-world.svg','./treadly-hq-world.css','./treadly-hq-world.js','./treadly-mascot.svg','./treadly-pulse-redesign.css','./treadly-pulse-redesign.js','./treadly-world-experience.css','./treadly-world-experience.js','./treadly-world-landscape.svg','./treadly-hq-reimagined.css','./treadly-hq-reimagined.js'];
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', event => {
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url),sameOrigin=url.origin===self.location.origin;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).then(response=>{if(response&&response.status===200)caches.open(CACHE_NAME).then(cache=>cache.put('./index.html',response.clone())).catch(()=>{});return response;}).catch(()=>caches.match('./index.html').then(cached=>cached||caches.match('./'))));return;}
 event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{if(!response||response.status!==200||!sameOrigin)return response;caches.open(CACHE_NAME).then(cache=>cache.put(event.request,response.clone())).catch(()=>{});return response;}).catch(()=>event.request.destination==='document'?caches.match('./index.html'):new Response('',{status:504,statusText:'Offline'}))));
});
