const { app, BrowserWindow, ipcMain, screen, Menu, nativeTheme } = require('electron');
const path = require('path');
const fs   = require('fs');

// Suppress low-level Chromium/macOS display logs
app.commandLine.appendSwitch('high-dpi-support', '1');
app.commandLine.appendSwitch('force-device-scale-factor', '1');
app.commandLine.appendSwitch('disable-logging');
app.commandLine.appendSwitch('log-level', '3');
process.env.ELECTRON_DISABLE_LOGGING = '1';

const POS_FILE   = path.join(app.getPath('userData'), 'dial-position.json');
const WIN_SIZE   = 280;     // fixed window — never resized, no white-flash
let   visualSize = 200;     // rendered scale only; range 100–260
const MIN_VIS = 100, MAX_VIS = 260;

// ── Position persistence ──────────────────────────────────────
function loadPos(fallX, fallY) {
  try {
    const d = JSON.parse(fs.readFileSync(POS_FILE, 'utf8'));
    if (!Number.isInteger(d.x) || !Number.isInteger(d.y)) throw new Error();
    // Validate the saved position sits within an available display
    const onScreen = screen.getAllDisplays().some(({ bounds: b }) =>
      d.x >= b.x && d.y >= b.y &&
      d.x + WIN_SIZE <= b.x + b.width &&
      d.y + WIN_SIZE <= b.y + b.height
    );
    if (onScreen) return d;
  } catch {}
  return { x: fallX, y: fallY };
}

function savePos(x, y) {
  try { fs.writeFileSync(POS_FILE, JSON.stringify({ x, y })); } catch {}
}

let mainWindow        = null;
let keepAliveInterval = null;

function applyVisualSize(v) {
  visualSize = Math.max(MIN_VIS, Math.min(MAX_VIS, Math.round(v)));
  if (mainWindow && !mainWindow.isDestroyed())
    mainWindow.webContents.send('size-change', visualSize);
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const pos = loadPos(width - WIN_SIZE - 20, height - WIN_SIZE - 20);

  mainWindow = new BrowserWindow({
    width: WIN_SIZE, height: WIN_SIZE,
    x: pos.x, y: pos.y,
    transparent: true,
    frame: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
      spellcheck: false
    }
  });

  mainWindow.loadFile('index.html');

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.setAlwaysOnTop(true, 'screen-saver');
    mainWindow.webContents.send('theme-change',
      nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
    mainWindow.webContents.send('size-change', visualSize);
  });

  mainWindow.on('moved', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const [x, y] = mainWindow.getPosition();
    savePos(x, y);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
    clearInterval(keepAliveInterval);
  });

  keepAliveInterval = setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed())
      mainWindow.setAlwaysOnTop(true, 'screen-saver');
  }, 5000);

  // Fade out when another app covers this display in fullscreen
  screen.on('display-metrics-changed', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const d  = screen.getDisplayMatching(mainWindow.getBounds());
    const fs = d.workArea.height >= d.bounds.height &&
               d.workArea.width  >= d.bounds.width  &&
               d.workArea.x === d.bounds.x &&
               d.workArea.y === d.bounds.y;
    mainWindow.setOpacity(fs ? 0.12 : 1.0);
    mainWindow.webContents.send('visibility-change', !fs);
  });
}

// ── IPC ───────────────────────────────────────────────────────
ipcMain.on('quit', () => app.quit());

ipcMain.on('move', (_, dx, dy) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const [x, y] = mainWindow.getPosition();
  const nx = x + Math.round(dx), ny = y + Math.round(dy);
  mainWindow.setPosition(nx, ny);
  savePos(nx, ny);
});

ipcMain.on('resize',      (_, delta)   => applyVisualSize(visualSize + delta));
ipcMain.on('set-compact', (_, compact) => applyVisualSize(compact ? 110 : 200));

ipcMain.on('set-ignore-mouse', (_, ignore) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
});

ipcMain.on('show-context-menu', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const menu = Menu.buildFromTemplate([
    { label: 'Toggle Compact',
      click: () => mainWindow.webContents.send('toggle-compact') },
    { label: 'Always on Top', type: 'checkbox', checked: true,
      click: item => mainWindow.setAlwaysOnTop(item.checked, 'screen-saver') },
    { type: 'separator' },
    { label: 'Smaller  (–)', click: () => applyVisualSize(visualSize - 15) },
    { label: 'Larger   (+)', click: () => applyVisualSize(visualSize + 15) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]);
  menu.popup({ window: mainWindow });
});

ipcMain.handle('get-theme', () =>
  nativeTheme.shouldUseDarkColors ? 'dark' : 'light');

nativeTheme.on('updated', () => {
  if (mainWindow && !mainWindow.isDestroyed())
    mainWindow.webContents.send('theme-change',
      nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
