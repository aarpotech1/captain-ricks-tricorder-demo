// SETTINGS and personalization for the Engine Build — ported from version 5
// as a panel behind the top bar: colour schemes and custom colours, the Owner
// ID spot and avatar gallery, NIGHT WATCH, KM/MILES units, the GEMINI key for
// KUJO, the version-road check, saved tool kits, pinned tiles and the watch
// reminder chime. Every choice is remembered on this device.
import { brainStore } from './brain-store.js';

const KEY = 'ssdoober.tricorder.v6.settings';
const DEFAULTS = {
  scheme: 'captain', vars: null, custom: { bg: '#0b0d13', accent: '#ff9c00', glow: '#7dff9a' },
  name: 'CAPTAIN RICK', idType: 'avatar', avatar: 0,
  nightWatch: false, units: 'km', geminiKey: '',
  kujoVoice: '', kujoRate: 1,
  watchChime: false, watchChimeMin: 15,
  kits: [], pins: []
};
let S = null;

const SCHEMES = [
  { id: 'captain', label: 'CAPTAIN — AMBER', vars: { bg: '#03050a', hud: '#0a0d14', edge: '#2a3040', amber: '#ff9c00', amberSoft: '#ffcc99', periwinkle: '#9999ff', red: '#cc6666', gold: '#ffcc66', phos: '#7dff9a', phosDim: '#2e7d46', ink: '#e8e4da', dim: '#8b968c' } },
  { id: 'xo', label: 'NUMBER TWO — BLUE', vars: { bg: '#04070d', hud: '#0a1322', edge: '#24365a', amber: '#6ea8ff', amberSoft: '#bcd6ff', periwinkle: '#8fb4ff', red: '#cc6666', gold: '#9ec7ff', phos: '#8fd0ff', phosDim: '#2c5a8a', ink: '#d5e2f7', dim: '#8ea3c7' } },
  { id: 'ops', label: 'OPERATIONS — RED', vars: { bg: '#0b0405', hud: '#160a0c', edge: '#4a282c', amber: '#ff7a5c', amberSoft: '#ffb8a6', periwinkle: '#ff9c8a', red: '#cc6666', gold: '#ffb066', phos: '#ffb199', phosDim: '#8a3a2c', ink: '#f2d8d3', dim: '#c08f87' } },
  { id: 'sci', label: 'SCIENCE — GREEN', vars: { bg: '#030805', hud: '#081209', edge: '#22432e', amber: '#4be07a', amberSoft: '#a6f0bd', periwinkle: '#7fe0a0', red: '#cc6666', gold: '#a8e07a', phos: '#9dffb0', phosDim: '#2e7d46', ink: '#d2f0d8', dim: '#8fc79c' } },
  { id: 'eng', label: 'ENGINEERING — GOLD', vars: { bg: '#080603', hud: '#130f07', edge: '#4a3d1e', amber: '#ffc46b', amberSoft: '#ffe0b0', periwinkle: '#ffd08a', red: '#cc6666', gold: '#ffd98a', phos: '#ffe1a0', phosDim: '#8a6d24', ink: '#f0e6cf', dim: '#c7b28e' } },
  { id: 'tac', label: 'TACTICAL — VIOLET', vars: { bg: '#06040b', hud: '#100b1a', edge: '#3a2d5a', amber: '#b79aff', amberSoft: '#d9c8ff', periwinkle: '#c7b0ff', red: '#cc6666', gold: '#d0a8ff', phos: '#d3b8ff', phosDim: '#5a3d8a', ink: '#e2d8f7', dim: '#a894cc' } },
  { id: 'steel', label: 'STEEL — GUNMETAL', vars: { bg: '#040405', hud: '#0b0c0e', edge: '#33363b', amber: '#d7dde6', amberSoft: '#eef2f7', periwinkle: '#bfc8d4', red: '#cc6666', gold: '#cfd6df', phos: '#eef2f7', phosDim: '#5f6a75', ink: '#dde2e8', dim: '#9aa1a9' } }
];
const NIGHT_PALETTE = { bg: '#000000', hud: '#05060a', edge: '#15181f', amber: '#b8862a', amberSoft: '#b8935c', periwinkle: '#6f6fb5', red: '#9a4d4d', gold: '#b8934a', phos: '#5fd47a', phosDim: '#1f4f2f', ink: '#b9c0b9', dim: '#5f6a62' };

function av(bg, inner) { return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="' + bg + '"/>' + inner + '</svg>'; }
const AVATARS = [
  { name: "Captain's Helmet", svg: av('#182642', '<path d="M14 40a18 18 0 0 1 36 0v6H14z" fill="#d8a83c"/><rect x="20" y="34" width="24" height="7" rx="3.5" fill="#0b1322"/><rect x="12" y="45" width="40" height="4" rx="2" fill="#8a6d24"/>') },
  { name: 'Command Star', svg: av('#221114', '<polygon points="32,10 38,25 54,25 41,35 46,51 32,42 18,51 23,35 10,25 26,25" fill="#ff7a5c"/>') },
  { name: "Ship's Robot", svg: av('#0f2016', '<rect x="18" y="20" width="28" height="26" rx="5" fill="#9aa7b4"/><rect x="24" y="30" width="6" height="6" fill="#04140a"/><rect x="34" y="30" width="6" height="6" fill="#04140a"/><rect x="26" y="40" width="12" height="3" fill="#04140a"/><line x1="32" y1="20" x2="32" y2="11" stroke="#9aa7b4" stroke-width="3"/><circle cx="32" cy="9" r="3.5" fill="#4be07a"/>') },
  { name: 'Visitor', svg: av('#1a1229', '<ellipse cx="32" cy="34" rx="16" ry="20" fill="#b79aff"/><ellipse cx="25" cy="32" rx="4.5" ry="7" fill="#0d0716" transform="rotate(-18 25 32)"/><ellipse cx="39" cy="32" rx="4.5" ry="7" fill="#0d0716" transform="rotate(18 39 32)"/><path d="M27 46q5 3 10 0" stroke="#0d0716" stroke-width="2" fill="none"/>') },
  { name: 'Rocket', svg: av('#10182b', '<path d="M32 6c6 6 8 13 8 22l-4 10H28l-4-10c0-9 2-16 8-22z" fill="#d7dde6"/><circle cx="32" cy="24" r="5" fill="#6ea8ff"/><path d="M24 34l-7 12 7-3zM40 34l7 12-7-3z" fill="#ff7a5c"/><path d="M29 44q3 8 6 0l-3 10z" fill="#ffc46b"/>') },
  { name: 'Ringed World', svg: av('#0a1a10', '<circle cx="32" cy="32" r="12" fill="#4be07a"/><ellipse cx="32" cy="32" rx="24" ry="6.5" fill="none" stroke="#d8a83c" stroke-width="3" transform="rotate(-14 32 32)"/><circle cx="27" cy="27" r="3.5" fill="#2e7d46"/>') },
  { name: 'Comet', svg: av('#140f04', '<circle cx="42" cy="24" r="9" fill="#ffe1a0"/><path d="M36 30L12 52M40 32L20 54M34 26L10 42" stroke="#ffc46b" stroke-width="3" stroke-linecap="round"/>') },
  { name: 'EVA Visor', svg: av('#17181a', '<circle cx="32" cy="32" r="21" fill="#d7dde6"/><path d="M15 36a19 19 0 0 1 34 0z" fill="#182642"/><path d="M21 30a13 13 0 0 1 10-6" stroke="#8fd0ff" stroke-width="3" fill="none" stroke-linecap="round"/>') },
  { name: 'Relay Satellite', svg: av('#0b1322', '<rect x="27" y="24" width="11" height="15" rx="2" fill="#d8a83c"/><rect x="6" y="26" width="17" height="10" fill="#3a4f7d"/><rect x="42" y="26" width="17" height="10" fill="#3a4f7d"/><line x1="32" y1="24" x2="32" y2="15" stroke="#d7dde6" stroke-width="2.5"/><circle cx="32" cy="12" r="3" fill="#ff7a5c"/><path d="M24 48q8-5 16 0" stroke="#6ea8ff" stroke-width="2.5" fill="none"/>') },
  { name: 'Doober Peace Orbit', svg: av('#061208', '<circle cx="32" cy="32" r="17" fill="none" stroke="#7dff9a" stroke-width="3.5"/><line x1="32" y1="15" x2="32" y2="49" stroke="#7dff9a" stroke-width="3.5"/><line x1="32" y1="32" x2="20" y2="44" stroke="#7dff9a" stroke-width="3.5"/><line x1="32" y1="32" x2="44" y2="44" stroke="#7dff9a" stroke-width="3.5"/><ellipse cx="32" cy="32" rx="28" ry="10" fill="none" stroke="#d8a83c" stroke-width="2" transform="rotate(-20 32 32)"/>') }
];

const $ = (sel) => document.querySelector(sel);

export function s() {
  if (S) return S;
  S = Object.assign({}, DEFAULTS);
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const j = JSON.parse(raw);
      Object.keys(DEFAULTS).forEach((k) => { if (j && j[k] !== undefined) S[k] = j[k]; });
    }
  } catch (e) {}
  if (!Array.isArray(S.kits)) S.kits = [];
  if (!Array.isArray(S.pins)) S.pins = [];
  return S;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (S.geminiKey !== undefined) brainStore.set('geminiKey', S.geminiKey);
}

/* ---------------- units ---------------- */
export function unitsAreMiles() { return s().units === 'mi'; }
/* KUJO's speaking voice and rate, chosen in SETTINGS */
export function kujoSpeech() {
  const st = s();
  return { voice: st.kujoVoice || '', rate: Number(st.kujoRate) || 1 };
}
export function kmText(km) {
  const n = Number(km);
  if (!isFinite(n)) return String(km);
  if (unitsAreMiles()) return Math.round(n * 0.621371).toLocaleString() + ' mi';
  return Math.round(n).toLocaleString() + ' km';
}

/* ---------------- theme ---------------- */
function schemeById(id) { return SCHEMES.find((x) => x.id === id) || SCHEMES[0]; }
function applyVars(v) {
  const r = document.documentElement.style;
  r.setProperty('--bg', v.bg); r.setProperty('--hud', v.hud); r.setProperty('--edge', v.edge);
  r.setProperty('--amber', v.amber); r.setProperty('--amber-soft', v.amberSoft);
  r.setProperty('--periwinkle', v.periwinkle); r.setProperty('--red', v.red); r.setProperty('--gold', v.gold);
  r.setProperty('--phos', v.phos); r.setProperty('--phos-dim', v.phosDim);
  r.setProperty('--ink', v.ink); r.setProperty('--dim', v.dim);
  const stage = document.getElementById('stage');
  if (stage) stage.style.background = v.bg;
  document.body.style.background = v.bg;
}
function customVars() {
  const c = s().custom;
  return { bg: c.bg, hud: c.bg, edge: '#2a3040', amber: c.accent, amberSoft: c.accent, periwinkle: '#9999ff', red: '#cc6666', gold: '#ffcc66', phos: c.glow, phosDim: '#2e7d46', ink: '#e8e4da', dim: '#8b968c' };
}
function applyScheme() {
  const st = s();
  const v = st.scheme === 'custom' ? customVars() : schemeById(st.scheme).vars;
  st.vars = v;
  applyVars(st.nightWatch ? NIGHT_PALETTE : v);
  document.body.classList.toggle('nightwatch', !!st.nightWatch);
  save();
}

/* ---------------- owner ID ---------------- */
function applyID() {
  const st = s();
  const face = document.getElementById('tcOwnerFace');
  const name = document.getElementById('tcOwnerName');
  if (face) face.innerHTML = AVATARS[st.avatar || 0].svg;
  if (name) name.textContent = st.name || '—';
}

/* ---------------- watch reminder chime ---------------- */
let chimeTimer = null;
let audioCtx = null;
function chimeSound() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const c = audioCtx;
    const tone = (f, t, dur) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur);
    };
    const t = c.currentTime;
    tone(784, t, 0.22); tone(1047, t + 0.24, 0.22); tone(1319, t + 0.48, 0.4);
  } catch (e) {}
}
function chimeStatus() {
  const st = s();
  const el = document.getElementById('watchChimeStat');
  const b = document.getElementById('watchChimeBtn');
  if (b) b.textContent = 'WATCH REMINDER: ' + (st.watchChime ? 'ON' : 'OFF');
  const sel = document.getElementById('watchChimeMin');
  if (sel) sel.value = String(st.watchChimeMin === 30 || st.watchChimeMin === 60 ? st.watchChimeMin : 15);
  if (el) el.textContent = st.watchChime
    ? 'Watch reminder is on — a short chime every ' + st.watchChimeMin + ' minutes while she is open.'
    : 'Watch reminder is off — no chime sounds.';
}
function chimeSchedule() {
  if (chimeTimer) { clearInterval(chimeTimer); chimeTimer = null; }
  const st = s();
  if (!st.watchChime) return;
  const mins = st.watchChimeMin === 30 || st.watchChimeMin === 60 ? st.watchChimeMin : 15;
  chimeTimer = setInterval(() => {
    chimeSound();
    const el = document.getElementById('watchChimeStat');
    if (el) el.textContent = 'Watch reminder is on — last chime ' + new Date().toTimeString().slice(0, 8) + '.';
  }, mins * 60000);
}

/* ---------------- pinned tiles and saved kits ---------------- */
let apiRef = null, toolsRef = null;

export function renderPins() {
  const st = s();
  const strip = document.getElementById('tcPins');
  if (strip) {
    const items = st.pins.map((id) => toolsRef && toolsRef.find((t) => t.id === id)).filter(Boolean);
    strip.style.display = items.length ? 'flex' : 'none';
    strip.innerHTML = items.length ? '<span class="pinlab">PINNED</span>' + items.map((t) =>
      '<button type="button" class="pinchip" data-pin-run="' + t.id + '">' + t.label + '</button>').join('') : '';
  }
  document.querySelectorAll('.tc-tile[data-tool]').forEach((tile) => {
    let pin = tile.querySelector('.tc-pin');
    if (!pin) {
      tile.style.position = 'relative';
      pin = document.createElement('span');
      pin.className = 'tc-pin';
      pin.setAttribute('role', 'button');
      pin.setAttribute('data-pin', tile.getAttribute('data-tool'));
      pin.title = 'Pin this tile';
      tile.appendChild(pin);
    }
    pin.textContent = st.pins.includes(tile.getAttribute('data-tool')) ? '★' : '☆';
  });
}
function togglePin(id) {
  const st = s();
  st.pins = st.pins.includes(id) ? st.pins.filter((x) => x !== id) : st.pins.concat([id]);
  save();
  renderPins();
}
function renderKits() {
  const st = s();
  const list = document.getElementById('kitList');
  if (list) {
    list.innerHTML = st.kits.length ? st.kits.map((k, i) =>
      '<div class="card"><h4>' + k.name + '</h4><div class="dim">' + k.tools.join(', ') + '</div>' +
      '<div class="row"><button type="button" data-kit-run="' + i + '">RUN KIT</button>' +
      '<button type="button" data-kit-del="' + i + '">DELETE</button></div></div>').join('')
      : '<div class="dim">No kits saved yet.</div>';
  }
  const strip = document.getElementById('tcKits');
  if (strip) {
    strip.style.display = st.kits.length ? 'flex' : 'none';
    strip.innerHTML = st.kits.map((k, i) => '<button type="button" class="pinchip" data-kit-strip="' + i + '">' + k.name + '</button>').join('');
  }
}
function runKit(i) {
  const st = s();
  const kit = st.kits[i];
  if (!kit || !toolsRef) return;
  const ids = kit.tools.filter((id) => toolsRef.some((t) => t.id === id));
  ids.forEach((id, n) => {
    setTimeout(() => {
      const t = toolsRef.find((x) => x.id === id);
      if (t) t.open(apiRef);
    }, n * 1100);
  });
}

/* ---------------- the settings panel ---------------- */
export function openSettings(api, tools) {
  apiRef = api; toolsRef = tools;
  const st = s();
  api.openPanel('SETTINGS', `
    <h3>SETTINGS — THE SHIP'S OWN PREFERENCES</h3>
    <p class="dim">Everything here is remembered on this device.</p>
    <h4 class="seth">COLOUR SCHEME</h4>
    <div class="pill-list" id="setSchemes"></div>
    <div class="row"><label class="dim">Hull <input type="color" id="cBg" value="${st.custom.bg}"></label>
      <label class="dim">Accent <input type="color" id="cAccent" value="${st.custom.accent}"></label>
      <label class="dim">Glow <input type="color" id="cGlow" value="${st.custom.glow}"></label>
      <button id="cApply" type="button">APPLY CUSTOM COLOURS</button></div>
    <h4 class="seth">OWNER ID</h4>
    <div class="row"><input id="idNameIn" type="text" maxlength="28" placeholder="Your name — it rides in the corner" value="${st.name === 'CAPTAIN RICK' ? '' : st.name.replace(/"/g, '&quot;')}"></div>
    <div class="pill-list" id="avatarGrid"></div>
    <div class="row"><button id="idReset" type="button">RESET PERSONALIZATION</button></div>
    <h4 class="seth">NIGHT WATCH</h4>
    <div class="row"><button id="nightWatchBtn" type="button">NIGHT WATCH: OFF</button>
      <span class="dim grow">Dims the whole panel onto its darkest palette with the glow turned down for a dark room.</span></div>
    <h4 class="seth">UNITS</h4>
    <div class="row"><button id="unitsBtn" type="button">UNITS: KILOMETRES</button>
      <span class="dim grow" id="unitsStat"></span></div>
    <h4 class="seth">KUJO — GEMINI KEY FOR FRESH REASONING</h4>
    <div class="row"><input id="geminiKeyIn" type="password" autocomplete="off" spellcheck="false" placeholder="Paste a Gemini API key — kept only on this device" value="${String(st.geminiKey || '').replace(/"/g, '&quot;')}">
      <button id="geminiKeyClear" type="button">CLEAR KEY</button></div>
    <div class="dim">Optional. With a key connected, ASK KUJO asks Gemini with KUJO's full prompt and the passages from the Captain's files — fresh reasoning. With no key, KUJO answers in library mode, straight from the files.</div>
    <h4 class="seth">KUJO VOICE — HOW HE SPEAKS ALOUD</h4>
    <div class="row">
      <select id="kujoVoiceSel" aria-label="KUJO voice"></select>
      <label class="dim grow">Rate <input type="range" id="kujoRateIn" min="0.7" max="1.4" step="0.05" value="${Number(st.kujoRate) || 1}"> <span id="kujoRateVal">${(Number(st.kujoRate) || 1).toFixed(2)}</span></label>
    </div>
    <div class="dim" id="kujoVoiceNote"></div>
    <h4 class="seth">VERSION ROAD — IS THIS THE NEWEST BUILD?</h4>
    <div class="row"><button id="versionCheckBtn" type="button">MANUAL CHECK — READ version.json</button>
      <span class="dim grow" id="versionRoadStat">Version road not checked yet this run. This build stands at VERSION 5.</span></div>
    <h4 class="seth">WATCH REMINDER CHIME</h4>
    <div class="row"><button id="watchChimeBtn" type="button">WATCH REMINDER: OFF</button>
      <select id="watchChimeMin" aria-label="Reminder interval">
        <option value="15">every 15 minutes</option><option value="30">every 30 minutes</option><option value="60">every 60 minutes</option>
      </select>
      <span class="dim grow" id="watchChimeStat"></span></div>
    <h4 class="seth">WATCH LIST — SAVED TOOL KITS</h4>
    <div class="dim">Save a named set of tools to open together — each saved kit rides as one button above the deck.</div>
    <div class="row"><input id="kitNameIn" type="text" maxlength="24" placeholder="Kit name (try: FIELD KIT)">
      <button id="kitSaveBtn" type="button">SAVE THIS KIT</button></div>
    <div class="pill-list" id="kitTools"></div>
    <div id="kitList"></div>
    <h4 class="seth">PINNED TILES</h4>
    <div class="dim">Tap the small star on any tile to pin it; pinned tiles gather in a strip above the deck.</div>
    <div class="pill-list" id="pinList"></div>
    <h4 class="seth">EXPORT AND IMPORT SETTINGS</h4>
    <div class="dim">Export your choices (colour scheme, owner ID, units, night watch, chime, KUJO voice, kits and pins) to a small file, and load one back on any device.</div>
    <div class="row">
      <button id="setExport" type="button">EXPORT SETTINGS</button>
      <input id="setImportFile" type="file" accept=".json,application/json" style="flex:1 1 160px;color:var(--ink)">
      <button id="setImport" type="button">IMPORT SETTINGS</button>
    </div>
    <div class="dim" id="setFileMsg"></div>
  `);
  const body = document.querySelector('.tc-panel .pbody');

  // schemes
  const schemeRow = document.getElementById('setSchemes');
  SCHEMES.forEach((sc) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = sc.label;
    b.className = st.scheme === sc.id ? 'on' : '';
    b.addEventListener('click', () => {
      st.scheme = sc.id;
      applyScheme();
      schemeRow.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
    });
    schemeRow.appendChild(b);
  });
  document.getElementById('cApply').addEventListener('click', () => {
    st.custom = { bg: document.getElementById('cBg').value, accent: document.getElementById('cAccent').value, glow: document.getElementById('cGlow').value };
    st.scheme = 'custom';
    applyScheme();
    schemeRow.querySelectorAll('button').forEach((x) => x.classList.remove('on'));
  });

  // owner ID
  const grid = document.getElementById('avatarGrid');
  AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.title = a.name; b.className = st.avatar === i ? 'avsel' : '';
    b.innerHTML = a.svg + '<span class="avname">' + a.name + '</span>';
    b.addEventListener('click', () => { st.avatar = i; applyID(); save(); grid.querySelectorAll('button').forEach((x) => x.classList.remove('avsel')); b.classList.add('avsel'); });
    grid.appendChild(b);
  });
  document.getElementById('idNameIn').addEventListener('input', (e) => {
    st.name = e.target.value.trim() || 'CAPTAIN RICK';
    applyID(); save();
  });

  // night watch / units
  const nw = document.getElementById('nightWatchBtn');
  const paintNW = () => { nw.textContent = 'NIGHT WATCH: ' + (st.nightWatch ? 'ON' : 'OFF'); };
  paintNW();
  nw.addEventListener('click', () => { st.nightWatch = !st.nightWatch; applyScheme(); paintNW(); });
  const ub = document.getElementById('unitsBtn'), us = document.getElementById('unitsStat');
  const paintUnits = () => {
    ub.textContent = 'UNITS: ' + (st.units === 'mi' ? 'MILES' : 'KILOMETRES');
    if (us) us.textContent = 'Distance readouts are in ' + (st.units === 'mi' ? 'miles (mi).' : 'kilometres (km).');
  };
  paintUnits();
  ub.addEventListener('click', () => { st.units = st.units === 'mi' ? 'km' : 'mi'; save(); paintUnits(); });

  // gemini key
  document.getElementById('geminiKeyIn').addEventListener('input', (e) => { st.geminiKey = e.target.value.trim(); save(); });
  document.getElementById('geminiKeyClear').addEventListener('click', () => {
    st.geminiKey = ''; save();
    document.getElementById('geminiKeyIn').value = '';
  });

  // version road
  document.getElementById('versionCheckBtn').addEventListener('click', () => {
    const stat = document.getElementById('versionRoadStat');
    const mine = '5';
    const report = (line) => { if (stat) stat.textContent = line; };
    report('Checking the version road — reading version.json beside the build…');
    fetch('version.json', { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => {
        const road = j && j.version ? String(j.version) : '';
        if (!road) throw new Error('no version in the file');
        const pa = road.split('.'), pb = mine.split('.');
        let cmp = 0;
        for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
          const na = parseInt(pa[i] || '0', 10) || 0, nb = parseInt(pb[i] || '0', 10) || 0;
          if (na !== nb) { cmp = na > nb ? 1 : -1; break; }
        }
        const note = j.note ? ' Note: ' + j.note : '';
        if (cmp > 0) report('A newer build is on the road: version ' + road + ' (this build stands at ' + mine + ').' + note);
        else if (cmp === 0) report('Current — this build stands at ' + mine + ', and the version road posts ' + road + '. No newer build posted.');
        else report('This build stands at ' + mine + ' and the version road posts ' + road + ' — this build runs ahead of the road.' + note);
      })
      .catch((e) => report('The version road did not answer this run (' + (e && e.message ? e.message : 'no answer') + '). This build stays at ' + mine + '.'));
  });

  // watch reminder chime
  chimeStatus();
  document.getElementById('watchChimeBtn').addEventListener('click', () => {
    st.watchChime = !st.watchChime; save(); chimeStatus(); chimeSchedule();
  });
  document.getElementById('watchChimeMin').addEventListener('change', (e) => {
    const m = parseInt(e.target.value, 10);
    st.watchChimeMin = (m === 30 || m === 60) ? m : 15;
    save(); chimeStatus(); chimeSchedule();
  });

  // KUJO voice — pick the speaking voice and rate from what this device offers
  const voiceSel = document.getElementById('kujoVoiceSel');
  const voiceNote = document.getElementById('kujoVoiceNote');
  const rateIn = document.getElementById('kujoRateIn');
  const rateVal = document.getElementById('kujoRateVal');
  function fillVoices() {
    if (!('speechSynthesis' in window)) {
      voiceSel.innerHTML = '<option value="">no speech voices here</option>';
      voiceSel.disabled = true;
      voiceNote.textContent = 'This browser exposes no speech synthesis voices — KUJO speaks aloud only where the device offers them.';
      return;
    }
    const vs = window.speechSynthesis.getVoices() || [];
    if (!vs.length) {
      voiceSel.innerHTML = '<option value="">device default</option>';
      voiceNote.textContent = 'This browser has not listed its voices yet — KUJO will use the device default voice.';
      return;
    }
    voiceSel.innerHTML = '<option value="">device default</option>' + vs.map((v) =>
      '<option value="' + String(v.name).replace(/"/g, '&quot;') + '"' + (v.name === st.kujoVoice ? ' selected' : '') + '>' +
      String(v.name).replace(/</g, '') + ' (' + String(v.lang || '') + ')</option>').join('');
    voiceNote.textContent = vs.length + ' voice' + (vs.length === 1 ? '' : 's') + ' offered by this device — the choice is remembered on this device.';
  }
  fillVoices();
  if ('speechSynthesis' in window) { try { window.speechSynthesis.addEventListener('voiceschanged', fillVoices); } catch (e) {} }
  voiceSel.addEventListener('change', () => { st.kujoVoice = voiceSel.value; save(); });
  rateIn.addEventListener('input', () => {
    st.kujoRate = Number(rateIn.value) || 1;
    rateVal.textContent = st.kujoRate.toFixed(2);
    save();
  });

  // export and import the settings as a file
  document.getElementById('setExport').addEventListener('click', () => {
    const msg = document.getElementById('setFileMsg');
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'captain-ricks-tricorder-settings-' + stamp + '.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    if (msg) msg.textContent = 'Settings exported — ' + a.download;
  });
  document.getElementById('setImport').addEventListener('click', () => {
    const pick = document.getElementById('setImportFile');
    const f = pick && pick.files && pick.files[0];
    const msg = document.getElementById('setFileMsg');
    if (!f) { if (msg) msg.textContent = 'Pick a settings file first, then tap IMPORT SETTINGS.'; return; }
    f.text().then((txt) => {
      const j = JSON.parse(txt);
      if (!j || typeof j !== 'object') throw new Error('not a settings file');
      let loaded = 0;
      const ignored = [];
      Object.keys(j).forEach((k) => {
        if (!(k in DEFAULTS)) { ignored.push(k); return; }
        if (k === 'kits' || k === 'pins') {
          if (Array.isArray(j[k])) { st[k] = j[k]; loaded++; } else ignored.push(k);
          return;
        }
        st[k] = j[k]; loaded++;
      });
      save(); applyScheme(); applyID(); chimeStatus(); chimeSchedule(); renderPins(); renderKits();
      if (msg) msg.textContent = 'Loaded ' + loaded + ' setting' + (loaded === 1 ? '' : 's') + ' from ' + f.name +
        (ignored.length ? '. Ignored: ' + ignored.join(', ') + '.' : '.');
    }).catch((e) => {
      if (msg) msg.textContent = 'That file could not be read as a settings export (' + (e && e.message ? e.message : 'not JSON') + ').';
    });
  });

  // tool kits
  const kitTools = document.getElementById('kitTools');
  const picked = new Set();
  (tools || []).forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t.label;
    b.addEventListener('click', () => {
      if (picked.has(t.id)) { picked.delete(t.id); b.classList.remove('on'); }
      else { picked.add(t.id); b.classList.add('on'); }
    });
    kitTools.appendChild(b);
  });
  document.getElementById('kitSaveBtn').addEventListener('click', () => {
    const name = (document.getElementById('kitNameIn').value || '').trim().toUpperCase();
    if (!name || !picked.size) return;
    st.kits.push({ name: name.slice(0, 24), tools: Array.from(picked) });
    save();
    document.getElementById('kitNameIn').value = '';
    picked.clear();
    kitTools.querySelectorAll('button').forEach((b) => b.classList.remove('on'));
    renderKits(); renderPinList();
  });
  document.getElementById('kitList').addEventListener('click', (e) => {
    const r = e.target.closest('[data-kit-run]');
    if (r) { runKit(Number(r.getAttribute('data-kit-run'))); return; }
    const d = e.target.closest('[data-kit-del]');
    if (d) { st.kits.splice(Number(d.getAttribute('data-kit-del')), 1); save(); renderKits(); renderPinList(); }
  });

  // pinned list inside the panel
  const pinList = document.getElementById('pinList');
  function renderPinList() {
    pinList.innerHTML = (tools || []).map((t) =>
      '<button type="button" data-pin-toggle="' + t.id + '"' + (st.pins.includes(t.id) ? ' class="on"' : '') + '>' + (st.pins.includes(t.id) ? '★ ' : '☆ ') + t.label + '</button>').join('');
  }
  renderPinList();
  pinList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pin-toggle]');
    if (!b) return;
    togglePin(b.getAttribute('data-pin-toggle'));
    renderPinList();
  });

  // pin strip + kit strip above the deck (bound once in initSettings)
  renderPins();
  renderKits();
}

/* ---------------- boot ---------------- */
export function initSettings(api, tools) {
  apiRef = api; toolsRef = tools;
  const st = s();
  applyScheme();
  applyID();
  chimeSchedule();
  renderPins();
  renderKits();

  // pin strip, kit strip and settings button are injected into the HUD
  const hud = document.getElementById('hud');
  if (hud && !document.getElementById('tcPins')) {
    const pins = document.createElement('div');
    pins.id = 'tcPins'; pins.className = 'tc-pins'; pins.style.display = 'none';
    const kits = document.createElement('div');
    kits.id = 'tcKits'; kits.className = 'tc-pins'; kits.style.display = 'none';
    const deck = hud.querySelector('.tc-deck');
    if (deck) { hud.insertBefore(kits, deck); hud.insertBefore(pins, kits); }
    pins.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pin-run]');
      if (!b) return;
      const t = toolsRef.find((x) => x.id === b.getAttribute('data-pin-run'));
      if (t) t.open(apiRef);
    });
    kits.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kit-strip]');
      if (b) runKit(Number(b.getAttribute('data-kit-strip')));
    });
  }
  // the star on a tile pins it; the settings button opens the panel
  document.addEventListener('click', (e) => {
    const pin = e.target.closest && e.target.closest('[data-pin]');
    if (pin) {
      e.stopPropagation();
      togglePin(pin.getAttribute('data-pin'));
      return;
    }
  }, true);
  const btn = document.getElementById('tcSettingsBtn');
  if (btn) btn.addEventListener('click', () => openSettings(api, tools));
  renderPins();
}
