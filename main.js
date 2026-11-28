'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, nativeTheme, screen, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_ID = 'ITC.Course.Desktop';
const IS_TEST = process.argv.includes('--test');

// Данные — рядом с профилем пользователя, а не внутри программы.
const DATA_DIR = process.env.ITC_DATA_DIR
  ? path.resolve(process.env.ITC_DATA_DIR)
  : path.join(app.getPath('appData'), 'ITC-Course');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const BACKUP_FILE = path.join(DATA_DIR, 'progress.backup.json');
const WINDOW_FILE = path.join(DATA_DIR, 'window.json');

let mainWindow = null;
let boundsTimer = null;

function ensureDataDir() {
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { /* ignore */ }
}

function readJSON(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch (e) {
    return null;
  }
}

function writeJSONAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function saveProgress(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  ensureDataDir();
  try {
    // Сохраняем предыдущую валидную версию как резервную копию.
    const previous = readJSON(PROGRESS_FILE);
    if (previous) {
      try { fs.copyFileSync(PROGRESS_FILE, BACKUP_FILE); } catch (e) { /* ignore */ }
    }
    writeJSONAtomic(PROGRESS_FILE, data);
    return true;
  } catch (e) {
    console.error('Не удалось сохранить прогресс:', e);
    return false;
  }
}

function loadProgress() {
  ensureDataDir();
  const current = readJSON(PROGRESS_FILE);
  if (current) return current;
  return readJSON(BACKUP_FILE);
}

function windowState() {
  const saved = readJSON(WINDOW_FILE) || {};
  const width = Math.max(1000, Math.min(2400, Number(saved.width) || 1380));
  const height = Math.max(680, Math.min(1600, Number(saved.height) || 900));
  return {
    width,
    height,
    x: Number.isFinite(saved.x) ? saved.x : undefined,
    y: Number.isFinite(saved.y) ? saved.y : undefined,
    maximized: !!saved.maximized
  };
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const b = mainWindow.getNormalBounds ? mainWindow.getNormalBounds() : mainWindow.getBounds();
  try {
    ensureDataDir();
    writeJSONAtomic(WINDOW_FILE, {
      width: b.width, height: b.height, x: b.x, y: b.y,
      maximized: mainWindow.isMaximized()
    });
  } catch (e) { /* ignore */ }
}

function createWindow() {
  const ws = windowState();
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(ws.width, Math.max(960, workArea.width - 40));
  const height = Math.min(ws.height, Math.max(640, workArea.height - 40));
  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    x: ws.x,
    y: ws.y,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#070b14',
    title: 'Сети и Linux с нуля',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  Menu.setApplicationMenu(null);

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.once('ready-to-show', () => {
    if (IS_TEST) return;
    if (ws.maximized) mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const target = String(url || '');
    if (!target.startsWith('file:') && !target.startsWith('devtools:')) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.on('render-process-gone', (_e, details) => {
    console.error('Render process gone:', details);
  });

  const scheduleBounds = () => {
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(saveWindowState, 500);
  };
  mainWindow.on('resize', scheduleBounds);
  mainWindow.on('move', scheduleBounds);
  mainWindow.on('close', () => {
    clearTimeout(boundsTimer);
    saveWindowState();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

// ---------- IPC ----------
ipcMain.on('state:load', (event) => {
  event.returnValue = loadProgress();
});

ipcMain.on('state:save', (_event, data) => {
  saveProgress(data);
});

ipcMain.handle('state:export', async (_event, data) => {
  try {
    const date = new Date().toISOString().slice(0, 10);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Экспорт прогресса',
      defaultPath: path.join(app.getPath('documents'), 'progress-' + date + '.json'),
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePath) return { ok: false, canceled: true };
    const payload = {
      app: 'ITC-Course',
      version: 2,
      exportedAt: new Date().toISOString(),
      state: data && data.state ? data.state : data
    };
    fs.writeFileSync(result.filePath, JSON.stringify(payload, null, 2), 'utf8');
    return { ok: true, path: result.filePath };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('state:import', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Импорт прогресса',
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
    const parsed = readJSON(result.filePaths[0]);
    if (!parsed) return { ok: false, error: 'Файл не похож на JSON с прогрессом.' };
    const state = parsed && parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
    if (!state || typeof state !== 'object' || Array.isArray(state) || !('xp' in state || 'completed' in state || 'scores' in state)) {
      return { ok: false, error: 'В файле нет данных курса.' };
    }
    return { ok: true, data: state, path: result.filePaths[0] };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.handle('app:openDataFolder', async () => {
  ensureDataDir();
  const err = await shell.openPath(DATA_DIR);
  return err ? { ok: false, error: err } : { ok: true, path: DATA_DIR };
});

ipcMain.handle('app:copyText', (_event, text) => {
  try {
    clipboard.writeText(String(text || ''));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

ipcMain.on('app:info', (event) => {
  event.returnValue = {
    version: app.getVersion(),
    dataPath: DATA_DIR,
    progressFile: PROGRESS_FILE,
    isPackaged: app.isPackaged,
    platform: process.platform
  };
});

// ---------- app lifecycle ----------
app.setAppUserModelId(APP_ID);
nativeTheme.themeSource = 'dark';
ensureDataDir();
try { app.setPath('userData', DATA_DIR); } catch (e) { /* ignore */ }

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
