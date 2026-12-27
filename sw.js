const CACHE='lnd-demo-dev-v16.5.13-dev.2.2.32';
const ASSETS=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./dev-icon-192.png","./dev-icon-512.png","./dev-icon-maskable-192.png","./dev-icon-maskable-512.png","./dev-favicon.png","./logo-horizontal.png","./logo-mascot.png","./v24.css?v=v16.5.13-dev.2.2.32","./v24.js?v=v16.5.13-dev.2.2.32","./v25.css?v=v16.5.13-dev.2.2.32","./v25.js?v=v16.5.13-dev.2.2.32","./v26.css?v=v16.5.13-dev.2.2.32","./v26.js?v=v16.5.13-dev.2.2.32","./v27.js?v=v16.5.13-dev.2.2.32","./inventory-engine.js?v=v16.5.13-dev.2.2.32","./inventory-redesign.js?v=v16.5.13-dev.2.2.32","./credential-verifier.js?v=v16.5.13-dev.2.2.32","./local-auth.js?v=v16.5.13-dev.2.2.32","./legacy-auth.js?v=v16.5.13-dev.2.2.32","./release-config.js?v=v16.5.13-dev.2.2.32","./consumable-pricing-core.js?v=v16.5.13-dev.2.2.32","./consumable-pricing.js?v=v16.5.13-dev.2.2.32","./ux-modal-foundation.css?v=v16.5.13-dev.2.2.32","./ux-modal-foundation.js?v=v16.5.13-dev.2.2.32","./consumable-modal.js?v=v16.5.13-dev.2.2.32","./backup-engine.mjs","./backup-restore.mjs","./backup-scheduler.mjs","./backup-key-manager.mjs","./backup-device-auth.mjs","./backup-worker-provider.mjs","./backup-recovery-ui.mjs"];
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
  // Keep each release on its own cache. A global caches.match() can return an
  // older Stable/DEV script with the same URL during a same-origin upgrade.
  e.respondWith(caches.open(CACHE).then(cache=>cache.match(e.request).then(r=>r||fetch(e.request).then(resp=>{
    const copy=resp.clone();cache.put(e.request,copy);return resp;
  }))));
});
