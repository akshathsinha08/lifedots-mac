const { app, Tray, Menu, BrowserWindow, ipcMain, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const { render, key } = require('./render');

const defaults = { view: 'year', birth: '2007-01-01', lifespan: 80, accent: '#f4f4f5',
  bg: '#09090b', dim: '#2a2a30', label: true, done: [] };
let cfg = { ...defaults }, win, timer;
const cfgFile = () => path.join(app.getPath('userData'), 'settings.json');
const load = () => { try { cfg = { ...defaults, ...JSON.parse(fs.readFileSync(cfgFile())) }; } catch {} };
const persist = () => fs.writeFileSync(cfgFile(), JSON.stringify(cfg));

function apply() {
  const d = screen.getPrimaryDisplay();
  const png = render(cfg, Math.round(d.size.width * d.scaleFactor), Math.round(d.size.height * d.scaleFactor));
  const dir = path.join(app.getPath('userData'), 'wallpapers');
  fs.mkdirSync(dir, { recursive: true });
  fs.readdirSync(dir).forEach(f => fs.unlinkSync(path.join(dir, f)));
  const p = path.join(dir, `dots-${Date.now()}.png`); // new name each time so macOS refreshes
  fs.writeFileSync(p, png);
  execFile('osascript', ['-e', `tell application "System Events" to tell every desktop to set picture to "${p}"`],
    err => err && console.error('Wallpaper error:', err.message));
}

function scheduleMidnight() {
  clearTimeout(timer);
  const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5);
  timer = setTimeout(() => { apply(); scheduleMidnight(); }, next - n);
}

function createMainWindow() {
  win = new BrowserWindow({ width: 1000, height: 700, resizable: true, title: 'LifeDots',
    backgroundColor: '#09090b', webPreferences: { preload: path.join(__dirname, 'preload.js') },
    show: true });
  win.loadFile('index.html');
  win.on('closed', () => { win = null; });
}

function openSettings() {
  if (win) { win.show(); return; }
  win = new BrowserWindow({ width: 380, height: 560, resizable: false, title: 'LifeDots Settings',
    backgroundColor: '#09090b', webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile('settings.html');
  win.on('closed', () => { win = null; if (!fs.existsSync(cfgFile())) createMainWindow(); });
}

app.whenReady().then(() => {
  app.dock.show();
  load();
  createMainWindow();
  apply();
  scheduleMidnight();
  powerMonitor.on('resume', () => { apply(); scheduleMidnight(); });
  ipcMain.handle('get', () => cfg);
  ipcMain.handle('save', (_, c) => { cfg = { ...cfg, ...c }; persist(); apply(); });
});

app.on('window-all-closed', () => {});