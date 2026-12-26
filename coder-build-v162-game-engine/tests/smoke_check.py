#!/usr/bin/env python3
"""Smoke check for the v1.6.2 coder build (public demo + game engine).

Verifies, from this folder:
  1. Demo law — no Stan brain aboard: no stanley-brain.js anywhere,
     and the panel carries no bank/chat markers.
  2. Every local file the panel references is present beside it.
  3. The Python sources compile (panel program + engine pieces).
  4. Both Godot projects pass the structural validator.

    python3 tests/smoke_check.py
"""

import py_compile
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
FAIL = []


def check(ok, label):
    print(("  ok   " if ok else "  FAIL ") + label)
    if not ok:
        FAIL.append(label)


panel = (HERE / "tricorder-panel.html").read_text(errors="replace")

# 1 — demo law
check(not list(HERE.rglob("stanley-brain.js")), "no stanley-brain.js in the build")
check(not list(HERE.rglob("stanley_bank.json")), "no stanley_bank.json in the build")
for marker in ("STANLEY_BANK", "STANLEY_CAPITALS", "SHIP_BRAIN", "chatAnswer",
               "sendChat", 'id="chatPanel"', 'src="stanley-brain.js"'):
    check(marker not in panel, "panel carries no %r" % marker)

# 2 — panel references
refs = sorted(set(re.findall(r'(?:src|href)\s*=\s*"([^"]+)"', panel)))
local = [r for r in refs
         if re.fullmatch(r"[\w./-]+\.(?:html|js|json|jpg|jpeg|png|mp4)", r)
         and "NN" not in r]
for r in local:
    check((HERE / r).exists(), "panel reference present: %s" % r)

# 3 — Python compiles
for rel in ("tricorder.py", "tricorder_scans.py", "planet_database.py",
            "build_data.py", "make_sounds.py",
            "engine-python/geom.py", "engine-python/textures.py",
            "engine-python/spaceview.py", "engine-python/engine_demo.py",
            "engine-webgl/validate_godot.py"):
    try:
        py_compile.compile(str(HERE / rel), doraise=True)
        check(True, "compiles: %s" % rel)
    except py_compile.PyCompileError as e:
        check(False, "compiles: %s (%s)" % (rel, e))

# 4 — Godot structure
proc = subprocess.run(
    [sys.executable, str(HERE / "engine-webgl" / "validate_godot.py"),
     str(HERE / "engine-webgl"), str(HERE / "engine-godot-companion")],
    capture_output=True, text=True)
check(proc.returncode == 0, "Godot projects validate (validator exit %d)" % proc.returncode)
if proc.returncode != 0:
    print(proc.stdout)
    print(proc.stderr)

print("\nSMOKE CHECK:", "FAIL — %d" % len(FAIL) if FAIL else "ALL PASS")
sys.exit(1 if FAIL else 0)
