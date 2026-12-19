/* Interim v16.5.13 local operational authentication. This is not server-side security. */
(() => {
  const key = 'lndPublicDemo';
  const iterations = 600000;
  const lockBaseMs = 30000;
  const lockMaxMs = 900000;
  const grants = new Map();
  const auditGrants = new WeakSet();
  let selectedUserId = 'owner';
  let setupPending = null;

  const getUser = id => (state.users || []).find(user => user.id === id);
  const role = user => user?.role === 'admin' ? 'manager' : user?.role;
  const permissions = user => {
    const r = role(user);
    if (r === 'sysadmin') return ['*'];
    if (r === 'owner') return ['transactions.create','transactions.amend','transactions.cancel','discounts.approve','customers.edit','machines.configure','machines.out_of_service','inventory.receive','inventory.adjust','inventory.configure','inventory.reset','inventory.reconcile','reports.view','audit.view','backups.export','backups.restore','app.reset','system.repair','users.manage_manager','users.manage_attendant'];
    if (r === 'manager') return ['transactions.create','transactions.amend','transactions.cancel','discounts.approve','customers.edit','machines.out_of_service','inventory.receive','inventory.adjust','reports.view','audit.view','users.manage_attendant'];
    if (r === 'attendant') return ['transactions.create','customers.view','customers.edit','machines.operate','inventory.view'];
    return [];
  };
  const roleAllows = (user, p) => { const list=permissions(user); return list.includes('*') || list.includes(p); };
  const activeUser = () => {
    if (state.session?.locked || !state.session?.userId) return null;
    const user=getUser(state.session.userId);
    return user?.active && !user.pinSetupRequired && !user.mustChangePin && user.credential?.version===1 ? user : null;
  };
  window.currentUser = activeUser;
  window.currentUserName = () => activeUser()?.name || 'Signed Out';
  window.hasPermission = p => { const user=activeUser(); return !!user && roleAllows(user,p); };
  window.requirePermission = (p, message='You are not authorized to perform this action.') => {
    if (window.hasPermission(p)) return true;
    window.toast?.(message); return false;
  };

  function b64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
  function unb64(value) { const s=String(value||'').replace(/-/g,'+').replace(/_/g,'/'); return Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0)); }
  async function derive(pin, salt, count=iterations) {
    const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(pin)),'PBKDF2',false,['deriveBits']);
    return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unb64(salt),iterations:count},raw,256));
  }
  async function makeVerifier(secret) {
    const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
    return {version:1,algorithm:'PBKDF2-HMAC-SHA-256',iterations,salt,verifier:await derive(secret,salt)};
  }
  async function verify(secret, record) {
    if(!record||record.version!==1||record.algorithm!=='PBKDF2-HMAC-SHA-256'||!Number.isInteger(record.iterations)||record.iterations<100000||record.iterations>1000000||!record.salt||!record.verifier)return false;
    return await derive(secret,record.salt,record.iterations)===record.verifier;
  }
  function persist() { try { localStorage.setItem(key,JSON.stringify(state)); } catch(error) { console.error('[LND auth persistence]',error); throw error; } }
  function lockoutMessage(user) { return 'Too many incorrect attempts. Try again in '+Math.max(1,Math.ceil((user.authLockedUntil-Date.now())/1000))+' seconds.'; }
  function failed(user) {
    user.authFailures=(Number(user.authFailures)||0)+1;
    if(user.authFailures>=5){user.authLockLevel=(Number(user.authLockLevel)||0)+1;user.authLockedUntil=Date.now()+Math.min(lockMaxMs,lockBaseMs*Math.pow(2,user.authLockLevel-1));user.authFailures=0;}
    persist();
  }
  function succeeded(user) { user.authFailures=0;user.authLockedUntil=0;persist(); }
  async function verifyPin(user,pin,{allowLegacy=true}={}) {
    if(user?.credential?.version===1)return verify(pin,user.credential);
    if(allowLegacy&&user?.legacyPinHash){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(pin)));return [...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('')===user.legacyPinHash;}
    return false;
  }
  window.verifyLndUserPin=verifyPin;window.recordLndAuthFailure=failed;window.recordLndAuthSuccess=succeeded;
  window.lndLocalAuthCrypto={makeVerifier,verify,iterations};
  window.lndCredentialFreeState=source=>{const copy=structuredClone(source);copy.session={userId:null,shiftUserId:null,shiftStart:null,locked:true};for(const account of copy.users||[]){for(const field of ['pinHash','legacyPinHash','credential','recoveryVerifier','authFailures','authLockLevel','authLockedUntil'])delete account[field];account.pinSetupRequired=true;account.mustChangePin=true;}return copy;};

  function setupPanel(html) { const list=document.getElementById('authUserList'),field=document.getElementById('authPinField'),button=document.getElementById('authSignIn'),panel=document.getElementById('authSetupPanel'),recovery=document.getElementById('authRecoveryStart');if(list)list.hidden=true;if(field)field.hidden=true;if(button)button.hidden=true;if(recovery)recovery.hidden=true;if(panel){panel.innerHTML=html;panel.hidden=false;} }
  function loginPanel() { const list=document.getElementById('authUserList'),field=document.getElementById('authPinField'),button=document.getElementById('authSignIn'),panel=document.getElementById('authSetupPanel');if(list)list.hidden=false;if(field)field.hidden=false;if(button)button.hidden=false;if(panel){panel.hidden=true;panel.innerHTML='';} }
  function roleName(r) { return r==='sysadmin'?'System Administrator':r==='owner'?'Owner':r==='manager'||r==='admin'?'Manager':'Attendant'; }
  function setSession(user) { state.session=state.session||{};state.session.userId=user.id;state.session.locked=false;if(!state.session.shiftStart||state.session.shiftUserId!==user.id){state.session.shiftStart=Date.now();state.session.shiftUserId=user.id;}state.authBootstrapRequired=false;persist(); }
  async function openPinSetup(user,{bootstrap=false,recoveryMode=false}={}) {
    let proposedCredential=null,proposedRecovery=null,displayRecovery='';
    const title=bootstrap?'Set up the first Owner':'Replace PIN for '+String(user.name||'user');
    setupPanel('<div class="instruction-kicker">'+(bootstrap?'OWNER SETUP':'ACCOUNT SECURITY')+'</div><h2>'+title+'</h2><p>Choose a PIN with at least six digits. This account cannot use business actions until setup is complete.</p><div class="field"><label for="authNewPin">New PIN</label><input id="authNewPin" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div><div class="field" style="margin-top:9px"><label for="authNewPinConfirm">Confirm new PIN</label><input id="authNewPinConfirm" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password"></div><div id="authRecoverySave" class="notice section" hidden><b>Owner recovery code</b><p id="authRecoveryCode" style="font-weight:900;letter-spacing:1px;overflow-wrap:anywhere"></p><label><input id="authRecoveryAck" type="checkbox"> I saved this code somewhere outside the tablet.</label></div><div id="authSetupError" role="alert" hidden></div><button class="primary" id="authSetupSave" type="button">Set PIN</button><button class="secondary section" id="authSetupCancel" type="button">Cancel</button>');
    const error=document.getElementById('authSetupError'),save=document.getElementById('authSetupSave');
    document.getElementById('authSetupCancel').onclick=()=>{if(bootstrap){error.hidden=false;error.textContent='Initial Owner setup must be completed before using this installation.';return;}window.showLndLogin?.(true)};
    save.onclick=async()=>{
      const live=getUser(user.id),pin=document.getElementById('authNewPin').value,confirm=document.getElementById('authNewPinConfirm').value;
      if(!live?.active){error.textContent='This account is no longer active.';error.hidden=false;return;}
      if(!/^\d{6,12}$/.test(pin)){error.textContent='Enter a PIN with 6 to 12 digits.';error.hidden=false;return;}
      if(pin!==confirm){error.textContent='PIN entries do not match.';error.hidden=false;return;}
      if(proposedCredential){if(live.role==='owner'&&(!document.getElementById('authRecoveryAck')?.checked)){error.textContent='Save the recovery code outside the tablet before continuing.';error.hidden=false;return;}
        live.credential=proposedCredential;delete live.legacyPinHash;live.pinSetupRequired=false;live.mustChangePin=false;if(proposedRecovery)live.recoveryVerifier=proposedRecovery;succeeded(live);setSession(live);state.audit=state.audit||[];window.audit?.(recoveryMode?'OWNER_PIN_RECOVERED':'USER_PIN_CHANGED','user',live.id,recoveryMode?'Owner PIN recovered and recovery code rotated':'Required PIN setup completed');persist();document.getElementById('authOverlay').style.display='none';window.syncModalScrollLock?.();window.applyPermissions?.();window.renderAll?.();return;}
      try{proposedCredential=await makeVerifier(pin);if(live.role==='owner'&&(!live.recoveryVerifier||recoveryMode)){displayRecovery=b64(crypto.getRandomValues(new Uint8Array(18))).toUpperCase().match(/.{1,6}/g).join('-');proposedRecovery=await makeVerifier(displayRecovery);document.getElementById('authRecoveryCode').textContent=displayRecovery;document.getElementById('authRecoverySave').hidden=false;save.textContent='Finish Owner Setup';error.hidden=true;return;}save.click();}catch(err){console.error('[LND credential setup]',err);proposedCredential=null;error.textContent='Secure PIN setup is unavailable. Existing records were not changed.';error.hidden=false;}
    };
  }
  function showLogin(lock=false) {
    if(typeof ensureAuth==='function')ensureAuth();state.session=state.session||{};state.session.locked=true;persist();const overlay=document.getElementById('authOverlay');overlay.style.display='flex';window.syncModalScrollLock?.();const list=document.getElementById('authUserList');
    const users=(state.users||[]).filter(user=>user.active);
    if(state.authBootstrapRequired){const owner=(state.users||[]).find(user=>user.role==='owner'&&user.active)||state.users[0];list.innerHTML='';openPinSetup(owner,{bootstrap:true});return;}
    loginPanel();if(!users.some(user=>user.id===selectedUserId))selectedUserId=users[0]?.id;list.innerHTML=users.map(user=>'<button class="auth-user '+(user.id===selectedUserId?'selected':'')+'" data-auth-user="'+String(user.id).replace(/["&<>]/g,'')+'"><b>'+String(user.name||'').replace(/[&<>]/g,'')+'</b> <span class="role-pill">'+roleName(user.role)+'</span></button>').join('');list.querySelectorAll('[data-auth-user]').forEach(button=>button.onclick=()=>{selectedUserId=button.dataset.authUser;showLogin(true)});const pin=document.getElementById('authPin');pin.value='';const selected=getUser(selectedUserId),recovery=document.getElementById('authRecoveryStart');recovery.hidden=!(selected?.role==='owner'&&selected.active&&selected.recoveryVerifier);recovery.onclick=()=>openRecovery(selected);setTimeout(()=>pin.focus(),40);
  }
  async function signIn() {
    const user=getUser(selectedUserId);if(!user||!user.active)return toast('This account is unavailable. Ask an authorized manager or owner.');if(user.authLockedUntil>Date.now())return toast(lockoutMessage(user));
    if(user.pinSetupRequired&&!user.legacyPinHash)return toast('An authorized manager or owner must set up this account PIN.');
    if(!await verifyPin(user,document.getElementById('authPin').value)){failed(user);return toast(user.authLockedUntil>Date.now()?lockoutMessage(user):'Incorrect PIN');}
    succeeded(user);if(user.pinSetupRequired||user.mustChangePin||user.legacyPinHash){await openPinSetup(user);return;}
    setSession(user);document.getElementById('authOverlay').style.display='none';window.syncModalScrollLock?.();window.applyPermissions?.();window.audit?.('USER_SIGNED_IN','user',user.id,user.name+' signed in');persist();window.renderAll?.();window.dispatchEvent(new Event('lnd:authenticated'));
  }
  async function openRecovery(user) {
    if(!user?.active||user.role!=='owner'||!user.recoveryVerifier)return;setupPanel('<div class="instruction-kicker">OWNER RECOVERY</div><h2>Recover Owner PIN</h2><p>Enter the recovery code saved outside this tablet.</p><div class="field"><label for="authRecoveryInput">Recovery code</label><input id="authRecoveryInput" type="password" autocomplete="off"></div><div id="authRecoveryError" role="alert" hidden></div><button id="authRecoveryVerify" type="button" class="primary">Verify recovery code</button><button id="authRecoveryCancel" type="button" class="secondary section">Cancel</button>');
    document.getElementById('authRecoveryCancel').onclick=()=>showLogin(true);document.getElementById('authRecoveryVerify').onclick=async()=>{if(user.authLockedUntil>Date.now())return toast(lockoutMessage(user));const secret=document.getElementById('authRecoveryInput').value.trim();if(!await verify(secret,user.recoveryVerifier)){failed(user);const e=document.getElementById('authRecoveryError');e.textContent=user.authLockedUntil>Date.now()?lockoutMessage(user):'Recovery code is invalid.';e.hidden=false;return;}succeeded(user);await openPinSetup(user,{recoveryMode:true});};
  }
  window.showLndLogin=showLogin;window.signIn=signIn;window.showLogin=showLogin;
  document.getElementById('authSignIn').onclick=signIn;document.getElementById('authPin').onkeydown=event=>{if(event.key==='Enter')signIn();};document.getElementById('sessionMenuBtn').onclick=()=>window.openLndSession?.();
})();

/* Action-boundary and compatibility layer. */
(() => {
  const key='lndPublicDemo';let pendingRestoreUntil=0,pendingRestoreApproval=null;const consumedGrantTokens=new Set();
  const user=()=>window.currentUser?.()||null;
  const permitted=p=>!!user()&&!!window.hasPermission?.(p);
  const deny=()=>window.toast?.('This action requires an authorized, unlocked account.');
  const roleName=r=>r==='sysadmin'?'System Administrator':r==='owner'?'Owner':r==='manager'||r==='admin'?'Manager':'Attendant';
  const safeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const permissions={sysadmin:['*'],owner:['transactions.create','transactions.amend','transactions.cancel','discounts.approve','customers.edit','machines.configure','machines.out_of_service','inventory.receive','inventory.adjust','inventory.configure','inventory.reset','inventory.reconcile','reports.view','audit.view','backups.export','backups.restore','app.reset','system.repair','users.manage_manager','users.manage_attendant'],manager:['transactions.create','transactions.amend','transactions.cancel','discounts.approve','customers.edit','machines.out_of_service','inventory.receive','inventory.adjust','reports.view','audit.view','users.manage_attendant'],attendant:['transactions.create','customers.view','customers.edit','machines.operate','inventory.view']};
  const allows=(u,p)=>(permissions[u?.role==='admin'?'manager':u?.role]||[]).includes('*')||(permissions[u?.role==='admin'?'manager':u?.role]||[]).includes(p);
  async function verifyFresh(id,pin,permission){
    const u=(state.users||[]).find(x=>x.id===id&&x.active);if(!u||!allows(u,permission)||u.authLockedUntil>Date.now()||u.pinSetupRequired||u.mustChangePin||u.credential?.version!==1)return null;
    if(!await window.verifyLndUserPin?.(u,pin)){window.recordLndAuthFailure?.(u);return null;}window.recordLndAuthSuccess?.(u);localStorage.setItem(key,JSON.stringify(state));return u;
  }
  function freshApproval(permission,title,options={}){
    return new Promise(resolve=>{
      const eligible=(state.users||[]).filter(u=>u.active&&allows(u,permission)&&u.id!==options.excludeUserId&&!(permission==='customers.edit'&&u.role==='attendant'));if(!eligible.length)return resolve(null);
      window.openModal(`<div class="instruction-kicker">SECURITY APPROVAL</div><h2>${safeText(title)}</h2><div class="field"><label>Approver</label><select id="laApprover">${eligible.map(u=>`<option value="${safeText(u.id)}">${safeText(u.name)} · ${roleName(u.role)}</option>`).join('')}</select></div><div class="field"><label>PIN</label><input id="laPin" type="password" inputmode="numeric" autocomplete="off"></div><div id="laErr" role="alert" hidden>Incorrect PIN or insufficient permission.</div><div class="actions"><button class="primary" id="laOK">Approve</button><button class="secondary" id="laCancel">Cancel</button></div>`);
      setTimeout(()=>{const ok=document.getElementById('laOK');if(!ok)return resolve(null);ok.onclick=async()=>{const approver=await verifyFresh(document.getElementById('laApprover').value,document.getElementById('laPin').value,permission);if(!approver){document.getElementById('laErr').hidden=false;return}const actor=user();if(!actor||options.expectedActorId&&actor.id!==options.expectedActorId){window.closeModal(null);return resolve(null)}const grant={actorId:actor.id,approverId:approver.id,permission,token:crypto.randomUUID()};window.closeModal('APPROVED');resolve(grant)};document.getElementById('laCancel').onclick=()=>{window.closeModal(null);resolve(null)}},0);
    });
  }
  window.lndFreshApproval=freshApproval;
  window.lndApprovalOptions=(permission,id='lndApprover')=>{
    const eligible=(state.users||[]).filter(u=>u.active&&allows(u,permission)&&!(permission==='customers.edit'&&u.role==='attendant')&&!u.pinSetupRequired&&!u.mustChangePin&&u.credential?.version===1);
    return `<select id="${safeText(id)}" aria-label="Approver">${eligible.map(u=>`<option value="${safeText(u.id)}">${safeText(u.name)} · ${roleName(u.role)}</option>`).join('')}</select>`;
  };
  window.lndRecordApproval=(grant,action='')=>{if(!grant||grant.actorId!==user()?.id||!grant.token||consumedGrantTokens.has(grant.token))return false;consumedGrantTokens.add(grant.token);window._lndPendingApproval={...grant,action};return true};
  const baseAudit=window.audit;
  window.audit=function(action,type,id,description,reason=''){
    const actor=user(),pending=window._lndPendingApproval;window._lndPendingApproval=null;
    const expected={ 'transactions.cancel':'TRANSACTION_CANCELLED','transactions.amend':'TRANSACTION_AMENDED','system.repair':'LOAD_PROGRESS_CORRECTED','discounts.approve':'DISCOUNT_APPROVED','inventory.reset':'TRANSACTION_CANCELLED','app.reset':'APPLICATION_RESET','backups.export':'BACKUP_EXPORTED','backups.restore':'BACKUP_RESTORED','users.manage_attendant':'USER_CREATED','users.manage_manager':'USER_UPDATED','customers.edit':'CUSTOMER_UPDATED' };
    const approval=pending&&pending.actorId===actor?.id&&(pending.action?pending.action===action:expected[pending.permission]===action)?pending:null;
    if(approval)window._approvalBy=(state.users||[]).find(x=>x.id===approval.approverId)?.name||'';
    baseAudit?.(action,type,id,description,reason);window._approvalBy='';
    const row=state.audit?.[state.audit.length-1];if(row){row.actorId=actor?.id||null;row.actorName=actor?.name||'Signed Out';if(approval){const approver=(state.users||[]).find(x=>x.id===approval.approverId);row.approverId=approver?.id||null;row.approverName=approver?.name||'';row.approvedBy=row.approverName;}}
  };
  window.openLndSession=()=>{
    const active=user();if(!active)return window.showLndLogin?.(true);
    const p=window.openModal(`<h2>Session · ${safeText(active.name)}</h2><p>${roleName(active.role)}</p><div class="actions"><button id="laSwitch" class="secondary">Switch account</button><button id="laLock" class="secondary">Lock</button><button id="laSignOut" class="secondary danger">Sign out</button><button id="laClose" class="secondary">Close</button></div>`);
    setTimeout(()=>{for(const [id,v] of [['laSwitch','switch'],['laLock','lock'],['laSignOut','end'],['laClose',null]])document.getElementById(id).onclick=()=>window.closeModal(v)},0);
    Promise.resolve(p).then(v=>{if(v==='switch'||v==='lock')window.showLndLogin?.(true);if(v==='end'){state.session={userId:null,shiftStart:null,shiftUserId:null,locked:true};window.audit?.('USER_SIGNED_OUT','user',active.id,`${active.name} signed out`);localStorage.setItem(key,JSON.stringify(state));window.showLndLogin?.(true)}});
  };
  const button=(id,handler)=>{const el=document.getElementById(id);if(el)el.onclick=handler};
  const verifyFreshForActive=async permission=>{
    const actor=user();if(!actor||!allows(actor,permission))return deny();
    const grant=await freshApproval(permission,'Verify '+permission.replaceAll('.',' '));if(!grant||grant.actorId!==user()?.id||!allows(user(),permission))return false;return grant;
  };
  button('exportBackup',async()=>{
    if(!user()||!allows(user(),'backups.export'))return deny();const grant=await verifyFreshForActive('backups.export');if(!grant)return;
    const copy=window.lndCredentialFreeState(state);
    const payload={app:'Laba Nice Day',appVersion:'16.5.13-dev.2.2.13',schemaVersion:copy.schemaVersion||1,exportedAt:new Date().toISOString(),data:copy};const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));a.href=url;a.download=`laba-nice-day-backup-${Date.now()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);window.lndRecordApproval(grant,'BACKUP_EXPORTED');window.audit?.('BACKUP_EXPORTED','system','browser','Credential-free browser backup exported');window.save?.();
  });
  button('resetDemo',async()=>{
    if(!user()||!allows(user(),'app.reset'))return deny();const actorId=user().id,grant=await verifyFreshForActive('app.reset');if(!grant)return;if(!confirm('Reset all application data on this device? This cannot be undone.'))return;if(grant.actorId!==user()?.id||!allows(user(),'app.reset'))return deny();
    window.lndRecordApproval(grant,'APPLICATION_RESET');
    window.audit?.('APPLICATION_RESET','system','browser','Application reset authorized');localStorage.removeItem(key);try{const req=indexedDB.deleteDatabase('lndPaymentProofsV1');req.onsuccess=req.onerror=req.onblocked=()=>location.reload()}catch{location.reload()}
  });
  const csvExports={exportDetailsCsv:{permission:'reports.view',exporter:window.exportDetailsCsv},exportAuditCsv:{permission:'audit.view',exporter:window.exportAuditCsv},exportSalesCsv:{permission:'reports.view',exporter:window.exportSalesCsv},exportCollectionsCsv:{permission:'reports.view',exporter:window.exportCollectionsCsv}};
  for(const [id,config] of Object.entries(csvExports)){const guarded=async()=>{if(!user()||!allows(user(),config.permission))return deny();const grant=await freshApproval(config.permission,'Verify '+id);if(!grant||grant.actorId!==user()?.id||!allows(user(),config.permission))return;if(typeof config.exporter==='function'){config.exporter();window.lndRecordApproval(grant,'CSV_EXPORTED');window.audit?.('CSV_EXPORTED','system',id,'Sensitive CSV export completed');localStorage.setItem(key,JSON.stringify(state))}};window[id]=guarded;button(id,guarded)}
  button('restoreBackup',async()=>{if(!user()||!allows(user(),'backups.restore'))return deny();const grant=await verifyFreshForActive('backups.restore');if(!grant)return;pendingRestoreApproval=grant;pendingRestoreUntil=Date.now()+60000;document.getElementById('restoreFile')?.click()});
  const repairDataHandler=document.getElementById('repairData')?.onclick;button('repairData',async()=>{if(!user()||!allows(user(),'system.repair'))return deny();const grant=await verifyFreshForActive('system.repair');if(!grant)return;window.lndRecordApproval(grant,'DATA_RECONCILED');repairDataHandler?.()});const repairInstallHandler=document.getElementById('repairInstallation')?.onclick;button('repairInstallation',async()=>{if(!user()||!allows(user(),'system.repair'))return deny();const grant=await verifyFreshForActive('system.repair');if(!grant)return;repairInstallHandler?.();window.lndRecordApproval(grant,'INSTALLATION_CHECKED');window.audit?.('INSTALLATION_CHECKED','system','browser','Installation integrity check completed');localStorage.setItem(key,JSON.stringify(state))});
  const safeRestoreHandler=async e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;const grant=pendingRestoreApproval;pendingRestoreApproval=null;if(!pendingRestoreUntil||pendingRestoreUntil<Date.now()||!grant||grant.actorId!==user()?.id||!user()||!allows(user(),'backups.restore')){pendingRestoreUntil=0;window.toast?.('Restore authorization is required');return;}pendingRestoreUntil=0;const previous=structuredClone(state),previousStored=localStorage.getItem(key);
    try{const payload=JSON.parse(await file.text()),candidate=window.validateBackupData?.(payload);if(!candidate)throw Error('Backup validation failed');const importedUsers=Array.isArray(candidate.users)?candidate.users:[],seenIds=new Set(),validRoles=new Set(['sysadmin','owner','manager','admin','attendant']);for(const imported of importedUsers){if(typeof imported.id!=='string'||!imported.id||seenIds.has(imported.id))throw Error('Backup user identities are missing or duplicated');if(!validRoles.has(imported.role))throw Error('Backup user role is invalid');seenIds.add(imported.id);}const local=new Map((previous.users||[]).map(u=>[u.id,u]));
      candidate.users=(candidate.users||[]).map(imported=>{const next={...imported};for(const k of ['pinHash','legacyPinHash','credential','recoveryVerifier','authFailures','authLockLevel','authLockedUntil'])delete next[k];const existing=local.get(next.id);if(existing){for(const k of ['credential','legacyPinHash','pinHash','recoveryVerifier','authFailures','authLockLevel','authLockedUntil'])if(existing[k]!==undefined)next[k]=existing[k];next.role=existing.role;next.active=existing.active;next.name=existing.name;next.pinSetupRequired=existing.pinSetupRequired;next.mustChangePin=existing.mustChangePin;delete next.restorePinSetupRequired;}else{next.pinSetupRequired=true;next.mustChangePin=true;next.restorePinSetupRequired=true;}return next;});for(const existing of previous.users||[])if(!candidate.users.some(u=>u.id===existing.id))candidate.users.push(structuredClone(existing));
      candidate.authBootstrapRequired=false;candidate.authDefaultsVersion=6;candidate.session={userId:user().id,shiftStart:previous.session?.shiftStart||null,shiftUserId:previous.session?.shiftUserId||null,locked:false};state=candidate;window.ensureCoreState?.();if(typeof window.LNDRestoreMigrations?.inventoryV15!=='function')throw Error('Inventory migration is unavailable');window.LNDRestoreMigrations.inventoryV15();state.audit=Array.isArray(state.audit)?state.audit:[];window.lndRecordApproval(grant,'BACKUP_RESTORED');window.audit?.('BACKUP_RESTORED','system','browser','Credential-free backup restored');const serialized=JSON.stringify(state);localStorage.setItem(key,serialized);window.reinitializeLNDInventoryAfterRestore?.();window.renderAll?.();setTimeout(()=>window.toast?.('Backup restored; imported accounts need authorized PIN setup.'),700);
    }catch(err){state=previous;try{if(previousStored===null)localStorage.removeItem(key);else localStorage.setItem(key,previousStored)}catch{}console.error('[LND restore]',err);const message=err instanceof SyntaxError?'Invalid backup file':/schema .*not supported/i.test(err.message)?err.message:'Restore failed; existing data was preserved. Previous credentials remain intact.';setTimeout(()=>window.toast?.(message),700)}
  };
  document.getElementById('restoreFile').onchange=safeRestoreHandler;window.restoreBackupFile=safeRestoreHandler;
  const priorApplyPermissions=window.applyPermissions;
  window.applyPermissions=function(){priorApplyPermissions?.();const actor=user();const section=document.getElementById('usersAccessSection');if(section&&actor?.role==='manager'&&window.hasPermission?.('users.manage_attendant'))section.style.display='grid';};
  const priorAllowedSettingsTabs=window.allowedSettingsTabs;
  if(typeof priorAllowedSettingsTabs==='function')window.allowedSettingsTabs=function(){const tabs=priorAllowedSettingsTabs();if(window.hasPermission?.('users.manage_attendant'))tabs.add('access');return tabs};
  window.renderUsers=function(){const root=document.getElementById('userAdminList');if(!root)return;const actor=user();root.innerHTML=(state.users||[]).map(target=>{const importedSetup=!!target.restorePinSetupRequired&&['owner','sysadmin'].includes(actor?.role),managed=target.id!==actor?.id&&(canManage(actor,target.role)||importedSetup),status=target.active?'Active':'Inactive',pinLabel=target.pinSetupRequired||target.mustChangePin?'Set PIN':'Reset PIN';return `<div class="user-row" data-user-row="${safeText(target.id)}"><div><b>${safeText(target.name)}</b> <span class="role-pill">${roleName(target.role)}</span><div style="font-size:12px;color:var(--muted)">${status}${target.pinSetupRequired?' · PIN setup required':''}</div></div><div class="actions">${managed?`<button class="secondary" data-user-edit="${safeText(target.id)}">Edit</button><button class="secondary" data-user-toggle="${safeText(target.id)}">${target.active?'Deactivate':'Reactivate'}</button><button class="secondary" data-user-reset="${safeText(target.id)}">${pinLabel}</button>`:''}</div></div>`}).join('');root.querySelectorAll('[data-user-edit]').forEach(b=>b.onclick=()=>window.editUser?.(b.dataset.userEdit));root.querySelectorAll('[data-user-toggle]').forEach(b=>b.onclick=()=>window.toggleLndUser?.(b.dataset.userToggle));root.querySelectorAll('[data-user-reset]').forEach(b=>b.onclick=()=>window.resetLndUserPin?.(b.dataset.userReset));};
  const canManage=(actor,target)=>actor?.role==='sysadmin'||(actor?.role==='owner'&&['manager','admin','attendant','owner'].includes(target))||(['manager','admin'].includes(actor?.role)&&target==='attendant');
  window.toggleLndUser=async id=>{const actor=user(),target=(state.users||[]).find(x=>x.id===id);if(!actor||!target||!canManage(actor,target.role))return deny();const permission=target.role==='attendant'?'users.manage_attendant':'users.manage_manager',grant=await freshApproval(permission,'Verify account status change',{expectedActorId:actor.id});if(!grant||grant.actorId!==user()?.id||!window.hasPermission?.(permission)||!canManage(user(),target.role))return deny();if(target.role==='owner'&&target.active&&(state.users||[]).filter(x=>x.active&&x.role==='owner').length<=1)return window.toast?.('The last active owner cannot be deactivated');if(!confirm(`${target.active?'Deactivate':'Reactivate'} ${target.name}?`))return;if(grant.actorId!==user()?.id||!canManage(user(),target.role))return deny();const action=target.active?'USER_DEACTIVATED':'USER_REACTIVATED';if(!window.lndRecordApproval(grant,action))return deny();target.active=!target.active;if(!target.active&&state.session?.userId===id)state.session.locked=true;window.audit?.(action,'user',id,`${target.name} ${target.active?'reactivated':'deactivated'}`);localStorage.setItem(key,JSON.stringify(state));window.renderUsers?.();window.applyPermissions?.();if(!user())window.showLndLogin?.(true)};
  window.editUser=async id=>{const actor=user(),target=(state.users||[]).find(x=>x.id===id);if(!actor||!target||!canManage(actor,target.role)||id===actor.id)return deny();const permission=target.role==='attendant'?'users.manage_attendant':'users.manage_manager',grant=await freshApproval(permission,'Verify account profile change',{expectedActorId:actor.id});if(!grant||grant.actorId!==user()?.id||!window.hasPermission?.(permission)||!canManage(user(),target.role))return deny();const modal=window.openModal(`<h2>Edit ${safeText(target.name)}</h2><div class="field"><label>Name</label><input id="laName" value="${safeText(target.name)}"></div><div class="field"><label>Role</label><select id="laRole" ${id===actor.id?'disabled':''}>${['attendant','manager','owner','sysadmin'].filter(r=>r===target.role||canManage(actor,r)).map(r=>`<option value="${r}" ${r===target.role?'selected':''}>${roleName(r)}</option>`).join('')}</select></div><div class="actions"><button id="laSave" class="primary">Save</button><button id="laCancel" class="secondary">Cancel</button></div>`);setTimeout(()=>{document.getElementById('laSave').onclick=()=>window.closeModal(true);document.getElementById('laCancel').onclick=()=>window.closeModal(false)},0);if(!await modal)return;const name=document.getElementById('laName').value.trim(),role=document.getElementById('laRole').value;if(!name||(!canManage(actor,role)&&role!==target.role))return window.toast?.('Invalid user update');if(target.role==='owner'&&role!=='owner'&&target.active&&(state.users||[]).filter(x=>x.active&&x.role==='owner').length<=1)return window.toast?.('The last active owner cannot be demoted');if(grant.actorId!==user()?.id||!state.users.includes(target)||!canManage(user(),target.role)||!window.lndRecordApproval(grant,'USER_UPDATED'))return deny();const oldRole=target.role;target.name=name;target.role=role;window.audit?.('USER_UPDATED','user',id,`Updated ${name}${oldRole!==role?' · '+roleName(oldRole)+' → '+roleName(role):''}`);localStorage.setItem(key,JSON.stringify(state));window.renderUsers?.();window.applyPermissions?.()};
  window.resetLndUserPin=async id=>{const actor=user(),target=(state.users||[]).find(x=>x.id===id),importedSetup=!!target?.restorePinSetupRequired&&['owner','sysadmin'].includes(actor?.role);if(!actor||!target||!(canManage(actor,target.role)||importedSetup)||(target.role==='owner'&&(target.id===actor.id||actor.role!=='owner')&&!importedSetup))return deny();const perm=target.role==='attendant'?'users.manage_attendant':'users.manage_manager';if(!window.hasPermission?.(perm))return deny();const p=window.openModal(`<h2>${target.pinSetupRequired||target.mustChangePin?'Set':'Reset'} PIN · ${safeText(target.name)}</h2><div class="field"><label>New PIN (6–12 digits)</label><input id="laResetPin" type="password" inputmode="numeric" maxlength="12"></div><div class="field"><label>Reason</label><input id="laResetReason" maxlength="200"></div><div class="actions"><button id="laResetSave" class="primary">Continue</button><button id="laResetCancel" class="secondary">Cancel</button></div>`);setTimeout(()=>{document.getElementById('laResetSave').onclick=()=>window.closeModal({pin:document.getElementById('laResetPin').value,reason:document.getElementById('laResetReason').value.trim()});document.getElementById('laResetCancel').onclick=()=>window.closeModal(null)},0);const values=await p;if(!values)return;if(!/^\d{6,12}$/.test(values.pin)||!values.reason)return window.toast?.('Enter a six digit PIN and reason');const approvalOptions={expectedActorId:actor.id,...(target.role==='owner'&&!importedSetup?{excludeUserId:actor.id}:{})},grant=await freshApproval(perm,'Verify credential setup or reset',approvalOptions);if(!grant||grant.actorId!==user()?.id)return deny();const credential=await window.lndLocalAuthCrypto.makeVerifier(values.pin);if(grant.actorId!==user()?.id||!state.users.includes(target)||!(canManage(user(),target.role)||target.restorePinSetupRequired&&['owner','sysadmin'].includes(user()?.role))||!window.lndRecordApproval(grant,'USER_PIN_RESET'))return deny();target.credential=credential;delete target.pinHash;delete target.legacyPinHash;delete target.recoveryVerifier;delete target.restorePinSetupRequired;target.pinSetupRequired=false;target.mustChangePin=true;window.audit?.('USER_PIN_RESET','user',id,`PIN reset for ${target.name}`,values.reason);localStorage.setItem(key,JSON.stringify(state));window.renderUsers?.()};
  window.addUser=async()=>{const actor=user();if(!actor||!['sysadmin','owner','manager','admin'].includes(actor.role))return deny();const roles=['attendant'];if(['owner','sysadmin'].includes(actor.role))roles.push('manager');if(actor.role==='sysadmin')roles.push('owner','sysadmin');const p=window.openModal(`<h2>Add User</h2><div class="field"><label>Name</label><input id="laName"></div><div class="field"><label>Role</label><select id="laRole">${roles.map(r=>`<option value="${r}">${roleName(r)}</option>`).join('')}</select></div><div class="actions"><button id="laAdd" class="primary">Add</button><button id="laCancel" class="secondary">Cancel</button></div>`);setTimeout(()=>{document.getElementById('laAdd').onclick=()=>window.closeModal(true);document.getElementById('laCancel').onclick=()=>window.closeModal(false)},0);if(!await p)return;const name=document.getElementById('laName').value.trim(),role=document.getElementById('laRole').value;if(!name||!roles.includes(role))return window.toast?.('Enter a valid name and role');const permission=role==='attendant'?'users.manage_attendant':'users.manage_manager',grant=await freshApproval(permission,'Verify new account creation',{expectedActorId:actor.id});if(!grant||grant.actorId!==user()?.id||!['sysadmin','owner','manager','admin'].includes(user().role)||!window.lndRecordApproval(grant,'USER_CREATED'))return deny();const id='user-'+crypto.randomUUID();state.users.push({id,name,role,active:true,pinSetupRequired:true,mustChangePin:true,createdAt:Date.now()});window.audit?.('USER_CREATED','user',id,`${name} created; set a PIN at first use`);localStorage.setItem(key,JSON.stringify(state));window.renderUsers?.()};
  document.getElementById('addUserBtn').onclick=()=>window.addUser();
  // Preserve an already-authenticated session on refresh. Invalid/deactivated
  // identities and unfinished PIN setup are locked without discarding drafts.
  if(user()){document.getElementById('authOverlay').style.display='none';window.applyPermissions?.();window.renderAll?.();}
  else window.showLndLogin?.(true);
})();

/* Legacy approver-PIN fields now verify an authorized user and are consumed once. */
window.validateApprovalPin=async(pin,permission='transactions.cancel',approverId='')=>{
  const acting=window.currentUser?.();if(!acting||!String(pin||'')){window._lndPendingApproval=null;return false;}
  const rolePerms={sysadmin:['*'],owner:['transactions.cancel','transactions.amend','discounts.approve','system.repair','inventory.reset'],manager:['transactions.cancel','transactions.amend','discounts.approve']};
  const candidates=(state.users||[]).filter(u=>u.active&&(!approverId||u.id===approverId)&&!u.pinSetupRequired&&!u.mustChangePin&&u.credential?.version===1&&((rolePerms[u.role]||[]).includes('*')||(rolePerms[u.role]||[]).includes(permission)));
  for(const approver of candidates){
    if(approver.authLockedUntil>Date.now())continue;
    const ok=await window.verifyLndUserPin?.(approver,pin);if(!ok){window.recordLndAuthFailure?.(approver);continue;}
    window.recordLndAuthSuccess?.(approver);
    window._lndPendingApproval={actorId:acting.id,approverId:approver.id,permission,token:crypto.randomUUID()};
    return true;
  }
  window._lndPendingApproval=null;return false;
};

window.passcodeApproval=async(title,body,actionLabel='Approve')=>{
  const text=String(title||'').toLowerCase();
  const permission=text.includes('restore')?'backups.restore':text.includes('customer identity')?'customers.edit':text.includes('discount')?'discounts.approve':text.includes('amend')?'transactions.amend':text.includes('cancel')?'transactions.cancel':text.includes('repair')||text.includes('progress')?'system.repair':null;
  if(!permission||permission==='backups.restore'&&(!user()||!allows(user(),'backups.restore')))return null;
  const grant=await window.lndFreshApproval?.(permission,title||'Restricted action');
  if(!grant)return null;window.lndRecordApproval?.(grant,permission==='customers.edit'?'CUSTOMER_UPDATED':'');return 'APPROVED';
};
