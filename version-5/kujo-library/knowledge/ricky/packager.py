#!/usr/bin/env python3
"""
THE PACKAGER — Ricky's Bond-and-Nasty road.

From minty-moe-2.0: "every Minty Moe module ships as a self-describing
bundle with a manifest of imports, exports, and versions." This is that
road, in Ricky's own stdlib Python: point it at a folder and it builds
a bundle — the files, copied whole, beside a MANIFEST.txt that names
every file with its size and SHA-256, and a bundle header that says
what the bundle is, what it exports, and what it asks of the house.

Readable source, per the house code rule. Standard library only.

Run:  python3 packager.py <source-folder> <bundle-folder>
      python3 packager.py --verify <bundle-folder>
"""

import hashlib
import json
import os
import shutil
import sys

BUNDLE_FORMAT = "aarpotech-bundle/1"


def _hash(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        while True:
            chunk = handle.read(1024 * 1024)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def build_bundle(source, bundle_dir, name=None, exports=None):
    """Copy source's files into bundle_dir with a self-describing manifest."""
    source = os.path.abspath(source)
    files = []
    for root, dirs, names in os.walk(source):
        dirs.sort()
        for filename in sorted(names):
            full = os.path.join(root, filename)
            rel = os.path.relpath(full, source)
            files.append((rel, full))
    os.makedirs(bundle_dir, exist_ok=True)
    entries = []
    for rel, full in files:
        dest = os.path.join(bundle_dir, rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.copyfile(full, dest)
        entries.append({
            "path": rel.replace(os.sep, "/"),
            "bytes": os.path.getsize(full),
            "sha256": _hash(full),
        })
    manifest = {
        "format": BUNDLE_FORMAT,
        "name": name or os.path.basename(source),
        "packager": "Ricky — the Bond-and-Nasty road",
        "exports": exports or [],
        "imports": [],
        "files": entries,
        "file_count": len(entries),
        "total_bytes": sum(e["bytes"] for e in entries),
    }
    lines = [
        "AARPOTECH BUNDLE — %s" % manifest["name"],
        "Format: %s" % BUNDLE_FORMAT,
        "Packaged by Ricky, on the Bond-and-Nasty road.",
        "Exports: %s" % (", ".join(manifest["exports"]) or "(none declared)"),
        "Files: %d   Total bytes: %d" % (manifest["file_count"],
                                         manifest["total_bytes"]),
        "",
    ]
    for entry in entries:
        lines.append("%s  %10d  %s" % (entry["sha256"], entry["bytes"],
                                       entry["path"]))
    with open(os.path.join(bundle_dir, "MANIFEST.txt"), "w") as handle:
        handle.write("\n".join(lines) + "\n")
    with open(os.path.join(bundle_dir, "manifest.json"), "w") as handle:
        json.dump(manifest, handle, indent=2)
    return manifest


def verify_bundle(bundle_dir):
    """Re-read a bundle and check every file against its manifest."""
    with open(os.path.join(bundle_dir, "manifest.json")) as handle:
        manifest = json.load(handle)
    bad = []
    for entry in manifest["files"]:
        path = os.path.join(bundle_dir, entry["path"])
        if not os.path.isfile(path):
            bad.append((entry["path"], "missing"))
        elif os.path.getsize(path) != entry["bytes"]:
            bad.append((entry["path"], "size changed"))
        elif _hash(path) != entry["sha256"]:
            bad.append((entry["path"], "hash changed"))
    return {"bundle": manifest["name"], "files": manifest["file_count"],
            "bad": bad, "ok": not bad}


def main(argv):
    if "--verify" in argv:
        idx = argv.index("--verify")
        print(json.dumps(verify_bundle(argv[idx + 1]), indent=2))
        return 0
    if len(argv) >= 2:
        manifest = build_bundle(argv[0], argv[1])
        print("Bundle '%s': %d files, %d bytes -> %s"
              % (manifest["name"], manifest["file_count"],
                 manifest["total_bytes"], argv[1]))
        return 0
    print(__doc__)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
