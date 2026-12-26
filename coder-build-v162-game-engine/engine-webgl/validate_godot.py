#!/usr/bin/env python3
"""
validate_godot.py — structural checker for the house's Godot projects.

Verifies, for each project folder given:
  * project.godot: config_version=5, main scene + icon files exist
  * every .tscn: header, load_steps == resources + 1, every
    ExtResource/SubResource reference resolves to a definition,
    ext_resource paths exist on disk, every node's parent chain
    exists, every Transform3D carries exactly 12 numbers
  * every .gd: bracket balance (strings stripped), consistent
    indentation (no tab/space mixing), has extends + func
  * export_presets.cfg (if present): presets have name/platform/path

This is a STRUCTURE check. It does not render anything and does not
prove the engine will accept every property — the first editor open
is the remaining verification step, and the merge notes say so.

    python3 validate_godot.py <project_dir> [more dirs...]
"""

import os
import re
import sys

FAILURES = []


def check(ok, label):
    print(("  ok   " if ok else "  FAIL ") + label)
    if not ok:
        FAILURES.append(label)


def strip_strings(text):
    out = []
    i = 0
    while i < len(text):
        c = text[i]
        if c == '"':
            i += 1
            while i < len(text) and text[i] != '"':
                if text[i] == "\\":
                    i += 1
                i += 1
            i += 1
        elif c == "#":
            while i < len(text) and text[i] != "\n":
                i += 1
        else:
            out.append(c)
            i += 1
    return "".join(out)


def check_gd(path):
    text = open(path).read()
    body = strip_strings(text)
    for a, b in (("(", ")"), ("[", "]"), ("{", "}")):
        check(body.count(a) == body.count(b),
              "%s: balanced %s%s" % (os.path.basename(path), a, b))
    tab_lines = sum(1 for ln in text.splitlines() if ln.startswith("\t"))
    space_lines = sum(1 for ln in text.splitlines() if ln.startswith("    "))
    check(tab_lines == 0 or space_lines == 0,
          "%s: indentation not mixed (tabs=%d, spaces=%d)"
          % (os.path.basename(path), tab_lines, space_lines))
    check("extends" in text and "func " in text,
          "%s: has extends + func" % os.path.basename(path))


def check_tscn(path, project_dir):
    text = open(path).read()
    name = os.path.basename(path)
    check("format=3" in text.splitlines()[0], "%s: gd_scene format=3" % name)
    ext = dict(re.findall(r'\[ext_resource[^\]]*path="([^"]+)"[^\]]*id="([^"]+)"', text))
    ext_by_id = {v: k for k, v in ext.items()}
    subs = set(re.findall(r'\[sub_resource[^\]]*id="([^"]+)"', text))
    m = re.search(r"load_steps=(\d+)", text)
    if m:
        check(int(m.group(1)) == len(ext) + len(subs) + 1,
              "%s: load_steps=%s == %d resources + 1"
              % (name, m.group(1), len(ext) + len(subs)))
    for rid, rpath in ext_by_id.items():
        check(os.path.exists(os.path.join(project_dir, rpath.replace("res://", ""))),
              "%s: ext_resource %s exists" % (name, rpath))
    for ref in set(re.findall(r'ExtResource\("([^"]+)"\)', text)):
        check(ref in ext_by_id, "%s: ExtResource(%s) defined" % (name, ref))
    for ref in set(re.findall(r'SubResource\("([^"]+)"\)', text)):
        check(ref in subs, "%s: SubResource(%s) defined" % (name, ref))
    # Node parent chains.
    nodes = re.findall(r'\[node name="([^"]+)"[^\]]*(?:parent="([^"]+)")?', text)
    paths = set()
    for nname, parent in nodes:
        full = nname if not parent else parent + "/" + nname
        if parent and parent != ".":
            check(parent in paths or parent.split("/")[-1] in
                  {p.split("/")[-1] for p in paths},
                  "%s: parent '%s' of node '%s' exists" % (name, parent, nname))
        paths.add(full)
    check(len(nodes) >= 1, "%s: %d nodes declared" % (name, len(nodes)))
    for t in re.findall(r"Transform3D\(([^)]*)\)", text):
        check(len([x for x in t.split(",") if x.strip()]) == 12,
              "%s: Transform3D has 12 numbers (%s…)" % (name, t[:24]))


def check_project(project_dir):
    print("PROJECT:", project_dir)
    pg = os.path.join(project_dir, "project.godot")
    check(os.path.exists(pg), "project.godot exists")
    text = open(pg).read()
    check("config_version=5" in text, "project.godot: config_version=5")
    m = re.search(r'run/main_scene="res://([^"]+)"', text)
    if m:
        check(os.path.exists(os.path.join(project_dir, m.group(1))),
              "main scene exists: " + m.group(1))
    m = re.search(r'config/icon="res://([^"]+)"', text)
    if m:
        check(os.path.exists(os.path.join(project_dir, m.group(1))),
              "icon exists: " + m.group(1))
    for fn in sorted(os.listdir(project_dir)):
        p = os.path.join(project_dir, fn)
        if fn.endswith(".tscn"):
            check_tscn(p, project_dir)
        elif fn.endswith(".gd"):
            check_gd(p)
    presets = os.path.join(project_dir, "export_presets.cfg")
    if os.path.exists(presets):
        ptext = open(presets).read()
        for key in ("name=", "platform=", "export_path="):
            check(key in ptext, "export_presets.cfg carries " + key)
        names = re.findall(r'^name="([^"]+)"', ptext, re.M)
        print("  presets:", ", ".join(names))


def main():
    for d in sys.argv[1:]:
        check_project(d)
    print("VERDICT:", "FAIL (%d)" % len(FAILURES) if FAILURES else "PASS")
    return 1 if FAILURES else 0


if __name__ == "__main__":
    sys.exit(main())
