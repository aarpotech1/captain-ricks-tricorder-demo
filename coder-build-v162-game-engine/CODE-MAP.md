# CODE MAP — v1.6.2 Coder Build + Game Engine

Captain Rick's Personal Tricorder, by AARPOTECH. Every file in this
build, what it is, and where it plugs in. All source is readable —
no minified or black-box files anywhere in this build.

## The instrument

| File | What it is |
|---|---|
| `tricorder-panel.html` | Her face — the whole panel (HTML/CSS/JS in one readable file). v1.6.2, coder-demo form (see `DEMO-NOTES.md`). Loads `planet-data.js` and the media files beside it. |
| `tricorder.py` | The program — a Python 3 stdlib HTTP server + JSON APIs (`/api/planets`, `/api/search`, `/api/library`, `/api/weather`, `/api/simscan`). Serves the panel. |
| `tricorder_scans.py` | Scan engines, mission deck and toggle logic for the Python program. |
| `planet_database.py` | NASA planet database module (search + attribute cards). |
| `planet_database.json` | The database file — 19 bodies, NASA Planetary Fact Sheet data. |
| `planet-data.js` | The same database rendered for the panel. Rebuild with `build_data.py`. |
| `build_data.py` | Rebuilds `planet-data.js` from `planet_database.json`. |
| `make_sounds.py` | Renders the synthesized sound set for the full package (the panel herself synthesizes her sounds live; this is the packaged-set builder). |
| `version.json` | The version road file the build checks for updates. |
| `bridge-captain-face.jpg` | The Captain's portrait, button-sized — her icon and Bridge still. |
| `bridge-captain-15s.mp4` | The Captain on his bridge, 15 seconds (compressed cut). |
| `teleport-captain.mp4` / `teleport-crew.mp4` | The transporter cuts (compressed), played by the Transporter station. |

## The game engine

| File | What it is |
|---|---|
| `engine-webgl/project.godot` | Godot 4 project for the SPACE stage (GL Compatibility renderer). |
| `engine-webgl/space_stage.gd` | Builds the SS Doober + 1,200-star shell in code at startup; panel hooks `set_heading(deg)`, `set_engine_glow(0..2)`. |
| `engine-webgl/space_stage.tscn` | The stage scene (camera, lights, background). |
| `engine-webgl/panel-host.html` | The panel-side shell the Web export drops into, with an honest fallback face until the export exists. |
| `engine-webgl/export_presets.cfg` | The Web export preset. |
| `engine-webgl/MERGE-NOTES.txt` | How the stage merges into the panel's SPACE deck, step by step, with the bench state stated plainly. |
| `engine-webgl/validate_godot.py` | Structural checker for both Godot projects (references, load steps, script balance). Structure, not pixels. |
| `engine-godot-companion/` | The SS Doober bridge companion (Godot 4): `bridge.tscn` + `bridge.gd` (camera sway, Earth turning, console light), presets for Windows/Linux/Web, `EXPORT-NOTES.txt` for the toolchain step. |
| `engine-python/geom.py` | Procedural geometry in pure Python (boxes, spheres, cylinders, tori — true normals + UVs) for Panda3D. No model files. |
| `engine-python/textures.py` | Procedural textures in pure Python (Earth, starfield, glow, peace insignia, planet skins). No downloaded art. |
| `engine-python/spaceview.py` | The lit 3D world views: SPACE (ship off a living Earth), SHIP (turntable), DATA (a world as a lit sphere). |
| `engine-python/engine_demo.py` | A small runner: opens the SPACE view, or `--selfcheck` builds all three scenes headless and reports. |
| `engine-python/requirements.txt` | The one dependency of the Python engine pieces: Panda3D. |

## Checks

| File | What it is |
|---|---|
| `tests/smoke_check.py` | Verifies this coder build: no brain files or banks aboard, every panel-referenced local file present, Python sources compile, Godot projects validate. |

## License

`LICENSE.txt` — the AARPOTECH Attribution License. AARPOTECH is the
licensor; the credit "Captain Rick's Personal Tricorder, by
AARPOTECH" rides on every use, downstream included.
