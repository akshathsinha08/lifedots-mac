# LifeDots 🔴

A dot-grid wallpaper for your desktop — tracks habits, months, years, and your whole life in days. Available on **macOS** and **Windows**.

Your life, visualized as dots on your wallpaper. Every dot is a day. See how many are past, today, missed, or still ahead.

---

## 📸 Screenshots

| macOS | Windows |
| :---: | :---: |
| <img src="https://raw.githubusercontent.com/akshathsinha08/lifedots-mac/main/screenshots/life.png" width="300"> | <img src="https://raw.githubusercontent.com/akshathsinha08/lifedots-mac/main/screenshots/windows.png" width="300"> |

---

## 🚀 Quick Start

### Install

```bash
nvm use 22          # use Node 22 (recommended)
npm install
npm start
```

### First run

1. macOS will ask **"LifeDots wants to control "System Events"** — click **OK** (needed to set wallpaper)
2. Windows will show a prompt to allow the app to change your wallpaper — click **Allow**

### Quit the app

- **macOS**: Click the `●` in the menu bar → **Quit**
- **Windows**: Right‑click the tray icon → **Exit**

---

## 🛠️ Development

### Available scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run app in development mode |
| `npm run build` | Build for macOS (.dmg) and Windows (.exe) |

### Build output

- **macOS**: `dist/LifeDots-1.0.0-arm64.dmg` (drag to Applications)
- **Windows**: `dist/LifeDots Setup 1.0.0.exe` (installer)

### First-time notes

- On first launch, the app needs permission to change your wallpaper
- The app draws a grid of dots representing your life view (year, month, habits, etc.)
- Midnight each day, the wallpaper automatically updates to the next day
- Settings let you change birth date, lifespan, colors, and view type

---

## 📦 Platform Notes

### macOS

- App hides Dock icon (`app.dock.hide()`), lives in menu bar as `●`
- Uses `@napi-rs/canvas` to render PNG, then `osascript` to set desktop picture
- Wallpaper updates at midnight automatically
- `powerMonitor.on('resume')` handles waking from sleep

### Windows

- Creates a proper windowed app (no tray‑only mode)
- Same rendering pipeline with `@napi-rs/canvas`
- Wallpaper set via `PowerShell` or `SystemParametersInfo`
- Tray icon available for quick "Update wallpaper now"

---

## 🛠️ Tech Stack

- **Electron** — cross‑platform desktop app framework
- **@napi-rs/canvas** — HTML5 Canvas for Node, renders dot grid PNGs
- **osascript / PowerShell** — sets desktop wallpaper on each OS
- **ipcMain / ipcRenderer** — main/renderer process communication

---

## 📄 License

MIT — free to use and modify.

---

## 🛡️ Building for Windows

Make sure you have:

1. **Visual Studio Build Tools** (for native node modules)
2. **NSIS** or **WiX** installer tool (included with electron-builder)

Then run:

```bash
npm run build
```

Output appears in `dist/`:
- `LifeDots-1.0.0-arm64.dmg` (macOS)
- `LifeDots Setup 1.0.0.exe` (Windows)

---

## 📬 Contact

Created by [akshathsinha](https://github.com/akshathsinha08).

Issues? Open a [GitHub Issue](https://github.com/akshathsinha08/lifedots-mac/issues).