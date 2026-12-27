import { BackupDeviceAuth } from './backup-device-auth.mjs';

/* Bridges provider-neutral GoogleDriveAdapter calls to the DEV-only Worker auth service. */
export class BackupWorkerGoogleTokenProvider {
  constructor({workerUrl,fetchImpl=globalThis.fetch,indexedDB=globalThis.indexedDB,crypto=globalThis.crypto}={}){this.device=new BackupDeviceAuth({workerUrl,fetchImpl,indexedDB,crypto});}
  async hasUsableToken(){try{const s=await this.device.status();return s.paired===true&&s.authorized===true}catch{return false}}
  async status(){return this.device.status()}
  async cloudOperation(action,payload){return this.device.cloudOperation(action,payload)}
  async cloudDownload(fileId){return this.device.cloudDownload(fileId)}
  async localDatasetId(){return this.device.localDatasetId()}
  async confirmDataset(datasetId){return this.device.confirmDataset(datasetId)}
  async revoke(){await this.device.disconnectLocal()}
}
