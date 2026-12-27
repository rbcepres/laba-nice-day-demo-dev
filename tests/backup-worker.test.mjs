import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../cloudflare/backup-worker/src/index.mjs';

class FakeD1 {
  statements=[];
  prepare(sql){const parent=this;return {bind(...args){return {run:async()=>{parent.statements.push({sql,args});return {meta:{changes:1}}},first:async()=>null,all:async()=>({results:[]})}}}}
}
const secret=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const env=()=>({DB:new FakeD1(),TOKEN_WRAP_KEY:secret(),ADMIN_SESSION_KEY:secret(),CHALLENGE_SIGNING_KEY:secret(),GOOGLE_CLIENT_ID:'dev-public-client',GOOGLE_REDIRECT_URI:'https://lnd-backup-auth-dev.example.workers.dev/oauth/callback',OWNER_GOOGLE_EMAIL:'owner@example.test',LND_DEV_ORIGIN:'https://rbcepres.github.io'});

test('Worker health explicitly identifies only the DEV service',async()=>{
  const response=await __test.route(new Request('https://test.workers.dev/health'),env(),{});
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true,environment:'development',service:'lnd-backup-auth-dev'});
});

test('public application information, privacy and terms pages disclose the implemented Google data practices',async()=>{
  for (const [path,heading] of [['/','Backup &amp; Recovery'],['/privacy','Privacy Policy'],['/terms','Terms of Service']]) {
    const response=await __test.route(new Request(`https://test.workers.dev${path}`),env(),{});
    assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/text\/html/);assert.match(response.headers.get('content-security-policy'),/default-src 'none'/);
    const html=await response.text();assert.ok(html.includes(heading));assert.ok(html.includes('Privacy Policy'));assert.ok(html.includes('Terms of Service'));
    if(path==='/privacy') { assert.match(html,/drive\.file/);assert.match(html,/encrypts cloud backup contents on the device/);assert.match(html,/does not store business backup data/i);assert.match(html,/does not receive a reusable Google OAuth access token/i);assert.match(html,/cannot delete or overwrite historical cloud backups/i);assert.match(html,/disconnecting Google does not delete Drive backup files/i);assert.match(html,/preserves its device audit record/i);assert.match(html,/Limited Use/); }
    if(path==='/terms') { assert.match(html,/mobile operating systems may suspend background activity/i);assert.match(html,/recovery envelope/i); }
  }
});

test('OAuth start uses offline access, narrow Drive scope, state, nonce and PKCE',async()=>{
  const e=env(),response=await __test.route(new Request('https://test.workers.dev/oauth/start'),e,{}),url=new URL(response.headers.get('Location'));
  assert.equal(response.status,302);assert.equal(url.searchParams.get('access_type'),'offline');assert.equal(url.searchParams.get('scope'),'openid email https://www.googleapis.com/auth/drive.file');
  assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.ok(url.searchParams.get('code_challenge'));assert.ok(url.searchParams.get('state'));assert.ok(url.searchParams.get('nonce'));
  assert.match(response.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Lax/);assert.equal(e.DB.statements.length,2);assert.match(e.DB.statements[1].sql,/oauth_state/);
});

test('OAuth callback rejects mismatched state before contacting Google',async()=>{
  const original=globalThis.fetch;let called=false;globalThis.fetch=async()=>{called=true;throw new Error('unexpected network call')};
  try{const response=await __test.route(new Request('https://test.workers.dev/oauth/callback?code=synthetic&state=bad'),env(),{});assert.equal(response.status,400);assert.equal(called,false);}finally{globalThis.fetch=original}
});

test('OAuth callback validates PKCE state, nonce and owner identity then stores only encrypted refresh token',async()=>{
  const oauthKey=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']),jwks={keys:[{...await crypto.subtle.exportKey('jwk',oauthKey.publicKey),kid:'synthetic-google-key',alg:'RS256',use:'sig'}]};
  class OAuthD1 extends FakeD1 {
    oauthState=null;connection=null;
    prepare(text){const parent=this;return{bind(...args){return{
      run:async()=>{parent.statements.push({sql:text,args});if(/INSERT INTO oauth_state/.test(text))parent.oauthState={hash:args[0],verifier:args[1],nonce:args[2],expires:args[4]};if(/INSERT INTO oauth_connection/.test(text))parent.connection={owner_sub:args[0],owner_email:args[1],refresh_cipher:args[2],status:'connected'};return{meta:{changes:1}}},
      first:async()=>{if(/DELETE FROM oauth_state/.test(text)){const row=parent.oauthState?.hash===args[0]&&parent.oauthState.expires>args[1]?parent.oauthState:null;parent.oauthState=null;return row}if(/SELECT owner_sub,status FROM oauth_connection/.test(text))return parent.connection?{owner_sub:parent.connection.owner_sub,status:parent.connection.status}:null;if(/SELECT owner_sub,refresh_cipher FROM oauth_connection/.test(text))return parent.connection?{owner_sub:parent.connection.owner_sub,refresh_cipher:parent.connection.refresh_cipher}:null;return null},
      all:async()=>({results:[]})
    }}}}
  }
  const e=env();e.DB=new OAuthD1();const original=globalThis.fetch;let issuedNonce=null,expectedVerifier=null;
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('certs'))return new Response(JSON.stringify(jwks),{status:200});if(String(url).includes('oauth2.googleapis.com/token')){const form=new URLSearchParams(init.body);assert.equal(form.get('grant_type'),'authorization_code');assert.equal(form.get('code_verifier'),expectedVerifier);const claims={iss:'https://accounts.google.com',aud:e.GOOGLE_CLIENT_ID,exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000),nonce:issuedNonce,email:e.OWNER_GOOGLE_EMAIL,email_verified:true,sub:'stable-owner-sub'};const payload=value=>btoa(JSON.stringify(value)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');const head=payload({alg:'RS256',kid:'synthetic-google-key',typ:'JWT'}),body=payload(claims),input=`${head}.${body}`,sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',oauthKey.privateKey,new TextEncoder().encode(input)),signature=btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');return new Response(JSON.stringify({id_token:`${input}.${signature}`,refresh_token:'synthetic-refresh-secret',scope:'openid email https://www.googleapis.com/auth/drive.file'}),{status:200})}throw new Error('Unexpected Worker network call')};
  try{
    const start=await __test.route(new Request('https://lnd-backup-auth-dev.example.workers.dev/oauth/start'),e,{}),authUrl=new URL(start.headers.get('Location'));issuedNonce=authUrl.searchParams.get('nonce');const state=authUrl.searchParams.get('state'),cookie=start.headers.get('Set-Cookie').split(';')[0];expectedVerifier=e.DB.oauthState.verifier;
    const callback=await __test.route(new Request(`https://lnd-backup-auth-dev.example.workers.dev/oauth/callback?code=synthetic-code&state=${encodeURIComponent(state)}`,{headers:{Cookie:cookie}}),e,{});
    assert.equal(callback.status,302);assert.equal(e.DB.connection.owner_sub,'stable-owner-sub');assert.ok(!e.DB.connection.refresh_cipher.includes('synthetic-refresh-secret'));assert.match(callback.headers.get('Location'),/\/admin$/);
    const sessionCookie=callback.headers.getSetCookie().find(value=>value.startsWith('lnd_backup_admin=')).split(';')[0],admin=await __test.route(new Request('https://lnd-backup-auth-dev.example.workers.dev/admin',{headers:{Cookie:sessionCookie}}),e,{});assert.equal(admin.status,200);const adminHtml=await admin.text();assert.match(adminHtml,/Google owner:/);assert.match(adminHtml,/Connection:.*connectionStatus/s);assert.match(adminHtml,/Last successful backup/);
  }finally{globalThis.fetch=original}
});

test('refresh token is encrypted at rest with a Worker-held AES-GCM key',async()=>{
  const e=env(),plain='synthetic-google-refresh-token-not-real',cipher=await __test.encryptSecret(plain,e,crypto);
  assert.ok(!cipher.includes(plain));assert.equal(await __test.decryptSecret(cipher,e,crypto),plain);
  const changed={...e,TOKEN_WRAP_KEY:secret()};await assert.rejects(__test.decryptSecret(cipher,changed,crypto));
});

test('device challenge is restricted by DEV origin and short-lived signed payload',async()=>{
  const e=env(),bad=await __test.route(new Request('https://test.workers.dev/device/challenge?deviceId=synthetic',{headers:{Origin:'https://lnd.rbcepres.com'}}),e,{});
  assert.equal(bad.status,403);
  const good=await __test.route(new Request('https://test.workers.dev/device/challenge?deviceId=synthetic',{headers:{Origin:e.LND_DEV_ORIGIN}}),e,{}),body=await good.json();
  assert.equal(good.status,200);assert.ok(body.challenge);assert.ok(body.expiresAt>Date.now());assert.equal(good.headers.get('Access-Control-Allow-Origin'),e.LND_DEV_ORIGIN);
});

test('paired device receives Worker-mediated Drive operations, never a reusable OAuth bearer token',async()=>{
  const original=globalThis.fetch,pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
  class AuthD1 extends FakeD1 {
    revoked=false;status='connected';forceExpired=false;refreshCipher='';
    prepare(text){const parent=this;return {bind(...args){return {
      run:async()=>{parent.statements.push({sql:text,args});if(/UPDATE oauth_connection SET status='reauth_required'/.test(text))parent.status='reauth_required';return {meta:{changes:1}}},
      first:async()=>{if(/SELECT public_jwk,revoked_at FROM device/.test(text))return {public_jwk:JSON.stringify(jwk),revoked_at:parent.revoked?1:null};if(/SELECT .*FROM backup_control/.test(text))return {active_device_id:'dev-device',dataset_id:'dataset-a',active_device_ready:1};if(/SELECT refresh_cipher,status FROM oauth_connection/.test(text))return {refresh_cipher:parent.refreshCipher,status:parent.status};return null},
      all:async()=>{if(/FROM cloud_backup/.test(text))return {results:[{id:'backup-a',name:'encrypted.lndbackup',verified:1,pinned:0,datasetId:'dataset-a'}]};return {results:[]}}
    }}}}
  }
  const e=env();e.DB=new AuthD1();e.DB.refreshCipher=await __test.encryptSecret('synthetic-refresh-token',e,crypto);let sawInternalBearer=false;
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('oauth2.googleapis.com/token')){assert.equal(new URLSearchParams(init.body).get('grant_type'),'refresh_token');return new Response(JSON.stringify(e.DB.forceExpired?{error:'invalid_grant'}:{access_token:'worker-only-access-token',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),{status:e.DB.forceExpired?400:200,headers:{'Content-Type':'application/json'}})}if(String(url).includes('uploadType=resumable')){sawInternalBearer=init.headers.Authorization==='Bearer worker-only-access-token';return new Response(null,{status:200,headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?session=one-file-only'}})}throw new Error('Unexpected Google request')};
  const signedPost=async(action,path,payload={})=>{const cr=await __test.route(new Request(`https://test.workers.dev/device/challenge?deviceId=dev-device&action=${action}`,{headers:{Origin:e.LND_DEV_ORIGIN}}),e,{}),challenge=await cr.json(),raw=atob(challenge.challenge.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(challenge.challenge.length/4)*4,'=')),signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(`${raw}|dev-device`)),encoded=btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');return __test.route(new Request(`https://test.workers.dev${path}`,{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({...payload,deviceId:'dev-device',challenge:challenge.challenge,signature:encoded})}),e,{})};
  try{
    const list=await signedPost('list','/device/drive/list');assert.equal(list.status,200);const listed=await list.json();assert.equal(listed.datasetId,'dataset-a');assert.equal(listed.backups[0].id,'backup-a');assert.doesNotMatch(JSON.stringify(listed),/worker-only-access-token/);
    const session=await signedPost('upload-session','/device/drive/upload-session',{datasetId:'dataset-a',size:1000,sha256:'a'.repeat(64),name:'encrypted.lndbackup'});assert.equal(session.status,200);const upload=await session.json();assert.match(upload.uploadUrl,/session=one-file-only/);assert.doesNotMatch(JSON.stringify(upload),/worker-only-access-token/);assert.equal(sawInternalBearer,true);
    const legacy=await __test.route(new Request('https://test.workers.dev/device/google-token',{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:'{}'}),e,{});assert.equal(legacy.status,404);
    e.DB.forceExpired=true;const expired=await signedPost('upload-session','/device/drive/upload-session',{datasetId:'dataset-a',size:1000,sha256:'b'.repeat(64),name:'expired.lndbackup'});assert.equal(expired.status,503);assert.match((await expired.json()).error,/expired or was revoked/i);
    e.DB.revoked=true;const revoked=await signedPost('list','/device/drive/list');assert.equal(revoked.status,403);
  }finally{globalThis.fetch=original}
});


test('replacement pairing atomically leaves one authorized device and preserves dataset history',async()=>{
  const e=env(),datasetId='existing-dataset',oldId='old-tablet',pairCode='synthetic-one-use-pair-code',pairHash=__test.bytesToB64(await __test.sha256(pairCode,crypto));
  class PairD1 extends FakeD1 {
    control={dataset_id:datasetId,active_device_id:oldId,active_device_ready:1};devices=[{id:oldId,revoked_at:null}];sessions=[{device_id:oldId,completed_at:null,completed_file_id:null}];
    prepare(text){const parent=this;return {bind(...args){return {sql:text,args,run:async()=>({meta:{changes:1}}),first:async()=>{if(/DELETE FROM device_pairing/.test(text))return args[0]===pairHash?{code_hash:pairHash}:null;if(/SELECT dataset_id FROM backup_control/.test(text))return {dataset_id:parent.control.dataset_id};if(/SELECT COUNT\(\*\) AS n FROM cloud_backup/.test(text))return {n:3};return null},all:async()=>({results:[]})}}}}
    async batch(statements){for(const statement of statements){const {sql,args}=statement;if(/INSERT INTO device\(/.test(sql)){this.devices.push({id:args[0],revoked_at:null});}else if(/UPDATE device SET revoked_at=COALESCE/.test(sql)){for(const device of this.devices){if(device.id!==args[1])device.revoked_at??=args[0];}}else if(/UPDATE upload_session SET completed_at=\?,completed_file_id=NULL/.test(sql)){for(const session of this.sessions){if(session.device_id!==args[1]&&session.completed_at==null)session.completed_at=args[0];}}else if(/UPDATE backup_control SET dataset_id/.test(sql)){this.control={...this.control,dataset_id:args[0],active_device_id:args[1],active_device_ready:args[2]};}}}
  }
  e.DB=new PairD1();
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']),publicJwk=await crypto.subtle.exportKey('jwk',keys.publicKey);
  const response=await __test.route(new Request('https://test.workers.dev/device/pair',{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify({code:pairCode,publicJwk,label:'Replacement tablet',datasetId:'wrong-local-id'})}),e,{}),result=await response.json();
  assert.equal(response.status,201);assert.equal(result.datasetId,datasetId);assert.equal(result.restoreRequired,true);assert.notEqual(e.DB.control.active_device_id,oldId);assert.equal(e.DB.control.active_device_ready,0);assert.equal(e.DB.devices.filter(device=>!device.revoked_at).length,1);assert.ok(e.DB.sessions[0].completed_at);
});

test('Worker retention deletes only verified DEV-owned unpinned files and preserves latest and pinned backups',async()=>{
  const e=env(),base=Date.UTC(2026,0,1),rows=Array.from({length:50},(_,i)=>({file_id:`backup-${i}`,created_at:base+i*86400_000,verified:1,pinned:0}));
  rows.push({file_id:'database-pinned',created_at:base,verified:1,pinned:1},{file_id:'drive-pinned',created_at:base,verified:1,pinned:0},{file_id:'other-dataset',created_at:base,verified:1,pinned:0},{file_id:'unmanaged',created_at:base,verified:1,pinned:0});
  class RetentionD1 extends FakeD1 { deleted=[];prepare(text){const parent=this;return{bind(...args){return{run:async()=>{if(/UPDATE cloud_backup SET deleted_at/.test(text))parent.deleted.push(args[1]);return{meta:{changes:1}}},first:async()=>{if(/SELECT refresh_cipher,status FROM oauth_connection/.test(text))return{refresh_cipher:parent.cipher,status:'connected'};if(/SELECT retention_json FROM backup_control/.test(text))return{retention_json:'{"daily":7,"weekly":4,"monthly":3}'};return null},all:async()=>/FROM cloud_backup/.test(text)?{results:[...rows].sort((a,b)=>b.created_at-a.created_at)}:{results:[]}}}}}}
  e.DB=new RetentionD1();e.DB.cipher=await __test.encryptSecret('synthetic-refresh-token',e,crypto);const original=globalThis.fetch,deleted=[];
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('oauth2.googleapis.com/token'))return new Response(JSON.stringify({access_token:'worker-only-token',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),{status:200});const id=decodeURIComponent(String(url).match(/\/files\/([^?]+)/)?.[1]||'');if(init.method==='DELETE'){deleted.push(id);return new Response(null,{status:204})}const appProperties=id==='other-dataset'?{lndManaged:'true',lndDataset:'another-dataset',lndEnvironment:'development',lndVerified:'true'}:id==='unmanaged'?{lndManaged:'false',lndDataset:'dataset-a',lndEnvironment:'development',lndVerified:'true'}:{lndManaged:'true',lndDataset:'dataset-a',lndEnvironment:'development',lndVerified:'true',...(id==='drive-pinned'?{lndPinned:'true'}:{})};return new Response(JSON.stringify({id,appProperties}),{status:200})};
  try{await __test.applyServerRetention(e,'dataset-a');assert.ok(deleted.length>0);assert.ok(!deleted.includes('backup-49'));assert.ok(!deleted.includes('database-pinned'));assert.ok(!deleted.includes('drive-pinned'));assert.ok(!deleted.includes('other-dataset'));assert.ok(!deleted.includes('unmanaged'));assert.deepEqual(e.DB.deleted,deleted)}finally{globalThis.fetch=original}
});
