const { app, Tray, Menu, BrowserWindow, ipcMain, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const { render, key } = require('./render');

const defaults = { view: 'year', birth: '2007-01-01', lifespan: 80, accent: '#f4f4f5',
  bg: '#09090b', dim: '#2a2a30', label: true, done: [] };
let cfg = { ...defaults }, tray, win, timer;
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

function menu() {
  const t = key(new Date()), isDone = cfg.done.includes(t);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: isDone ? '✓ Today done (click to undo)' : 'Mark today done', click() {
        cfg.done = isDone ? cfg.done.filter(k => k !== t) : [...cfg.done, t]; persist(); apply(); menu(); } },
    { label: 'Settings…', click: openSettings },
    { label: 'Update wallpaper now', click: apply },
    { type: 'separator' },
    { label: 'Launch at login', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: i => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { role: 'quit' },
  ]));
}

function openSettings() {
  if (win) return win.show();
  win = new BrowserWindow({ width: 380, height: 560, resizable: false, title: 'LifeDots',
    backgroundColor: '#09090b', webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile('settings.html');
  win.on('closed', () => (win = null));
}

app.whenReady().then(() => {
  app.dock.hide();
  load();
  tray = new Tray(nativeImage.createEmpty()); tray.setTitle('●');
  menu(); apply(); scheduleMidnight();
  powerMonitor.on('resume', () => { apply(); scheduleMidnight(); menu(); });
  ipcMain.handle('get', () => cfg);
  ipcMain.handle('save', (_, c) => { cfg = { ...cfg, ...c }; persist(); apply(); menu(); });
  if (!fs.existsSync(cfgFile())) openSettings();
});
app.on('window-all-closed', () => {});
