# ProcureFlow

**Enterprise Resource Planning & Purchase Request Authorization System**

ProcureFlow is a purchase-request management application for manufacturing teams. It
turns a messy pile of historical purchase-request spreadsheets into a fast, searchable,
analytics-driven workflow — available as a web app, a distributable Windows desktop
build, and a single read-only HTML file for sharing the records.

---

## Highlights

- **Role-based workflow** — Employees submit requests; ESS reviews, orders, and receives them; Admins manage users.
- **Item Catalog** — every line item ever ordered, flattened into one searchable table with fuzzy matching across names, descriptions, vendors, and part numbers.
- **Powerful filtering** — filter by workcell, requester, supplier, item type, status, unit-price range, and date range. Every cell is clickable to drill down instantly.
- **Consumable vs. Tool classification** — color-coded so reorder-often consumables (screws, wire, gloves, fittings) are distinct from durable tools.
- **Analytics** — personal and global spend, spend-by-workcell, status distribution, and approval-time metrics, with clickable charts that jump into the catalog.
- **Persistent highlighting** — search terms stay highlighted as you navigate from the catalog into individual requests.
- **Light / Dark theme** toggle and an adjustable **UI scale** slider.
- **Offline-first desktop build** — Tailwind and fonts are bundled, so it runs without an internet connection.
- **Shareable single-file viewer** — one HTML file with every record built in; opens in any browser with no sign-in or install.

---

## Screenshots

### Login & First-Time Sign-In
![Login](assests/login.png)
![First time sign in](assests/first%20time%20sign%20in.png)

### Dashboard (Dark & Light)
![Dashboard](assests/dashboard.png)
![Dashboard light](assests/dashboard%20light.png)

### Item Catalog — Fuzzy Matching
![Fuzzy matching catalog](assests/fuzzy%20matching%20catalog.png)

### Request Detail — Manifest
![Ordered request](assests/Ordered.png)

### Analytics (Personal & Global)
![Analytics](assests/Analytics.png)
![Global analytics](assests/global%20analytics.png)
![Global analytics light](assests/global%20analytics%20light.png)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI | React 19 + TypeScript |
| Styling | Tailwind CSS (bundled via PostCSS) |
| Build | Vite 6 |
| Desktop | Electron 33 + electron-builder |
| Icons | lucide-react |
| Fonts | Manrope + JetBrains Mono (self-hosted via @fontsource) |

---

## Getting Started (Development)

```bash
npm install      # install dependencies
npm run dev      # start the dev server at http://localhost:3000
```

### Demo logins

Use any of the personnel quick-login buttons on the sign-in screen. The default password
policy is **Last Name + First Initial** (e.g. `JacksonG`).

---

## Sharing the Records (Single HTML File)

To share the historical records and analytics, build one self-contained HTML file:

```powershell
npm run build:html             # -> release/ProcureFlow.html
.\build-desktop.bat 4          # same thing from the build menu
```

- Send the file by email or Teams, or put it on a share. Opening it in Edge or Chrome is all it takes: no install, no server, no internet.
- It opens straight to the records with no sign-in. Dashboard, Item Catalog, Analytics (global or by requester) and request details all work; creating, editing, approving and messaging are hidden.
- The data, styles and fonts are all inside the file (about 0.85 MB), and nothing is saved back. Rebuild and re-send it when the records change.

---

## Building the Desktop App

A reproducible build script packages the app into a Windows installer and a portable build:

```powershell
./build-desktop.ps1            # full build -> installer in ./release
./build-desktop.ps1 -Run       # build the web bundle then launch Electron (no packaging)
./build-desktop.ps1 -SkipInstall   # skip npm install if deps already present
```

Artifacts are written to `release/`:

- `ProcureFlow Setup 0.0.0.exe` — Windows NSIS installer
- `win-unpacked/ProcureFlow.exe` — portable build (no install required)

> The app icon and splash screen are generated automatically via `npm run icon`.

---

## Project Structure

```
App.tsx                 # Root component, navigation, theme & UI-scale state
index.tsx               # Entry point (imports bundled CSS)
index.css               # Tailwind directives, theme tokens, self-hosted fonts
components/
  Dashboard.tsx         # Request list, search, workcell drill-down
  ItemExplorer.tsx      # Flattened searchable item catalog with filters
  RequestDetail.tsx     # Single request view + manifest search
  Analytics.tsx         # Spend & status analytics with clickable charts
  RequestForm.tsx       # Create / edit a request
  Login.tsx             # Authentication screen
  AdminPanel.tsx        # User management
services/
  db.ts                 # LocalStorage-backed data layer
  historicData.ts       # Normalized seed data (generated from spreadsheets)
  itemCategory.tsx      # Consumable/Tool classification
  tableTools.tsx        # Fuzzy search, highlighting, sortable table columns
  mode.ts               # Viewer-mode flag for the single-file build
electron/
  main.cjs              # Electron main process + splash window
  preload.cjs           # Secure preload bridge
  splash.html           # Animated loading splash
scripts/
  generate-icon.mjs     # Generates app icon (PNG) + favicon (SVG)
build-desktop.ps1       # Reproducible desktop build script
build-desktop.bat       # Build menu: portable EXE, folder, MSI, or single HTML file
```

---

## Notes

- Data is seeded from a normalized version of the Master PR Record and persists in the
  browser's localStorage. Clearing site data resets to the seed. The single-file viewer
  ignores localStorage for records and always shows the data built into the file.
- This is a demo application; authentication and the "password policy" are illustrative,
  not production security.
