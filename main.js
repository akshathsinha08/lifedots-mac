const { app, Tray, Menu, BrowserWindow, ipcMain, screen, nativeImage, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const { render } = require('./render');
const { clean, key } = require('./shared');

let cfg = clean({}), win, tray, timer;
const cfgFile = () => path.join(app.getPath('userData'), 'settings.json');
const load = () => { try { cfg = clean(JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch {} };
const persist = () => fs.writeFileSync(cfgFile(), JSON.stringify(cfg));
const size = () => {
  const d = screen.getPrimaryDisplay();
  return { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) };
};

async function apply() {
  const { w, h } = size();
  const dir = path.join(app.getPath('userData'), 'wallpapers');
  fs.mkdirSync(dir, { recursive: true });
  const name = `dots-${Date.now()}.png`; // new name each time so macOS refreshes
  const file = path.join(dir, name);
  fs.writeFileSync(file, render(cfg, w, h));
  await new Promise((ok, fail) => execFile('osascript',
    ['-e', 'on run argv', '-e', 'tell application "System Events" to tell every desktop to set picture to (item 1 of argv)', '-e', 'end run', file],
    err => (err ? fail(new Error('Allow LifeDots to control System Events in System Settings > Privacy & Security > Automation.')) : ok())));
  // remove old images only after the new one is set
  fs.readdirSync(dir).filter(f => f !== name).forEach(f => fs.rmSync(path.join(dir, f), { force: true }));
}
const refresh = () => apply().catch(e => console.error('Wallpaper error:', e.message));

function scheduleMidnight() {
  clearTimeout(timer);
  const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5);
  timer = setTimeout(() => { refresh(); win?.webContents.send('cfg', cfg); scheduleMidnight(); }, next - n);
}

function showWindow() {
  if (win) { win.show(); win.focus(); return; }
  win = new BrowserWindow({ width: 1120, height: 740, minWidth: 900, minHeight: 620, title: 'LifeDots',
    titleBarStyle: 'hiddenInset', backgroundColor: '#101013',
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  win.loadFile('index.html');
  win.on('closed', () => { win = null; });
}

async function toggleToday() {
  const today = key(new Date());
  cfg.done = cfg.done.includes(today) ? cfg.done.filter(d => d !== today) : [...cfg.done, today];
  persist();
  buildMenu();
  win?.webContents.send('cfg', cfg);
  await apply();
  return cfg;
}

function buildMenu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open LifeDots', click: showWindow },
    { label: 'Done today', type: 'checkbox', checked: cfg.done.includes(key(new Date())),
      click: () => toggleToday().catch(e => console.error(e.message)) },
    { label: 'Update wallpaper now', click: refresh },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  load();
  tray = new Tray(nativeImage.createEmpty());
  tray.setTitle('●');
  buildMenu();
  ipcMain.handle('get', () => ({ ...cfg, screen: size() }));
  ipcMain.handle('toggle-today', toggleToday);
  ipcMain.handle('save', async (_, c) => {
    cfg = clean({ ...cfg, ...c, done: cfg.done });
    persist();
    await apply();
  });
  showWindow();
  refresh();
  scheduleMidnight();
  powerMonitor.on('resume', () => { buildMenu(); refresh(); scheduleMidnight(); });
});

app.on('activate', () => app.isReady() && showWindow());
app.on('second-instance', showWindow);
app.on('window-all-closed', () => {});
