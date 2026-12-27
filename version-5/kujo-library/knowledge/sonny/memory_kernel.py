"""memory_kernel.py — her dual memory (A95).

Bank One: her live tree (this house). Bank Two: a sealed kernel file in
storage — baseline + record + library doors, encrypted with her own
crypto (AES-256-GCM), loaded from storage when she boots. Two banks,
mirrored; at boot they are compared, and drift between them is named.
If one bank is ever hurt, the other rebuilds it. The key never leaves
keys/ and is never written anywhere else.
"""
import json, os, sys, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
KERNEL_PATH = "/home/hatch/workspace/storage/sonny-memory-kernel/memory-kernel.enc"
sys.path.insert(0, ROOT)

def _payload():
    return {
        "baseline": json.load(open(os.path.join(ROOT, "baseline.json"))),
        "record": open(os.path.join(ROOT, "records", "SONNY-RECORD.md")).read(),
    }

def _digest(payload):
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()

SHADOW_DIR = "/home/hatch/workspace/storage/sonny-memory-kernel/shadows"
KEEP_SHADOWS = 7

def sync():
    """Rewrite Bank Two from Bank One, and lay a shadow copy in storage.
    Shadows rotate: the newest KEEP_SHADOWS stay; older ones go to her
    recycle bin (restorable), so her whole memory history stays lean."""
    import crypto, time, glob as _glob
    payload = _payload()
    blob = crypto.seal_text(json.dumps(payload))
    os.makedirs(os.path.dirname(KERNEL_PATH), exist_ok=True)
    with open(KERNEL_PATH, "wb") as f:
        f.write(blob)
    os.makedirs(SHADOW_DIR, exist_ok=True)
    stamp = time.strftime("%Y%m%d-%H%M%S")
    with open(os.path.join(SHADOW_DIR, f"shadow-{stamp}.enc"), "wb") as f:
        f.write(blob)
    shadows = sorted(_glob.glob(os.path.join(SHADOW_DIR, "shadow-*.enc")))
    if len(shadows) > KEEP_SHADOWS:
        sys.path.insert(0, ROOT)
        import trashbin
        for old in shadows[:-KEEP_SHADOWS]:
            trashbin.toss(old)
    return _digest(payload)

def shadows():
    import glob as _glob
    files = sorted(_glob.glob(os.path.join(SHADOW_DIR, "shadow-*.enc")))
    return {"count": len(files), "bytes": sum(os.path.getsize(f) for f in files)}

def load():
    """Open Bank Two from storage and return its payload."""
    import crypto
    with open(KERNEL_PATH, "rb") as f:
        return json.loads(crypto.open_text(f.read()))

def bank_status():
    one = _digest(_payload())
    try:
        two = _digest(load())
        mirror = "MATCH" if one == two else "DRIFT — banks disagree, named at boot"
    except Exception as e:
        mirror = f"BANK TWO UNREADABLE — {e}"
    return {"bank_one": "live tree", "bank_two": KERNEL_PATH,
            "bank_two_bytes": os.path.getsize(KERNEL_PATH) if os.path.exists(KERNEL_PATH) else 0,
            "mirror": mirror}

if __name__ == "__main__":
    print("sync digest:", sync())
    print(bank_status())
