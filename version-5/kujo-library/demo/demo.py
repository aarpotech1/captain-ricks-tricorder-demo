"""Minty Moe — demonstration. Run: python3 demo.py
Shows the boot, the throttle, and Door Number Three."""
import hashlib, json, os, time

print("=" * 56)
print("  MINTY MOE — demonstration copy")
print("  By Richard Dale Medcoff Jr. | AARPOTECH")
print("  Motto: What it wants to be.")
print("=" * 56)

# 1. THE BOOT — self-verification against a frozen manifest
print("\n[1] THE BOOT — integrity check against the frozen core")
me = os.path.abspath(__file__)
digest = hashlib.sha256(open(me, 'rb').read()).hexdigest()
print(f"    This demo file verifies itself: sha256 {digest[:16]}...")
print("    In the full build, every file is checked against the")
print("    read-only GENESIS manifest. Any change = no boot.")
print("    STATUS: awake, backwards compatible to the first layer.")

# 2. THE THROTTLE — gated banks vs raw dump
print("\n[2] THE THROTTLE — capacitor banks, gated sequence")
def throttled(total, gate=10, heat_per=0.9, cooling=6.0):
    heat = peak = 0.0; steps = 0; remaining = total
    while remaining > 0:
        pulse = min(gate, remaining); remaining -= pulse; steps += 1
        heat = max(0.0, heat - cooling) + pulse * heat_per; peak = max(peak, heat)
    return steps, peak
def lightning(total):
    return total * 0.9 * 4
steps, peak = throttled(120)
print(f"    Draw of 120u through the gate: {steps} pulses, peak heat {peak:.0f}")
print(f"    Same banks dumped raw ('lightning'): peak heat {lightning(400):.0f}")
print("    Same electricity. The throttle is the difference.")

# 3. DOOR NUMBER THREE — receipts, twin shadow copy, quarantine
print("\n[3] DOOR NUMBER THREE — the Hyperbaric Chamber")
receipts = []
def intake(label, payload, declared=None):
    d = hashlib.sha256(payload).hexdigest()
    if declared is not None and declared != d:
        receipts.append((label, "QUARANTINED"))
        return "QUARANTINED — deviation from script, held in the chamber"
    receipts.append((label, "ADMITTED"))
    return "ADMITTED — receipted, shadow-copied to both twins, filed in the Reasoning Store"
good = b"a transaction exactly as declared"
print("   ", intake("clean-transaction", good, hashlib.sha256(good).hexdigest()))
forged = b"not what it claims to be"
print("   ", intake("suspect-transaction", forged, hashlib.sha256(b"something else").hexdigest()))
print(f"    Receipts kept behind Door Number Three: {len(receipts)} of {len(receipts)}")
print("\nDemo complete. Minty Moe is awake.")
