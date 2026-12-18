import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const chrome = process.env.LND_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const startupTimeoutMs = Number(process.env.LND_CHROME_STARTUP_TIMEOUT_MS || 45000);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const tail = value => value.slice(-4000);

async function diagnostics({ child, stdout, stderr, profile, args, spawnError, portFile }) {
  let profileInfo = 'unavailable';
  let portInfo = 'not created';
  try {
    const info = await stat(profile);
    profileInfo = `mode=${(info.mode & 0o777).toString(8)} uid=${info.uid} gid=${info.gid}`;
  } catch (error) { profileInfo = `${error.code}: ${error.message}`; }
  try { portInfo = JSON.stringify((await readFile(portFile, 'utf8')).slice(0, 500)); }
  catch (error) { portInfo = `${error.code}: ${error.message}`; }
  return [
    `Chrome: ${chrome}`,
    `Arguments: ${args.join(' ')}`,
    `Profile: ${profile} (${profileInfo})`,
    `DevToolsActivePort: ${portInfo}`,
    `Process exit=${child.exitCode} signal=${child.signalCode} killed=${child.killed}`,
    spawnError ? `Spawn error: ${spawnError.stack || spawnError}` : '',
    `stdout tail:\n${tail(stdout) || '(empty)'}`,
    `stderr tail:\n${tail(stderr) || '(empty)'}`
  ].filter(Boolean).join('\n');
}

export default async function globalSetup() {
  const executable = await stat(chrome).catch(error => {
    throw new Error(`Chrome executable is unavailable: ${chrome} (${error.code}: ${error.message})`);
  });
  if (!(executable.mode & 0o111)) throw new Error(`Chrome executable is not executable: ${chrome}`);

  const profile = await mkdtemp(path.join(os.tmpdir(), 'lnd-playwright-chrome-'));
  const args = [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-background-networking',
    '--disable-extensions', '--no-first-run', '--no-default-browser-check',
    '--enable-logging=stderr', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'
  ];
  const child = spawn(chrome, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  let spawnError = null;
  child.stdout.on('data', chunk => { stdout = (stdout + chunk.toString()).slice(-6000); });
  child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-6000); });
  child.once('error', error => { spawnError = error; });
  const portFile = path.join(profile, 'DevToolsActivePort');
  const started = Date.now();
  let port = null;

  try {
    while (Date.now() - started < startupTimeoutMs) {
      if (spawnError) throw spawnError;
      if (child.exitCode !== null || child.signalCode !== null) throw new Error('Chrome exited before CDP became ready');
      try {
        const [value] = (await readFile(portFile, 'utf8')).split('\n');
        const parsed = Number(value);
        if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
          const response = await fetch(`http://127.0.0.1:${parsed}/json/version`, { signal: AbortSignal.timeout(2000) });
          if (response.ok) {
            const version = await response.json();
            if (version.Browser && version.webSocketDebuggerUrl) { port = parsed; break; }
          }
        }
      } catch {
        // Chrome can create DevToolsActivePort before its HTTP endpoint is ready.
      }
      await delay(250);
    }
    if (!port) throw new Error(`Chrome CDP endpoint did not become ready within ${startupTimeoutMs} ms`);
    process.env.LND_CHROME_CDP_ENDPOINT = `http://127.0.0.1:${port}`;
    process.env.LND_CHROME_CDP_STARTUP_MS = String(Date.now() - started);
  } catch (error) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    await Promise.race([new Promise(resolve => child.once('exit', resolve)), delay(3000)]);
    const detail = await diagnostics({ child, stdout, stderr, profile, args, spawnError, portFile });
    await rm(profile, { recursive: true, force: true });
    throw new Error(`${error.message}\n${detail}`, { cause: error });
  }

  return async () => {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      await Promise.race([
        new Promise(resolve => child.once('exit', resolve)),
        delay(3000)
      ]);
    }
    await rm(profile, { recursive: true, force: true });
  };
}
