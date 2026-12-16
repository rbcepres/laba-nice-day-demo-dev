import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dev = 'https://rbcepres.github.io/laba-nice-day-demo-dev/';
const stable = 'https://lnd.rbcepres.com/';
const expectedVersion = 'v16.5.12-dev.2.2.31';
const profile = await mkdtemp(path.join(os.tmpdir(), 'lnd-dev31-smoke-'));
const chrome = spawn(chromePath, ['--headless=new','--no-sandbox','--disable-gpu','--disable-background-networking','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'], { stdio:['ignore','ignore','pipe'] });
let browser;
let stderr=''; chrome.stderr.on('data',b=>{stderr=(stderr+b.toString()).slice(-3000)});
try {
  const portFile=path.join(profile,'DevToolsActivePort'); let port;
  for(let i=0;i<100;i++) { try { port=(await readFile(portFile,'utf8')).split('\n')[0]; break; } catch { if(chrome.exitCode!==null)throw new Error(`Chrome exited ${chrome.exitCode}: ${stderr}`); await new Promise(r=>setTimeout(r,100)); } }
  if(!port) throw new Error(`Chrome CDP did not start within 10s: ${stderr}`);
  browser=await chromium.connectOverCDP(`http://127.0.0.1:${port}`,{timeout:10000});
  const context=await browser.newContext({viewport:{width:1097,height:634},serviceWorkers:'allow'});
  const page=await context.newPage();
  await page.goto(dev,{waitUntil:'networkidle',timeout:30000});
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});
  await page.reload({waitUntil:'networkidle'});
  const runtime=await page.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready;
    return {controlled:!!navigator.serviceWorker.controller,activeScript:reg.active?.scriptURL||null,caches:await caches.keys(),manifestUrl:document.querySelector('link[rel="manifest"]')?.href||null,appVersion:document.body.innerText.match(/v16\.5\.12-dev\.2\.2\.31/)?.[0]||null,hasLocalAppData:!!localStorage.getItem('lndPublicDemo'),origin:location.origin};
  });
  if(!runtime.controlled||!runtime.activeScript||!runtime.caches.includes('lnd-demo-dev-v16.5.12-dev.2.2.31')||runtime.appVersion!==expectedVersion) throw new Error(`DEV runtime mismatch: ${JSON.stringify(runtime)}`);
  const manifest=await page.evaluate(async()=>await (await fetch(document.querySelector('link[rel="manifest"]').href)).json());
  if(manifest.display!=='standalone'||manifest.scope!=='./'||manifest.start_url!=='./')throw new Error(`Unexpected manifest: ${JSON.stringify(manifest)}`);
  const assets={};
  for(const name of ['index.html','sw.js','manifest.webmanifest','inventory-engine.js','inventory-redesign.js','v27.js']){
    const response=await page.request.get(new URL(name,dev).href,{timeout:15000});
    if(!response.ok())throw new Error(`Asset ${name} returned ${response.status()}`);
    const bytes=await response.body(), local=await readFile(name);
    const remoteHash=createHash('sha256').update(bytes).digest('hex'), localHash=createHash('sha256').update(local).digest('hex');
    assets[name]={status:response.status(),matchesCandidate:remoteHash===localHash,sha256:remoteHash};
    if(remoteHash!==localHash)throw new Error(`Live ${name} differs from local candidate`);
  }
  const probe=`synthetic-${Date.now()}`;
  await page.evaluate(v=>localStorage.setItem('__lndDev31IsolationProbe',v),probe);
  const stablePage=await context.newPage(); await stablePage.goto(stable,{waitUntil:'domcontentloaded',timeout:30000});
  const stableCheck=await stablePage.evaluate(()=>({origin:location.origin,devProbePresent:localStorage.getItem('__lndDev31IsolationProbe')!==null,appVersion:document.body.innerText.match(/v16\.5\.11/)?.[0]||null}));
  if(stableCheck.origin===runtime.origin||stableCheck.devProbePresent||stableCheck.appVersion!=='v16.5.11')throw new Error(`Origin/version isolation mismatch: ${JSON.stringify(stableCheck)}`);
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:15000});
  const offline=await page.evaluate(()=>({controlled:!!navigator.serviceWorker.controller,version:document.body.innerText.match(/v16\.5\.12-dev\.2\.2\.31/)?.[0]||null,appData:!!localStorage.getItem('lndPublicDemo'),probe:localStorage.getItem('__lndDev31IsolationProbe')}));
  await context.setOffline(false);
  if(!offline.controlled||offline.version!==expectedVersion||!offline.appData||offline.probe!==probe)throw new Error(`Offline reload failed: ${JSON.stringify(offline)}`);
  await page.evaluate(()=>localStorage.removeItem('__lndDev31IsolationProbe'));
  const result={devUrl:dev,stableUrl:stable,expectedVersion,devRuntime:runtime,manifest:{display:manifest.display,scope:manifest.scope,start_url:manifest.start_url},liveAssetHashes:assets,stableIsolation:stableCheck,offlineReload:offline,verifiedAt:new Date().toISOString()};
  console.log(JSON.stringify(result,null,2));
  await context.close();
} finally {
  if(browser) await browser.close().catch(()=>{});
  if(chrome.exitCode===null){chrome.kill('SIGTERM'); await Promise.race([new Promise(resolve=>chrome.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,3000))]);}
  await rm(profile,{recursive:true,force:true});
}
