"""The handheld's 3D world views — genuine modeled, lit 3D scenes in
Panda3D, built and driven by Python. This is her graphics standard:
real advanced 3D, no 2D dressed up as graphics.

Scenes:
  SPACE — the viewscreen: the SS Doober (original design, primitives,
          real materials) holding station off a living Earth, star
          shell around them both, warp streaks on the Captain's word.
  SHIP  — the Doober alone on a slow turntable, Earth in the distance.
  DATA  — the selected world as a lit sphere, textured from her own
          NASA data record.

Theme, from the Captain's bridge film (his Reel, Dec 22): dark
high-tech surfaces, glowing blue displays, navy and gold, Earth out
the window, stars streaking at warp.
"""

import math
import random

from panda3d.core import (AmbientLight, CardMaker, ColorBlendAttrib, CullFaceAttrib,
                          DirectionalLight, Material, NodePath, PointLight,
                          TransparencyAttrib)

import geom
import textures


def _mat(diffuse, specular=(0.4, 0.4, 0.4), shininess=30.0, emissive=None):
    m = Material()
    m.setDiffuse((*diffuse, 1.0))
    m.setAmbient((diffuse[0] * 0.35, diffuse[1] * 0.35, diffuse[2] * 0.35, 1.0))
    m.setSpecular((*specular, 1.0))
    m.setShininess(shininess)
    if emissive is not None and hasattr(m, "setEmissive"):
        m.setEmissive((*emissive, 1.0))
    return m


HULL = _mat((0.60, 0.65, 0.72), (0.9, 0.9, 0.95), 46)
DARK = _mat((0.13, 0.15, 0.20), (0.5, 0.5, 0.55), 24)
BRASS = _mat((0.85, 0.62, 0.20), (1.0, 0.85, 0.45), 64)
GLASS = _mat((0.25, 0.62, 0.85), (0.8, 0.95, 1.0), 70, emissive=(0.10, 0.45, 0.60))
GLOW = _mat((0.30, 0.10, 0.02), (0.6, 0.3, 0.1), 12, emissive=(1.0, 0.42, 0.08))


def _glow_sprite(tex, scale, color=(1.0, 1.0, 1.0, 1.0)):
    cm = CardMaker("glow")
    cm.setFrame(-0.5, 0.5, -0.5, 0.5)
    np = NodePath(cm.generate())
    np.setTexture(tex)
    np.setColorScale(*color)
    np.setTransparency(TransparencyAttrib.MAlpha)
    np.setAttrib(ColorBlendAttrib.make(ColorBlendAttrib.MAdd))
    np.setDepthWrite(False)
    np.setBin("transparent", 20)
    np.setScale(scale)
    np.setBillboardAxis()
    return np


class SpaceView:
    def __init__(self, render):
        self.world = render.attachNewNode("tricorder-world")
        self.glow_tex = textures.glow_texture()
        self._t = 0.0
        self.warp = False
        self.warp_f = 0.0
        self.heading = 0.0
        self.glow_level = 1.0
        self._build_lights()
        self.space_root = self.world.attachNewNode("scene-space")
        self.ship_root = self.world.attachNewNode("scene-ship")
        self.planet_root = self.world.attachNewNode("scene-planet")
        self._build_space()
        self._build_ship_scene()
        self._build_planet_scene()
        self.current = None
        self.show(None)

    # ---------- lights ----------
    def _build_lights(self):
        key = DirectionalLight("key")
        key.setColor((1.0, 0.88, 0.70, 1.0))
        knp = self.world.attachNewNode(key)
        knp.setPos(-18, -22, 26)
        knp.lookAt(0, 0, 0)
        self.world.setLight(knp)
        amb = AmbientLight("amb")
        amb.setColor((0.20, 0.25, 0.40, 1.0))
        self.world.setLight(self.world.attachNewNode(amb))
        fill = DirectionalLight("fill")
        fill.setColor((0.30, 0.36, 0.48, 1.0))
        fnp = self.world.attachNewNode(fill)
        fnp.setPos(0, -30, 8)
        fnp.lookAt(0, 0, 0)
        self.world.setLight(fnp)
        rim = PointLight("rim")
        rim.setColor((0.40, 0.60, 1.0, 1.0))
        rnp = self.world.attachNewNode(rim)
        rnp.setPos(10, 16, 6)
        self.world.setLight(rnp)

    # ---------- the ship ----------
    def build_ship(self, parent):
        """The SS Doober — staged design, rebuilt in Panda primitives:
        long hull, bridge dome, lit window band, brass-banded ring,
        twin engine pods with glow caps, tail fin with a brass tip."""
        rig = parent.attachNewNode("doober-rig")
        rig.setHpr(0, 90, 0)  # local Y-up/Z-forward into Panda world
        ship = rig.attachNewNode("SSDoober")
        ship.setPos(0, 0, -0.2)  # her geometry's own center, on the axis

        def part(np, mat, pos, hpr=(0, 0, 0), scale=None):
            np.setMaterial(mat)
            np.reparentTo(ship)
            np.setPos(*pos)
            np.setHpr(*hpr)
            if scale:
                np.setScale(*scale)
            return np

        hull = geom.make_cylinder("hull", 0.55, 2.8)
        part(hull, HULL, (0, 0, 0.3), (0, 90, 0))
        nose = geom.make_sphere("nose", 0.55)
        part(nose, HULL, (0, 0, -1.1), scale=(1, 1, 1))
        tail = geom.make_sphere("tail", 0.55)
        part(tail, DARK, (0, 0, 1.7), scale=(1, 1, 1))
        dome = geom.make_sphere("dome", 0.34)
        part(dome, GLASS, (0, 0.45, -0.7))
        band = geom.make_torus("band", 0.50, 0.575)
        part(band, GLASS, (0, 0, -0.55), (0, 90, 0))
        ring = geom.make_torus("ring", 0.78, 0.98)
        part(ring, HULL, (0, 0, 0.6), (0, 90, 0))
        stripe = geom.make_torus("stripe", 1.0, 1.045)
        part(stripe, BRASS, (0, 0, 0.6), (0, 90, 0))
        self.engine_glows = []
        for side in (-0.95, 0.95):
            pod = geom.make_cylinder("pod", 0.22, 1.5)
            part(pod, DARK, (side, -0.05, 1.1), (0, 90, 0))
            cap = geom.make_sphere("cap", 0.17)
            part(cap, GLOW, (side, -0.05, 1.9))
            g = _glow_sprite(self.glow_tex, 0.42, (1.0, 0.45, 0.12, 0.34))
            g.reparentTo(ship)
            g.setPos(side, -0.05, 2.05)
            self.engine_glows.append(g)
        fin = geom.make_box("fin", 0.08, 0.7, 0.9)
        part(fin, DARK, (0, 0.55, 1.55))
        tip = geom.make_sphere("tip", 0.06)
        part(tip, BRASS, (0, 0.92, 1.55))
        return rig

    def _stars(self, parent, radius=300):
        sky = geom.make_sphere("sky", radius, 32, 20)
        sky.setTexture(textures.starfield_texture())
        sky.setTwoSided(True)
        sky.setAttrib(CullFaceAttrib.makeReverse())
        sky.setLightOff()
        sky.setBin("background", -10)
        sky.setDepthWrite(False)
        sky.reparentTo(parent)
        return sky

    def _earth(self, parent, pos, radius):
        earth = geom.make_sphere("earth", radius, 48, 32)
        earth.setTexture(textures.earth_texture())
        earth.setMaterial(_mat((1.0, 1.0, 1.0), (0.25, 0.3, 0.4), 18))
        earth.reparentTo(parent)
        earth.setHpr(0, 90, 0)  # poles up — not pole-on to the window
        earth.setPos(*pos)
        halo = _glow_sprite(self.glow_tex, radius * 3.0, (0.30, 0.52, 1.0, 0.15))
        halo.reparentTo(parent)
        # Parked BEHIND the world, so the sphere occludes the sprite's
        # bright heart and only a rim of light escapes the limb —
        # measured: a centered billboard washes the face pale.
        halo.setPos(pos[0], pos[1] + radius * 1.3, pos[2])
        return earth

    def _build_space(self):
        self._stars(self.space_root)
        self.space_ship = self.build_ship(self.space_root)
        self.space_ship.setScale(1.3)
        self.space_earth = self._earth(self.space_root, (21, 46, 7), 8.5)
        # Warp streaks — long thin bolts of starlight, hidden at rest.
        self.streaks = self.space_root.attachNewNode("warp-streaks")
        rng = random.Random(9)
        bolt = geom.make_box("bolt", 0.09, 0.09, 1.0)
        streak_mat = _mat((0.75, 0.85, 1.0), (1, 1, 1), 4,
                          emissive=(0.55, 0.68, 1.0))
        self.streaks.setLightOff()
        self.streaks.setColorScale(1.6, 1.7, 2.0, 1.0)
        self._streak_nodes = []
        for _ in range(240):
            inst = bolt.copyTo(self.streaks)
            inst.setMaterial(streak_mat)
            a = rng.uniform(0, math.tau)
            r = rng.uniform(6, 42)
            inst.setPos(math.cos(a) * r, rng.uniform(-70, 90), math.sin(a) * r)
            inst.setHpr(0, 90, 0)
            inst.setScale(1, 1, rng.uniform(4, 10))
            self._streak_nodes.append(inst)
        self.streaks.hide()

    def _build_ship_scene(self):
        self._stars(self.ship_root)
        self.turntable = self.ship_root.attachNewNode("turntable")
        self.ship_scene_ship = self.build_ship(self.turntable)
        self.ship_scene_ship.setScale(1.55)
        self._earth(self.ship_root, (20, 30, -12), 4.5)

    def _build_planet_scene(self):
        self._stars(self.planet_root)
        self.planet_spin = self.planet_root.attachNewNode("planet-spin")
        self.planet_np = geom.make_sphere("planet", 3.1, 48, 32)
        self.planet_np.setMaterial(_mat((1.0, 1.0, 1.0), (0.25, 0.3, 0.4), 18))
        self.planet_np.setHpr(0, 90, 0)
        self.planet_np.reparentTo(self.planet_spin)
        # No halo sprite here — measured on the bench, an additive
        # billboard in front of a bright world washes her face into a
        # pale disc. The planet carries herself.

    # ---------- public roads ----------
    def set_planet(self, body):
        self.planet_np.setTexture(textures.planet_texture(body))

    def set_heading(self, degrees):
        self.heading = float(degrees)

    def set_engine_glow(self, level):
        self.glow_level = max(0.0, min(2.0, float(level)))

    def set_warp(self, on):
        self.warp = bool(on)
        if self.warp:
            self.streaks.show()
        else:
            self.streaks.hide()

    def show(self, which):
        self.current = which
        for name, root in (("space", self.space_root), ("ship", self.ship_root),
                           ("planet", self.planet_root)):
            if name == which:
                root.show()
            else:
                root.hide()

    def camera_for(self, which):
        """(pos, look) per scene, Panda world coords."""
        if which == "space":
            return (-1.0, -11.0, 2.0), (1.0, 3.0, 0.2)
        if which == "ship":
            return (0, -15.0, 2.4), (0, 0, 0.2)
        if which == "planet":
            return (0, -11.5, 1.3), (0, 0, 0)
        return (0, -13.5, 2.2), (0, 0, 0)

    def update(self, dt):
        self._t += dt
        t = self._t
        bob = math.sin(t * 0.5) * 0.16
        if hasattr(self, "space_ship"):
            self.space_ship.setZ(bob)
            self.space_ship.setH(self.heading + 128.0
                                 + math.sin(t * 0.05) * 2.2)
        if hasattr(self, "space_earth"):
            self.space_earth.setH(t * 0.55)
        if hasattr(self, "turntable"):
            self.turntable.setH(t * 3.5)
        if hasattr(self, "planet_spin"):
            self.planet_spin.setH(t * 4.0)
        pulse = (1.25 + 0.5 * math.sin(t * 3.0)) * self.glow_level
        target = 1.0 if not self.warp else 2.0
        self.warp_f += (target - self.warp_f) * min(1.0, dt * 2.5)
        for g in getattr(self, "engine_glows", []):
            s = 0.42 * pulse * (0.8 + 0.45 * self.warp_f)
            g.setScale(s)
            g.setColorScale(1.0, 0.45, 0.12, 0.26 + 0.18 * self.warp_f)
        if self.warp and self.current == "space":
            speed = 55.0 * self.warp_f
            for inst in self._streak_nodes:
                z = inst.getZ()  # streaks run along world Y in this build
                y = inst.getY() - speed * dt
                if y < -70:
                    y = 90
                inst.setY(y)
                inst.setScale(1, 1, 4 + 9 * self.warp_f)
