import test from 'node:test';
import assert from 'node:assert/strict';
import { __test } from '../cloudflare/backup-worker/src/index.mjs';
import { backupContentDigest, backupRawSha256 } from '../backup-engine.mjs';

class FakeD1 {
  statements=[];
  prepare(sql){const parent=this;return {bind(...args){return {run:async()=>{parent.statements.push({sql,args});return {meta:{changes:1}}},first:async()=>null,all:async()=>({results:[]})}}}}
}
const secret=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const env=()=>({DB:new FakeD1(),TOKEN_WRAP_KEY:secret(),ADMIN_SESSION_KEY:secret(),CHALLENGE_SIGNING_KEY:secret(),GOOGLE_CLIENT_ID:'dev-public-client',GOOGLE_REDIRECT_URI:'https://lnd-backup-auth-dev.example.workers.dev/oauth/callback',OWNER_GOOGLE_EMAIL:'owner@example.test',LND_DEV_ORIGIN:'https://rbcepres.github.io'});
const canonicalJson=value=>Array.isArray(value)?`[${value.map(canonicalJson).join(',')}]`:value&&typeof value==='object'?`{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`:JSON.stringify(value);
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');

test('backup archive digest remains distinct from Drive raw ciphertext SHA-256',async()=>{
  const bytes=new Uint8Array(1024*1024+19).map((_,index)=>index%251),blob=new Blob([bytes]);
  const raw=await backupRawSha256(blob),composite=await backupContentDigest(blob);
  assert.equal(raw,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join(''));
  assert.notEqual(raw,composite);
  assert.equal(raw,await backupRawSha256(blob));
});

test('Drive raw SHA-256 is streamed in bounded chunks and matches standard SHA-256',async()=>{
  assert.equal(await backupRawSha256(new Blob([])),'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  assert.equal(await backupRawSha256(new Blob(['abc'])),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const bytes=new Uint8Array(1024*1024+19).map((_,index)=>(index*7)%251);
  const blob=new Blob([bytes]);
  blob.arrayBuffer=async()=>{throw new Error('whole-blob arrayBuffer must not be used')};
  const raw=await backupRawSha256(blob,{chunkBytes:4096});
  const expected=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join('');
  assert.equal(raw,expected);
  await assert.rejects(backupRawSha256(blob,{chunkBytes:0}),/invalid raw sha-256 chunk size/i);
});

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

test('device request signatures bind canonical body and cannot be replayed',async()=>{
  const e=env(),pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey),used=new Set();
  e.DB={prepare(text){return{bind(...args){return{run:async()=>{if(/INSERT OR IGNORE INTO used_challenge/.test(text)){if(used.has(args[0]))return{meta:{changes:0}};used.add(args[0])}return{meta:{changes:1}}},first:async()=>/SELECT public_jwk,revoked_at FROM device/.test(text)?{public_jwk:JSON.stringify(jwk),revoked_at:null}:/SELECT .*FROM backup_control/.test(text)?{active_device_id:'signed-device',dataset_id:'dataset-a',active_device_ready:1}:/SELECT status FROM oauth_connection/.test(text)?{status:'connected'}:null,all:async()=>({results:[]})}}}}};
  const signedBody=async(extra={})=>{const challengeResponse=await __test.route(new Request('https://test.workers.dev/device/challenge?deviceId=signed-device&action=status',{headers:{Origin:e.LND_DEV_ORIGIN}}),e,{}),challenge=await challengeResponse.json(),raw=atob(challenge.challenge.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(challenge.challenge.length/4)*4,'=')),unsigned={...extra,deviceId:'signed-device',challenge:challenge.challenge},digest=b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson(unsigned)))),signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(`LND-DEVICE-REQUEST-V2|POST|/device/status|${raw}|${digest}`));return{...unsigned,signature:b64url(signature)}};
  const original=await signedBody(),request=()=>new Request('https://test.workers.dev/device/status',{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(original)}),first=await __test.route(request(),e,{});assert.equal(first.status,200);const replay=await __test.route(request(),e,{});assert.equal(replay.status,409);
  const changed=await signedBody({datasetId:'dataset-a'});changed.datasetId='other-dataset';const tampered=await __test.route(new Request('https://test.workers.dev/device/status',{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(changed)}),e,{});assert.equal(tampered.status,403);
});

test('paired device receives Worker-mediated Drive operations, never a reusable OAuth bearer token',async()=>{
  const original=globalThis.fetch,pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
  class AuthD1 extends FakeD1 {
    revoked=false;status='connected';forceExpired=false;failReadback=false;refreshCipher='';sessions=new Map();backups=[];driveFile=null;
    prepare(text){const parent=this;return {bind(...args){return {
      run:async()=>{parent.statements.push({sql:text,args});if(/UPDATE oauth_connection SET status='reauth_required'/.test(text))parent.status='reauth_required';if(/INSERT INTO upload_session/.test(text))parent.sessions.set(args[0],{id:args[0],dataset_id:args[1],device_id:args[2],name:args[3],kind:args[4],sha256:args[5],client_digest:args[6],size:args[7],expires_at:args[10],completion_claimed_at:null,completed_at:null});if(/UPDATE upload_session SET verified_file_id=/.test(text)){const session=parent.sessions.get(args[4]);if(session){session.verified_file_id=args[0];session.verified_revision_id=args[1];session.verified_sha256=args[2];session.verified_at=args[3]}}if(/UPDATE upload_session SET completion_claimed_at=\? WHERE/.test(text)){const session=parent.sessions.get(args[1]);if(session?.completion_claimed_at!=null&&session.completion_claimed_at>=args[5])return{meta:{changes:0}};if(session)session.completion_claimed_at=args[0]}if(/UPDATE upload_session SET completion_claimed_at=NULL/.test(text)){const session=parent.sessions.get(args[0]);if(session?.completion_claimed_at===args[1])session.completion_claimed_at=null}if(/INSERT INTO cloud_backup/.test(text))parent.backups.push({file_id:args[0],dataset_id:args[1],name:args[2],kind:args[3],sha256:args[4],drive_sha256:args[5],size:args[6],created_at:args[7],verified:1,pinned:0,drive_revision_id:args[8]});if(/UPDATE upload_session SET completed_at=/.test(text)){const session=parent.sessions.get(args[2]);if(session){session.completed_at=args[0];session.completed_file_id=args[1];session.completion_claimed_at=null}}return {meta:{changes:1}}},
      first:async()=>{if(/SELECT public_jwk,revoked_at FROM device/.test(text))return {public_jwk:JSON.stringify(jwk),revoked_at:parent.revoked?1:null};if(/SELECT .*FROM backup_control/.test(text))return {active_device_id:'dev-device',dataset_id:'dataset-a',active_device_ready:1};if(/SELECT refresh_cipher,status FROM oauth_connection/.test(text))return {refresh_cipher:parent.refreshCipher,status:parent.status};if(/SELECT \* FROM upload_session/.test(text)){const s=parent.sessions.get(args[0]);return s&&s.dataset_id===args[1]&&s.device_id===args[2]?{...s}:null}if(/SELECT file_id,sha256,drive_sha256,size,verified,drive_revision_id FROM cloud_backup/.test(text))return parent.backups.find(row=>row.file_id===args[0])||null;if(/SELECT file_id,drive_sha256,drive_revision_id,verified FROM cloud_backup/.test(text))return parent.backups.find(row=>row.file_id===args[0])||null;return null},
      all:async()=>{if(/FROM cloud_backup/.test(text))return {results:parent.backups.length?parent.backups:[{id:'backup-a',name:'encrypted.lndbackup',verified:1,pinned:0,datasetId:'dataset-a'}]};return {results:[]}}
    }}}}
  }
  const e=env();e.DB=new AuthD1();e.DB.refreshCipher=await __test.encryptSecret('synthetic-refresh-token',e,crypto);let sawInternalBearer=false;
  const backupBytes=new Uint8Array(1000).fill(0x61),driveDigest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',backupBytes)),value=>value.toString(16).padStart(2,'0')).join(''),clientDigest='b'.repeat(64);
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('oauth2.googleapis.com/token')){assert.equal(new URLSearchParams(init.body).get('grant_type'),'refresh_token');return new Response(JSON.stringify(e.DB.forceExpired?{error:'invalid_grant'}:{access_token:'worker-only-access-token',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),{status:e.DB.forceExpired?400:200,headers:{'Content-Type':'application/json'}})}if(String(url).includes('uploadType=resumable')){sawInternalBearer=init.headers.Authorization==='Bearer worker-only-access-token';const metadata=JSON.parse(init.body);e.DB.driveFile={id:'backup-a2',name:metadata.name,size:Number(init.headers['X-Upload-Content-Length']),createdTime:new Date().toISOString(),md5Checksum:'synthetic-md5',sha256Checksum:metadata.appProperties.lndDigest,headRevisionId:'revision-a2-1',version:'1',appProperties:metadata.appProperties};return new Response(null,{status:200,headers:{Location:'https://www.googleapis.com/upload/drive/v3/files?session=one-file-only'}})}if(String(url).includes('www.googleapis.com/drive/v3/files/')){if(String(url).includes('alt=media'))return e.DB.failReadback?new Response('interrupted',{status:503}):new Response(backupBytes,{status:200});if(init.method==='PATCH'){const body=JSON.parse(init.body);e.DB.driveFile.appProperties=body.appProperties;return new Response(JSON.stringify(e.DB.driveFile),{status:200})}return new Response(JSON.stringify(e.DB.driveFile),{status:200})}throw new Error('Unexpected Google request')};
  const signedPost=async(action,path,payload={},mutate=null)=>{const cr=await __test.route(new Request(`https://test.workers.dev/device/challenge?deviceId=dev-device&action=${action}`,{headers:{Origin:e.LND_DEV_ORIGIN}}),e,{}),challenge=await cr.json(),raw=atob(challenge.challenge.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(challenge.challenge.length/4)*4,'=')),unsigned={...payload,deviceId:'dev-device',challenge:challenge.challenge},digest=b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalJson(unsigned)))),signature=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(`LND-DEVICE-REQUEST-V2|POST|${path}|${raw}|${digest}`)),body={...unsigned,signature:b64url(signature)};if(mutate)mutate(body);return __test.route(new Request(`https://test.workers.dev${path}`,{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(body)}),e,{})};
  try{
    const list=await signedPost('list','/device/drive/list');assert.equal(list.status,200);const listed=await list.json();assert.equal(listed.datasetId,'dataset-a');assert.equal(listed.backups[0].id,'backup-a');assert.doesNotMatch(JSON.stringify(listed),/worker-only-access-token/);
    const session=await signedPost('upload-session','/device/drive/upload-session',{datasetId:'dataset-a',size:1000,sha256:driveDigest,clientDigest,name:'encrypted.lndbackup'});assert.equal(session.status,200);const upload=await session.json();assert.match(upload.uploadUrl,/session=one-file-only/);assert.doesNotMatch(JSON.stringify(upload),/worker-only-access-token/);assert.equal(sawInternalBearer,true);
    e.DB.failReadback=true;const interrupted=await signedPost('verify-upload','/device/drive/verify-upload',{uploadId:upload.uploadId,fileId:'backup-a2'});assert.equal(interrupted.status,502);const unverifiedComplete=await signedPost('complete','/device/drive/complete',{uploadId:upload.uploadId,fileId:'backup-a2',digestVerified:true});assert.equal(unverifiedComplete.status,409);assert.equal(e.DB.backups.length,0);e.DB.failReadback=false;
    const readback=await signedPost('verify-upload','/device/drive/verify-upload',{uploadId:upload.uploadId,fileId:'backup-a2'});assert.equal(readback.status,200);assert.equal(readback.headers.get('X-LND-Expected-SHA256'),clientDigest);assert.equal(readback.headers.get('X-LND-Drive-SHA256'),driveDigest);
    e.DB.driveFile.sha256Checksum=null;const missingChecksum=await signedPost('verify-upload','/device/drive/verify-upload',{uploadId:upload.uploadId,fileId:'backup-a2'});assert.equal(missingChecksum.status,409);e.DB.driveFile.sha256Checksum='f'.repeat(64);const sameSizeCorruption=await signedPost('verify-upload','/device/drive/verify-upload',{uploadId:upload.uploadId,fileId:'backup-a2'});assert.equal(sameSizeCorruption.status,409);const substituted=await signedPost('verify-upload','/device/drive/verify-upload',{uploadId:upload.uploadId,fileId:'different-file'});assert.equal(substituted.status,409);e.DB.driveFile.sha256Checksum=driveDigest;
    const noClientAttestation=await signedPost('complete','/device/drive/complete',{uploadId:upload.uploadId,fileId:'backup-a2',digestVerified:false});assert.equal(noClientAttestation.status,400);assert.equal(e.DB.backups.length,0);
    e.DB.driveFile.headRevisionId='revision-a2-stale';const stale=await signedPost('complete','/device/drive/complete',{uploadId:upload.uploadId,fileId:'backup-a2',digestVerified:true});assert.equal(stale.status,409);assert.equal(e.DB.backups.length,0);e.DB.driveFile.headRevisionId='revision-a2-1';
    const completedResults=await Promise.all([signedPost('complete','/device/drive/complete',{uploadId:upload.uploadId,fileId:'backup-a2',digestVerified:true}),signedPost('complete','/device/drive/complete',{uploadId:upload.uploadId,fileId:'backup-a2',digestVerified:true})]);assert.deepEqual(completedResults.map(item=>item.status).sort(),[200,409]);const completed=completedResults.find(item=>item.status===200),completedBody=await completed.json();assert.equal(completedBody.integrity,'drive-sha256');assert.equal(completedBody.revisionId,'revision-a2-1');assert.equal(e.DB.backups[0].verified,1);assert.equal(e.DB.backups[0].drive_sha256,driveDigest);assert.equal(e.DB.backups[0].sha256,clientDigest);
    const downloaded=await signedPost('download','/device/drive/download',{fileId:'backup-a2'});assert.equal(downloaded.status,200);assert.equal(downloaded.headers.get('X-LND-Verified-SHA256'),driveDigest);assert.equal(downloaded.headers.get('X-LND-Verified-Revision'),'revision-a2-1');e.DB.driveFile.headRevisionId='revision-a2-replaced';const replaced=await signedPost('download','/device/drive/download',{fileId:'backup-a2'});assert.equal(replaced.status,409);e.DB.driveFile.headRevisionId='revision-a2-1';
    const tampered=await signedPost('upload-session','/device/drive/upload-session',{datasetId:'dataset-a',size:1000,sha256:'c'.repeat(64),name:'tampered.lndbackup'},body=>{body.size=1001});assert.equal(tampered.status,403);assert.match((await tampered.json()).error,/proof is invalid/i);
    const legacy=await __test.route(new Request('https://test.workers.dev/device/google-token',{method:'POST',headers:{Origin:e.LND_DEV_ORIGIN,'Content-Type':'application/json'},body:'{}'}),e,{});assert.equal(legacy.status,404);
    e.DB.forceExpired=true;const expired=await signedPost('upload-session','/device/drive/upload-session',{datasetId:'dataset-a',size:1000,sha256:'b'.repeat(64),clientDigest:'c'.repeat(64),name:'expired.lndbackup'});assert.equal(expired.status,503);assert.match((await expired.json()).error,/expired or was revoked/i);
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

test('Worker retention moves only verified owned DEV backups to Drive Trash and preserves recovery points',async()=>{
  const e=env(),base=Date.UTC(2026,0,1),rows=Array.from({length:50},(_,i)=>({file_id:`backup-${i}`,created_at:base+i*86400_000,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:`rev-backup-${i}`}));
  rows.push({file_id:'backup-in-flight',created_at:base+1,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-backup-in-flight',completion_pending:1},{file_id:'backup-modified',created_at:base+2,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'c'.repeat(64),drive_revision_id:'rev-backup-modified'},{file_id:'database-pinned',created_at:base,verified:1,pinned:1,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-database-pinned'},{file_id:'drive-pinned',created_at:base,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-drive-pinned'},{file_id:'other-dataset',created_at:base,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-other-dataset'},{file_id:'unmanaged',created_at:base,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-unmanaged'},{file_id:'not-owner',created_at:base,verified:1,pinned:0,sha256:'b'.repeat(64),drive_sha256:'a'.repeat(64),drive_revision_id:'rev-not-owner'});
  class RetentionD1 extends FakeD1 { trashed=[];prepare(text){const parent=this;return{bind(...args){return{run:async()=>{if(/UPDATE cloud_backup SET trashed_at/.test(text))parent.trashed.push(args[1]);return{meta:{changes:1}}},first:async()=>{if(/SELECT refresh_cipher,status FROM oauth_connection/.test(text))return{refresh_cipher:parent.cipher,status:'connected'};if(/SELECT retention_json FROM backup_control/.test(text))return{retention_json:'{"daily":7,"weekly":4,"monthly":3}'};if(/SELECT file_id,drive_sha256,drive_revision_id,verified FROM cloud_backup/.test(text))return rows.find(row=>row.file_id===args[0])||null;return null},all:async()=>/FROM cloud_backup/.test(text)?{results:[...rows].sort((a,b)=>b.created_at-a.created_at)}:{results:[]}}}}}}
  e.DB=new RetentionD1();e.DB.cipher=await __test.encryptSecret('synthetic-refresh-token',e,crypto);const original=globalThis.fetch,trashed=[],permanentDeletes=[],trashState=new Set();
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('oauth2.googleapis.com/token'))return new Response(JSON.stringify({access_token:'worker-only-token',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),{status:200});const id=decodeURIComponent(String(url).match(/\/files\/([^?]+)/)?.[1]||'');if(init.method==='DELETE'){permanentDeletes.push(id);return new Response(null,{status:204})}if(init.method==='PATCH'){const body=JSON.parse(init.body||'{}');if(body.trashed===true){trashed.push(id);trashState.add(id)}return new Response(JSON.stringify({id,trashed:body.trashed}),{status:200})}const appProperties=id==='other-dataset'?{lndManaged:'true',lndDataset:'another-dataset',lndEnvironment:'development',lndVerified:'true'}:id==='unmanaged'?{lndManaged:'false',lndDataset:'dataset-a',lndEnvironment:'development',lndVerified:'true'}:{lndManaged:'true',lndDataset:'dataset-a',lndEnvironment:'development',lndVerified:'true',...(id==='drive-pinned'?{lndPinned:'true'}:{})};return new Response(JSON.stringify({id,headRevisionId:`rev-${id}`,sha256Checksum:'a'.repeat(64),ownedByMe:id!=='not-owner',trashed:trashState.has(id),appProperties}),{status:200})};
  try{await __test.applyServerRetention(e,'dataset-a','backup-49');assert.ok(trashed.length>0);assert.ok(!trashed.includes('backup-49'));assert.ok(!trashed.includes('database-pinned'));assert.ok(!trashed.includes('drive-pinned'));assert.ok(!trashed.includes('other-dataset'));assert.ok(!trashed.includes('unmanaged'));assert.ok(!trashed.includes('backup-in-flight'));assert.ok(!trashed.includes('backup-modified'));assert.ok(!trashed.includes('not-owner'));assert.deepEqual(e.DB.trashed,trashed);assert.equal(permanentDeletes.length,0);trashed.length=0;e.DB.trashed.length=0;const protectedRow=rows.find(row=>row.file_id==='backup-49');protectedRow.verified=0;await __test.applyServerRetention(e,'dataset-a','backup-49');assert.equal(trashed.length,0);assert.equal(e.DB.trashed.length,0);assert.equal(permanentDeletes.length,0)}finally{globalThis.fetch=original}
});

test('owner recovery restores only the exact verified trashed DEV revision and fails closed',async()=>{
  const e=env(),item={file_id:'trashed-backup',drive_sha256:'a'.repeat(64),drive_revision_id:'revision-7'};
  class RecoveryD1 extends FakeD1 {
    allowClaim=true;allowRecord=true;recorded=false;
    prepare(text){const parent=this;return{bind(...args){return{run:async()=>{if(/SET operation_claimed_at=\? WHERE file_id/.test(text))return{meta:{changes:parent.allowClaim?1:0}};if(/SET trashed_at=NULL/.test(text)){parent.recorded=true;return{meta:{changes:parent.allowRecord?1:0}}}return{meta:{changes:1}}},first:async()=>{if(/SELECT owner_sub,status FROM oauth_connection/.test(text))return{owner_sub:'owner-sub',status:'connected'};if(/SELECT refresh_cipher,status FROM oauth_connection/.test(text))return{refresh_cipher:parent.cipher,status:'connected'};if(/SELECT dataset_id FROM backup_control/.test(text))return{dataset_id:'dataset-a'};if(/SELECT file_id,drive_sha256,drive_revision_id FROM cloud_backup/.test(text))return item;return null},all:async()=>({results:[]})}}}}
  }
  e.DB=new RecoveryD1();e.DB.cipher=await __test.encryptSecret('synthetic-refresh-token',e,crypto);
  const session=await __test.signedSession({sub:'owner-sub',csrf:'csrf-test',exp:Math.floor(Date.now()/1000)+300,email:'owner@example.test'},e,crypto);
  const request=()=>new Request('https://test.workers.dev/admin/backups/recover',{method:'POST',headers:{Cookie:`lnd_backup_admin=${encodeURIComponent(session)}`,Origin:'https://test.workers.dev','X-LND-CSRF':'csrf-test','Content-Type':'application/json'},body:JSON.stringify({fileId:item.file_id})});
  const original=globalThis.fetch;let driveFile={id:item.file_id,sha256Checksum:item.drive_sha256,headRevisionId:item.drive_revision_id,ownedByMe:true,trashed:true,appProperties:{lndManaged:'true',lndDataset:'dataset-a',lndEnvironment:'development',lndVerified:'true'}},patches=0;
  globalThis.fetch=async(url,init={})=>{if(String(url).includes('oauth2.googleapis.com/token'))return new Response(JSON.stringify({access_token:'worker-only-token',expires_in:3600,scope:'https://www.googleapis.com/auth/drive.file'}),{status:200});if(init.method==='PATCH'){patches++;driveFile.trashed=JSON.parse(init.body).trashed;return new Response(JSON.stringify({id:item.file_id,trashed:driveFile.trashed}),{status:200})}return new Response(JSON.stringify(driveFile),{status:200})};
  try{
    const restored=await __test.route(request(),e,{});assert.equal(restored.status,200);assert.deepEqual(await restored.json(),{restored:true,fileId:item.file_id,revisionId:item.drive_revision_id});assert.equal(patches,1);assert.equal(e.DB.recorded,true);
    e.DB.recorded=false;e.DB.allowClaim=false;driveFile.trashed=true;const busy=await __test.route(request(),e,{});assert.equal(busy.status,409);assert.equal(patches,1);
    e.DB.allowClaim=true;driveFile.trashed=true;driveFile.sha256Checksum='f'.repeat(64);const changed=await __test.route(request(),e,{});assert.equal(changed.status,409);assert.equal(patches,1);assert.equal(e.DB.recorded,false);
    driveFile.sha256Checksum=item.drive_sha256;driveFile.trashed=true;e.DB.allowRecord=false;const recordRace=await __test.route(request(),e,{});assert.equal(recordRace.status,409);assert.equal(patches,2);
  }finally{globalThis.fetch=original}
});
