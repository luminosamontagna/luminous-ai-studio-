'use strict';
const CACHE='luminosa-shell-v79';
const SHELL=['./','./index.html','./video-engine.js','./install.js','./studio.js','./character-library.js','./speaking-studio.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('luminosa-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 const known=SHELL.some(path=>new URL(path,self.registration.scope).pathname===url.pathname);
 if(req.mode!=='navigate'&&!known)return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(req);if(response.ok&&known)await cache.put(req,response.clone());return response;}catch(error){const saved=await cache.match(req,{ignoreSearch:true});if(saved)return saved;if(req.mode==='navigate'){const home=await cache.match(new URL('./',self.registration.scope));if(home)return home;}return new Response('Offline: reconnect to load this file.',{status:503});}})());
});
