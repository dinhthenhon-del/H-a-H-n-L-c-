const { app, BrowserWindow, Menu, ipcMain, net, protocol, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const IS_SMOKE_TEST = process.env.HOA_HON_LUC_SMOKE_TEST === '1';
const SMOKE_OUT_FILE = process.env.HOA_HON_LUC_SMOKE_OUT || '';

function writeSmokeResult(payload) {
  if (!SMOKE_OUT_FILE) return;
  try {
    fs.mkdirSync(path.dirname(SMOKE_OUT_FILE), { recursive: true });
    fs.writeFileSync(SMOKE_OUT_FILE, JSON.stringify(payload, null, 2), 'utf-8');
  } catch {
    // ignore smoke output write errors
  }
}

// Register custom scheme before app is ready so localStorage, ES modules, fetch, and Range video streaming work seamlessly
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'hoahonluc',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true,
    },
  },
]);

let mainWindow = null;

function getPaths() {
  const userDataDir = app.getPath('userData');
  const savesDir = path.join(userDataDir, 'saves');
  const customVideosDir = path.join(userDataDir, 'custom-videos');
  const savedLayoutsFile = path.join(userDataDir, 'savedLayouts.json');
  const progressFile = path.join(savesDir, 'save_slot_1.json');
  const distDir = path.join(__dirname, '..', 'dist');
  return { userDataDir, savesDir, customVideosDir, savedLayoutsFile, progressFile, distDir };
}

function ensureUserDirs() {
  const { savesDir, customVideosDir } = getPaths();
  fs.mkdirSync(savesDir, { recursive: true });
  fs.mkdirSync(customVideosDir, { recursive: true });
}

function readSavedLayouts(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch {
    // ignore malformed json
  }
  return { transforms: {}, videos: {} };
}

function writeJsonSafe(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function registerProtocolHandler() {
  const { customVideosDir, savedLayoutsFile, distDir } = getPaths();

  protocol.handle('hoahonluc', async (request) => {
    try {
      const urlObj = new URL(request.url);
      let pathname = decodeURIComponent(urlObj.pathname || '/');

      // 1. Desktop persistence for CharacterDetailView layout/video endpoints
      if (pathname === '/api/save-layouts' && request.method === 'POST') {
        const rawBody = await request.text();
        const body = JSON.parse(rawBody || '{}');
        const current = readSavedLayouts(savedLayoutsFile);
        current.transforms = { ...(current.transforms || {}), ...(body.transforms || {}) };
        writeJsonSafe(savedLayoutsFile, current);
        return new Response(
          JSON.stringify({ ok: true, count: Object.keys(current.transforms).length }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (pathname === '/api/save-custom-video' && request.method === 'POST') {
        const retainerId = (urlObj.searchParams.get('retainerId') || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
        const keyMode = urlObj.searchParams.get('keyMode') || 'white';
        const skipStartSeconds = parseFloat(urlObj.searchParams.get('skipStartSeconds') || '0.2') || 0.2;
        const ext = (urlObj.searchParams.get('ext') || 'mp4').replace(/[^a-zA-Z0-9]/g, '') || 'mp4';

        const buffer = Buffer.from(await request.arrayBuffer());
        fs.mkdirSync(customVideosDir, { recursive: true });
        const fileName = `${retainerId}.${ext}`;
        fs.writeFileSync(path.join(customVideosDir, fileName), buffer);

        const current = readSavedLayouts(savedLayoutsFile);
        current.videos = current.videos || {};
        current.videos[retainerId] = {
          videoLoop: `/video/custom/${fileName}`,
          videoKeyMode: keyMode,
          skipStartSeconds,
        };
        writeJsonSafe(savedLayoutsFile, current);

        return new Response(
          JSON.stringify({ ok: true, path: `/video/custom/${fileName}` }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // 2. Serve user-uploaded custom videos from %APPDATA% before falling back to bundled dist/video/custom/
      if (pathname.startsWith('/video/custom/')) {
        const customName = path.basename(pathname);
        const customCandidate = path.resolve(customVideosDir, customName);
        if (
          (customCandidate === customVideosDir || customCandidate.startsWith(customVideosDir + path.sep)) &&
          fs.existsSync(customCandidate) &&
          fs.statSync(customCandidate).isFile()
        ) {
          return net.fetch(pathToFileURL(customCandidate).href, { headers: request.headers });
        }
      }

      // 3. Static asset & SPA resolution from bundled dist/
      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolvedPath = path.resolve(distDir, relPath);
      if (resolvedPath !== distDir && !resolvedPath.startsWith(distDir + path.sep)) {
        return new Response('Forbidden', { status: 403 });
      }

      let targetFile = resolvedPath;
      if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
        if (!path.extname(relPath)) {
          targetFile = path.join(distDir, 'index.html');
        } else {
          return new Response('Not Found', { status: 404 });
        }
      }

      return net.fetch(pathToFileURL(targetFile).href, { headers: request.headers });
    } catch (err) {
      return new Response(`Internal Error: ${String(err)}`, { status: 500 });
    }
  });
}

function registerIpcHandlers() {
  const { savesDir, progressFile } = getPaths();

  ipcMain.handle('desktop:toggle-fullscreen', () => {
    if (!mainWindow) return false;
    const next = !mainWindow.isFullScreen();
    mainWindow.setFullScreen(next);
    return next;
  });

  ipcMain.handle('desktop:get-fullscreen', () => {
    return mainWindow ? mainWindow.isFullScreen() : false;
  });

  ipcMain.handle('desktop:quit', () => {
    app.quit();
  });

  ipcMain.handle('desktop:open-saves-folder', async () => {
    ensureUserDirs();
    return shell.openPath(savesDir);
  });

  ipcMain.handle('desktop:save-progress', (_event, payload) => {
    try {
      ensureUserDirs();
      writeJsonSafe(progressFile, {
        version: 1,
        savedAt: new Date().toISOString(),
        data: payload,
      });
      return { ok: true, file: progressFile };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  });

  ipcMain.handle('desktop:load-progress', () => {
    try {
      if (!fs.existsSync(progressFile)) return null;
      const parsed = JSON.parse(fs.readFileSync(progressFile, 'utf-8'));
      return parsed && parsed.data ? parsed.data : null;
    } catch {
      return null;
    }
  });
}

function createMainWindow() {
  const iconPath = path.join(__dirname, 'icon.ico');
  const runtimeErrors = [];

  mainWindow = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1280,
    minHeight: 720,
    title: 'Họa Hồn Lục – Nhập Vai Chiến Thuật Thủy Mặc',
    backgroundColor: '#120c08',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    if (!IS_SMOKE_TEST && mainWindow) {
      mainWindow.show();
    }
  });

  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      if (mainWindow) {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      }
    } else if (
      !app.isPackaged &&
      input.type === 'keyDown' &&
      input.control &&
      input.shift &&
      input.key.toUpperCase() === 'I'
    ) {
      mainWindow.webContents.toggleDevTools();
    }
  });

  if (IS_SMOKE_TEST) {
    mainWindow.webContents.on('console-message', (_event, level, message) => {
      if (level >= 3) {
        runtimeErrors.push(`console.error: ${message}`);
      }
    });
    mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
      const payload = { ok: false, error: `did-fail-load (${errorCode}) ${errorDescription}`, runtimeErrors };
      writeSmokeResult(payload);
      console.error('SMOKE_TEST_FAIL:', JSON.stringify(payload));
      app.exit(1);
    });
    mainWindow.webContents.on('render-process-gone', (_event, details) => {
      const payload = { ok: false, error: `render-process-gone (${details.reason})`, runtimeErrors };
      writeSmokeResult(payload);
      console.error('SMOKE_TEST_FAIL:', JSON.stringify(payload));
      app.exit(1);
    });
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const check = await mainWindow.webContents.executeJavaScript(`(() => {
            const root = document.getElementById('root');
            const hasContent = Boolean(root && root.children && root.children.length > 0);
            const hasBridge = Boolean(window.hoaHonLucDesktop && window.hoaHonLucDesktop.isDesktop);
            return { hasContent, hasBridge, title: document.title, href: window.location.href };
          })()`);
          if (!check.hasContent || !check.hasBridge || runtimeErrors.length > 0) {
            const payload = { ok: false, check, runtimeErrors };
            writeSmokeResult(payload);
            console.error('SMOKE_TEST_FAIL:', JSON.stringify(payload));
            app.exit(1);
            return;
          }
          const payload = { ok: true, check, runtimeErrors };
          writeSmokeResult(payload);
          console.log('SMOKE_TEST_OK:', JSON.stringify(check));
          app.exit(0);
        } catch (err) {
          const payload = { ok: false, error: String(err), runtimeErrors };
          writeSmokeResult(payload);
          console.error('SMOKE_TEST_FAIL:', err);
          app.exit(1);
        }
      }, 1500);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadURL('hoahonluc://game/');
  }
}

app.whenReady().then(() => {
  ensureUserDirs();
  registerProtocolHandler();
  registerIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
