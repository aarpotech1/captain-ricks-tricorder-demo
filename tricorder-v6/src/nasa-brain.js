import { RICKY } from './brain.js';
import { NASA_LINKS, coreAsk, coreEntries, coreStats, corePackZip } from './nasa-core.js';

/* Ricky's brain runs the NASA links.
   The brain does not invent answers: it walks the NASA registry, asks the
   data core's cookie jar for the one live feed the registry names, and
   writes an honest receipt for every link: where it goes, what the core
   holds for it, and whether it answered live, from a saved cookie, or not
   at all. That is the integrity and receipts law doing the driving. */
const BRAIN_FEED = 'https://images-api.nasa.gov/search?q=earth&media_type=image&page_size=1';

export async function brainRunLinks() {
  const receipts = [];
  const feed = await coreAsk(BRAIN_FEED);
  receipts.push({
    label: 'NASA Image API — q=earth (live feed through the cookie jar)',
    url: BRAIN_FEED,
    ok: feed.ok,
    source: feed.source,
    note: feed.ok ? 'answered' : ('did not answer — ' + (feed.err || 'no answer'))
  });
  const cookies = {};
  coreEntries().forEach((e) => { cookies[e.url] = e; });
  NASA_LINKS.forEach(([title, url]) => {
    const c = cookies[url];
    receipts.push({
      label: title,
      url: url,
      ok: true,
      source: c ? (c.fresh ? 'saved cookie (fresh)' : 'saved cookie (old)') : 'registry link',
      note: c ? ('saved ' + new Date(c.at).toLocaleString()) : 'opens in a new tab — no data cookie'
    });
  });
  const st = coreStats();
  return {
    brain: RICKY.name,
    law: RICKY.laws[0].name,
    receipts: receipts,
    stats: st,
    summary: 'Ricky walked ' + NASA_LINKS.length + ' NASA links: 1 live feed asked, ' +
      st.entries + ' cookie' + (st.entries === 1 ? '' : 's') + ' held in the core (' + Math.round(st.bytes / 1024) + ' KB).'
  };
}

/* The brain packs every link and every saved cookie into one zip file for
   quick reference and fast loads — download it, keep it, load it back any
   time and the data core answers at once without asking the network. */
export function brainPackZip() {
  const z = corePackZip();
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    brain: RICKY.name,
    filename: 'captain-ricks-tricorder-nasa-core-' + stamp + '.zip',
    bytes: z.bytes,
    size: z.bytes.length,
    links: z.links,
    entries: z.entries
  };
}
