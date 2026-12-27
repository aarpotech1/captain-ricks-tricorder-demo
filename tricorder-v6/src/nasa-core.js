import { makeZip, readZip } from './zip.js';
import { brainStore } from './brain-store.js';

/* NASA DATA CORE — the tricorder's small data core for NASA.
   - LINKS: the NASA destinations as a registry (open links, no account).
   - COOKIES: every NASA answer that comes home is kept in the brain's own
     memory like a cookie jar, with the time it arrived. A request asks the
     jar first: a fresh cookie answers at once (quick reference, fast loads);
     an old cookie is re-fetched, and if the feed fails the old cookie still
     answers, marked stale. The brain holds the data; the build keeps no
     storage of its own on the device. */
export const CORE_KEY = 'nasaCore';
export const CORE_TTL_MS = 6 * 60 * 60 * 1000; // cookies stay fresh for six hours

export const NASA_LINKS = [
  ['NASA home', 'https://www.nasa.gov/'],
  ['NASA Image and Video Library', 'https://images.nasa.gov/'],
  ['NASA Image API (no key)', 'https://images-api.nasa.gov/search?q=earth'],
  ['NASA Open APIs (key)', 'https://api.nasa.gov/'],
  ['APOD — Astronomy Picture of the Day', 'https://apod.nasa.gov/apod/astropix.html'],
  ['NASA GIBS — satellite imagery tiles', 'https://www.earthdata.nasa.gov/gibs'],
  ['NASA Worldview', 'https://worldview.earthdata.nasa.gov/'],
  ['JPL Solar System Dynamics', 'https://ssd.jpl.nasa.gov/'],
  ['JPL Horizons ephemeris', 'https://ssd.jpl.nasa.gov/horizons/'],
  ['NASA Exoplanet Archive', 'https://exoplanetarchive.ipac.caltech.edu/'],
  ['NASA Planetary Fact Sheets', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  ['NASA Eyes on the Solar System', 'https://eyes.nasa.gov/apps/solar-system/'],
  ['NASA Eyes on Exoplanets', 'https://eyes.nasa.gov/apps/exo/'],
  ['NASA Earth Observatory', 'https://earthobservatory.nasa.gov/'],
  ['NASA Space Place (kids)', 'https://spaceplace.nasa.gov/'],
  ['NASA Science', 'https://science.nasa.gov/'],
  ['NASA Solar System Exploration', 'https://science.nasa.gov/solar-system/'],
  ['NASA NEO — asteroid close approaches', 'https://cneos.jpl.nasa.gov/'],
  ['NASA DONKI — space weather', 'https://kauai.ccmc.gsfc.nasa.gov/DONKI/'],
  ['NASA Earthdata', 'https://www.earthdata.nasa.gov/'],
  ['NASA Technical Reports Server', 'https://ntrs.nasa.gov/'],
  ['NASA STEM engagement', 'https://www.nasa.gov/learning-resources/'],
  ['CAPTAIN RICK — AARPO Injection Fund (AARPOTECH miner program)', 'https://github.com/aarpotech1/aarpo-injection-fund'],
  ['CAPTAIN RICK — Bandwidth Tester (patent pending)', 'https://github.com/aarpotech1/captain-ricks-bandwidth-tester'],
  ['CAPTAIN RICK — Bench Press 2027 (patent-pending house program)', 'https://github.com/aarpotech1/bench-press-2027']
];

const stats = { live: 0, cached: 0, stale: 0 };
let mem = null;

function load() {
  if (mem) return mem;
  const j = brainStore.get(CORE_KEY, null);
  mem = (j && j.entries && typeof j.entries === 'object') ? j : { entries: {}, saved: Date.now() };
  return mem;
}

function save() {
  brainStore.set(CORE_KEY, mem);
}

export function coreStats() {
  const c = load();
  const keys = Object.keys(c.entries);
  let bytes = 0;
  keys.forEach((k) => { bytes += (c.entries[k].json || '').length; });
  return { entries: keys.length, bytes, live: stats.live, cached: stats.cached, stale: stats.stale, saved: c.saved || 0 };
}

export function coreEntries() {
  const c = load();
  return Object.keys(c.entries).map((url) => {
    const e = c.entries[url];
    return { url, at: e.at, fresh: (Date.now() - e.at) < CORE_TTL_MS, bytes: (e.json || '').length };
  }).sort((a, b) => b.at - a.at);
}

export function coreClear() {
  mem = { entries: {}, saved: Date.now() };
  save();
}

export function coreForget(url) {
  const c = load();
  delete c.entries[url];
  c.saved = Date.now();
  save();
}

/* Pack the links and the cookie jar into one .zip — the brain's own
   archive for quick reference and fast loads: links.json, links.txt and the
   core's cookies (nasa-cookies.json). Stored, not compressed, so any zip
   reader can open it and so it can be read straight back here. */
export function corePackZip() {
  const c = load();
  const linksJson = JSON.stringify(NASA_LINKS.map(([title, url]) => ({ title, url })), null, 1);
  const linksTxt = NASA_LINKS.map(([title, url]) => title + '\n  ' + url).join('\n') +
    '\n\nCaptain Rick\'s Tricorder — NASA links archive, by AARPOTECH.\n';
  const cookies = JSON.stringify({ saved: Date.now(), entries: c.entries });
  const bytes = makeZip([
    { name: 'nasa-links.json', text: linksJson },
    { name: 'nasa-links.txt', text: linksTxt },
    { name: 'nasa-cookies.json', text: cookies },
    { name: 'README.txt', text: 'NASA links and the data core cookie jar, packed by the tricorder\'s brain.\nImport this zip in the NASA DATA CORE panel to restore the cookies.\n' }
  ]);
  return { bytes, entries: Object.keys(c.entries).length, links: NASA_LINKS.length };
}

/* Read a zip made by corePackZip (or any stored zip) back into the core. */
export function coreUnpackZip(bytes) {
  const files = readZip(bytes);
  let merged = 0, links = 0;
  const c = load();
  files.forEach((f) => {
    if (f.name === 'nasa-cookies.json') {
      try {
        const j = JSON.parse(f.text);
        if (j && j.entries && typeof j.entries === 'object') {
          Object.keys(j.entries).forEach((url) => {
            const e = j.entries[url];
            if (e && typeof e.json === 'string') {
              c.entries[url] = { at: e.at || Date.now(), json: e.json };
              merged++;
            }
          });
        }
      } catch (e) {}
    }
    if (f.name === 'nasa-links.json') {
      try { const arr = JSON.parse(f.text); if (Array.isArray(arr)) links = arr.length; } catch (e) {}
    }
  });
  if (merged) { c.saved = Date.now(); save(); }
  return { merged, links, files: files.map((f) => f.name) };
}
export async function coreAsk(url, opts = {}) {
  const ttl = opts.ttlMs || CORE_TTL_MS;
  const c = load();
  const hit = c.entries[url];
  if (hit && (Date.now() - hit.at) < ttl) {
    stats.cached++;
    try { return { ok: true, json: JSON.parse(hit.json), source: 'cookie', at: hit.at }; } catch (e) { /* fall through */ }
  }
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const json = JSON.stringify(j);
    c.entries[url] = { at: Date.now(), json: json.length > 400000 ? json.slice(0, 400000) : json };
    c.saved = Date.now();
    save();
    stats.live++;
    return { ok: true, json: j, source: 'live' };
  } catch (e) {
    if (hit) {
      stats.stale++;
      try { return { ok: true, json: JSON.parse(hit.json), source: 'stale-cookie', at: hit.at, err: (e && e.message) || 'no answer' }; } catch (e2) {}
    }
    return { ok: false, err: (e && e.message) ? e.message : 'no answer', source: 'none' };
  }
}
