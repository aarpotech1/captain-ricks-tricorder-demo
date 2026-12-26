#!/usr/bin/env python3
"""Tricorder Python engine demo — the Panda3D world views, standalone.

    python3 engine_demo.py               opens the SPACE view (a window)
    python3 engine_demo.py --selfcheck   builds all three scenes offscreen
                                         and reports; no window needed

Needs Panda3D (see requirements.txt). The scenes are the Tricorder's
own: SPACE (the SS Doober off a living Earth), SHIP (turntable),
DATA (a lit world). Keys in the window: 1/2/3 switch scenes,
W toggles warp streaks, Q quits.

AARPOTECH — Captain Rick's Personal Tricorder, by AARPOTECH.
"""

import sys

from spaceview import SpaceView


def _run_window():
    from direct.showbase.ShowBase import ShowBase

    class Demo(ShowBase):
        def __init__(self):
            ShowBase.__init__(self)
            self.view = SpaceView(self.render)
            self.view.show("space")
            self.accept("1", self.view.show, ["space"])
            self.accept("2", self.view.show, ["ship"])
            self.accept("3", self.view.show, ["planet"])
            self.accept("w", self._warp)
            self.accept("q", sys.exit)
            self.accept("escape", sys.exit)

        def _warp(self):
            self.view.set_warp(not self.view.warp)

    Demo().run()


def _selfcheck():
    from panda3d.core import loadPrcFileData

    loadPrcFileData("", "window-type none")
    loadPrcFileData("", "audio-library-name null")
    from direct.showbase.ShowBase import ShowBase

    class Headless(ShowBase):
        def __init__(self):
            ShowBase.__init__(self)
            self.view = SpaceView(self.render)

    app = Headless()
    built = []
    for scene in ("space", "ship", "planet"):
        app.view.show(scene)
        app.view.update(0.1)
        built.append(scene)
    app.view.set_heading(42.0)
    app.view.set_engine_glow(1.5)
    print("engine_demo selfcheck: scenes built:", ", ".join(built))
    print("engine_demo selfcheck: heading + engine-glow hooks answered")
    print("engine_demo selfcheck: PASS")


if __name__ == "__main__":
    if "--selfcheck" in sys.argv:
        _selfcheck()
    else:
        _run_window()
