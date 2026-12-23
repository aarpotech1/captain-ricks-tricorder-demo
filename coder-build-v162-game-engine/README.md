# Captain Rick's Personal Tricorder — v1.6.2 Coder Build + Game Engine

**Captain Rick's Personal Tricorder, by AARPOTECH**

This is the public **coder build** of the Tricorder's stable **v1.6.2**,
published by Captain Rick (AARPOTECH) so other coders can look at the
work, pull it, test it, and build on it — under the AARPOTECH license
in `LICENSE.txt`. Rick (AARPOTECH) is the licensor; the credit line
above rides on every use.

## What this build is — and is not

- The v1.6.2 panel and Python program, in **demo form**.
- **Demo law, plainly:** Stan's brain is **not aboard** this build.
  There is no `stanley-brain.js`, no embedded question bank, and no
  chat bot in this panel. The brain stays in the Captain's private
  full build. Search here runs through the Navigational Chart engines
  (Google home base, Bing, DuckDuckGo, Yahoo, Brave, Startpage) and
  the live Library of Congress search — links, not a stored brain.
- The **game-engine work** rides alongside, in the open:
  - `engine-webgl/` — the Godot WebGL SPACE stage (the SS Doober in
    real 3D, built in code), with its panel host shell and merge notes.
  - `engine-python/` — the Python 3D engine pieces (Panda3D):
    procedural geometry, procedural textures, and the lit 3D world
    views, plus a small demo runner.
  - `engine-godot-companion/` — the Godot bridge companion project
    (scaffolded; see its `EXPORT-NOTES.txt` for the one toolchain
    step — installing the Godot editor — that an export still needs).

## Run it

Panel only (any browser):

    open tricorder-panel.html        # or double-click it

As the Python program (Python 3, standard library only):

    python3 tricorder.py             # then open http://localhost:8765/

Python engine demo (needs Panda3D — `pip install panda3d`):

    cd engine-python
    python3 engine_demo.py --selfcheck     # builds the 3D scenes, no window
    python3 engine_demo.py                 # opens the SPACE view

Godot projects: open the folder in the Godot 4 editor and run the
main scene. `engine-webgl/validate_godot.py` checks both Godot
projects' structure without the editor:

    python3 engine-webgl/validate_godot.py engine-webgl engine-godot-companion

Smoke check for the whole coder build:

    python3 tests/smoke_check.py

## What to test (the Captain's ask)

1. The panel: every deck and tool on desktop and on a phone browser.
   Sensors the browser does not expose should say so honestly —
   never a dead button, never a faked reading.
2. The engine graphics in the SPACE view: the Godot WebGL stage
   (`engine-webgl/`) and the Python scenes (`engine-python/`) —
   heading changes (`set_heading`) and engine glow
   (`set_engine_glow`) are the panel hooks to exercise.
3. The merge: `engine-webgl/MERGE-NOTES.txt` walks the stage into
   the panel's SPACE deck step by step. A tested merge is the most
   valuable report back there is.

## Report back

Open an issue or a pull request on this repository with:

- what you ran (OS, browser / Python / Godot versions),
- what you tested, and what you saw — screenshots or frames welcome,
- anything broken, with the steps that broke it.

Improvements are welcome as pull requests against `main`. Work you
contribute is reviewed by the Captain before it merges; the
AARPOTECH license and credit line stay on the work.

## Layout

See `CODE-MAP.md` for what every file is and where it plugs in, and
`DEMO-NOTES.md` for exactly how this public demo differs from the
private full v1.6.2.
