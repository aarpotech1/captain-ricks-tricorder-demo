// The Engine Build's sensor instruments, readouts, history series and the
// ship's own telemetry — the same honest sources version 5 uses, carried
// onto the 3D deck. A sensor that this device does not expose says so
// plainly; nothing is invented.

/* ---------------- the active sensor sampler ---------------- */
const S = { cleanup: null, value: null, read: null, note: '', kind: null, motionMax: 0, audio: null };
export const sensorState = S;

export function emfMagnitude(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }

export function stopSensor() {
  if (S.cleanup) { try { S.cleanup(); } catch (e) {} }
  S.cleanup = null; S.value = null; S.read = null; S.note = ''; S.kind = null; S.motionMax = 0;
}

export function startEmf() {
  stopSensor();
  S.kind = 'emf';
  if (!('Magnetometer' in window)) {
    S.note = 'This device does not expose a magnetometer to web pages (iPhone Safari never does). The EMF scan cannot run here — that is the honest answer, not a reading.';
    return;
  }
  try {
    const m = new Magnetometer({ frequency: 15 });
    m.addEventListener('reading', () => { S.value = emfMagnitude(m.x || 0, m.y || 0, m.z || 0); });
    m.addEventListener('error', () => { S.note = 'Magnetometer error — no reading invented.'; });
    m.start();
    S.cleanup = () => { try { m.stop(); } catch (e) {} };
  } catch (e) {
    S.note = 'Magnetometer could not start on this device. No reading invented.';
  }
}

export function startSound() {
  stopSensor();
  S.kind = 'sound';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    S.note = 'No microphone access in this browser.';
    return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    const AC = window.AudioContext || window.webkitAudioContext;
    const c = new AC();
    S.audio = c;
    const src = c.createMediaStreamSource(stream);
    const an = c.createAnalyser();
    an.fftSize = 512;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    S.cleanup = () => { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {} try { c.close(); } catch (e) {} };
    S.read = () => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      return rms > 0 ? Math.round(20 * Math.log10(rms) * 10) / 10 : -80;
    };
  }).catch(() => {
    S.note = 'Microphone permission was not given — the sound scan stays silent until you allow it.';
  });
}

export function startLight() {
  stopSensor();
  S.kind = 'light';
  if ('AmbientLightSensor' in window) {
    try {
      const s = new AmbientLightSensor();
      s.addEventListener('reading', () => { S.value = s.illuminance; S.note = ''; });
      s.addEventListener('error', () => { S.note = 'Light sensor errored on this device.'; });
      s.start();
      S.cleanup = () => { try { s.stop(); } catch (e) {} };
      return;
    } catch (e) {}
  }
  S.note = 'No ambient light sensor exposed — the light scan estimates from the camera only if you allow it, and says ESTIMATE when it does.';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then((stream) => {
    const v = document.createElement('video');
    v.srcObject = stream; v.playsInline = true; v.muted = true;
    v.play().catch(() => {});
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    S.cleanup = () => { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {} };
    S.read = () => {
      const g = cv.getContext('2d'); if (!g) return null;
      g.drawImage(v, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      return Math.round(sum / (d.length / 4) / 2.55);
    };
    S.note = 'Camera light ESTIMATE (percent of frame brightness) — not a lux meter.';
  }).catch(() => { S.note = 'Camera not allowed — no light estimate. Nothing invented.'; });
}

export function startMotion() {
  stopSensor();
  S.kind = 'motion';
  S.motionMax = 0;
  const onM = (e) => {
    const a = e.accelerationIncludingGravity || {};
    const mag = emfMagnitude(a.x || 0, a.y || 0, a.z || 0);
    const dev = Math.abs(mag - 9.8);
    if (dev > S.motionMax) S.motionMax = dev;
    S.value = dev;
  };
  const begin = () => {
    window.addEventListener('devicemotion', onM);
    S.cleanup = () => window.removeEventListener('devicemotion', onM);
  };
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    DeviceMotionEvent.requestPermission().then((r) => {
      if (r === 'granted') begin();
      else S.note = 'Motion permission was not given — the motion scan feels nothing until you allow it.';
    }).catch(() => { S.note = 'Motion permission could not be asked here.'; });
  } else if ('DeviceMotionEvent' in window) {
    begin();
  } else {
    S.note = 'No motion sensors are exposed to this browser.';
  }
}

/* ---------------- readouts summary — the latest reading per instrument ---------------- */
export const READOUTS = {};
export function recordReadout(key, value, mode) {
  if (value === null || value === undefined) return;
  const v = String(value).replace(/\s+/g, ' ').trim();
  if (!v || v === '—') return;
  READOUTS[key] = { value: v, mode: String(mode || ''), at: Date.now() };
}
export const READOUT_CARDS = [
  { key: 'emf', label: 'EMF', mode: 'REAL SENSOR' },
  { key: 'sound', label: 'SOUND', mode: 'REAL SENSOR' },
  { key: 'light', label: 'LIGHT', mode: 'REAL SENSOR' },
  { key: 'motion', label: 'MOTION', mode: 'REAL SENSOR' },
  { key: 'radar', label: 'RADAR STATUS', mode: 'LIVE LINK' },
  { key: 'power', label: 'SHIP POWER', mode: 'SHIP TELEMETRY', sys: 'power' },
  { key: 'fuel', label: 'SHIP FUEL', mode: 'SHIP TELEMETRY', sys: 'fuel' }
];
export function readoutLevel(key, valueText) {
  const m = /-?\d+(?:\.\d+)?/.exec(String(valueText || ''));
  const v = m ? parseFloat(m[0]) : NaN;
  if (isNaN(v)) return 0;
  if (key === 'emf') return Math.min(1, Math.max(0, v / 100));
  if (key === 'sound') return Math.min(1, Math.max(0, (v + 80) / 80));
  if (key === 'light') return Math.min(1, Math.max(0, v / 100));
  if (key === 'motion') return Math.min(1, Math.max(0, v / 5));
  return 0;
}

/* ---------------- history — the session's recorded series ---------------- */
export const HISTORY_MAX = 600;
export const HISTORY_SERIES = { emf: [], sound: [], light: [], motion: [] };
export const HISTORY_TOOLS = {
  emf: { label: 'EMF', unit: 'µT total field' },
  sound: { label: 'SOUND', unit: 'dB (relative, microphone)' },
  light: { label: 'LIGHT', unit: '% frame brightness / lux' },
  motion: { label: 'MOTION', unit: 'm/s² off gravity' }
};
export function pushHistory(key, v) {
  const arr = HISTORY_SERIES[key];
  if (!arr || typeof v !== 'number' || !isFinite(v)) return;
  arr.push(v);
  if (arr.length > HISTORY_MAX) arr.shift();
}
export function historyFmt(v) {
  if (typeof v !== 'number' || isNaN(v)) return '—';
  const a = Math.abs(v);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  return v.toFixed(2);
}
export function drawHistoryPlot(cv, data) {
  const g = cv.getContext('2d'); if (!g) return;
  const W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#040805'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#17301d'; g.lineWidth = 1; g.beginPath();
  for (let gx = 0; gx <= W; gx += W / 8) { g.moveTo(gx, 0); g.lineTo(gx, H); }
  for (let gy = 0; gy <= H; gy += H / 4) { g.moveTo(0, gy); g.lineTo(W, gy); }
  g.stroke();
  if (!data || data.length < 2) return;
  const max = Math.max.apply(null, data), min = Math.min.apply(null, data);
  const span = (max - min) || 1;
  g.strokeStyle = '#7dff9a'; g.lineWidth = 1.6; g.beginPath();
  data.forEach((v, i) => {
    const px = 4 + (i / (HISTORY_MAX - 1)) * (W - 8);
    const py = H - 4 - ((v - min) / span) * (H - 8);
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  });
  g.stroke(); g.lineWidth = 1;
}

/* ---------------- the SS Doober's own telemetry ----------------
   The ship's systems, played as version 5 plays them — the same labels and
   the same drift. This is the ship's own simulated telemetry, not a sensor
   on the device, and the panel says so. */
export const SHIP_SYSTEMS = [
  { id: 'engines', label: 'ENGINES — 420 INTERSTELLAR', v: 92, min: 84, max: 98, step: 0.8, x: 1180,
    fmt: (s) => s.v.toFixed(0) + '% OUTPUT · CORE ' + Math.round(s.x) + '° · INTERSTELLAR DRIVE',
    lvl: (s) => s.v / 100 },
  { id: 'electrical', label: 'ELECTRICAL SYSTEM', v: 61, min: 45, max: 78, step: 1.1,
    fmt: (s) => (117 + (s.v - 45) / 33 * 7).toFixed(1) + ' V BUS · LOAD ' + s.v.toFixed(0) + '% · GRID STEADY',
    lvl: (s) => s.v / 100 },
  { id: 'docking', label: 'DOCKING BAYS', v: 2, min: 0, max: 3, step: 0, bays: ['DOCKED', 'DOCKED', 'EMPTY'],
    fmt: (s) => s.bays.map((b, i) => 'BAY ' + (i + 1) + ' ' + b).join(' · '),
    lvl: (s) => s.v / 3 },
  { id: 'lifesupport', label: 'LIFE SUPPORT', v: 97.2, min: 93, max: 99.6, step: 0.25,
    fmt: (s) => 'SCRUBBERS ' + s.v.toFixed(0) + '% · CABIN 21.1° · FLOW STEADY',
    lvl: (s) => s.v / 100 },
  { id: 'o2co', label: 'OXYGEN : CARBON MONOXIDE', v: 20.9, min: 20.5, max: 21.3, step: 0.03, x: 1.6,
    fmt: (s) => 'O₂ ' + s.v.toFixed(1) + '% · CO ' + s.x.toFixed(1) + ' PPM · RATIO ' + Math.round(s.v * 10000 / s.x).toLocaleString() + ' : 1 BY VOLUME',
    lvl: (s) => Math.max(0.05, Math.min(1, 0.78 + (s.v - 20.9) * 0.2 - s.x * 0.03)) },
  { id: 'power', label: 'POWER', v: 78, min: 68, max: 89, step: 0.9,
    fmt: (s) => 'REACTOR ' + s.v.toFixed(0) + '% · BUS STABLE · RESERVE CHARGED',
    lvl: (s) => s.v / 100 },
  { id: 'fuel', label: 'FUEL', v: 64, min: 8, max: 96, step: 0.05,
    fmt: (s) => s.v.toFixed(0) + '% · DEUTERIUM CELL BANKS · FEED CLEAN',
    lvl: (s) => s.v / 100 }
];
export function sysById(id) { return SHIP_SYSTEMS.find((s) => s.id === id) || null; }
export function sysStatus(s) {
  const l = s.lvl(s);
  return l >= 0.85 ? 'STRONG' : (l >= 0.5 ? 'NOMINAL' : (l >= 0.3 ? 'LOW' : 'CHECK'));
}
export function driftShip() {
  SHIP_SYSTEMS.forEach((s) => {
    if (s.id === 'docking') {
      if (Math.random() < 0.006) {
        const i = Math.floor(Math.random() * 3);
        s.bays[i] = s.bays[i] === 'DOCKED' ? 'EMPTY' : 'DOCKED';
        s.v = s.bays.filter((b) => b === 'DOCKED').length;
      }
      return;
    }
    s.v += (Math.random() - 0.5) * 2 * s.step;
    if (s.id === 'fuel') s.v -= 0.004;
    if (s.v < s.min) s.v = s.min;
    if (s.v > s.max) s.v = s.max;
    if (s.id === 'engines') s.x = 1180 + (s.v - 92) * 22 + (Math.random() - 0.5) * 14;
    if (s.id === 'o2co') { s.x += (Math.random() - 0.5) * 0.14; if (s.x < 0.4) s.x = 0.4; if (s.x > 3.8) s.x = 3.8; }
  });
}
