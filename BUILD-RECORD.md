# CAPTAIN RICK'S TRICORDER — VERSION 5 · FULL VERSION · BUILD RECORD

By Richard Dale Medcoff Jr. / AARPOTECH · SS Doober · Built together with FreeMilk.
This file is the written record of everything in this repository at the time of writing.

---

## 1. What is in this repository

| Path | What it is |
| --- | --- |
| `index.html` | Opens the Engine Build (`tricorder-v6/index.html`); the Run / preview entry |
| `tricorder-v6/` | **The Engine Build** — Captain Rick's Tricorder version 5, full version, zero-build ES modules over vendored Three.js r185 |
| `version-5/` | The version 5 full panel (`tricorder-panel.html`) and the Python program (`tricorder.py`, `kujo_brain.py`) as a kept archive |
| `.github/workflows/zip-engine-build.yml` | Zips the Engine Build and puts it on GitHub (artifact + `engine-build-latest` release) |
| `README.txt` | Short banner pointing at `version-5/` and `tricorder-v6/` |

---

## 2. The Engine Build (`tricorder-v6/`)

Zero build step: plain HTML, CSS and ES modules. Three.js r185 is vendored in `vendor/three/` and mapped by an import map in `index.html`.

### Files

- `index.html` — import map, loads `planet-data.js`, `kujo-brain.js`, `src/main.js`
- `version.json` — version 5, edition FULL VERSION
- `src/main.js` — renderer, camera, frame loop (`setAnimationLoop`), resize, `--app-h` auto screen adjust, `window.BRAIN`
- `src/scene.js` — Scene base and SceneManager
- `src/scenes/TricorderScene.js` — star field background; HUD, deck, KUJO ASSIST wiring
- `src/hud.js` — 2D deck of tiles grouped GEO / MET / DATA / SHIP, assist row, message strip, panel
- `src/tools.js` — the whole tool kit (below)
- `src/sensors.js` — magnetometer, microphone, light, motion samplers; readouts; history series; ship telemetry
- `src/settings.js` — SETTINGS panel, schemes, Owner ID, NIGHT WATCH, units, Gemini key, version road, KUJO voice, chime, kits, pins, export/import
- `src/brain.js` — Ricky's brain (RICKY: seed, posture, capability line, laws)
- `src/brain-store.js` — the brain's in-memory store (the app keeps no storage of its own)
- `src/nasa-core.js` — NASA registry (22 NASA links + 3 Captain Rick programs), cookie jar through the brain, zip pack/unpack
- `src/nasa-brain.js` — Ricky runs the NASA links and packs the zip
- `src/zip.js` — store-method zip writer/reader with its own CRC32
- `src/haptics.js`, `src/icons.js` — haptics and icon stubs
- `kujo-brain.js` — KUJO bridge: `/api/kujo` (Python road) or in-browser BM25 over the Captain's own files (library road)
- `kujo-library/` — the Captain's KUJO files (KUJO, Bench Press 2027/Ricky, Sonny 2.7, Minty Moe) plus `manifest.json`
- `planet-data.js` — NASA Planetary Fact Sheet cards
- `assets/bridge-captain-face.jpg` — bridge portrait, favicon
- `styles/main.css` — dark LCARS-skinned HUD, schemes, panels, charts
- `vendor/three/` — Three.js r185 and its licence

### Deck tiles (21)

GEO: COMPASS · STAR CHART · EMF SCAN · SOUND SCAN · LIGHT SCAN · MOTION SCAN · READOUTS · HISTORY
MET: LOCAL RADAR · SPACE WEATHER
DATA: PLANET DATABASE · NASA LINKS · NASA IMAGES · NASA DATA CORE · ASK KUJO · BOOKMARKS
SHIP: FIELD NOTES · SHIP · WATCH LOG · MESSAGE BOARD · WATCH REPORT · COMMAND SHELL

### What each tool does (and how honest it is)

- **LOCAL RADAR** — ZIP or manual lat/lon once; NWS loop (US) or RainViewer world frames with a scrubber strip, play/pause, step back/forward, and AUTO RADAR REFRESH every ten minutes. Says plainly when a feed misses.
- **PLANET DATABASE** — NASA fact-sheet cards, PLANET QUIZ (real clues, score kept), COMPARE two worlds (larger figure marked, missing values called out), SAVE BOOKMARK.
- **SPACE WEATHER** — NOAA SWPC solar wind, Kp index, GOES flares; times shown; failed feed named.
- **NASA LINKS** — 25 destinations (22 NASA + 3 Captain Rick programs) on one sheet.
- **NASA IMAGES** — no-key NASA Image and Video Library search via the data core.
- **NASA DATA CORE** — cookie jar held in the brain's memory (6 h fresh), brain walk of the links with receipts, pack to zip, load cookies from zip.
- **ASK KUJO** — full chat with session history, source chips, mic dictation where offered, voice toggle; answers through `/api/kujo` or the bundled library bridge; voice and rate chosen in SETTINGS.
- **FIELD NOTES** — pad kept in the brain's memory with timestamp; SUM UP THE WATCH sends the saved notes to KUJO.
- **COMPASS** — device orientation where exposed; plain note where not.
- **STAR CHART** — rough sky chart from the NASA fact-sheet periods and the device clock, altitude and bearing per world; not a live ephemeris and says so.
- **EMF / SOUND / LIGHT / MOTION** — real sensors where the browser exposes them, camera ESTIMATE labelled, plain note when absent (iPhone Safari exposes no magnetometer).
- **READOUTS** — latest reading per instrument and ship telemetry with mode badge and read time.
- **HISTORY** — session line graphs for EMF, sound, light, motion; waiting card when a tool has not run.
- **SHIP** — the Doober's seven systems (simulated telemetry, labelled).
- **BOOKMARKS** — worlds and radar places, stored under version 5's keys so they carry across builds.
- **WATCH LOG** — today's duty roster from this session's own activity log, hour by hour.
- **MESSAGE BOARD** — one standing order under the name plate, stored under version 5's key.
- **WATCH REPORT** — location, standing order, KUJO questions, notes, tools opened; COPY TEXT.
- **COMMAND SHELL** — help, scan `<tool>`, stop, weather, radar, ask `<question>`, clear; arrow-key history.

### KUJO ASSIST and SETTINGS

- **KUJO ASSIST** row over the deck: the Captain says what to watch; KUJO (through his bridge) picks tiles by name, they open in turn, and a line says which and why — or plainly says nothing fits.
- **SETTINGS** behind the gear button: 7 colour schemes + custom colours, Owner ID chip and 10-avatar gallery, NIGHT WATCH, KM/MILES units, Gemini key, version-road check, KUJO voice and rate, watch reminder chime (15/30/60 min), saved tool kits, pinned tiles, export/import settings to a file. All remembered on this device.

---

## 3. Version 5 panel (`version-5/`)

`tricorder-panel.html` (~5,900 lines) is the full version 5 panel with every roadmap feature: KUJO (in place of Stanley Do-Right), UCARS/LCARS skin, 3D WebGL globe, conflict crusher with diff and restore, readouts, history, shell, night watch, radar playback and auto-refresh, quiz, compare, bookmarks, notes, watch log, report, message board, settings with chime and Gemini key, and more.

Behind it, the Python program (`tricorder.py`) serves the panel and answers `/api/kujo` through `kujo_brain.py` — BM25 retrieval over `kujo-library/` (the Captain's own files), with the Gemini road when a key is set.

Run it with `python3 tricorder.py` from `version-5/`.

---

## 4. Data and storage rules used

- The **brain** holds the Engine Build's data (in memory, via `src/brain-store.js`); the app keeps no storage of its own.
- Saved places and the standing order use version 5's own `localStorage` keys so they carry across both builds.
- The KUJO library index lives in memory, so there is no small cap on the Captain's data.
- Nothing is faked: a sensor or feed that does not answer says so plainly.

---

## 5. Feeds used (public, no account)

- NASA Image and Video Library — `images-api.nasa.gov`
- NASA Planetary Fact Sheets — data baked into `planet-data.js`
- NOAA SWPC — solar wind summary, planetary K index, GOES X-ray flares
- National Weather Service — points, radar loop, active alerts
- RainViewer — world radar frames
- OpenStreetMap — map tiles
- Zippopotam.us — ZIP lookup

---

## 6. Roadmap

All 46 milestones were built and marked done — from the tile search bar through the AWS/Three.js port items to KUJO ASSIST, STAR CHART, KUJO's voice picker and settings export/import.

---

## 7. GitHub

- Repository: `https://github.com/aarpotech1/captain-ricks-tricorder-demo`
- Push to `main` runs **Zip the Engine Build**: `tricorder-v6/` is zipped to
  `captain-ricks-tricorder-engine-build.zip`, uploaded as a workflow artifact and attached to the
  `engine-build-latest` release for download.

---

## 8. Preview

FreeMilk preview: `https://captain-ricks-tricorder-demo-p3rv--preview.freemilk.app/tricorder-v6/index.html`
(Run opens it.) The version 5 panel is served beside it at
`https://captain-ricks-tricorder-demo-p3rv--preview.freemilk.app/version-5/tricorder-panel.html`.
