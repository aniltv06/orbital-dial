# DigitalDial — ANIL Secret Orbital

A floating, always-on-top watch dial for macOS built with Electron. Inspired by the dual-loop orbital minute mechanism (outer ring covers minutes 45→0→15, inner ring covers 20→30→40), it lives on your desktop without stealing focus or cluttering the taskbar.

![Dial preview](anil_orbital_codepen.html)
> `anil_orbital_codepen.html` is the original single-file CodePen prototype the app grew from.

---

## Features

| Feature | Detail |
|---|---|
| **Dual-loop orbital minutes** | Single orange arrow hand transitions between outer ring (45→0→15) and inner ring (20→30→40) |
| **Rotating hour crescent** | Orange drum visible as a crescent at the bottom between the two rings |
| **Sweeping seconds dot** | Orange glowing dot with comet trail orbiting the outer ring |
| **Digital time** | Bold HH:MM display in the centre with blinking colon |
| **ANIL curved text** | Arc-arranged brand lettering with per-letter colour animation |
| **Battery arc** | Thin arc inside the inner ring (green = charging, amber = normal, red < 20 %) |
| **Stopwatch** | Double-tap the outer ring edge to start/stop; pink arc grows on inner ring |
| **World clock** | Click the date strip to cycle LOCAL → NYC → LON → TKY |
| **Night / dark mode** | Follows macOS appearance — rings shift to lume green |
| **Scroll to resize** | Mouse wheel adjusts visual size (100 – 260 px) without restarting |
| **Compact mode** | Double-tap the centre or use right-click menu; hides gears, brand text and battery |
| **Position memory** | Window position saved on every drag, restored on next launch |
| **Auto-hide fullscreen** | Fades to near-invisible when a fullscreen app takes over the display |
| **Per-pixel click-through** | Transparent corners outside the circular watch face are fully click-through |
| **Hi-DPI rendering** | Canvas scaled to `devicePixelRatio` — sharp on Retina displays |

---

## Requirements

- **macOS** (transparent frameless windows; not tested on Windows/Linux)
- **Node.js** ≥ 18
- **npm**, **pnpm**, or **yarn**

---

## Install & Run

```bash
git clone <repo-url>
cd DigitalDial
npm install
npm start
```

Or with pnpm:

```bash
pnpm install
pnpm start
```

---

## Interactions

| Action | Result |
|---|---|
| **Drag** anywhere on the dial | Move the window |
| **Scroll wheel** | Resize the dial (±10 px per tick) |
| **Right-click** | Context menu — Compact / Always on Top / Smaller / Larger / Quit |
| **Double-tap centre** | Toggle compact mode |
| **Double-tap outer ring edge** | Start / stop stopwatch |
| **Single click date strip** (3 o'clock) | Cycle world clock timezone |

---

## Architecture

```
DigitalDial/
├── main.js          # Electron main process
│                    #   – fixed 280×280 transparent window (no resize = no white flash)
│                    #   – position persistence (userData/dial-position.json)
│                    #   – per-pixel hit-testing via setIgnoreMouseEvents
│                    #   – IPC: move, resize, compact, context-menu, theme, quit
├── preload.js       # contextBridge — exposes window.dial API to renderer
├── index.html       # Entire UI: CSS + canvas renderer (no bundler needed)
│                    #   – Hi-DPI canvas (devicePixelRatio scaling)
│                    #   – Dual-loop hand-path logic
│                    #   – Night-mode colour scheme
│                    #   – Battery, stopwatch, world clock
└── anil_orbital_codepen.html  # Original single-file CodePen prototype (reference only)
```

### Key constants (canvas space, 428 × 428 px)

| Constant | Value | Meaning |
|---|---|---|
| `R_OUT` | 154 | Outer minute ring radius |
| `R_IN` | 96 | Inner minute ring radius |
| `TW` | 20 | Ring track half-width |
| `WIN_SIZE` | 280 | Fixed Electron window size (px) |
| `visualSize` | 200 (default) | Rendered dial diameter (CSS px) |

### Sizing formula

```
scale  = (visualSize - 20) / 460
offset = (WIN_SIZE - 460 × scale) / 2   // centres dial in fixed window
```

---

## Saved State

Window position is written to:
```
~/Library/Application Support/digital-dial/dial-position.json
```
Delete this file to reset to the default bottom-right position.

---

## License

MIT
