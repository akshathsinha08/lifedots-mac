<div align="center">

<img src="build/icon.png" width="110" alt="LifeDots icon">

# LifeDots

**Your life, one dot at a time — on your desktop wallpaper.**

A small tray app for macOS and Windows that turns your year, month, habits or whole life into a grid of dots, and refreshes it every midnight.

![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-17171b?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-33-17171b?style=flat-square&logo=electron&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-17171b?style=flat-square)

<img src="screenshots/desktop.png" width="820" alt="LifeDots wallpaper on a desktop">

</div>

---

## Why

An 80-year life is about 4,160 weeks. Seeing them as dots makes "I'll start next week" harder to say. LifeDots keeps that picture behind your windows, and it changes by one dot every day. Inspired by [mylifedots.com](https://mylifedots.com).

## Features

| | |
|---|---|
| **Five views** | Year, Month, Life in weeks, Life in days, and Habits |
| **Live preview** | A full-size preview in your screen's exact shape, plus a small preview of every view. What you see is what your wallpaper looks like |
| **Themes** | Graphite, Emerald, Saffron, Monsoon, Gulmohar and Paper, or pick your own colours |
| **Caption** | Resize, align, drag into place or hide the line of text |
| **Habit tracking** | Tick "Done today" from the window or the tray menu |
| **Stays current** | Updates at midnight and when your computer wakes from sleep |
| **Lives in the tray** | Closing the window keeps it running; optional *Open at login* in installed builds |

<div align="center">
<img src="screenshots/life.png" width="400" alt="Life in weeks"> <img src="screenshots/paper.png" width="400" alt="Paper theme">
</div>

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/akshathsinha08/lifedots-mac.git
cd lifedots-mac
npm install
npm start
```

**macOS:** the first time you set a wallpaper, allow LifeDots to control *System Events* when asked. If you missed it, turn it on in *System Settings → Privacy & Security → Automation*.

**Windows:** nothing to allow. Look for the dot-grid icon in the system tray (it may sit under the ^ arrow). Left-click opens the window, right-click opens the menu.

## Build an installer

```bash
npm run build
```

You get the installer for the system you build on, in `dist/`:

| System | Output |
|---|---|
| macOS | `LifeDots-1.1.0-arm64.dmg` (or `x64` on Intel Macs) |
| Windows | `LifeDots Setup 1.1.0.exe` |

## How it works

```mermaid
flowchart LR
  A[Settings window] -->|save| B[main.js]
  B --> C[shared.js draws the dots]
  C --> D[PNG at your screen size]
  D -->|osascript on macOS, PowerShell on Windows| E[Desktop wallpaper]
  F[Midnight timer and wake from sleep] --> B
```

`shared.js` holds all the drawing code and is used by both the window and the wallpaper, which is why the preview always matches the result.

```
main.js      tray, window, schedule, sets the wallpaper
shared.js    views, themes and drawing (used by preview and wallpaper)
render.js    draws shared.js to a PNG file
index.html   the settings window and its animations
preload.js   safe bridge between the window and main.js
```

## Roadmap

- [ ] More than one habit
- [ ] Per-monitor wallpapers
- [ ] Linux support

## Contributing

Bug reports and ideas are welcome in [Issues](https://github.com/akshathsinha08/lifedots-mac/issues).

## License

[MIT](LICENSE) © 2026 Akshath Sinha
