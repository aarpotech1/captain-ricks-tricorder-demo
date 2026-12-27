/* HUD — the DOM layer: top bar, the 2D deck of tool tiles, one panel.
   The tiles are plain HTML buttons in a grid grouped by deck (GEO, MET,
   DATA, SHIP) — two-dimensional, so every tile stays readable and fits
   the screen at any shape. */
const root = () => document.getElementById('hud');

const DECKS = [
  { id: 'geo', label: 'GEO' },
  { id: 'met', label: 'MET' },
  { id: 'data', label: 'DATA' },
  { id: 'ship', label: 'SHIP' }
];

let panelEl = null;
let toolsEl = null;
let deckEl = null;
let hintEl = null;
let boardEl = null;
let onCloseCb = null;

export function initHUD(opts = {}) {
  const hud = root();
  hud.innerHTML = '';
  const top = document.createElement('div');
  top.className = 'tc-top';
  top.innerHTML =
    '<span class="tc-title">CAPTAIN RICK\'S TRICORDER</span>' +
    '<span class="tc-sub">SS DOOBER &middot; VERSION 5 &middot; FULL VERSION &middot; AARPOTECH</span>' +
    '<span class="tc-owner"><span class="tc-face" id="tcOwnerFace"></span><span id="tcOwnerName"></span></span>' +
    '<button type="button" id="tcSettingsBtn" class="tc-setbtn">&#9881; SETTINGS</button>';
  hud.appendChild(top);

  boardEl = document.createElement('div');
  boardEl.className = 'tc-board';
  boardEl.style.display = 'none';
  hud.appendChild(boardEl);

  const assist = document.createElement('div');
  assist.className = 'tc-assist';
  assist.innerHTML =
    '<span class="tc-assistlab">KUJO ASSIST</span>' +
    '<input id="assistIn" type="text" autocomplete="off" placeholder="Tell KUJO what to watch (try: check the sky)">' +
    '<button id="assistGo" type="button">ASK KUJO</button>';
  hud.appendChild(assist);
  const assistMsg = document.createElement('div');
  assistMsg.className = 'dim tc-assistline';
  assistMsg.id = 'assistMsg';
  hud.appendChild(assistMsg);

  deckEl = document.createElement('div');
  deckEl.className = 'tc-deck';
  hud.appendChild(deckEl);

  const bottom = document.createElement('div');
  bottom.className = 'tc-bottom';
  toolsEl = document.createElement('div');
  toolsEl.className = 'tc-tools';
  hintEl = document.createElement('div');
  hintEl.className = 'tc-hint';
  hintEl.textContent = opts.hint || 'Tap a tile to open it.';
  bottom.appendChild(toolsEl);
  bottom.appendChild(hintEl);
  hud.appendChild(bottom);

  panelEl = document.createElement('div');
  panelEl.className = 'tc-panel hidden';
  panelEl.innerHTML = '<div class="pbar"><b></b><button type="button">&#10005; CLOSE</button></div><div class="pbody"></div>';
  panelEl.querySelector('.pbar button').addEventListener('click', () => closePanel());
  document.body.appendChild(panelEl);
}

export function setTools(list, onPick) {
  if (deckEl) {
    deckEl.innerHTML = '';
    DECKS.forEach((d) => {
      const items = list.filter((t) => t.deck === d.id);
      if (!items.length) return;
      const group = document.createElement('div');
      group.className = 'tc-deckgroup';
      const head = document.createElement('div');
      head.className = 'tc-deckhead deck-' + d.id;
      head.textContent = d.label;
      group.appendChild(head);
      const tiles = document.createElement('div');
      tiles.className = 'tc-tiles';
      items.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tc-tile deck-' + d.id;
        b.textContent = t.label;
        b.dataset.tool = t.id;
        b.addEventListener('click', () => onPick(t.id));
        tiles.appendChild(b);
      });
      group.appendChild(tiles);
      deckEl.appendChild(group);
    });
  }
}

export function setHint(text) { if (hintEl) hintEl.textContent = text; }

export function setBoardStrip(text) {
  if (!boardEl) return;
  if (text) { boardEl.textContent = text; boardEl.style.display = 'block'; }
  else { boardEl.style.display = 'none'; boardEl.textContent = ''; }
}

export function openPanel(title, html, onClose) {
  if (!panelEl) return;
  // leaving the panel that was open: let it clean up (sensors, timers)
  if (onCloseCb) { try { onCloseCb(); } catch (e) {} onCloseCb = null; }
  panelEl.querySelector('.pbar b').textContent = title;
  const body = panelEl.querySelector('.pbody');
  body.innerHTML = html;
  panelEl.classList.remove('hidden');
  onCloseCb = onClose || null;
  return body;
}

export function closePanel() {
  if (!panelEl) return;
  panelEl.classList.add('hidden');
  panelEl.querySelector('.pbody').innerHTML = '';
  if (onCloseCb) { try { onCloseCb(); } catch (e) {} onCloseCb = null; }
}

export function panelBody() {
  return panelEl ? panelEl.querySelector('.pbody') : null;
}

export function panelOpen() {
  return panelEl && !panelEl.classList.contains('hidden');
}

export function clearHUD() {
  document.querySelectorAll('.tc-panel').forEach((n) => n.remove());
  panelEl = null; toolsEl = null; deckEl = null; hintEl = null; boardEl = null; onCloseCb = null;
}
