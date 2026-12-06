const http = require('http');
const { spawn } = require('child_process');
const path = require('path');

const DEV_URL = 'http://localhost:5173';
const isWin = process.platform === 'win32';

function checkServerReady(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await checkServerReady(url)) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function run() {
  let viteProc = null;
  const alreadyUp = await checkServerReady(DEV_URL);

  if (!alreadyUp) {
    console.log('[desktop:dev] Starting Vite dev server...');
    viteProc = spawn(isWin ? 'npm.cmd' : 'npm', ['run', 'dev'], {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
      shell: isWin,
    });
    const ready = await waitForServer(DEV_URL, 30000);
    if (!ready) {
      console.error('[desktop:dev] Vite dev server did not start in time.');
      if (viteProc) viteProc.kill();
      process.exit(1);
    }
  } else {
    console.log('[desktop:dev] Attaching to existing Vite dev server at', DEV_URL);
  }

  const electronBin = require('electron');
  const childEnv = { ...process.env, VITE_DEV_SERVER_URL: DEV_URL };
  delete childEnv.ELECTRON_RUN_AS_NODE;

  const electronProc = spawn(electronBin, ['.'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: childEnv,
  });

  electronProc.on('close', (code) => {
    if (viteProc && !viteProc.killed) {
      viteProc.kill();
    }
    process.exit(code ?? 0);
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
