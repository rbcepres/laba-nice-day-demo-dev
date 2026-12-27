const CACHE='lnd-demo-dev-v16.5.14-dev.2.2.1';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./dev-icon-192.png','./dev-icon-512.png','./dev-icon-maskable-192.png','./dev-icon-maskable-512.png','./dev-favicon.png','./logo-horizontal.png','./logo-mascot.png','./v24.css','./v24.js','./v25.css','./v25.js','./v26.css','./v26.js','./v27.js','./inventory-engine.js','./inventory-redesign.js','./local-auth.js','./backup-engine.mjs','./backup-restore.mjs','./backup-scheduler.mjs','./backup-key-manager.mjs','./backup-device-auth.mjs','./backup-worker-provider.mjs','./backup-recovery-ui.mjs'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lnd-demo-dev-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(new URL(e.request.url).origin!==self.location.origin)return;
  const isNavigation=e.request.mode==='navigate'||e.request.destination==='document';
  if(isNavigation){
    e.respondWith(fetch(e.request).then(resp=>{
      if(resp&&resp.ok){const copy=resp.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy));}
      return resp;
    }).catch(()=>caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{
    const copy=resp.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return resp;
  })));
});
