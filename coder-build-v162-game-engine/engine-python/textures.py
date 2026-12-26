"""Procedural textures for the handheld Tricorder — drawn in pure Python
with Panda3D's PNMImage. No downloaded art, no licenses to audit:
every pixel is ours, generated at first run.

Textures made here:
  earth_texture()      — the world out the viewscreen window
  starfield_texture()  — the inside of the sky sphere (warp-capable scene)
  glow_texture()       — soft radial glow sprite (engines, atmosphere halo)
  peace_texture()      — the Captain's peace insignia, brass on clear
  planet_texture()     — a lit world for the DATA deck, from her own data
"""

import math
import random

from panda3d.core import PNMImage, Texture


def _tex(img, name):
    t = Texture(name)
    t.load(img)
    t.setMinfilter(Texture.FTLinearMipmapLinear)
    t.setMagfilter(Texture.FTLinear)
    return t


def _blend(img, x, y, r, g, b, a):
    if 0 <= x < img.getXSize() and 0 <= y < img.getYSize():
        orr, og, ob = img.getRedVal(x, y), img.getGreenVal(x, y), img.getBlueVal(x, y)
        img.setRedVal(x, y, int(orr + (r - orr) * a))
        img.setGreenVal(x, y, int(og + (g - og) * a))
        img.setBlueVal(x, y, int(ob + (b - ob) * a))


def _blob(img, cx, cy, rad, r, g, b, a, rng, wobble=0.45):
    """A soft irregular blob — continents, clouds, nebula smudges."""
    for i in range(int(rad * rad * 2.2)):
        ang = rng.uniform(0, math.tau)
        dist = abs(rng.gauss(0, rad * wobble))
        x = int(cx + math.cos(ang) * dist * 2.0)
        y = int(cy + math.sin(ang) * dist)
        _blend(img, x, y, r, g, b, a * rng.uniform(0.4, 1.0))


def earth_texture(w=1024, h=512, seed=20261223):
    rng = random.Random(seed)
    img = PNMImage(w, h, 3)
    # Deep ocean with a slow latitude shading.
    for y in range(h):
        lat = abs(y - h / 2) / (h / 2)
        for x in range(0, w, 4):
            depth = rng.uniform(0.92, 1.0)
            r = int(12 * depth + lat * 4)
            g = int((44 + (1 - lat) * 24) * depth)
            b = int((104 + (1 - lat) * 40) * depth)
            for dx in range(4):
                img.setXelVal(x + dx, y, r, g, b)
    # Continents — clustered landmasses, green heartlands, tan edges.
    for _ in range(6):
        gx, gy = rng.uniform(0, w), rng.uniform(h * 0.22, h * 0.78)
        for _ in range(4):
            cx = gx + rng.uniform(-70, 70)
            cy = gy + rng.uniform(-34, 34)
            rad = rng.uniform(24, 58)
            _blob(img, cx, cy, rad, 70, 118, 50, 0.9, rng)
            _blob(img, cx, cy, rad * 0.6, 94, 130, 56, 0.7, rng)
            _blob(img, cx + rng.uniform(-16, 16), cy + rng.uniform(-8, 8),
                  rad * 0.45, 172, 150, 96, 0.45, rng)
    # Polar caps with ragged edges.
    for x in range(w):
        n_edge = int(10 + 8 * math.sin(x * 0.05) + rng.uniform(0, 8))
        s_edge = int(12 + 8 * math.cos(x * 0.04) + rng.uniform(0, 8))
        for y in range(0, n_edge):
            _blend(img, x, y, 240, 246, 250, 0.95)
        for y in range(h - s_edge, h):
            _blend(img, x, y, 238, 244, 248, 0.95)
    # Cloud swirls riding over everything — soft and spread, so they
    # read as weather, not stars.
    for _ in range(150):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        _blob(img, cx, cy, rng.uniform(10, 30), 250, 252, 255, 0.10, rng,
              wobble=0.55)
    return _tex(img, "earth")


def starfield_texture(w=2048, h=1024, seed=77):
    rng = random.Random(seed)
    img = PNMImage(w, h, 3)
    img.fill(0.004, 0.006, 0.016)
    # A faint milky band across the sky.
    for i in range(3400):
        x = rng.uniform(0, w)
        y = h * 0.32 + (x / w) * h * 0.30 + rng.gauss(0, 42)
        _blend(img, int(x), int(y % h), 90, 100, 130, rng.uniform(0.03, 0.10))
    # Stars — most faint, a few bright with a cross spark.
    for i in range(6000):
        x, y = rng.randrange(w), rng.randrange(h)
        roll = rng.random()
        if roll > 0.995:
            bright, col = 1.0, (255, 244, 214)
        elif roll > 0.96:
            bright, col = rng.uniform(0.75, 0.95), (200, 216, 255)
        else:
            bright, col = rng.uniform(0.25, 0.8), (235, 240, 255)
        r, g, b = (int(c * bright) for c in col)
        img.setXelVal(x, y, r, g, b)
        if bright > 0.9:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0)):
                _blend(img, (x + dx) % w, y + dy, r, g, b, 0.4)
    return _tex(img, "starfield")


def glow_texture(size=256):
    img = PNMImage(size, size, 4)
    img.fill(0, 0, 0)
    c = size / 2
    for y in range(size):
        for x in range(size):
            d = math.hypot(x - c, y - c) / c
            a = max(0.0, 1.0 - d) ** 2.2
            img.setXelVal(x, y, 255, 255, 255)
            img.setAlphaVal(x, y, int(a * 255))
    t = _tex(img, "glow")
    return t


def peace_texture(size=256):
    """The peace insignia from the Captain's coat — brass ring and spokes
    on clear, drawn true: circle, one vertical, two diagonals down."""
    img = PNMImage(size, size, 4)
    img.fill(0, 0, 0)
    for yy in range(size):
        for xx in range(size):
            img.setAlphaVal(xx, yy, 0)
    brass = (216, 168, 60)
    cx = cy = size / 2
    rad = size * 0.44
    thick = size * 0.045

    def stamp(x, y):
        for yy in range(int(y - thick / 2), int(y + thick / 2) + 1):
            for xx in range(int(x - thick / 2), int(x + thick / 2) + 1):
                if 0 <= xx < size and 0 <= yy < size:
                    img.setXelVal(xx, yy, *brass)
                    img.setAlphaVal(xx, yy, 255)

    steps = 360
    for i in range(steps):
        a = math.tau * i / steps
        stamp(cx + math.cos(a) * rad, cy + math.sin(a) * rad)
    for t in range(int(rad * 2)):
        y = cy - rad + t
        stamp(cx, y)
    for t in range(int(rad * 0.98)):
        f = t / (rad * 0.98)
        stamp(cx - math.sin(math.radians(45)) * rad * f,
              cy + math.cos(math.radians(45)) * rad * f)
        stamp(cx + math.sin(math.radians(45)) * rad * f,
              cy + math.cos(math.radians(45)) * rad * f)
    return _tex(img, "peace")


def planet_texture(body, w=512, h=256, seed=4242):
    """A world for the DATA deck, generated from the body's own record:
    her NASA color, banded if she is a giant, mottled if she is rock."""
    rng = random.Random(seed + len(body.get("name", "?")))
    hexcol = body.get("color", "#9a8f80").lstrip("#")
    br, bg, bb = (int(hexcol[i:i + 2], 16) for i in (0, 2, 4))
    img = PNMImage(w, h, 3)
    kind = (body.get("kind") or "").lower()
    banded = any(k in kind for k in ("gas", "ice giant", "jovian")) or \
        body.get("name") in ("Jupiter", "Saturn", "Uranus", "Neptune")
    for y in range(h):
        band = 0.88 + 0.24 * math.sin(y * (0.55 if banded else 0.05)) if banded \
            else rng.uniform(0.94, 1.0)
        for x in range(0, w, 2):
            img.setXelVal(x, y, int(br * band), int(bg * band), int(bb * band))
            img.setXelVal(x + 1, y, int(br * band), int(bg * band), int(bb * band))
    if not banded:
        for _ in range(60):
            _blob(img, rng.uniform(0, w), rng.uniform(h * 0.1, h * 0.9),
                  rng.uniform(6, 30), int(br * 0.72), int(bg * 0.72),
                  int(bb * 0.72), 0.5, rng)
        for _ in range(40):
            _blob(img, rng.uniform(0, w), rng.uniform(h * 0.1, h * 0.9),
                  rng.uniform(4, 16), min(255, int(br * 1.25)),
                  min(255, int(bg * 1.25)), min(255, int(bb * 1.25)), 0.4, rng)
    if body.get("name") == "Earth":
        return earth_texture(w, h, seed)
    return _tex(img, "planet_" + body.get("name", "world").lower())
