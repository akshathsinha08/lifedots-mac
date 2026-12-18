const { app, Tray, Menu, BrowserWindow, ipcMain, screen, nativeImage, nativeTheme, powerMonitor } = require('electron');
const path = require('path'), fs = require('fs'), { execFile } = require('child_process');
const { createCanvas } = require('@napi-rs/canvas');
const { render } = require('./render');
const { clean, key } = require('./shared');

const MAC = process.platform === 'darwin', WIN = process.platform === 'win32';
let cfg = clean({}), win, tray, timer, quitting = false;

const cfgFile = () => path.join(app.getPath('userData'), 'settings.json');
const load = () => { try { cfg = clean(JSON.parse(fs.readFileSync(cfgFile(), 'utf8'))); } catch {} };
const persist = () => fs.writeFileSync(cfgFile(), JSON.stringify(cfg));
const size = () => {
  const d = screen.getPrimaryDisplay();
  return { w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) };
};

// Tray glyph: a tiny dot grid with one dot "today". Template image on macOS so it follows the menu bar theme.
function trayImage() {
  const s = MAC ? 36 : 32, c = createCanvas(s, s), g = c.getContext('2d');
  g.fillStyle = MAC || !nativeTheme.shouldUseDarkColors ? '#000' : '#fff';
  for (let i = 0; i < 9; i++) {
    const cx = s * (0.2 + 0.3 * (i % 3)), cy = s * (0.2 + 0.3 * Math.floor(i / 3));
    g.globalAlpha = i < 4 ? 1 : i === 4 ? 1 : 0.35;
    g.beginPath(); g.arc(cx, cy, i === 4 ? s * 0.12 : s * 0.075, 0, Math.PI * 2); g.fill();
  }
  const img = nativeImage.createFromBuffer(c.toBuffer('image/png'), { scaleFactor: 2 });
  img.setTemplateImage(MAC);
  return img;
}

function setWallpaper(file) {
  return new Promise((ok, fail) => {
    if (MAC) {
      execFile('osascript', ['-e', 'on run argv', '-e', 'tell application "System Events" to tell every desktop to set picture to (item 1 of argv)', '-e', 'end run', file],
        err => (err ? fail(new Error('Allow LifeDots to control System Events in System Settings > Privacy & Security > Automation.')) : ok()));
    } else if (WIN) {
      // The path travels in an environment variable, so no quoting can break it.
      const ps = `$sig='[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern bool SystemParametersInfo(int a,int b,string c,int d);'; ` +
        `$t=Add-Type -MemberDefinition $sig -Name W -Namespace LD -PassThru; if(-not $t::SystemParametersInfo(20,0,$env:LD_FILE,3)){exit 1}`;
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps],
        { env: { ...process.env, LD_FILE: file }, windowsHide: true },
        err => (err ? fail(new Error('Windows would not change the wallpaper. Check that a policy is not locking it.')) : ok()));
    } else fail(new Error('Setting the wallpaper is supported on macOS and Windows only.'));
  });
}

async function applyOnce() {
  const { w, h } = size(), dir = path.join(app.getPath('userData'), 'wallpapers');
  fs.mkdirSync(dir, { recursive: true });
  const name = `dots-${Date.now()}.png`; // a new name each time so the OS refreshes
  fs.writeFileSync(path.join(dir, name), render(cfg, w, h));
  await setWallpaper(path.join(dir, name));
  try { fs.readdirSync(dir).filter(f => f !== name).forEach(f => fs.rmSync(path.join(dir, f), { force: true })); } catch {}
}

// Runs one at a time. A request that arrives mid-run is not dropped: it runs again with the latest settings.
let running = null, again = false;
function apply() {
  if (running) { again = true; return running; }
  running = (async () => { do { again = false; await applyOnce(); } while (again); })()
    .finally(() => { running = null; again = false; });
  return running;
}
const refresh = () => apply().catch(e => console.error('Wallpaper error:', e.message));

function scheduleMidnight() {
  clearTimeout(timer);
  const n = new Date(), next = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5);
  timer = setTimeout(() => { refresh(); buildMenu(); win?.webContents.send('cfg', cfg); scheduleMidnight(); }, next - n);
}

function showWindow() {
  if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); return; }
  win = new BrowserWindow({
    width: 1120, height: 740, minWidth: 900, minHeight: 620, title: 'LifeDots', show: false,
    backgroundColor: '#101013', autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.png'),
    titleBarStyle: MAC ? 'hiddenInset' : 'hidden',
    titleBarOverlay: WIN ? { color: '#17171b', symbolColor: '#f2f2f4', height: 36 } : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  win.loadFile('index.html');
  win.once('ready-to-show', () => win.show());
  // Closing hides the window; the app keeps running in the tray until you choose Quit.
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; });
}

async function toggleToday() {
  const today = key(new Date());
  cfg.done = cfg.done.includes(today) ? cfg.done.filter(d => d !== today) : [...cfg.done, today];
  persist(); buildMenu();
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
    { label: 'Open at login', type: 'checkbox', enabled: app.isPackaged, // a dev run would register Electron itself
      checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked }) },
    { type: 'separator' },
    { label: 'Quit LifeDots', click: () => app.quit() }
  ]));
}

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  load();
  if (MAC) app.dock.hide();           // menu-bar app
  if (WIN) Menu.setApplicationMenu(null);
  app.setAppUserModelId('com.akshath.lifedots');
  tray = new Tray(trayImage());
  tray.setToolTip('LifeDots');
  buildMenu();
  if (WIN) tray.on('click', showWindow);
  nativeTheme.on('updated', () => tray?.setImage(trayImage()));

  ipcMain.handle('get', () => ({ ...cfg, screen: size(), platform: process.platform }));
  ipcMain.handle('toggle-today', toggleToday);
  ipcMain.handle('save', async (_, c) => {
    cfg = clean({ ...cfg, ...c, done: cfg.done });
    persist();
    await apply();            // errors reach the window instead of being swallowed
    return { ok: true };
  });
  showWindow();
  refresh();
  scheduleMidnight();
  powerMonitor.on('resume', () => { buildMenu(); refresh(); scheduleMidnight(); });
});

app.on('activate', () => app.isReady() && showWindow());
app.on('second-instance', () => app.isReady() && showWindow());
app.on('window-all-closed', () => {});   // stay alive in the tray
app.on('before-quit', () => { quitting = true; });
