import * as THREE from 'three';
import { initHUD, setTools, openPanel, closePanel, panelOpen, clearHUD } from '../hud.js';
import { TOOL_KIT, syncBoardStrip, assistWatch } from '../tools.js';
import { initSettings, renderPins } from '../settings.js';

/* The scene behind the tricorder: a slow star field over the dark of space.
   The deck itself is two-dimensional — the tiles are DOM buttons in the HUD,
   grouped by deck — so the instruments fit and read clearly at any size. */
export class TricorderScene {
  constructor(game) { this.game = game; this.scene = null; }

  create() {
    const scene = this.scene;
    scene.background = new THREE.Color(0x03050a);

    const amb = new THREE.AmbientLight(0x8899cc, 0.9);
    scene.add(amb);
    const key = new THREE.DirectionalLight(0xffe0b0, 2.2);
    key.position.set(2.5, 3.5, 4);
    scene.add(key);

    // star field
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(1200 * 3);
    let seed = 20261227;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < 1200; i++) {
      const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 30 + rnd() * 30;
      const s = Math.sqrt(1 - u * u);
      starPos[i * 3] = Math.cos(a) * s * r;
      starPos[i * 3 + 1] = u * r;
      starPos[i * 3 + 2] = Math.sin(a) * s * r - 20;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.14, sizeAttenuation: true }));
    scene.add(this.stars);

    this.time = 0;

    // HUD — the 2D deck of tiles
    initHUD({
      hint: 'Tap a tile to open it. She answers with live data and says plainly when a feed or sensor does not.'
    });
    setTools(TOOL_KIT, (id) => this.pickTool(id));
    syncBoardStrip();
    initSettings({ openPanel, closePanel, panelOpen }, TOOL_KIT);
    renderPins();
    // KUJO ASSIST — KUJO picks the tiles for what the Captain wants to watch
    const assistIn = document.getElementById('assistIn');
    const assistGo = document.getElementById('assistGo');
    const askAssist = () => {
      const q = assistIn ? assistIn.value.trim() : '';
      if (!q) { const m = document.getElementById('assistMsg'); if (m) m.textContent = 'Tell KUJO what to watch first — for example: check the sky.'; return; }
      if (assistIn) assistIn.value = '';
      assistWatch(q, (id) => this.pickTool(id));
    };
    if (assistGo) assistGo.addEventListener('click', askAssist);
    if (assistIn) assistIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') askAssist(); });
    this.onResize(window.innerWidth, window.innerHeight);
  }

  pickTool(id) {
    const tool = TOOL_KIT.find((t) => t.id === id);
    if (!tool) return;
    if (tool.open) tool.open({ scene: this, openPanel, closePanel, panelOpen });
  }

  onResize() {
    // the camera only frames the star field; the deck is DOM and lays itself out
  }

  resize(w, h) { this.onResize(w, h); }

  update(dt) {
    this.time += dt;
    if (this.stars) this.stars.rotation.y += dt * 0.01;
  }

  dispose() {
    clearHUD();
  }
}
