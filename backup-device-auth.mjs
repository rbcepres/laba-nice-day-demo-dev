/* DEV Worker device proof-of-possession; private ECDSA key remains non-extractable in IndexedDB. */
const enc=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(String(s).length/4)*4,'=')),c=>c.charCodeAt(0));
const canonical=value=>Array.isArray(value)?`[${value.map(canonical).join(',')}]`:value&&typeof value==='object'?`{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`:JSON.stringify(value);
export class BackupDeviceAuth {
  constructor({workerUrl,fetchImpl=globalThis.fetch,indexedDB=globalThis.indexedDB,crypto=globalThis.crypto,dbName='lndBackupDeviceAuthV1'}={}) {
    if(!workerUrl||!fetchImpl||!indexedDB||!crypto?.subtle)throw new Error('Backup Worker URL, fetch, IndexedDB and Web Crypto are required');
    this.base=String(workerUrl).replace(/\/$/,'');this.fetch=fetchImpl;this.idb=indexedDB;this.crypto=crypto;this.dbName=dbName;
  }
  async db(){return new Promise((resolve,reject)=>{const r=this.idb.open(this.dbName,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('device'))r.result.createObjectStore('device',{keyPath:'id'})};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||new Error('Device authorization storage unavailable'))})}
  async read(){const db=await this.db();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('device','readonly'),r=tx.objectStore('device').get('current');r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})}finally{db.close()}}
  async write(value){const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('device','readwrite');tx.objectStore('device').put({id:'current',...value});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Device authorization could not be stored'))})}finally{db.close()}}
  async request(path,options={}){const response=await this.fetch(`${this.base}${path}`,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||`Backup Worker request failed (${response.status})`)}const type=response.headers?.get?.('Content-Type')||'';return type.includes('application/json')?response.json():response.blob()}
  async pair(pairingCode,label='LND tablet',datasetId){
    const pair=await this.crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
    const publicJwk=await this.crypto.subtle.exportKey('jwk',pair.publicKey);
    const local=await this.read(),dataset=datasetId||local?.datasetId||this.crypto.randomUUID();
    const result=await this.request('/device/pair',{method:'POST',body:JSON.stringify({code:pairingCode,publicJwk,label,datasetId:dataset})});
    await this.write({deviceId:result.deviceId,privateKey:pair.privateKey,datasetId:result.datasetId,restoreRequired:result.restoreRequired===true,createdAt:new Date().toISOString()});return result;
  }
  async localDatasetId(){const current=await this.read();if(current?.datasetId)return current.datasetId;const datasetId=this.crypto.randomUUID();await this.write({...current,datasetId});return datasetId}
  async signedRequest(device,path,action,payload={}){
    const challenge=await this.request(`/device/challenge?deviceId=${encodeURIComponent(device.deviceId)}&action=${encodeURIComponent(action)}`,{method:'GET'});
    const raw=new TextDecoder().decode(unb64(challenge.challenge));
    const body={...payload,deviceId:device.deviceId,challenge:challenge.challenge};
    const bodyDigest=b64(await this.crypto.subtle.digest('SHA-256',enc.encode(canonical(body))));
    const signature=await this.crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},device.privateKey,enc.encode(`LND-DEVICE-REQUEST-V2|POST|${path}|${raw}|${bodyDigest}`));
    return this.request(path,{method:'POST',body:JSON.stringify({...body,signature:b64(signature)})});
  }
  async status(){const device=await this.read();if(!device?.deviceId||!device.privateKey)return {paired:false,authorized:false};return {...await this.signedRequest(device,'/device/status','status'),paired:true};}
  async cloudOperation(action,payload={}){const device=await this.read();if(!device?.deviceId||!device.privateKey)throw new Error('This tablet is not paired with the DEV backup service.');return this.signedRequest(device,`/device/drive/${action}`,action,payload)}
  async cloudDownload(fileId){const device=await this.read();if(!device?.deviceId||!device.privateKey)throw new Error('This tablet is not paired with the DEV backup service.');return this.signedRequest(device,'/device/drive/download','download',{fileId})}
  async confirmDataset(datasetId){return this.cloudOperation('confirm-restore',{datasetId})}
  async isPaired(){const d=await this.read();return !!(d?.deviceId&&d?.privateKey)}
  async disconnectLocal(){const db=await this.db();try{await new Promise((resolve,reject)=>{const tx=db.transaction('device','readwrite');tx.objectStore('device').delete('current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
}
