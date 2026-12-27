import * as THREE from 'three';

/* Scene base — the lifecycle the engine's scenes follow. */
export class Scene {
  constructor(game) { this.game = game; this.scene = null; }
  create() {}
  update(dt) {}
  resize(w, h) {}
  dispose() {}
}

/* Runs exactly one scene at a time and disposes what the last one made. */
export class SceneManager {
  constructor(opts = {}) {
    this.renderer = opts.renderer || null;
    this.camera = opts.camera || null;
    this.hud = opts.hud || null;
    this.scene = null;
    this.current = null;
  }
  switch(next) {
    if (this.current) {
      try { this.current.dispose(); } catch (e) { console.warn('dispose', e); }
    }
    this.current = next;
    this.scene = new THREE.Scene();
    next.scene = this.scene;
    next.create();
  }
  update(dt) { if (this.current && this.current.update) this.current.update(dt); }
  resize(w, h) { if (this.current && this.current.resize) this.current.resize(w, h); }
  blur() { if (this.current && this.current.blur) this.current.blur(); }
}
