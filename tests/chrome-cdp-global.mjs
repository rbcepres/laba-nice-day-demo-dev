import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const chrome = process.env.LND_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export default async function globalSetup() {
  const profile = await mkdtemp(path.join(os.tmpdir(), 'lnd-playwright-chrome-'));
  const child = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-background-networking',
    '--enable-logging=stderr', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-6000); });
  const portFile = path.join(profile, 'DevToolsActivePort');
  const started = Date.now();
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Chrome CDP startup exceeded 10 seconds. ${stderr.slice(-1200)}`)), 10000);
      const check = async () => {
        try {
          const [value] = (await readFile(portFile, 'utf8')).split('\n');
          clearTimeout(timer);
          resolve(value);
        } catch {
          if (child.exitCode !== null) {
            clearTimeout(timer);
            reject(new Error(`Chrome exited ${child.exitCode} before opening CDP. ${stderr.slice(-1200)}`));
          } else setTimeout(check, 100);
        }
      };
      check();
    });
    process.env.LND_CHROME_CDP_ENDPOINT = `http://127.0.0.1:${port}`;
    process.env.LND_CHROME_CDP_STARTUP_MS = String(Date.now() - started);
  } catch (error) {
    child.kill('SIGTERM');
    await rm(profile, { recursive: true, force: true });
    throw error;
  }

  return async () => {
    if (child.exitCode === null && !child.killed) {
      child.kill('SIGTERM');
      await Promise.race([
        new Promise(resolve => child.once('exit', resolve)),
        new Promise(resolve => setTimeout(resolve, 3000))
      ]);
    }
    await rm(profile, { recursive: true, force: true });
  };
}
