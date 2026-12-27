import * as THREE from 'three';
import { SceneManager } from './scene.js';
import { TricorderScene } from './scenes/TricorderScene.js';
import { RICKY } from './brain.js';
import { brainStore } from './brain-store.js';

// The brain keeps the build's data: everything stored goes through it.
window.BRAIN = { name: RICKY.name, laws: RICKY.laws.map((l) => l.name), store: brainStore };

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x03050a, 1);
stage.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 0.35, 5.2);
camera.lookAt(0, 0, 0);

const manager = new SceneManager({ renderer, camera, hud: document.getElementById('hud') });
const game = { renderer, camera, manager, start(scene) { manager.switch(scene); } };
window.game = game;

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  manager.update(dt);
  renderer.render(manager.scene || new THREE.Scene(), camera);
});

// Auto-adjust the screen: the HUD takes the real visible height (the phone's
// own toolbars and keyboard change it), so the deck always fits.
function fitScreen() {
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight;
  document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
}
fitScreen();
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', fitScreen);
  window.visualViewport.addEventListener('scroll', fitScreen);
}

window.addEventListener('resize', () => {
  fitScreen();
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  manager.resize(w, h);
});

window.addEventListener('blur', () => manager.blur && manager.blur());

game.start(new TricorderScene(game));
