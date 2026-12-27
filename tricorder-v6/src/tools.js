/* The engine build's tool kit — each tool opens its own panel over the 3D deck.
   Everything here talks only to public, no-account feeds and says plainly when
   a feed did not answer. */
import { NASA_LINKS, coreAsk, coreStats, coreEntries, coreClear, coreUnpackZip } from './nasa-core.js';
import { brainRunLinks, brainPackZip } from './nasa-brain.js';
import { brainStore } from './brain-store.js';
import { kmText, kujoSpeech } from './settings.js';
import {
  sensorState, startEmf, startSound, startLight, startMotion, stopSensor,
  recordReadout, READOUTS, READOUT_CARDS, readoutLevel,
  HISTORY_SERIES, HISTORY_TOOLS, HISTORY_MAX, pushHistory, historyFmt, drawHistoryPlot,
  SHIP_SYSTEMS, sysById, sysStatus, driftShip
} from './sensors.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const SWPC_KP = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
let LOC = brainStore.get('loc', null);

function saveLocation(lat, lon, label, zip, country) {
  LOC = { lat, lon, label, zip: zip || '', country: country || 'US' };
  brainStore.set('loc', LOC);
}
function locationLabel() {
  return LOC ? LOC.label : 'Home — Holt / Lansing, Michigan (default)';
}

/* ---------------- shared version 5 keys ----------------
   Saved places and the standing order are kept under version 5's own keys,
   so what the Captain saved in the version 5 panel carries straight across
   to the Engine Build, and back. */
const BOOKMARKS_KEY = 'ssdoober.tricorder.bookmarks';
const BOARD_KEY = 'ssdoober.tricorder.board';
function readV5(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) { return fallback; }
}
function writeV5(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
}
function removeV5(key) { try { localStorage.removeItem(key); } catch (e) {} }

/* ---------------- the session's own activity log ----------------
   One line per tool opened this session, the same shape version 5's scan
   log uses, so the WATCH LOG and WATCH REPORT can count what ran. Nothing
   is kept across launches. */
const ACTIVITY = [];
function noteActivity(text) { ACTIVITY.push({ text: text, at: Date.now() }); }

/* ---------------- LOCAL RADAR — with loop playback and auto-refresh ----------------
   Set a ZIP (US) or latitude and longitude once. Home source: the National
   Weather Service loop (US). World source: RainViewer's free radar — its last
   few frames, held in a frame strip the Captain can scrub, pause and step by
   hand. AUTO RADAR REFRESH re-checks the RainViewer frames every ten minutes
   while LOCAL RADAR is running, and says plainly when it refreshes or pauses. */
const RADAR = { frames: [], frameIdx: 0, playing: true, open: false, timer: null, source: '', auto: !!brainStore.get('autoRadar', false) };
const RADAR_REFRESH_MS = 600000;

function radarTimeLabel(f) {
  try { return new Date(f.time * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return '—'; }
}
function tileXY(lat, lon, z) {
  const n = Math.pow(2, z);
  const x = Math.floor((lon + 180) / 360 * n);
  const latRad = lat * Math.PI / 180;
  const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n);
  return { x, y };
}
function radarFrameUrl(path, lat, lon) {
  const z = 7, c = tileXY(lat, lon, z);
  return 'https://tilecache.rainviewer.com' + path + '/256/' + z + '/' + c.x + '/' + c.y + '/2/1_1.png';
}
function radarAutoLabel() {
  const b = document.getElementById('autoRadarBtn');
  if (b) b.textContent = 'AUTO RADAR REFRESH: ' + (RADAR.auto ? 'ON' : 'OFF');
}
function radarAutoStat(text) {
  const el = document.getElementById('radarAutoStat');
  if (el) el.textContent = text;
}
function radarAutoStatusText() {
  if (!RADAR.auto) return 'Auto refresh is paused — switched off; the frames update only when the sweep is raised.';
  return 'Auto refresh is on — the RainViewer frames are re-checked every 10 minutes while LOCAL RADAR is running.';
}
function radarUpdatePauseLabel() {
  const b = document.getElementById('radarPauseBtn');
  if (b) b.innerHTML = RADAR.playing ? '&#10074;&#10074; PAUSE' : '&#9654; PLAY';
}
function radarBuildScrub() {
  const box = document.getElementById('radarPlay');
  const scrub = document.getElementById('radarScrub');
  if (!box || !scrub) return;
  const show = RADAR.source === 'rv' && RADAR.frames.length > 0;
  box.style.display = show ? 'block' : 'none';
  if (!show) { scrub.innerHTML = ''; return; }
  scrub.innerHTML = RADAR.frames.map((f, i) =>
    '<button type="button" class="rframe' + (i === RADAR.frameIdx ? ' on' : '') + '" data-rframe="' + i +
    '" title="Frame ' + (i + 1) + ' of ' + RADAR.frames.length + '">' + esc(radarTimeLabel(f)) + '</button>').join('');
  Array.prototype.forEach.call(scrub.children, (b) => {
    b.addEventListener('click', () => radarSetFrame(Number(b.getAttribute('data-rframe'))));
  });
  radarUpdatePauseLabel();
}
function radarMarkFrame() {
  const scrub = document.getElementById('radarScrub'); if (!scrub) return;
  Array.prototype.forEach.call(scrub.children, (b) => {
    b.classList.toggle('on', Number(b.getAttribute('data-rframe')) === RADAR.frameIdx);
  });
}
function radarPaintFrame() {
  const f = RADAR.frames[RADAR.frameIdx];
  if (!f || !LOC || LOC.lat == null) return;
  const ovl = document.getElementById('radarOvl');
  if (ovl) ovl.src = radarFrameUrl(f.path, LOC.lat, LOC.lon);
  const fl = document.getElementById('radarFrameLine');
  if (fl) fl.textContent = 'RainViewer world radar · frame ' + new Date(f.time * 1000).toLocaleTimeString() +
    ' · ' + LOC.label + ' · frame ' + (RADAR.frameIdx + 1) + ' of ' + RADAR.frames.length;
  radarMarkFrame();
  recordReadout('radar', 'RainViewer frame ' + new Date(f.time * 1000).toLocaleTimeString() + ' — ' + LOC.label, 'LIVE LINK');
}
function radarSetFrame(i) {
  if (!RADAR.frames.length) return;
  RADAR.playing = false;
  const n = RADAR.frames.length;
  RADAR.frameIdx = ((i % n) + n) % n;
  radarPaintFrame();
  radarMarkFrame();
  radarUpdatePauseLabel();
}
function radarTogglePause() {
  if (!RADAR.frames.length) { radarAutoStat('No RainViewer frames are loaded yet — nothing to pause.'); return; }
  RADAR.playing = !RADAR.playing;
  radarUpdatePauseLabel();
}
function radarPlayTick() {
  if (!RADAR.open || !RADAR.playing || !RADAR.frames.length) return;
  RADAR.frameIdx = (RADAR.frameIdx + 1) % RADAR.frames.length;
  radarPaintFrame();
}
function radarAutoRefreshTick() {
  if (!RADAR.auto) return;
  if (!RADAR.open || RADAR.source !== 'rv') {
    radarAutoStat('Auto refresh is on, but paused: ' +
      (RADAR.open ? 'the radar is on the NWS loop, not RainViewer.' : 'LOCAL RADAR is not running.') +
      ' It resumes the moment LOCAL RADAR is running again.');
    return;
  }
  fetch('https://api.rainviewer.com/public/weather-maps.json')
    .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then((j) => {
      const frames = (j.radar && j.radar.past) ? j.radar.past.slice(-6) : [];
      if (!frames.length) throw new Error('no frames posted');
      const wasAtLatest = RADAR.frameIdx >= RADAR.frames.length - 1;
      RADAR.frames = frames;
      RADAR.frameIdx = wasAtLatest ? frames.length - 1 : Math.min(RADAR.frameIdx, frames.length - 1);
      radarBuildScrub();
      radarPaintFrame();
      const now = new Date().toTimeString().slice(0, 8);
      radarAutoStat(radarAutoStatusText() + ' Last refreshed ' + now + '.');
    })
    .catch((e) => {
      radarAutoStat('Auto refresh is on — the RainViewer feed did not answer this refresh (' +
        (e && e.message ? e.message : 'no answer') + '); the frames already shown stand.');
    });
}
setInterval(radarAutoRefreshTick, RADAR_REFRESH_MS);

function openRadar(api) {
  RADAR.open = true;
  api.openPanel('LOCAL RADAR', `
    <h3>LOCAL RADAR — THE SKY OVER WHERE YOU STAND</h3>
    <p class="dim">Set a ZIP (US) or latitude and longitude once — she remembers it on this device. Home source: the National Weather Service (US). World source: RainViewer's free radar (any country), with its last frames held in a strip you can scrub, pause and step by hand. Live pictures, fetched at scan time.</p>
    <div class="row">
      <input id="zipIn" type="text" maxlength="5" inputmode="numeric" placeholder="US ZIP (48842)">
      <button id="zipBtn" type="button">SET ZIP</button>
    </div>
    <div class="row">
      <input id="latIn" type="text" inputmode="decimal" placeholder="Latitude (42.6915)">
      <input id="lonIn" type="text" inputmode="decimal" placeholder="Longitude (-84.5484)">
      <button id="latBtn" type="button">SET COORDS</button>
    </div>
    <div class="row">
      <button id="radarBm" type="button">SAVE PLACE AS BOOKMARK</button>
      <span class="dim" id="bmStatus"></span>
    </div>
    <div id="radarNow" class="dim">Location: ${esc(locationLabel())}</div>
    <div class="row">
      <button id="autoRadarBtn" type="button">AUTO RADAR REFRESH: OFF</button>
      <span class="dim grow" id="radarAutoStat"></span>
    </div>
    <div id="radarOut"></div>
  `, () => {
    RADAR.open = false;
    if (RADAR.timer) { clearInterval(RADAR.timer); RADAR.timer = null; }
  });
  const out = $('#radarOut'), now = $('#radarNow');
  radarAutoLabel();
  radarAutoStat(radarAutoStatusText());
  const paint = () => {
    if (!LOC || LOC.lat == null) { out.innerHTML = '<p class="dim">No place set yet — enter a ZIP or coordinates above.</p>'; return; }
    now.textContent = 'Location: ' + LOC.label;
    recordReadout('radar', 'sweeping ' + LOC.label, 'LIVE LINK');
    out.innerHTML = '<p class="dim">Sweeping the sky over ' + esc(LOC.label) + '…</p>';
    const nws = LOC.country === 'US' && LOC.zip
      ? fetch('https://api.weather.gov/points/' + LOC.lat + ',' + LOC.lon).then((r) => r.json())
          .then((j) => j.properties && j.properties.radarStation)
      : Promise.resolve(null);
    nws.then((station) => {
      if (station) {
        RADAR.source = 'nws';
        RADAR.frames = []; RADAR.frameIdx = 0;
        out.innerHTML = '<p class="dim">NWS radar loop — station ' + esc(station) + '</p>' +
          '<img class="radarimg" alt="Live NWS radar loop" src="' + esc(radarLoopUrl(station)) + '">' +
          '<div id="radarPlay" style="display:none"><div class="row"></div><div class="rscrub" id="radarScrub"></div></div>';
        radarBuildScrub();
        radarAutoStat(RADAR.auto ? 'Auto refresh is on, but paused: the radar is on the NWS loop, not RainViewer.' : radarAutoStatusText());
        return;
      }
      return fetch('https://api.rainviewer.com/public/weather-maps.json').then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
        const frames = (j.radar && j.radar.past) ? j.radar.past.slice(-6) : [];
        if (!frames.length) throw new Error('no frames posted');
        RADAR.source = 'rv';
        RADAR.frames = frames;
        RADAR.frameIdx = frames.length - 1;
        RADAR.playing = true;
        const z = 7, c = tileXY(LOC.lat, LOC.lon, z);
        const base = 'https://tile.openstreetmap.org/' + z + '/' + c.x + '/' + c.y + '.png';
        out.innerHTML = '<p class="dim" id="radarFrameLine"></p>' +
          '<div class="radarwrap"><img class="radarimg" id="radarBase" alt="OpenStreetMap base" src="' + base + '">' +
          '<img class="radarimg radarovl" id="radarOvl" alt="RainViewer radar overlay" src="' + radarFrameUrl(frames[frames.length - 1].path, LOC.lat, LOC.lon) + '"></div>' +
          '<div id="radarPlay" style="display:none"><div class="row">' +
          '<button id="radarStepBack" type="button" title="Step back a frame">&#9664;&#9664; BACK</button>' +
          '<button id="radarPauseBtn" type="button" title="Pause or play the loop">&#10074;&#10074; PAUSE</button>' +
          '<button id="radarStepFwd" type="button" title="Step forward a frame">FWD &#9654;&#9654;</button>' +
          '</div><div class="rscrub" id="radarScrub"></div>' +
          '<div class="dim">Map tiles &copy; OpenStreetMap contributors · radar frames from RainViewer.</div></div>';
        document.getElementById('radarStepBack').addEventListener('click', () => radarSetFrame(RADAR.frameIdx - 1));
        document.getElementById('radarPauseBtn').addEventListener('click', radarTogglePause);
        document.getElementById('radarStepFwd').addEventListener('click', () => radarSetFrame(RADAR.frameIdx + 1));
        radarBuildScrub();
        radarPaintFrame();
        if (RADAR.timer) clearInterval(RADAR.timer);
        RADAR.timer = setInterval(radarPlayTick, 700);
        radarAutoStat(radarAutoStatusText());
      });
    }).catch((e) => {
      out.innerHTML = '<p class="dim">The radar link did not answer this run (' + esc(e && e.message ? e.message : 'no answer') + '). Nothing faked.</p>';
    });
  };
  function radarLoopUrl(st) { return 'https://radar.weather.gov/ridge/standard/' + st + '_loop.gif'; }
  $('#zipBtn').addEventListener('click', () => {
    const z = $('#zipIn').value.trim();
    if (!/^\d{5}$/.test(z)) { now.textContent = 'ZIP: five digits, please.'; return; }
    fetch('https://api.zippopotam.us/us/' + z).then((r) => { if (!r.ok) throw new Error('ZIP not found'); return r.json(); })
      .then((j) => {
        const p = j.places && j.places[0]; if (!p) throw new Error('ZIP not found');
        saveLocation(parseFloat(p.latitude), parseFloat(p.longitude), p['place name'] + ', ' + p['state abbreviation'] + ' ' + z, z, 'US');
        paint();
      }).catch((e) => { now.textContent = 'That ZIP did not answer — ' + (e.message || 'try again') + '.'; });
  });
  $('#latBtn').addEventListener('click', () => {
    const lat = parseFloat($('#latIn').value), lon = parseFloat($('#lonIn').value);
    if (!isFinite(lat) || lat < -90 || lat > 90 || !isFinite(lon) || lon < -180 || lon > 180) {
      now.textContent = 'MANUAL ENTRY — latitude −90 to 90 and longitude −180 to 180, both as numbers.'; return;
    }
    saveLocation(lat, lon, lat.toFixed(4) + ', ' + lon.toFixed(4), '', 'US');
    paint();
  });
  $('#autoRadarBtn').addEventListener('click', () => {
    RADAR.auto = !RADAR.auto;
    brainStore.set('autoRadar', RADAR.auto);
    radarAutoLabel();
    radarAutoStat(radarAutoStatusText());
  });
  if (LOC && LOC.zip) $('#zipIn').value = LOC.zip;
  const rb = $('#radarBm');
  if (rb) rb.addEventListener('click', bookmarkRadar);
  paint();
}

/* ---------------- PLANET DATABASE — cards, quiz, compare, bookmarks ----------------
   The NASA Fact Sheet cards, plus version 5's PLANET QUIZ, the two-world
   COMPARE mode and a SAVE BOOKMARK button on each card. */
const QUIZ = { target: null, done: false, score: { right: 0, wrong: 0 } };
const CMP = { a: null, b: null, open: false };

function planetCardHtml(b) {
  return '<div class="card"><h4>' + esc(b.name.toUpperCase()) + '</h4>' +
    '<div>' + esc(b.kind) + ' of ' + esc(b.parent || '') + '</div>' +
    '<div><b>Diameter:</b> ' + kmText(b.diameter_km) + ' · <b>Gravity:</b> ' + esc(b.gravity_ms2) + ' m/s²</div>' +
    '<div><b>Day:</b> ' + esc(b.day_length) + ' · <b>Year:</b> ' + esc(b.orbital_period) + '</div>' +
    '<div><b>Moons:</b> ' + esc(b.moons) + ' · <b>Mean temp:</b> ' + esc(b.mean_temp_c) + ' °C</div>' +
    '<div><b>Distance:</b> ' + esc(b.distance) + '</div>' +
    '<div><b>Atmosphere:</b> ' + esc(b.atmosphere) + '</div>' +
    '<div><b>Life:</b> ' + esc(b.life) + '</div>' +
    '<div style="margin-top:6px"><button type="button" data-bm-planet="' + esc(b.name) + '">SAVE BOOKMARK</button></div></div>';
}

function quizClues(b) {
  const c = [];
  if (b.diameter_km !== undefined && b.diameter_km !== null) c.push('Diameter: ' + kmText(b.diameter_km));
  if (b.day_length) c.push('Day length: ' + b.day_length);
  if (b.moons !== undefined && b.moons !== null && String(b.moons).trim() !== '') c.push('Moons: ' + b.moons);
  if (b.atmosphere) c.push('Atmosphere: ' + String(b.atmosphere));
  if (b.orbital_period) c.push('Year: ' + b.orbital_period);
  if (b.mean_temp_c !== undefined && b.mean_temp_c !== null) c.push('Mean temperature: ' + b.mean_temp_c + ' °C');
  return c.slice(0, 3);
}
function quizChoices(b, bodies) {
  const others = bodies.filter((x) => x.name !== b.name);
  const picks = [b.name];
  while (picks.length < 4 && others.length) {
    const i = Math.floor(Math.random() * others.length);
    picks.push(others[i].name);
    others.splice(i, 1);
  }
  for (let k = picks.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    const t = picks[k]; picks[k] = picks[j]; picks[j] = t;
  }
  return picks;
}
function quizRender(bodies, onRight) {
  const box = $('#quizBox'); if (!box) return;
  const b = QUIZ.target;
  if (!b) { box.innerHTML = '<div class="dim">Press QUIZ to hide a world and get three clues from her NASA card.</div>'; return; }
  let html = '<div class="dim">SCORE — RIGHT ' + QUIZ.score.right + ' · WRONG ' + QUIZ.score.wrong + '</div>';
  if (QUIZ.done) {
    html += '<div class="card"><h4>CORRECT, CAPTAIN</h4><div>The hidden world was <b>' + esc(String(b.name).toUpperCase()) + '</b>, a ' + esc(b.kind) + '. Her full card is open below.</div></div>';
  } else {
    html += '<div class="card"><h4>WHO AM I? Three clues from her NASA card</h4>';
    quizClues(b).forEach((c, i) => { html += '<div><b>' + (i + 1) + '.</b> ' + esc(c) + '</div>'; });
    html += '</div>';
    html += '<div class="row"><input id="quizIn" type="text" placeholder="Type the world\'s name" autocomplete="off">' +
      '<button id="quizBtn" type="button">SUBMIT</button></div>';
    html += '<div class="pill-list" style="margin-top:6px">' + quizChoices(b, bodies).map((n) =>
      '<button type="button" data-quiz-choice="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>';
    html += '<div class="dim" id="quizMsg" style="margin-top:6px"></div>';
  }
  box.innerHTML = html;
  if (QUIZ.done) return;
  const guess = (raw) => {
    const g = String(raw || '').trim();
    const msg = $('#quizMsg');
    if (!g) { if (msg) msg.textContent = "Type a world's name or tap one of the choices, Captain."; return; }
    const target = QUIZ.target;
    if (g.toLowerCase() === String(target.name).toLowerCase()) {
      QUIZ.score.right++;
      QUIZ.done = true;
      quizRender(bodies, onRight);
      if (onRight) onRight(target);
      return;
    }
    QUIZ.score.wrong++;
    let guessBody = null;
    bodies.forEach((b2) => { if (String(b2.name).toLowerCase() === g.toLowerCase()) guessBody = b2; });
    const lines = ['Not ' + g + ' — try again, Captain.'];
    if (guessBody) {
      const missed = [];
      if (target.diameter_km && guessBody.diameter_km && guessBody.diameter_km !== target.diameter_km)
        missed.push('her diameter is ' + kmText(target.diameter_km) + ', not ' + kmText(guessBody.diameter_km));
      if (target.day_length && String(guessBody.day_length) !== String(target.day_length)) missed.push('her day is ' + target.day_length + ', not ' + guessBody.day_length);
      if (String(guessBody.moons) !== String(target.moons)) missed.push('she has ' + target.moons + ' moon(s), not ' + guessBody.moons);
      if (target.atmosphere && String(guessBody.atmosphere) !== String(target.atmosphere)) missed.push("her atmosphere is not like " + guessBody.name + "'s (" + String(guessBody.atmosphere).slice(0, 70) + '…)');
      if (missed.length) lines.push('What was missed: ' + missed.slice(0, 3).join('; ') + '.');
    } else {
      lines.push('That name is not one of the worlds on her chart — check the spelling.');
    }
    quizRender(bodies, onRight);
    const m = $('#quizMsg');
    if (m) m.textContent = lines.join(' ');
  };
  const btn = $('#quizBtn'), inp = $('#quizIn');
  if (btn) btn.addEventListener('click', () => guess(inp ? inp.value : ''));
  if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') guess(inp.value); });
  box.querySelectorAll('[data-quiz-choice]').forEach((b2) => b2.addEventListener('click', () => guess(b2.getAttribute('data-quiz-choice'))));
}

function cmpNum(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const m = /-?\d+(?:\.\d+)?/.exec(String(v));
  return m ? parseFloat(m[0]) : null;
}
function cmpRender(bodies) {
  const box = $('#compareBox'); if (!box) return;
  if (!bodies.length) { box.innerHTML = "<p class='dim'>Her planet database is empty — nothing to compare.</p>"; return; }
  if (!CMP.a || !CMP.b) { CMP.a = bodies[0]; CMP.b = bodies[1] || bodies[0]; }
  const opts = (sel) => bodies.map((b) => '<option value="' + esc(b.name) + '"' + (b.name === sel.name ? ' selected' : '') + '>' + esc(b.name) + '</option>').join('');
  const rows = [
    { label: 'DIAMETER', a: CMP.a.diameter_km, b: CMP.b.diameter_km, fmt: (v) => (v === null || v === undefined || v === '') ? '' : Number(v).toLocaleString() + ' km' },
    { label: 'DAY LENGTH', a: CMP.a.day_length, b: CMP.b.day_length, fmt: (v) => String(v || '') },
    { label: 'MOONS', a: CMP.a.moons, b: CMP.b.moons, fmt: (v) => String(v || '') },
    { label: 'GRAVITY', a: CMP.a.gravity_ms2, b: CMP.b.gravity_ms2, fmt: (v) => (v === null || v === undefined || v === '') ? '' : v + ' m/s²' },
    { label: 'MEAN TEMPERATURE', a: CMP.a.mean_temp_c, b: CMP.b.mean_temp_c, fmt: (v) => (v === null || v === undefined || v === '') ? '' : v + ' °C' },
    { label: 'ATMOSPHERE', a: CMP.a.atmosphere, b: CMP.b.atmosphere, fmt: (v) => String(v || ''), noMark: true }
  ];
  let html = '<div class="row"><select id="cmpA" aria-label="First world">' + opts(CMP.a) + '</select>' +
    '<span class="dim">vs</span>' +
    '<select id="cmpB" aria-label="Second world">' + opts(CMP.b) + '</select>' +
    '<button id="cmpClose" type="button">CLOSE COMPARE</button></div>';
  html += '<div class="cmprow head"><span class="cmpattr">ATTRIBUTE</span><span>' + esc(CMP.a.name.toUpperCase()) + '</span><span>' + esc(CMP.b.name.toUpperCase()) + '</span></div>';
  const notes = [];
  rows.forEach((r) => {
    const va = r.fmt(r.a), vb = r.fmt(r.b);
    let markA = false, markB = false;
    if (!r.noMark) {
      const na = cmpNum(r.a), nb = cmpNum(r.b);
      if (na !== null && nb !== null && na !== nb) { if (na > nb) markA = true; else markB = true; }
    }
    if (!va || !vb) {
      const missing = [];
      if (!va) missing.push(CMP.a.name + ' has no ' + r.label.toLowerCase() + ' value');
      if (!vb) missing.push(CMP.b.name + ' has no ' + r.label.toLowerCase() + ' value');
      notes.push(missing.join('; ') + ' — that row is not compared.');
    }
    html += '<div class="cmprow"><span class="cmpattr">' + r.label + '</span>' +
      '<span class="cmpval' + (markA ? ' big' : '') + '">' + (va ? esc(va) : '<span class="dim">no value</span>') + '</span>' +
      '<span class="cmpval' + (markB ? ' big' : '') + '">' + (vb ? esc(vb) : '<span class="dim">no value</span>') + '</span></div>';
  });
  html += '<div class="dim" style="margin-top:6px">The larger figure on a numeric row is marked lightly (&#9650;). Data: NASA Planetary Fact Sheets.</div>';
  if (notes.length) html += '<div class="dim" style="margin-top:4px">' + notes.map(esc).join('<br>') + '</div>';
  box.innerHTML = html;
  const sa = $('#cmpA'), sb = $('#cmpB'), cl = $('#cmpClose');
  if (sa) sa.addEventListener('change', () => { const b = bodies.find((x) => x.name === sa.value); if (b) { CMP.a = b; cmpRender(bodies); } });
  if (sb) sb.addEventListener('change', () => { const b = bodies.find((x) => x.name === sb.value); if (b) { CMP.b = b; cmpRender(bodies); } });
  if (cl) cl.addEventListener('click', () => { CMP.open = false; box.innerHTML = ''; });
}

function openPlanets(api, presetName) {
  const db = (window.PLANET_DB && window.PLANET_DB.bodies) || [];
  api.openPanel('PLANET DATABASE', `
    <h3>PLANET DATABASE — NASA FACT SHEETS</h3>
    <p class="dim">${db.length} worlds aboard — tap one to read her NASA card. Data: NASA Planetary Fact Sheets (public).</p>
    <div class="row">
      <button id="pqQuiz" type="button">QUIZ — HIDE A WORLD</button>
      <button id="pqCmp" type="button">COMPARE TWO WORLDS</button>
    </div>
    <div id="quizBox" class="quizbox" style="display:none"></div>
    <div id="compareBox" class="cmpbox" style="display:none"></div>
    <div class="pill-list" id="planetList">${db.map((b, i) => '<button type="button" data-i="' + i + '">' + esc(b.name) + '</button>').join('')}</div>
    <div id="planetCard"></div>
  `);
  const card = $('#planetCard');
  const render = (b) => {
    card.innerHTML = planetCardHtml(b);
    const bm = card.querySelector('[data-bm-planet]');
    if (bm) bm.addEventListener('click', () => bookmarkPlanet(b.name));
  };
  $('#planetList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    render(db[Number(b.dataset.i)]);
  });
  $('#pqQuiz').addEventListener('click', () => {
    if (!db.length) return;
    QUIZ.target = db[Math.floor(Math.random() * db.length)];
    QUIZ.done = false;
    const qb = $('#quizBox'); if (qb) qb.style.display = 'block';
    quizRender(db, render);
  });
  $('#pqCmp').addEventListener('click', () => {
    const cb = $('#compareBox'); if (!cb) return;
    if (CMP.open) { CMP.open = false; cb.style.display = 'none'; cb.innerHTML = ''; return; }
    CMP.open = true; cb.style.display = 'block';
    cmpRender(db);
  });
  if (presetName) {
    const b = db.find((x) => String(x.name).toLowerCase() === String(presetName).toLowerCase());
    if (b) render(b); else if (db.length) render(db[0]);
  } else if (db.length) render(db[0]);
}

/* ---------------- BOOKMARKS — worlds and places kept on this device ---------------- */
function bookmarksLoad() {
  const a = readV5(BOOKMARKS_KEY, []);
  return Array.isArray(a) ? a.filter((x) => x && (x.type === 'planet' || x.type === 'radar')) : [];
}
function bookmarkPlanet(name) {
  const db = (window.PLANET_DB && window.PLANET_DB.bodies) || [];
  const b = db.find((x) => String(x.name).toLowerCase() === String(name).toLowerCase());
  if (!b) return;
  const list = bookmarksLoad();
  if (list.some((x) => x.type === 'planet' && String(x.name).toLowerCase() === String(b.name).toLowerCase())) return;
  list.push({ type: 'planet', name: b.name, title: String(b.name).toUpperCase(), sub: b.kind + (b.parent ? ' of ' + b.parent : '') + ' · NASA data' });
  writeV5(BOOKMARKS_KEY, list);
  const bm = $('#bmStatus'); if (bm) bm.textContent = 'Saved the world card ' + b.name + '.';
}
function bookmarkRadar() {
  if (!LOC || LOC.lat == null) {
    const bm = $('#bmStatus'); if (bm) bm.textContent = 'No radar place is set yet — set a ZIP or coordinates on LOCAL RADAR first.';
    return;
  }
  const list = bookmarksLoad();
  if (list.some((x) => x.type === 'radar' && x.lat === LOC.lat && x.lon === LOC.lon)) return;
  list.push({ type: 'radar', lat: LOC.lat, lon: LOC.lon, zip: LOC.zip || '', country: LOC.country || 'US', label: LOC.label || '',
    title: String(LOC.label || 'RADAR PLACE').toUpperCase(), sub: (LOC.zip ? 'ZIP ' + LOC.zip + ' · ' : '') + (LOC.country || 'US') });
  writeV5(BOOKMARKS_KEY, list);
  const bm = $('#bmStatus'); if (bm) bm.textContent = 'Saved the place ' + (LOC.label || '');
}
function openBookmarks(api) {
  api.openPanel('BOOKMARKS', `
    <h3>BOOKMARKS — SAVED WORLDS AND PLACES</h3>
    <p class="dim">Saved worlds from PLANET DATABASE and places from LOCAL RADAR, kept under version 5's own storage keys on this device so they carry across both builds. Each opens its card or radar view directly.</p>
    <div class="dim" id="bmStatus"></div>
    <div id="bmList"></div>
  `);
  const list = $('#bmList');
  const render = () => {
    const items = bookmarksLoad();
    if (!items.length) {
      list.innerHTML = '<div class="card"><div>Nothing is saved yet, Captain. Save a world from her card on PLANET DATABASE, or a place from LOCAL RADAR, and it keeps here on this device.</div></div>';
      return;
    }
    list.innerHTML = items.map((bm, i) =>
      '<div class="card"><h4>' + esc(bm.title || '?') + '</h4><div class="dim">' + esc(bm.sub || '') + '</div>' +
      '<div class="row"><button type="button" data-bm-open="' + i + '">OPEN</button>' +
      '<button type="button" data-bm-remove="' + i + '">REMOVE</button></div></div>').join('');
  };
  render();
  list.addEventListener('click', (e) => {
    const o = e.target.closest('[data-bm-open]');
    if (o) {
      const items = bookmarksLoad();
      const bm = items[Number(o.getAttribute('data-bm-open'))];
      if (!bm) return;
      if (bm.type === 'planet') openPlanets(api, bm.name);
      else if (bm.type === 'radar') {
        saveLocation(Number(bm.lat), Number(bm.lon), bm.label || bm.sub || 'saved place', bm.zip || '', bm.country || 'US');
        openRadar(api);
      }
      return;
    }
    const r = e.target.closest('[data-bm-remove]');
    if (r) {
      const items = bookmarksLoad();
      const idx = Number(r.getAttribute('data-bm-remove'));
      const bm = items[idx];
      if (!bm) return;
      items.splice(idx, 1);
      writeV5(BOOKMARKS_KEY, items);
      const st = $('#bmStatus'); if (st) st.textContent = 'Removed "' + (bm.title || bm.name || '?') + '".';
      render();
    }
  });
}

/* ---------------- WATCH LOG — today's duty roster, from this session only ---------------- */
function watchHourSummary(lines) {
  if (!lines.length) return null;
  const tools = [];
  let notes = false, other = 0;
  lines.forEach((ev) => {
    if (/ — ON\.$/.test(ev.text)) tools.push(ev.text.replace(/ — ON\.$/, ''));
    else if (/^FIELD NOTES/.test(ev.text)) notes = true;
    else other++;
  });
  const parts = [];
  if (tools.length) parts.push('tools opened: ' + tools.join(', '));
  if (notes) parts.push('notes pad used');
  if (other) parts.push(other + ' other line' + (other === 1 ? '' : 's'));
  return parts.length ? parts.join(' · ') : 'activity logged';
}
function openWatchLog(api) {
  api.openPanel('WATCH LOG', `
    <h3>WATCH LOG — TODAY'S DUTY ROSTER</h3>
    <p class="dim">One row per watch hour for today, drawn from this session's own activity log only — nothing is kept across launches. Quiet hours read EMPTY.</p>
    <div id="watchList"></div>
  `);
  const list = $('#watchList');
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const byHour = {};
  ACTIVITY.forEach((ev) => {
    if (ev.at < startOfDay) return;
    const h = new Date(ev.at).getHours();
    (byHour[h] = byHour[h] || []).push(ev);
  });
  let rows = '';
  for (let h = 0; h < 24; h++) {
    const hourLabel = (h < 10 ? '0' : '') + h + ':00';
    const summary = watchHourSummary(byHour[h] || []);
    rows += '<div class="wtrow' + (summary ? ' busy' : '') + '">' +
      '<span class="wthour">' + hourLabel + '</span>' +
      '<span class="wtrule"></span>' +
      '<span class="wtsum">' + (summary ? esc(summary) : 'EMPTY — quiet hour') + '</span></div>';
  }
  list.innerHTML = rows;
}

/* ---------------- MESSAGE BOARD — one standing order under the name plate ---------------- */
function boardLoad() {
  const j = readV5(BOARD_KEY, null);
  return (j && typeof j.text === 'string') ? { text: j.text, at: j.at || 0 } : { text: '', at: 0 };
}
function boardStrip(text) {
  const strip = document.querySelector('.tc-board');
  if (!strip) return;
  if (text) { strip.textContent = text; strip.style.display = 'block'; }
  else { strip.style.display = 'none'; strip.textContent = ''; }
}
function openBoard(api) {
  api.openPanel('MESSAGE BOARD', `
    <h3>SHIP'S MESSAGE BOARD</h3>
    <p class="dim">Post a one-line standing order or reminder (up to 120 characters). It rides as a strip under the ship's name plate until you clear it, and is kept under version 5's own key on this device so it carries across both builds.</p>
    <div class="card"><div id="boardOrder"></div><div class="dim" id="boardPosted"></div></div>
    <div class="row">
      <input id="boardIn" type="text" maxlength="120" placeholder="Type the standing order — one line, up to 120 characters">
      <button id="boardPost" type="button">POST</button>
    </div>
    <div class="row"><button id="boardClear" type="button">CLEAR ORDER</button></div>
    <div class="dim" id="boardMsg"></div>
  `);
  const render = () => {
    const b = boardLoad();
    const order = $('#boardOrder'), posted = $('#boardPosted');
    if (order) order.textContent = b.text || 'No standing order is posted.';
    if (posted) posted.textContent = (b.text && b.at) ? ('POSTED ' + new Date(b.at).toLocaleString()) : '';
    boardStrip(b.text);
  };
  render();
  $('#boardPost').addEventListener('click', () => {
    const inp = $('#boardIn'), msg = $('#boardMsg');
    let text = inp ? inp.value.trim() : '';
    if (!text) { if (msg) msg.textContent = 'Type the standing order first, Captain — one line, up to 120 characters.'; return; }
    if (text.length > 120) text = text.slice(0, 120);
    writeV5(BOARD_KEY, { text: text, at: Date.now() });
    render();
    if (inp) inp.value = '';
    if (msg) msg.textContent = 'Standing order posted — it rides under her name plate.';
  });
  $('#boardClear').addEventListener('click', () => {
    removeV5(BOARD_KEY);
    render();
    const msg = $('#boardMsg');
    if (msg) msg.textContent = 'Standing order cleared — the strip under her name plate is down.';
  });
}

/* ---------------- WATCH REPORT — the watch in one printable summary ---------------- */
function reportWatchCounts() {
  let tools = 0;
  ACTIVITY.forEach((ev) => { if (/ — ON\.$/.test(ev.text)) tools++; });
  return { tools: tools };
}
function reportSections() {
  const locTxt = (LOC && LOC.label) ? LOC.label : '';
  const order = boardLoad();
  const kujoHist = brainStore.get('kujoChat', []);
  const qa = [];
  for (let i = 0; i < kujoHist.length; i++) {
    const e = kujoHist[i];
    if (e.who === 'you') {
      const next = kujoHist[i + 1];
      qa.push({ q: e.text, a: next && next.who === 'kujo' ? String(next.text || '').split('\n')[0] : '' });
    }
  }
  const notes = brainStore.get('notes', null);
  return {
    loc: locTxt,
    order: order.text || '',
    kujo: qa.map((e) => 'Q: ' + e.q + '  →  ' + (e.a || '(no answer text)')).join('\n'),
    notes: notes && notes.text && notes.text.trim() ? notes.text : '',
    counts: reportWatchCounts()
  };
}
function buildReportText() {
  const sec = reportSections();
  const lines = [];
  lines.push("CAPTAIN RICK'S TRICORDER — WATCH REPORT");
  lines.push('SS DOOBER · AARPOTECH · ' + new Date().toLocaleString());
  lines.push('');
  lines.push('LOCATION');
  lines.push('  ' + (sec.loc || 'no location set'));
  lines.push('');
  lines.push('STANDING ORDER');
  lines.push('  ' + (sec.order || '(no standing order posted)'));
  lines.push('');
  lines.push("KUJO — THIS SESSION'S QUESTIONS");
  if (sec.kujo) sec.kujo.split('\n').forEach((l) => lines.push('  ' + l));
  else lines.push('  (nothing asked this session)');
  lines.push('');
  lines.push('FIELD NOTES');
  if (sec.notes) sec.notes.split('\n').forEach((l) => lines.push('  ' + l));
  else lines.push('  (no notes saved)');
  lines.push('');
  lines.push('WATCH');
  lines.push('  Tools opened this session: ' + sec.counts.tools);
  return lines.join('\n');
}
function openReport(api) {
  api.openPanel('WATCH REPORT', `
    <h3>WATCH REPORT — THE WATCH IN ONE SUMMARY</h3>
    <p class="dim">Today's location, the message-board standing order, KUJO's session questions, the field notes, and the count of tools opened this session. COPY TEXT puts the whole report on the clipboard; an empty section says so plainly.</p>
    <div class="rptcard" id="reportCard"></div>
    <div class="row"><button id="reportCopy" type="button">COPY TEXT</button></div>
    <div class="dim" id="reportMsg"></div>
  `);
  const card = $('#reportCard'), msg = $('#reportMsg');
  const render = () => {
    const sec = reportSections();
    const block = (title, body, empty) => '<h4>' + title + '</h4><div class="rptbody">' + (body ? esc(body) : '<span class="dim">' + empty + '</span>') + '</div>';
    card.innerHTML = '<div>CAPTAIN RICK\'S TRICORDER — WATCH REPORT<br>SS DOOBER &middot; AARPOTECH &middot; ' + esc(new Date().toLocaleString()) + '</div>' +
      block('LOCATION', sec.loc, '(no location set)') +
      block('STANDING ORDER', sec.order, '(no standing order posted)') +
      block("KUJO — THIS SESSION'S QUESTIONS", sec.kujo, '(nothing asked this session)') +
      block('NOTES', sec.notes, '(no notes saved)') +
      '<h4>WATCH</h4><div class="rptbody">Tools opened this session: ' + sec.counts.tools + '</div>';
  };
  render();
  $('#reportCopy').addEventListener('click', () => {
    const text = buildReportText();
    const done = () => { if (msg) msg.textContent = 'The report is on the clipboard — ' + text.split('\n').length + ' lines.'; };
    const fail = () => { if (msg) msg.textContent = 'This browser would not copy to the clipboard — the report stands here to read.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail);
    else fail();
  });
}

/* ---------------- SPACE WEATHER ---------------- */
function openSpaceWx(api) {
  api.openPanel('SPACE WEATHER', `
    <h3>SPACE WEATHER — SOLAR WIND &middot; K INDEX &middot; FLARES</h3>
    <p class="dim">Public feeds, no account: NOAA SWPC (solar wind, K index, GOES flares) and NASA DONKI. Every reading carries its time; a feed that fails says so.</p>
    <div class="row"><button id="swBtn" type="button">REFRESH SPACE WEATHER</button></div>
    <div id="swStat" class="dim">Not checked yet.</div>
    <div id="swBody"></div>
  `);
  const stat = $('#swStat'), body = $('#swBody');
  const fetchSw = () => {
    stat.textContent = 'Asking NOAA SWPC and NASA DONKI…';
    const wrap = (p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, e: e && e.message ? e.message : 'no answer' }));
    const wind = wrap(fetch('https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((a) => { const x = Array.isArray(a) && a[0]; if (!x || !isFinite(x.proton_speed)) throw new Error('no reading'); return { speed: Math.round(x.proton_speed), time: x.time_tag }; }));
    const kp = wrap(fetch(SWPC_KP).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((rows) => {
        for (let i = rows.length - 1; i >= 0; i--) { const k = parseFloat(rows[i].Kp); if (isFinite(k)) return { kp: k, time: rows[i].time_tag }; }
        throw new Error('no reading');
      }));
    const flares = wrap(fetch('https://services.swpc.noaa.gov/json/goes/primary/xray-flares-latest.json')
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((list) => {
        if (!Array.isArray(list)) throw new Error('unexpected answer');
        return list.slice(0, 3).map((f) => ({ cls: f.max_class || '?', peak: f.max_time || f.begin_time || '' }));
      }));
    Promise.all([wind, kp, flares]).then(([w, k, f]) => {
      const ok = [w, k, f].filter((x) => x.ok).length;
      stat.textContent = 'Last checked ' + new Date().toLocaleTimeString() + ' — ' + ok + ' of 3 feeds answered.';
      body.innerHTML =
        '<div class="card"><h4>SOLAR WIND</h4>' + (w.ok ? '<div><b>' + w.v.speed + ' km/s</b></div><div class="dim">Reading time: ' + esc(new Date(w.v.time).toLocaleString()) + ' (NOAA SWPC)</div>' : '<div>Feed did not answer (' + esc(w.e) + ').</div>') + '</div>' +
        '<div class="card"><h4>PLANETARY K INDEX</h4>' + (k.ok ? '<div><b>Kp ' + k.v.kp + '</b> (' + (k.v.kp >= 5 ? 'storm level' : 'quiet to unsettled') + ')</div><div class="dim">Reading time: ' + esc(new Date(k.v.time).toLocaleString()) + ' (NOAA SWPC)</div>' : '<div>Feed did not answer (' + esc(k.e) + ').</div>') + '</div>' +
        '<div class="card"><h4>RECENT SOLAR FLARES</h4>' + (f.ok ? (f.v.length ? f.v.map((x) => '<div><b>' + esc(x.cls) + '</b> — peak ' + esc(x.peak) + '</div>').join('') : '<div>No flares posted.</div>') + '<div class="dim">Source: NOAA SWPC (GOES X-ray)</div>' : '<div>Feed did not answer (' + esc(f.e) + ').</div>') + '</div>';
    });
  };
  $('#swBtn').addEventListener('click', fetchSw);
  fetchSw();
}

/* ---------------- NASA IMAGES ---------------- */
function openNasaImages(api) {
  api.openPanel('NASA IMAGES', `
    <h3>NASA IMAGES — THE IMAGE AND VIDEO LIBRARY (NO KEY)</h3>
    <p class="dim">Searches NASA's public Image and Video Library over its own no-key feed — matching pictures with title, description and a link to the full-size asset. NASA imagery is public domain; fetched live, nothing stored.</p>
    <div class="row">
      <input id="niQ" type="text" placeholder="Search NASA's pictures (try: nebula, Mars, Earth)">
      <button id="niBtn" type="button">SEARCH NASA IMAGES</button>
    </div>
    <div id="niOut"></div>
  `);
  const out = $('#niOut');
  const paint = (items, note) => {
    let html = note ? '<p class="dim">' + esc(note) + '</p>' : '';
    items.forEach((it) => {
      const d = (it.data || [{}])[0] || {};
      let img = '', full = '';
      (it.links || []).forEach((l) => {
        if (!img && l.render === 'image' && l.rel === 'preview') img = l.href;
        if (!full && l.render === 'image' && (l.rel === 'canonical' || l.rel === 'alternate')) full = l.href;
      });
      if (!img) (it.links || []).forEach((l) => { if (!img && l.render === 'image') img = l.href; });
      if (!full && d.nasa_id) full = 'https://images.nasa.gov/details/' + encodeURIComponent(d.nasa_id);
      html += '<div class="card">' +
        (img ? '<img src="' + esc(img) + '" alt="' + esc(d.title || 'NASA image') + '" style="width:100%;border-radius:10px;display:block;margin-bottom:8px" loading="lazy">' : '') +
        '<h4>' + esc(d.title || 'Untitled') + '</h4>' +
        (d.description ? '<div class="dim">' + esc(String(d.description).slice(0, 300)) + (String(d.description).length > 300 ? '…' : '') + '</div>' : '') +
        (full ? '<div style="margin-top:6px"><a href="' + esc(full) + '" target="_blank" rel="noopener">Open the full-size asset</a></div>' : '') +
        '</div>';
    });
    out.innerHTML = html;
  };
  const go = () => {
    const q = $('#niQ').value.trim();
    if (!q) { paint([], 'Type a word first — try nebula, Mars or Earth.'); return; }
    out.innerHTML = '<p class="dim">Asking NASA\'s Image and Video Library about “' + esc(q) + '”…</p>';
    coreAsk('https://images-api.nasa.gov/search?q=' + encodeURIComponent(q) + '&media_type=image&page_size=9')
      .then((res) => {
        if (!res.ok) throw new Error(res.err || 'no answer');
        const j = res.json;
        const items = (j && j.collection && j.collection.items) || [];
        const via = res.source === 'live' ? 'fetched live' : (res.source === 'cookie' ? 'from the data core cookie' : 'from an old cookie — the feed did not answer');
        if (!items.length) { paint([], 'NASA\'s library has no pictures under “' + q + '”. Try another word.'); return; }
        paint(items, items.length + ' NASA picture' + (items.length === 1 ? '' : 's') + ' for “' + q + '” — public domain, ' + via + '.');
      })
      .catch((e) => paint([], 'The NASA Image Library did not answer this run (' + (e && e.message ? e.message : 'no answer') + '). Nothing faked — try again in a moment.'));
  };
  $('#niBtn').addEventListener('click', go);
  $('#niQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
}

/* ---------------- NASA DATA CORE + BRAIN ---------------- */
function openNasaCore(api) {
  api.openPanel('NASA DATA CORE', `
    <h3>NASA DATA CORE — LINKS &amp; COOKIE JAR, RUN BY THE BRAIN</h3>
    <p class="dim">Every NASA answer that comes home is kept on this device like a cookie (fresh for six hours), so a request is answered at once from the jar — quick reference, fast loads. Ricky's brain walks the NASA links and writes an honest receipt for each one, and packs links + cookies into a .zip you can keep and load back.</p>
    <div class="row">
      <button id="ncRun" type="button">BRAIN: RUN NASA LINKS</button>
      <button id="ncZip" type="button">BRAIN: PACK &amp; DOWNLOAD ZIP</button>
      <button id="ncClear" type="button">CLEAR CORE</button>
    </div>
    <div class="row">
      <input id="ncFile" type="file" accept=".zip,application/zip" style="flex:1 1 180px;color:var(--ink)">
      <button id="ncImport" type="button">LOAD COOKIES FROM ZIP</button>
    </div>
    <div class="dim" id="ncStat"></div>
    <div id="ncOut"></div>
  `);
  const out = $('#ncOut'), stat = $('#ncStat');
  const showStat = () => {
    const s = coreStats();
    stat.textContent = 'Core: ' + s.entries + ' cookie' + (s.entries === 1 ? '' : 's') + ' (' + Math.round(s.bytes / 1024) + ' KB) — ' +
      s.live + ' live, ' + s.cached + ' from cookie, ' + s.stale + ' stale-cookie answers this session.';
  };
  const showEntries = () => {
    const list = coreEntries();
    if (!list.length) { out.innerHTML = '<p class="dim">The cookie jar is empty — ask NASA for something (NASA IMAGES, NASA LINKS run) and its answer keeps here.</p>'; return; }
    out.innerHTML = list.map((e) => '<div class="card"><h4>' + esc(e.url.replace(/^https?:\/\//, '').slice(0, 60)) + '</h4><div class="dim">saved ' +
      esc(new Date(e.at).toLocaleString()) + ' · ' + (e.fresh ? 'fresh' : 'old — will be re-fetched') + ' · ' + Math.round(e.bytes / 1024) + ' KB</div></div>').join('');
  };
  showStat(); showEntries();
  $('#ncRun').addEventListener('click', () => {
    out.innerHTML = '<p class="dim">Ricky is walking the NASA links and asking the core…</p>';
    brainRunLinks().then((r) => {
      showStat();
      out.innerHTML = '<div class="card"><h4>' + esc(r.brain) + ' — ' + esc(r.law) + ' law</h4><div class="dim">' + esc(r.summary) + '</div></div>' +
        r.receipts.map((x) => '<div class="card"><h4>' + esc(x.label) + '</h4><div class="dim">' +
          (x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.url) + '</a><br>' : '') +
          esc(x.source) + ' — ' + esc(x.note) + '</div></div>').join('');
    }).catch((e) => { out.innerHTML = '<p class="dim">The brain could not run the links (' + esc(e && e.message ? e.message : 'no answer') + ').</p>'; });
  });
  $('#ncZip').addEventListener('click', () => {
    try {
      const z = brainPackZip();
      const blob = new Blob([z.bytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = z.filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      out.innerHTML = '<div class="card"><h4>ZIP PACKED BY ' + esc(z.brain) + '</h4><div class="dim">' + esc(z.filename) + ' — ' + z.links + ' links, ' + z.entries + ' cookies, ' + z.size + ' bytes. The download has begun.</div></div>';
    } catch (e) {
      out.innerHTML = '<p class="dim">The zip could not be packed (' + esc(e && e.message ? e.message : 'no answer') + ').</p>';
    }
  });
  $('#ncImport').addEventListener('click', () => {
    const f = $('#ncFile').files && $('#ncFile').files[0];
    if (!f) { out.innerHTML = '<p class="dim">Pick a zip file first, then tap LOAD COOKIES FROM ZIP.</p>'; return; }
    f.arrayBuffer().then((buf) => {
      const res = coreUnpackZip(new Uint8Array(buf));
      showStat(); showEntries();
      out.innerHTML = '<div class="card"><h4>ZIP LOADED</h4><div class="dim">' + res.merged + ' cookie' + (res.merged === 1 ? '' : 's') + ' restored into the core from ' + esc(f.name) +
        (res.links ? ' (' + res.links + ' links in its links file)' : '') + '. Fast answers from here on.</div></div>';
    }).catch((e) => { out.innerHTML = '<p class="dim">That zip could not be read (' + esc(e && e.message ? e.message : 'not a stored zip') + ').</p>'; });
  });
  $('#ncClear').addEventListener('click', () => {
    coreClear();
    showStat(); showEntries();
  });
}

/* ---------------- NASA LINKS ---------------- */
function openNasaLinks(api) {
  api.openPanel('NASA LINKS', `
    <h3>NASA — EVERY LINK ON ONE SHEET</h3>
    <p class="dim">${NASA_LINKS.length} NASA destinations: public data, imagery, charts, APIs and learning — no account needed for most. Links open in a new tab.</p>
    ${NASA_LINKS.map(([t, u]) => '<div class="card"><h4>' + esc(t) + '</h4><div class="dim"><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a></div></div>').join('')}
  `);
}

/* ---------------- KUJO — the full chat ----------------
   The chat keeps its session history in the brain's memory (the brain holds
   the data; the build stores nothing on the device): every question and every
   answer stays in the log while the tricorder is open, across panel closes.
   KUJO answers from the Captain's own files through kujo-library/ beside the
   build — or through the Python program's /api/kujo when it is serving. The
   voice toggle speaks his answers aloud and is remembered in the brain. */
function openKujo(api) {
  const history = brainStore.get('kujoChat', []);
  api.openPanel('ASK KUJO', `
    <h3>KUJO — CAPTAIN RICK'S MERGED INTELLIGENCE</h3>
    <p class="dim">KUJO (Ricky · Bench Press 2027 + Sonny 2.7 + Minty Moe) answers from the Captain's own files in kujo-library/ beside this build, in library mode with the passages shown. With the Python program serving, his full library answers through /api/kujo.</p>
    <div class="chatlog" id="kChat"></div>
    <div class="row">
      <input id="kq" type="text" placeholder="Ask KUJO (try: who are you?)">
      <button id="kAsk" type="button">ASK</button>
      <button id="kMic" type="button">&#127908; MIC</button>
      <button id="kVoice" type="button">VOICE: ON</button>
    </div>
    <div class="dim" id="kMicNote" style="margin-bottom:6px"></div>
  `);
  const log = $('#kChat'), note = $('#kMicNote');
  let voiceOn = brainStore.get('kujoVoice', true) !== false;
  const paintVoice = () => { $('#kVoice').textContent = 'VOICE: ' + (voiceOn ? 'ON' : 'OFF'); };
  paintVoice();
  $('#kVoice').addEventListener('click', () => {
    voiceOn = !voiceOn;
    brainStore.set('kujoVoice', voiceOn);
    paintVoice();
    if (!voiceOn && 'speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch (e) {} }
  });
  const speak = (text) => {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(String(text).replace(/\*\*/g, ''));
      const sp = kujoSpeech();
      u.rate = sp.rate;
      if (sp.voice) {
        const vs = window.speechSynthesis.getVoices() || [];
        const pick = vs.find((v) => v.name === sp.voice);
        if (pick) u.voice = pick;
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) {}
  };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const line = (entry) => {
    const row = document.createElement('div');
    row.className = 'chatrow ' + (entry.who === 'you' ? 'you' : 'kujo');
    const who = document.createElement('div');
    who.className = 'chatwho';
    who.textContent = entry.who === 'you' ? 'CAPTAIN' : 'KUJO';
    const body = document.createElement('div');
    body.className = 'chattext';
    body.textContent = entry.text;
    row.appendChild(who); row.appendChild(body);
    if (entry.who === 'kujo' && entry.sources && entry.sources.length) {
      const src = document.createElement('div');
      src.className = 'dim';
      src.textContent = 'Sources: ' + entry.sources.map((s) => '[' + s.n + '] ' + s.title + (s.heading ? ' — ' + s.heading : '')).join('; ');
      row.appendChild(src);
    }
    if (entry.who === 'kujo' && entry.note) {
      const n = document.createElement('div');
      n.className = 'dim';
      n.textContent = entry.note;
      row.appendChild(n);
    }
    log.appendChild(row);
    scroll();
    return row;
  };
  const renderHistory = () => {
    log.innerHTML = '';
    if (!history.length) {
      line({ who: 'kujo', text: window.KUJO && window.KUJO.hello ? window.KUJO.hello : 'KUJO is aboard. Ask him anything in the Captain\'s library.' });
      return;
    }
    history.forEach((e) => line(e));
  };
  renderHistory();
  const go = (text) => {
    const q = (text != null ? String(text) : $('#kq').value).trim();
    if (!q) return;
    $('#kq').value = '';
    history.push({ who: 'you', text: q });
    line({ who: 'you', text: q });
    if (!window.KUJO || !window.KUJO.ask) {
      history.push({ who: 'kujo', text: 'KUJO bridge did not load.' });
      line({ who: 'kujo', text: 'KUJO bridge did not load.' });
      return;
    }
    const pending = line({ who: 'kujo', text: 'KUJO is listening…' });
    window.KUJO.ask(q).then((res) => {
      const answer = res.answer || '';
      const entry = { who: 'kujo', text: answer, sources: res.sources || [], note: res.note || '' };
      history.push(entry);
      // redraw this row with the answer, sources and any plain note
      log.removeChild(pending);
      line(entry);
      speak(answer);
    });
  };
  $('#kAsk').addEventListener('click', () => go());
  $('#kq').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });

  // voice input: the browser's speech recognition where it is offered
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $('#kMic');
  if (!SR) {
    mic.disabled = true; mic.style.opacity = '0.55';
    note.textContent = 'Mic: this browser offers no speech input (Chrome and Edge do) — typing always works, and KUJO still speaks his answers aloud.';
  } else {
    note.textContent = 'Mic: this browser offers voice input — tap MIC and ask KUJO your question.';
    mic.addEventListener('click', () => {
      try {
        const rec = new SR();
        rec.lang = 'en-US'; rec.interimResults = false;
        rec.onresult = (ev) => {
          const txt = ev.results[0][0].transcript;
          note.textContent = 'Mic: heard “' + txt + '” — asked.';
          go(txt);
        };
        rec.onerror = () => { note.textContent = 'Mic: she didn\'t catch that — try again, or type it.'; };
        rec.start();
        note.textContent = 'Mic: listening…';
      } catch (e) { note.textContent = 'Mic: couldn\'t start here — typing always works.'; }
    });
  }
}

/* ---------------- NOTES ---------------- */
function openNotes(api) {
  api.openPanel('FIELD NOTES', `
    <h3>FIELD NOTES — THE PAD FOR A WATCH</h3>
    <p class="dim">Saved on this device with a timestamp; CLEAR wipes both the pad and the saved copy.</p>
    <textarea class="notes" id="notePad" placeholder="Field notes for this watch…"></textarea>
    <div class="dim" id="noteStat" style="margin-top:6px"></div>
    <div class="row"><button id="noteSave" type="button">SAVE NOTES</button><button id="noteClear" type="button">CLEAR NOTES</button><button id="noteSum" type="button">SUM UP THE WATCH FOR ME</button></div>
    <div class="ans" id="noteSumOut" style="display:none"></div>
  `);
  const pad = $('#notePad'), stat = $('#noteStat');
  let saved = brainStore.get('notes', null);
  if (saved && saved.text) pad.value = saved.text;
  const showStat = () => {
    stat.textContent = saved && saved.at ? 'SAVED ' + new Date(saved.at).toLocaleTimeString() : 'NOT SAVED YET';
  };
  showStat();
  $('#noteSave').addEventListener('click', () => {
    saved = { text: pad.value, at: Date.now() };
    brainStore.set('notes', saved);
    showStat();
  });
  $('#noteClear').addEventListener('click', () => {
    pad.value = ''; saved = null;
    brainStore.remove('notes');
    showStat();
    const sum = $('#noteSumOut'); if (sum) { sum.style.display = 'none'; sum.textContent = ''; }
  });
  // SUMMARIZE MY NOTES — sends the saved notes to KUJO to sum up the watch in a few lines
  $('#noteSum').addEventListener('click', () => {
    const sum = $('#noteSumOut'), btn = $('#noteSum');
    const say = (text) => { sum.style.display = 'block'; sum.textContent = text; };
    const text = String((saved && saved.text) || '').trim();
    if (!text) { say('Nothing saved to sum up yet — write your notes and tap SAVE NOTES first.'); return; }
    if (!window.KUJO || typeof window.KUJO.ask !== 'function') {
      say("KUJO's bridge is not aboard this build — the notes stay as you wrote them, nothing summed.");
      return;
    }
    btn.disabled = true;
    say('KUJO is reading the watch…');
    window.KUJO.ask("Sum up this watch in a few lines, Captain's field notes below. Keep to what the notes say and invent nothing:\n\n" + text)
      .then((res) => {
        btn.disabled = false;
        const answer = res && res.answer ? String(res.answer).trim() : '';
        say(answer || 'KUJO had no answer for the notes this run — nothing summed.');
      })
      .catch((err) => {
        btn.disabled = false;
        say('KUJO could not be reached for the notes (' + (err && err.message ? err.message : 'no answer') + ') — nothing summed.');
      });
  });
}

/* ---------------- COMPASS ---------------- */
function openCompass(api) {
  api.openPanel('COMPASS', `
    <h3>COMPASS — HEADING FROM THE DEVICE SENSOR</h3>
    <p class="dim" id="cmpNote">Asking the device for orientation…</p>
    <div class="card" style="text-align:center"><div id="cmpDeg" style="font-size:34px;color:var(--phos)">—</div><div class="dim" id="cmpDir"></div></div>
    <div class="row"><button id="cmpAsk" type="button">ALLOW &amp; LISTEN</button></div>
  `);
  const note = $('#cmpNote'), degEl = $('#cmpDeg'), dirEl = $('#cmpDir');
  const names = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  let listening = false;
  const onOrient = (ev) => {
    let h = null;
    if (typeof ev.webkitCompassHeading === 'number' && !isNaN(ev.webkitCompassHeading)) h = ev.webkitCompassHeading;
    else if (typeof ev.alpha === 'number' && !isNaN(ev.alpha)) h = (360 - ev.alpha) % 360;
    if (h == null) return;
    h = ((h % 360) + 360) % 360;
    degEl.textContent = Math.round(h) + '°';
    dirEl.textContent = names[Math.round(h / 22.5) % 16];
    note.textContent = 'Live from the device orientation sensor (relative bearings depend on the device).';
  };
  const begin = () => {
    if (listening) return; listening = true;
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    note.textContent = 'Listening for orientation…';
    setTimeout(() => { if (degEl.textContent === '—') note.textContent = 'Orientation is exposed but no readings arrived — the compass waits rather than inventing a heading.'; }, 2500);
  };
  if (typeof window.DeviceOrientationEvent === 'undefined' && !('ondeviceorientation' in window)) {
    note.textContent = 'This device does not expose orientation to web pages — the compass cannot read a heading here.';
  } else if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    note.textContent = 'Tap ALLOW & LISTEN — the permission prompt is yours.';
    $('#cmpAsk').addEventListener('click', () => {
      DeviceOrientationEvent.requestPermission().then((r) => { if (r === 'granted') begin(); else note.textContent = 'Orientation permission was not given — nothing read, nothing faked.'; })
        .catch(() => { note.textContent = 'Orientation permission could not be asked here.'; });
    });
  } else {
    begin();
  }
}

/* ---------------- SHELL — the command console ----------------
   A console over the Engine Build: the Captain types simple commands and the
   shell answers in plain text and drives the matching tool. Command history
   rides the up and down arrow keys, and the console keeps its lines in the
   brain's memory for the session. */
const SHELL = { hist: [], idx: 0, lines: [], greeted: false };

function openShell(api) {
  api.openPanel('COMMAND SHELL', `
    <h3>COMMAND SHELL — SS DOOBER</h3>
    <p class="dim">Type a command and she answers in plain text. Commands: help, scan &lt;tool&gt;, stop, weather, radar, ask &lt;question&gt;, clear.</p>
    <div class="shellout" id="shOut"></div>
    <div class="row">
      <span class="dim">SS DOOBER&gt;</span>
      <input id="shIn" type="text" autocomplete="off" spellcheck="false" placeholder="help">
      <button id="shRun" type="button">RUN</button>
    </div>
  `);
  const out = $('#shOut'), inp = $('#shIn');
  const print = (text, cls) => {
    SHELL.lines.push({ text: String(text == null ? '' : text), cls: cls || '' });
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.textContent = String(text == null ? '' : text);
    out.appendChild(d);
    out.scrollTop = out.scrollHeight;
  };
  SHELL.lines.forEach((l) => {
    const d = document.createElement('div');
    if (l.cls) d.className = l.cls;
    d.textContent = l.text;
    out.appendChild(d);
  });
  if (!SHELL.greeted) {
    SHELL.greeted = true;
    print('Command shell ready, Captain — SS Doober. Type help for what she knows.', 'shellsys');
  }
  const help = () => {
    print('The shell knows these commands:', 'shellsys');
    print('  help                — this list');
    print('  scan <tool>         — open a tool (radar, planets, bookmarks, spacewx, nasa, nasaimg, nasacore, kujo, notes, compass, emf, sound, light, motion, readouts, history, ship, watchlog, board, report)');
    print('  stop                — close the open tool panel');
    print('  weather             — open LOCAL RADAR (the sky over where you stand)');
    print('  radar               — open LOCAL RADAR');
    print('  ask <question>      — route the question to KUJO');
    print('  clear               — empty this console', 'shellsys');
  };
  const run = (raw) => {
    const text = String(raw == null ? '' : raw).trim();
    if (!text) return;
    SHELL.hist.push(text);
    SHELL.idx = SHELL.hist.length;
    print('SS DOOBER> ' + text, 'shellcmd');
    const m = /^(\S+)(?:\s+([\s\S]*))?$/.exec(text);
    const cmd = (m[1] || '').toLowerCase();
    const rest = (m[2] || '').trim();
    if (cmd === 'help') { help(); return; }
    if (cmd === 'clear') { out.innerHTML = ''; SHELL.lines = []; return; }
    if (cmd === 'scan') {
      const id = rest.toLowerCase().split(/\s+/)[0] || '';
      const tool = TOOL_KIT.find((t) => t.id === id && t.id !== 'shell');
      if (!tool) {
        print('scan: unknown tool "' + (id || '') + '". Known tools: ' + TOOL_KIT.filter((t) => t.id !== 'shell').map((t) => t.id).join(', '), 'shellsys');
        return;
      }
      print('Opening ' + tool.label + ' — the panel is up.', 'shellsys');
      tool.open(api);
      return;
    }
    if (cmd === 'stop') {
      print('Closing the open panel — nothing else is running in the Engine Build.', 'shellsys');
      api.closePanel();
      return;
    }
    if (cmd === 'weather') {
      print('Opening LOCAL RADAR — the sky over where you stand, from the National Weather Service where a ZIP is set.', 'shellsys');
      openRadar(api);
      return;
    }
    if (cmd === 'radar') {
      print('Opening LOCAL RADAR — the sky over where you stand.', 'shellsys');
      openRadar(api);
      return;
    }
    if (cmd === 'ask') {
      if (!rest) { print('ask: say what to ask — for example: ask who are you?'); return; }
      if (!window.KUJO || typeof window.KUJO.ask !== 'function') { print('KUJO: the bridge did not load — check kujo-brain.js beside her.'); return; }
      print('KUJO is thinking…', 'shellsys');
      window.KUJO.ask(rest).then((res) => {
        print('KUJO: ' + (res.answer || ''));
        if (res.sources && res.sources.length)
          print('Sources: ' + res.sources.map((s) => '[' + s.n + '] ' + s.title + (s.heading ? ' — ' + s.heading : '')).join('; '), 'shellsys');
        if (res.note) print(res.note, 'shellsys');
      });
      return;
    }
    print('Unknown command: ' + cmd + ' — the shell knows: help, scan <tool>, stop, weather, radar, ask <question>, clear.', 'shellsys');
  };
  $('#shRun').addEventListener('click', () => { run(inp.value); inp.value = ''; inp.focus(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { run(inp.value); inp.value = ''; return; }
    if (e.key === 'ArrowUp' && SHELL.hist.length) {
      SHELL.idx = Math.max(0, SHELL.idx - 1);
      inp.value = SHELL.hist[SHELL.idx] || '';
      e.preventDefault();
    }
    if (e.key === 'ArrowDown' && SHELL.hist.length) {
      SHELL.idx = Math.min(SHELL.hist.length, SHELL.idx + 1);
      inp.value = SHELL.hist[SHELL.idx] || '';
      e.preventDefault();
    }
  });
}

/* ---------------- SENSOR INSTRUMENTS — EMF, SOUND, LIGHT, MOTION ----------------
   Ported from version 5: each instrument reads the device's own sensor where
   the browser exposes it, labels whether the reading is a real sensor, a
   camera estimate or simulated, and says plainly when the sensor is not
   there. Samples are pushed into the session's history series and recorded
   for the READOUTS screen. */
const SENSOR_TITLES = { emf: 'EMF SCAN', sound: 'SOUND SCAN', light: 'LIGHT SCAN', motion: 'MOTION SCAN' };
const SENSOR_MEANING = {
  emf: 'Reads the magnetic field around the ship — the phone\'s real magnetometer.',
  sound: 'Listens to the room through the microphone — real levels, relative scale.',
  light: 'Measures the light where the crew is standing — sensor if fitted, camera estimate if not.',
  motion: 'Feels movement and bumps through the phone\'s motion sensors.'
};
const SENSOR_STARTS = { emf: startEmf, sound: startSound, light: startLight, motion: startMotion };

function openSensor(api, kind) {
  api.openPanel(SENSOR_TITLES[kind], `
    <h3>${SENSOR_TITLES[kind]}</h3>
    <p class="dim">${esc(SENSOR_MEANING[kind])}</p>
    <div class="dim" id="snBadge">REAL SENSOR</div>
    <div class="bigread" id="snVal">—</div>
    <div class="dim" id="snNote"></div>
  `, () => { if (timer) clearInterval(timer); stopSensor(); });
  const valEl = $('#snVal'), noteEl = $('#snNote'), badgeEl = $('#snBadge');
  const paint = (badge, value, status) => {
    badgeEl.textContent = badge;
    valEl.textContent = value;
    noteEl.textContent = status || '';
  };
  let lastVal = '';
  const tick = () => {
    const S = sensorState;
    if (kind === 'emf') {
      if (S.value !== null && S.value !== undefined) {
        const v = S.value.toFixed(1) + ' µT total field';
        lastVal = v;
        paint('REAL SENSOR', v, 'Live from the magnetometer. Spikes mean the field changed — wiring, speakers, motors and the Earth all speak on this channel.');
        pushHistory('emf', S.value);
        recordReadout('emf', v, 'REAL SENSOR');
      } else {
        paint('REAL SENSOR', 'NO SENSOR', S.note || 'Waiting for the magnetometer…');
      }
      return;
    }
    if (kind === 'sound') {
      if (S.read) {
        const db = S.read();
        const v = db + ' dB (relative, microphone)';
        lastVal = v;
        paint('REAL SENSOR', v, 'Live room sound. 0 dB on this scale is the loudest the mic can take; a quiet room sits near -50.');
        pushHistory('sound', db + 80);
        recordReadout('sound', v, 'REAL SENSOR');
      } else {
        paint('REAL SENSOR', 'MIC OFF', S.note || 'Waiting for the microphone…');
      }
      return;
    }
    if (kind === 'light') {
      if (S.read) {
        const v = S.read();
        if (v !== null) {
          const text = v + '% frame brightness (estimate)';
          lastVal = text;
          paint('CAMERA ESTIMATE', text, S.note || 'Camera estimate.');
          pushHistory('light', v);
          recordReadout('light', text, 'CAMERA ESTIMATE');
        }
      } else if (S.value !== null && S.value !== undefined) {
        const text = Math.round(S.value) + ' lux';
        lastVal = text;
        paint('REAL SENSOR', text, 'Live from the ambient light sensor.');
        pushHistory('light', Math.min(100, S.value / 10));
        recordReadout('light', text, 'REAL SENSOR');
      } else {
        paint('REAL SENSOR', '—', S.note || 'Waiting for the light sensor…');
      }
      return;
    }
    if (kind === 'motion') {
      if (S.value !== null && S.value !== undefined) {
        const text = S.value.toFixed(2) + ' m/s² off gravity';
        lastVal = text;
        paint('REAL SENSOR', text, 'Live. Biggest jolt this watch: ' + S.motionMax.toFixed(2) + ' m/s². Set her down gently and she reads near zero.');
        pushHistory('motion', S.value * 10);
        recordReadout('motion', text, 'REAL SENSOR');
      } else {
        paint('REAL SENSOR', '—', S.note || 'Waiting for the motion sensors…');
      }
    }
  };
  SENSOR_STARTS[kind]();
  const timer = setInterval(tick, 200);
  tick();
}

/* ---------------- READOUTS — the summary screen ----------------
   One panel gathering the latest reading from every instrument and the
   ship's power and fuel, each labeled with its mode and the time it was
   read. Cards refresh live while the panel is open; an instrument that
   has not read yet shows a dash rather than an invented value. */
function openReadouts(api) {
  api.openPanel('READOUTS', `
    <h3>READOUTS — EVERY INSTRUMENT ON ONE SHEET</h3>
    <p class="dim">The latest reading from each instrument and from the ship's own telemetry, each labeled with its mode and the time it was read. The cards refresh live while this panel is open.</p>
    <div class="rdgrid" id="rdGrid"></div>
  `, () => { if (timer) clearInterval(timer); });
  const grid = $('#rdGrid');
  const meter = (level) => {
    const n = 18, on = Math.max(0, Math.min(n, Math.round((level || 0) * n)));
    let segs = '';
    for (let i = 0; i < n; i++) segs += '<span class="rdseg' + (i < on ? ' on' : '') + '"></span>';
    return '<div class="rdmeter">' + segs + '</div>';
  };
  const readTime = (at) => {
    if (!at) return 'never read';
    return 'read ' + new Date(at).toTimeString().slice(0, 8);
  };
  const render = () => {
    grid.innerHTML = READOUT_CARDS.map((c) => {
      let value = '', mode = c.mode, at = 0, lvl = 0;
      if (c.sys) {
        const s = sysById(c.sys);
        value = s ? s.fmt(s) : '—';
        lvl = s ? s.lvl(s) : 0;
        at = Date.now();
      } else if (c.key === 'radar') {
        const rec = READOUTS.radar;
        value = (rec && rec.value) || (LOC && LOC.lat != null ? 'location set: ' + LOC.label : '—');
        if (rec && rec.mode) mode = rec.mode;
        at = rec ? rec.at : 0;
        lvl = rec ? 0.6 : 0.15;
      } else {
        const rec = READOUTS[c.key];
        value = rec ? rec.value : '—';
        if (rec && rec.mode) mode = rec.mode;
        at = rec ? rec.at : 0;
        lvl = readoutLevel(c.key, value);
      }
      if (!value) value = '—';
      const off = value === '—';
      return '<div class="rdcard' + (off ? ' off' : '') + '">' +
        '<div class="rdname"><span>' + esc(c.label) + '</span>' + (off ? '<span class="rdoff">NO READING</span>' : '') + '</div>' +
        '<div class="rdval">' + esc(value) + '</div>' +
        '<div class="rdmode">' + esc(mode) + ' · ' + esc(readTime(at)) + '</div>' +
        meter(off ? 0 : lvl) +
        '</div>';
    }).join('');
  };
  render();
  const timer = setInterval(render, 600);
}

/* ---------------- HISTORY — the session's recorded series ----------------
   Stacked line graphs of EMF, sound, light and motion as this session
   recorded them, with low, high and now under each graph. An instrument
   that has not run shows a waiting card — no graph is invented. */
function openHistory(api) {
  api.openPanel('HISTORY', `
    <h3>HISTORY — THE SESSION'S RECORDED SERIES</h3>
    <p class="dim">Each live instrument's samples from this session, up to about a minute of watch, drawn as a line graph with its low, high and now values. A tool that has not run shows a waiting card.</p>
    <div id="histList"></div>
  `, () => { if (timer) clearInterval(timer); });
  const list = $('#histList');
  const render = () => {
    list.innerHTML = Object.keys(HISTORY_TOOLS).map((key) => {
      const meta = HISTORY_TOOLS[key], data = HISTORY_SERIES[key] || [];
      const secs = (data.length * 0.1).toFixed(1);
      const windowSecs = (HISTORY_MAX * 0.1).toFixed(0);
      if (!data.length) {
        return '<div class="hcard empty" data-history="' + key + '">' +
          '<div class="hname"><span>' + esc(meta.label) + '</span><span class="hwin">NO RECORDING THIS SESSION</span></div>' +
          '<div class="hwait">The ' + esc(meta.label) + ' scan has not run this session yet, so no graph is drawn — what was not read is not invented. Open that instrument and the line begins.</div></div>';
      }
      const max = Math.max.apply(null, data), min = Math.min.apply(null, data), now = data[data.length - 1];
      return '<div class="hcard" data-history="' + key + '">' +
        '<div class="hname"><span>' + esc(meta.label) + '</span><span class="hwin">CAPTURE WINDOW ' + secs + ' s of ' + windowSecs + ' s · ' + esc(meta.unit) + '</span></div>' +
        '<div class="hplotrow"><div class="hyaxis"><span>' + esc(historyFmt(max)) + '</span><span>' + esc(historyFmt(min)) + '</span></div>' +
        '<canvas class="hplot" width="640" height="120"></canvas></div>' +
        '<div class="hxaxis"><span>oldest · 0 s</span><span>' + esc(secs) + ' s · now</span></div>' +
        '<div class="hfoot"><span><b>LOW</b> ' + esc(historyFmt(min)) + '</span><span><b>HIGH</b> ' + esc(historyFmt(max)) + '</span><span><b>NOW</b> ' + esc(historyFmt(now)) + '</span></div>' +
        '</div>';
    }).join('');
    Array.prototype.forEach.call(list.querySelectorAll('.hcard'), (card) => {
      const key = card.getAttribute('data-history');
      const cv = card.querySelector('.hplot');
      if (cv && HISTORY_SERIES[key]) drawHistoryPlot(cv, HISTORY_SERIES[key]);
    });
  };
  render();
  const timer = setInterval(render, 500);
}

/* ---------------- SHIP — the SS Doober's own telemetry ----------------
   The ship's systems as version 5 plays them: the same seven systems, the
   same drift and labels. This is the ship's own simulated telemetry, not
   a sensor on the device — her panel says so plainly. */
function openShip(api) {
  api.openPanel('SHIP', `
    <h3>SS DOOBER — SHIP SYSTEMS</h3>
    <p class="dim">The ship's own telemetry — simulated aboard, the same seven systems and drift version 5 plays; it is not a sensor on this device.</p>
    <div id="shipRows"></div>
  `, () => { if (timer) clearInterval(timer); });
  const rows = $('#shipRows');
  const render = () => {
    rows.innerHTML = SHIP_SYSTEMS.map((s) => {
      const lvl = Math.max(0, Math.min(1, s.lvl(s)));
      const pct = Math.round(lvl * 100);
      return '<div class="card"><h4>' + esc(s.label) + ' — ' + esc(sysStatus(s)) + '</h4>' +
        '<div>' + esc(s.fmt(s)) + '</div>' +
        '<div class="rdmeter" style="margin-top:6px">' +
        Array.from({ length: 18 }, (_, i) => '<span class="rdseg' + (i < Math.round(lvl * 18) ? ' on' : '') + '"></span>').join('') +
        '</div><div class="dim">' + pct + '% of the scale</div></div>';
    }).join('');
  };
  render();
  const timer = setInterval(() => { driftShip(); render(); }, 500);
}

/* ---------------- STAR CHART — the worlds overhead, computed roughly ----------------
   The planets of the NASA database placed on a flat sky chart for the
   Captain's set location and the device clock: mean circular orbits from the
   NASA fact sheets (no live ephemeris), the geocentric direction turned into
   an altitude and bearing, drawn on a horizon-centred chart. It says plainly
   that the positions are a rough computation, not an ephemeris. */
const ORBIT_J2000 = {
  Mercury: { lon: 252.25, days: 87.969 },
  Venus: { lon: 181.98, days: 224.701 },
  Earth: { lon: 100.46, days: 365.256 },
  Mars: { lon: 355.45, days: 686.980 },
  Jupiter: { lon: 34.40, days: 4332.59 },
  Saturn: { lon: 49.94, days: 10759.22 },
  Uranus: { lon: 313.23, days: 30688.5 },
  Neptune: { lon: 304.88, days: 60182.0 }
};
function starChartPositions() {
  const now = new Date();
  const days = (now.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;
  const lat = (LOC && LOC.lat != null) ? LOC.lat : 42.69;
  const lon = (LOC && LOC.lon != null) ? LOC.lon : -84.55;
  const gmst = 280.46061837 + 360.98564736629 * days;
  const lst = ((gmst + lon) % 360 + 360) % 360;
  const rad = Math.PI / 180;
  const pos = planetPos(days);
  const earth = pos.Earth;
  const out = [];
  const bodies = (window.PLANET_DB && window.PLANET_DB.bodies) || [];
  Object.keys(ORBIT_J2000).forEach((name) => {
    if (name === 'Earth' || !pos[name]) return;
    const p = pos[name];
    const x = p.x - earth.x, y = p.y - earth.y;
    const geoLon = (Math.atan2(y, x) / rad + 360) % 360;
    const dist = Math.sqrt(x * x + y * y);
    const H = ((lst - geoLon) % 360 + 360) % 360;
    const alt = Math.asin(Math.cos(lat * rad) * Math.cos(H * rad)) / rad;
    let az = Math.atan2(Math.sin(H * rad), Math.cos(H * rad) * Math.sin(lat * rad)) / rad;
    az = (az + 180) % 360;
    const body = bodies.find((b) => String(b.name).toLowerCase() === name.toLowerCase());
    out.push({ name, alt, az, dist, body });
  });
  return { lat, lon, lst, when: now, worlds: out };
}
function planetPos(days) {
  const res = {};
  Object.keys(ORBIT_J2000).forEach((name) => {
    const o = ORBIT_J2000[name];
    const a = Math.pow(o.days / 365.256, 2 / 3);
    const th = (o.lon + 360 / o.days * days) * Math.PI / 180;
    res[name] = { x: a * Math.cos(th), y: a * Math.sin(th) };
  });
  return res;
}
function openStarChart(api) {
  api.openPanel('STAR CHART', `
    <h3>STAR CHART — THE WORLDS OVERHEAD</h3>
    <p class="dim">A rough sky chart for the Captain's set location and the device clock, computed from the NASA fact-sheet orbital periods on mean circular orbits — not a live ephemeris. Below the horizon reads with a minus sign.</p>
    <div class="row"><span class="chip" id="scLoc"></span><span class="chip" id="scTime"></span></div>
    <canvas id="scCanvas" class="starchart" width="320" height="320"></canvas>
    <div id="scList"></div>
  `);
  const data = starChartPositions();
  const locChip = document.getElementById('scLoc');
  const timeChip = document.getElementById('scTime');
  if (locChip) locChip.textContent = (LOC && LOC.label) ? LOC.label : (data.lat.toFixed(2) + ', ' + data.lon.toFixed(2) + ' (default)');
  if (timeChip) timeChip.textContent = data.when.toLocaleString();
  const cv = document.getElementById('scCanvas');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = W / 2 - 18;
  g.fillStyle = '#04070a'; g.fillRect(0, 0, W, H);
  // altitude rings and radial spokes
  g.strokeStyle = '#17301d'; g.lineWidth = 1;
  [0.33, 0.66, 1].forEach((f) => { g.beginPath(); g.arc(cx, cy, R * f, 0, Math.PI * 2); g.stroke(); });
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
  }
  // horizon ring
  g.strokeStyle = '#7dff9a'; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  // cardinals: north up, east right, south down, west left
  g.fillStyle = '#ff9c00'; g.font = '11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', cx, 10); g.fillText('S', cx, H - 8); g.fillText('E', W - 9, cy); g.fillText('W', 9, cy);
  const rows = [];
  data.worlds.forEach((w) => {
    if (w.alt < 0) return;
    const r = (90 - w.alt) / 90 * R;
    const ang = (w.az - 90) * Math.PI / 180;
    const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
    g.fillStyle = '#e8e4da';
    g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffcc66';
    g.fillText(w.name, Math.min(W - 30, Math.max(30, x)), Math.min(H - 14, Math.max(14, y - 10)));
  });
  const list = document.getElementById('scList');
  list.innerHTML = data.worlds.slice().sort((a, b) => b.alt - a.alt).map((w) =>
    '<div class="card"><h4>' + esc(w.name.toUpperCase()) + ' — ALT ' + (w.alt >= 0 ? '+' : '') + w.alt.toFixed(1) + '° · AZ ' + Math.round(w.az) + '°</h4>' +
    '<div class="dim">Roughly ' + w.dist.toFixed(2) + ' AU from Earth on the circular-orbit computation · ' + (w.alt >= 0 ? 'above the horizon' : 'below the horizon') + '</div>' +
    (w.body ? '<div class="row"><button type="button" data-sc-planet="' + esc(w.body.name) + '">OPEN HER NASA CARD</button></div>' : '') + '</div>').join('');
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sc-planet]');
    if (b) openPlanets(api, b.getAttribute('data-sc-planet'));
  });
}

/* ---------------- the kit ---------------- */
export const TOOL_KIT = [
  { id: 'radar', label: 'LOCAL RADAR', deck: 'met', open: openRadar },
  { id: 'planets', label: 'PLANET DATABASE', deck: 'data', open: openPlanets },
  { id: 'spacewx', label: 'SPACE WEATHER', deck: 'met', open: openSpaceWx },
  { id: 'nasa', label: 'NASA LINKS', deck: 'data', open: openNasaLinks },
  { id: 'nasaimg', label: 'NASA IMAGES', deck: 'data', open: openNasaImages },
  { id: 'nasacore', label: 'NASA DATA CORE', deck: 'data', open: openNasaCore },
  { id: 'kujo', label: 'ASK KUJO', deck: 'data', open: openKujo },
  { id: 'notes', label: 'FIELD NOTES', deck: 'ship', open: openNotes },
  { id: 'compass', label: 'COMPASS', deck: 'geo', open: openCompass },
  { id: 'starchart', label: 'STAR CHART', deck: 'geo', open: openStarChart },
  { id: 'emf', label: 'EMF SCAN', deck: 'geo', open: (api) => openSensor(api, 'emf') },
  { id: 'sound', label: 'SOUND SCAN', deck: 'geo', open: (api) => openSensor(api, 'sound') },
  { id: 'light', label: 'LIGHT SCAN', deck: 'geo', open: (api) => openSensor(api, 'light') },
  { id: 'motion', label: 'MOTION SCAN', deck: 'geo', open: (api) => openSensor(api, 'motion') },
  { id: 'readouts', label: 'READOUTS', deck: 'geo', open: openReadouts },
  { id: 'history', label: 'HISTORY', deck: 'geo', open: openHistory },
  { id: 'ship', label: 'SHIP', deck: 'ship', open: openShip },
  { id: 'bookmarks', label: 'BOOKMARKS', deck: 'data', open: openBookmarks },
  { id: 'watchlog', label: 'WATCH LOG', deck: 'ship', open: openWatchLog },
  { id: 'board', label: 'MESSAGE BOARD', deck: 'ship', open: openBoard },
  { id: 'report', label: 'WATCH REPORT', deck: 'ship', open: openReport },
  { id: 'shell', label: 'COMMAND SHELL', deck: 'ship', open: openShell }
];

// Every tool opened is written into this session's activity log, in the same
// shape version 5's scan log uses, so WATCH LOG and WATCH REPORT can count it.
TOOL_KIT.forEach((t) => {
  const orig = t.open;
  t.open = (api) => {
    noteActivity(t.label + ' — ON.');
    if (t.id === 'notes') noteActivity('FIELD NOTES — the notes pad is open.');
    orig(api);
  };
});

// the standing order, if one was posted, rides under the name plate at launch
export function syncBoardStrip() { boardStrip(boardLoad().text); }

/* ---------------- KUJO ASSIST — let KUJO pick the tiles for the watch ----------------
   The Captain says what he wants to watch; KUJO is asked, through the same
   library bridge the chat uses, which tiles on the deck fit, by name. The
   tiles he names are opened in turn and a line says which and why. When
   nothing fits, it says so plainly. */
const ASSIST_HINTS = {
  radar: ['radar', 'storm', 'rain', 'cloud', 'wet', 'precip', 'sky', 'weather'],
  planets: ['planet', 'world', 'mars', 'jupiter', 'saturn', 'venus', 'moon', 'solar system', 'quiz', 'compare'],
  spacewx: ['space weather', 'solar wind', 'solar flare', 'flare', 'kp', 'aurora', 'sunspot', 'geomagnetic'],
  nasa: ['nasa link', 'nasa links', 'nasa library', 'nasa data'],
  nasaimg: ['nasa image', 'nasa images', 'nasa picture', 'nebula', 'galaxy photo', 'photo', 'picture', 'gallery'],
  nasacore: ['data core', 'cookie', 'zip', 'archive', 'cache'],
  kujo: ['ask kujo', 'kujo chat', 'question for kujo'],
  notes: ['note', 'notes', 'pad', 'jot', 'write down'],
  compass: ['compass', 'heading', 'direction', 'bearing', 'north'],
  emf: ['emf', 'magnetic', 'magnetometer', 'magnetism', 'field strength'],
  sound: ['sound', 'mic', 'microphone', 'noise', 'audio', 'listen', 'loud'],
  light: ['light', 'bright', 'lux', 'camera', 'luminance'],
  motion: ['motion', 'movement', 'shake', 'bump', 'jolt', 'acceler'],
  readouts: ['readout', 'readouts', 'summary', 'instruments', 'all readings'],
  history: ['history', 'graph', 'chart', 'series', 'trend'],
  ship: ['ship', 'engine', 'fuel', 'power', 'reactor', 'docking', 'life support', 'systems', 'doober'],
  bookmarks: ['bookmark', 'bookmarks', 'saved place', 'favourite', 'favorite'],
  watchlog: ['watch log', 'roster', 'duty', 'what ran'],
  board: ['message board', 'standing order', 'board'],
  report: ['report', 'printable'],
  shell: ['shell', 'console', 'command prompt', 'terminal']
};
function assistHintMatch(query) {
  const q = ' ' + String(query || '').toLowerCase() + ' ';
  const hits = [];
  TOOL_KIT.forEach((t) => {
    let score = 0;
    (ASSIST_HINTS[t.id] || []).forEach((k) => { if (q.indexOf(k) >= 0) score += k.length; });
    String(t.label).toLowerCase().split(/\s+/).forEach((w) => { if (w.length > 2 && q.indexOf(w) >= 0) score += w.length; });
    if (score > 0) hits.push({ id: t.id, label: t.label, score: score });
  });
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, 3);
}
export function assistWatch(query, open) {
  const msg = document.getElementById('assistMsg');
  const say = (t) => { if (msg) msg.textContent = t; };
  const q = String(query || '').trim();
  if (!q) { say('Tell KUJO what to watch first — for example: check the sky.'); return; }
  say('KUJO is reading the deck…');
  const finish = (chosen, line) => {
    if (!chosen.length) { say(line || 'Nothing on the deck fits that — KUJO opened nothing.'); return; }
    say(line);
    chosen.forEach((id, i) => setTimeout(() => open(id), i * 1100));
  };
  if (!window.KUJO || typeof window.KUJO.ask !== 'function') {
    const local = assistHintMatch(q);
    if (local.length) finish(local.map((x) => x.id), "KUJO's bridge is not aboard this build — the deck matched your words by name: " + local.map((x) => x.label).join(', ') + '.');
    else say("KUJO's bridge is not aboard this build, and no tile on the deck matches that.");
    return;
  }
  const deckList = TOOL_KIT.filter((t) => t.id !== 'shell').map((t) => t.label).join('; ');
  const prompt = "The Captain wants to watch: " + q + ". The tricorder's deck has these tiles: " + deckList +
    ". Choose the tiles that fit, naming them exactly as written here, and give one short line saying why. If none of the tiles fit, say so plainly.";
  window.KUJO.ask(prompt).then((res) => {
    const answer = String((res && res.answer) || '');
    const named = [];
    TOOL_KIT.forEach((t) => {
      if (t.id === 'shell') return;
      if (answer.toLowerCase().indexOf(t.label.toLowerCase()) >= 0) named.push(t);
    });
    const firstLine = answer.split('\n').map((l) => l.replace(/\*\*/g, '').trim()).filter(Boolean)[0] || '';
    if (named.length) {
      finish(named.slice(0, 3).map((t) => t.id),
        'KUJO picked ' + named.slice(0, 3).map((t) => t.label).join(', ') + ' for “' + q + '”' + (firstLine ? ' — ' + firstLine.slice(0, 160) : '.'));
      return;
    }
    const local = assistHintMatch(q);
    if (local.length) {
      finish(local.map((x) => x.id), "KUJO's reply named no tile — the deck matched your words by name: " + local.map((x) => x.label).join(', ') + '.');
    } else {
      finish([], 'KUJO found no tile on the deck that fits “' + q + '” — nothing opened.');
    }
  }).catch(() => {
    const local = assistHintMatch(q);
    if (local.length) finish(local.map((x) => x.id), "KUJO's bridge did not answer — the deck matched your words by name: " + local.map((x) => x.label).join(', ') + '.');
    else say("KUJO's bridge did not answer, and no tile on the deck matches that.");
  });
}
