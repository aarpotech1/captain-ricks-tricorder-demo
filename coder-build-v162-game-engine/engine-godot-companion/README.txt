SS DOOBER BRIDGE — TRICORDER COMPANION (Godot 4)
=================================================
The Tricorder's 3D companion: a real engine project (Godot, MIT
license) whose first room is the bridge of the SS Doober — deck,
consoles with lit screens, the Captain's chair, and Earth turning
outside the window under a shell of stars.

STATUS (Dec 23, 2026): SCAFFOLDED, NOT YET EXPORTED.
This bench has no Godot binary on it, so the project is complete as
source — scenes, script, presets — and waits on the one toolchain
step in EXPORT-NOTES.txt. No export in this folder is real yet, and
none is claimed. When the editor is installed, this project opens,
runs (F6/F5 in the editor), and exports to Windows, Linux, and Web
from the presets already written here.

FILES
-----
project.godot      Project definition (Godot 4, GL Compatibility
                   renderer so she runs on old phones too).
bridge.tscn        The bridge scene — every beam and console declared
                   in the open, readable text like all our code.
bridge.gd          Scene driver: camera sway, Earth rotation, console
                   light breathing, star shell built in code.
export_presets.cfg Windows Desktop, Linux/X11, and Web presets.
icon.svg           Her mark: ring, planet, and stars.

DESIGN NOTES
------------
- The ship is an ORIGINAL design (the Captain's own SS Doober). No
  franchise names, shapes, or marks anywhere in this project.
- The bridge is built from engine primitives — no downloaded models,
  so there is no model license to audit. Every asset in this folder
  was made here.
- GDScript is Python-family; that is half of why Godot won the
  Tricorder (see the hunt report). The other half: one project
  exports to Windows, Linux, Android, iOS, and the Web.
- Roadmap, Captain's word first: Stan's console station on this
  bridge, a walk-around camera, and the SPACE deck link back to the
  panel build.
