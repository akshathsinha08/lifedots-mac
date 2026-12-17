# LifeDots 🔴

A dot-grid wallpaper for your desktop — tracks habits, months, years, and your whole life in days. Built for **macOS**.

Your life, visualized as dots on your wallpaper. Every dot is a day. See how many are past, today, missed, or still ahead.

---

## 📸 Screenshots

| macOS | 
| :---: |
| ![LifeDots - Monsoon theme](https://raw.githubusercontent.com/akshathsinha08/lifedots-mac/main/screenshots/life.png) |
| ![LifeDots - Paper theme](https://raw.githubusercontent.com/akshathsinha08/lifedots-mac/main/screenshots/paper.png) |
| ![LifeDots wallpaper on desktop](https://raw.githubusercontent.com/akshathsinha08/lifedots-mac/main/screenshots/desktop.png) |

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

### Quit the app

- **macOS**: Click the `●` in the menu bar → **Quit**

---

## 🛠️ Development

### Available scripts

| Command | Description |
|---------|-------------|
| `npm start` | Run app in development mode |
| `npm run build` | Build for macOS (.dmg) |

### Build output

- **macOS**: `dist/LifeDots-1.0.0-arm64.dmg` (drag to Applications)

### First-time notes

- On first launch, the app needs permission to change your wallpaper
- The app draws a grid of dots representing your life view (year, month, habits, etc.)
- Midnight each day, the wallpaper automatically updates to the next day
- The window lets you change birth date, lifespan, colors, and view type

---

## ✨ Features

- Large live preview at your screen's shape, matching the wallpaper
- Five view previews and six themes (plus custom colors)
- Drag the caption to move it; reset it any time
- Habit tracking: "Mark today done" in the window or the ● menu

---

## 📦 Platform Notes

macOS only for now. The app draws the PNG with `@napi-rs/canvas`, sets it with `osascript`, and refreshes at midnight and on wake. Drawing code lives in `shared.js`.

---

## 📄 License

MIT — free to use and modify.

---

## 📬 Contact

Created by [akshathsinha](https://github.com/akshathsinha08).

Issues? Open a [GitHub Issue](https://github.com/akshathsinha08/lifedots-mac/issues).