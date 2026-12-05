// The engine of Målarboken, built on Skolappar's "grund" starter: progress on the device, sound made in
// the browser, recorded lines, rounds with feedback and rising difficulty, a reward. Added for a
// colouring book: a picture you can fill with a tap or paint with a finger, a palette, an eraser, undo,
// a gallery of finished pictures, and the round "Kotten vill ha …" (Kotten's wishes).
import { APP, COLOURS, ERASER, PICTURES, WISHES, PRAISE, SAVED } from './tasks.js';

const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const screens = ['start', 'paint', 'gallery', 'view', 'done'];
let screen = 'start';
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const later = (ms) => new Promise((ok) => setTimeout(ok, ms));

// ---- progress, on this device only (no account, nothing leaves the device) ----
const store = {
  read() {
    try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; }
  },
  write(patch) {
    try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); return true; } catch { return false; /* private mode or full: play without saving */ }
  },
};

// ---- what the maker learns: anonymous counts through skolappar's snippet (kotten.js), if it is loaded ----
const report = (name, value) => window.skolappar?.event(name, value);

// ---- the revision: from skolappar:version and skolappar:updated in <head>, shown on the start screen ----
(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  const at = $('version');
  if (at && meta('version')) at.textContent = `Version ${meta('version')}${meta('updated') ? ` · uppdaterad ${meta('updated')}` : ''}`;
})();

// ---- today, for the adult: what was painted and practised on this device today ----
const todayKey = () => new Date().toISOString().slice(0, 10);
function today() {
  const t = store.read().today;
  return t && t.date === todayKey() ? t : { date: todayKey(), painted: 0, wishes: 0, colours: [] };
}
function noteToday(patch) {
  const t = today();
  if (patch.painted) t.painted += patch.painted;
  if (patch.wishes) t.wishes += patch.wishes;
  if (patch.colour && !t.colours.includes(patch.colour)) t.colours.push(patch.colour);
  store.write({ today: t });
}
function paintToday() {
  const t = today();
  const names = t.colours.map((id) => COLOURS.find((c) => c.id === id)?.name).filter(Boolean);
  const parts = [];
  if (t.painted) parts.push(`${t.painted} ${t.painted === 1 ? 'bild målad' : 'bilder målade'}`);
  if (t.wishes) parts.push(`${t.wishes} ${t.wishes === 1 ? 'omgång' : 'omgångar'} ”Kotten vill ha …” (färgernas namn)`);
  $('today').innerHTML = '';
  const b = document.createElement('b'); b.textContent = 'I dag: ';
  $('today').append(b, parts.length
    ? `${parts.join(' och ')}.${names.length ? ` Färger barnet använt: ${names.join(', ')}.` : ''} Övat: skapande i bild, färg och form, finmotorik.`
    : 'inget målat än på den här enheten.');
}

// ---- sound: made in the browser, so there are no files to load or license ----
let soundOn = store.read().sound !== false;
let audio;
function tone(notes, volume = 0.15) {
  if (!soundOn) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = audio.currentTime;
    for (const [hz, seconds] of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + seconds);
      at += seconds * 0.8;
    }
  } catch { /* no sound on this device: the app works without it */ }
}
const sounds = {
  right: () => tone([[660, 0.12], [880, 0.2]]),
  wrong: () => tone([[220, 0.25]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
  pop: (i) => tone([[440 + i * 45, 0.09], [520 + i * 50, 0.1]], 0.1),
  pick: (i) => tone([[600 + i * 40, 0.07]], 0.08),
};
function paintSound() {
  $('sound').textContent = soundOn ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  $('sound').setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
}

// ---- speech: recorded lines (ljud/<id>.mp3), the same voice on every device and offline too. No browser
// speech, not even as a fallback: a line that cannot play is simply not heard – its text is on the screen. ----
let LINES = {};
const linesReady = fetch('ljud/lines.json').then((r) => r.json()).then((list) => { LINES = Object.fromEntries(list.map((l) => [l.id, l.text])); }).catch(() => {});
let playing = null;
let lastLine = 'hej';
function speak(id, then) {
  lastLine = id;
  const bubble = screen === 'gallery' ? $('gallery-text') : $('bubble');
  bubble.textContent = LINES[id] || '';
  if (playing) { playing.onended = playing.onerror = null; playing.pause(); playing = null; }
  if (!soundOn) { if (then) setTimeout(then, 900); return; }
  const a = new Audio(`ljud/${id}.mp3`);
  playing = a;
  let over = false;
  const finish = () => { if (over) return; over = true; if (playing === a) playing = null; then?.(); };
  a.onended = finish;
  a.onerror = finish;
  a.play().catch(finish);
}

// ---- Kotten's face ----
let moodTimer;
function mood(name, ms) {
  clearTimeout(moodTimer);
  $('kotten').src = `kotten/${name}.svg`;
  if (ms) moodTimer = setTimeout(() => { $('kotten').src = `kotten/${mode === 'wish' ? 'granskar' : 'vantar'}.svg`; }, ms);
}

// ---- little sparkles where a colour lands (not with reduced motion) ----
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function sparkle(x, y, hex) {
  if (calm.matches) return;
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
    s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * 46}px;--dy:${Math.sin(a) * 46}px;background:${hex}`;
    document.body.append(s);
    setTimeout(() => s.remove(), 700);
  }
}

function show(name) {
  screen = name;
  screens.forEach((s) => { $(s).hidden = s !== name; });
  $('home').hidden = name === 'start';
  $('pips').hidden = !(name === 'paint' && mode === 'wish');
  if (name === 'start') { paintStart(); paintToday(); }
}

// ======================================================================================
// The picture: an inline SVG whose regions (class "r") can be filled. Each region gets a paint layer
// right after it (clipped to its shape, so a finger paints inside the lines) and a copy of its outline
// on top, so paint never covers a line. A region with class "s" is a thick line (a stem, a tail) that
// is coloured by its stroke.
// ======================================================================================
const pictures = new Map();
async function loadPicture(id) {
  if (!pictures.has(id)) pictures.set(id, await fetch(`bilder/${id}.svg`).then((r) => r.text()));
  return pictures.get(id);
}

let svg = null;
let regions = [];
function prepare(el) {
  let defs = el.querySelector('defs');
  if (!defs) { defs = document.createElementNS(SVGNS, 'defs'); el.prepend(defs); }
  el.querySelectorAll('.r').forEach((r, i) => {
    r.id = `r${i}`;
    if (r.classList.contains('s')) return;
    const clip = document.createElementNS(SVGNS, 'clipPath');
    clip.id = `c${i}`;
    const shape = r.cloneNode(false);
    for (const a of ['id', 'class', 'data-r', 'data-c', 'stroke', 'stroke-width', 'style']) shape.removeAttribute(a);
    clip.append(shape);
    defs.append(clip);
    const layer = document.createElementNS(SVGNS, 'g');
    layer.setAttribute('class', 'paint');
    layer.setAttribute('clip-path', `url(#c${i})`);
    layer.dataset.for = r.id;
    r.after(layer);
    if (r.getAttribute('stroke')) {
      const line = r.cloneNode(false);
      for (const a of ['id', 'data-r', 'data-c', 'style']) line.removeAttribute(a);
      line.setAttribute('class', 'line');
      line.setAttribute('fill', 'none');
      layer.after(line);
    }
  });
  el.dataset.ready = '1';
}
function mount(text) {
  $('sheet').innerHTML = text;
  svg = $('sheet').querySelector('svg');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('role', 'img');
  if (!svg.dataset.ready) prepare(svg);
  regions = [...svg.querySelectorAll('.r')];
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
}
const layerOf = (r) => svg.querySelector(`g.paint[data-for="${r.id}"]`);
const lineOf = (r) => layerOf(r)?.nextElementSibling?.classList.contains('line') ? layerOf(r).nextElementSibling : null;
const isStroke = (r) => r.classList.contains('s');
const fillOf = (r) => (isStroke(r) ? r.style.stroke || r.getAttribute('stroke') : r.style.fill || r.getAttribute('fill'));
function setFill(r, hex) { if (isStroke(r)) r.style.stroke = hex; else r.style.fill = hex; }

// ---- the palette ----
let mode = 'free'; // 'free' painting, or 'wish' (Kotten vill ha …)
let chosen = store.read().colour || 'rod';
const colourOf = (id) => (id === ERASER.id ? ERASER : COLOURS.find((c) => c.id === id));
const ERASER_ICON = '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#2b2a33" stroke-width="4" stroke-linejoin="round"><path d="M10 40 L34 16 L54 36 L30 60 Z" fill="#f48fb1"/><path d="M10 40 L22 28 L42 48 L30 60 Z" fill="#9fd3ec"/></g></svg>';
function buildPalette(ids, withTools) {
  const pal = $('palette');
  pal.replaceChildren();
  pal.className = `palette ${withTools ? 'full' : `few n${ids.length}`}`;
  ids.forEach((id, i) => {
    const c = colourOf(id);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = id === ERASER.id ? 'blob eraser' : 'blob';
    b.dataset.colour = id;
    b.style.setProperty('--c', c.hex);
    b.setAttribute('aria-label', id === ERASER.id ? 'Suddgummi' : `Färgen ${c.name}`);
    b.innerHTML = `${id === ERASER.id ? ERASER_ICON : ''}<span class="mark" aria-hidden="true"></span>`;
    b.addEventListener('click', () => choose(id, i));
    pal.append(b);
  });
  if (withTools) {
    const u = document.createElement('button');
    u.type = 'button';
    u.className = 'blob tool';
    u.id = 'undo';
    u.setAttribute('aria-label', 'Ångra');
    u.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 18 L10 30 L22 42" fill="none" stroke="#2b2a33" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 30 H38 a14 14 0 0 1 0 28 H28" fill="none" stroke="#2b2a33" stroke-width="7" stroke-linecap="round"/></svg>';
    u.addEventListener('click', undo);
    pal.append(u);
  }
  paintChosen();
}
function paintChosen() {
  for (const b of $('palette').querySelectorAll('.blob[data-colour]')) {
    const on = b.dataset.colour === chosen;
    b.classList.toggle('chosen', on);
    b.setAttribute('aria-pressed', String(on));
  }
  $('undo')?.toggleAttribute('disabled', !undos.length);
}
function choose(id, i) {
  const b = $('palette').querySelector(`[data-colour="${id}"]`);
  if (!b || b.disabled || busy) return;
  chosen = id;
  if (mode === 'free') store.write({ colour: id });
  paintChosen();
  sounds.pick(i);
  speak(id);
}

// ---- painting with a finger: a tap fills, a drag paints inside the region where it started ----
let gesture = null;
let undos = [];
let painted = 0;
let busy = false;
function regionAt(x, y) {
  for (const el of document.elementsFromPoint(x, y)) if (el.classList?.contains('r') && svg.contains(el)) return el;
  return null;
}
function toSvg(x, y, layer) {
  const m = layer.getScreenCTM();
  return m ? new DOMPoint(x, y).matrixTransform(m.inverse()) : { x, y };
}
function down(e) {
  e.preventDefault();
  if (busy || gesture) return;
  const r = regionAt(e.clientX, e.clientY);
  if (!r) return;
  gesture = { id: e.pointerId, r, x0: e.clientX, y0: e.clientY, path: null, d: '' };
  try { svg.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
}
function move(e) {
  if (!gesture || e.pointerId !== gesture.id) return;
  if (mode !== 'free' || isStroke(gesture.r)) return;
  const far = Math.hypot(e.clientX - gesture.x0, e.clientY - gesture.y0) > 10;
  if (!gesture.path && !far) return;
  const layer = layerOf(gesture.r);
  if (!gesture.path) {
    const c = colourOf(chosen);
    const vb = svg.viewBox.baseVal;
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', c.hex);
    p.setAttribute('stroke-width', String(Math.round((vb?.width || 400) * 0.05)));
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    const s = toSvg(gesture.x0, gesture.y0, layer);
    gesture.d = `M${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
    layer.append(p);
    gesture.path = p;
  }
  const points = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e];
  for (const ev of points) {
    const s = toSvg(ev.clientX, ev.clientY, layer);
    gesture.d += ` L${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
  }
  gesture.path.setAttribute('d', gesture.d);
}
function up(e) {
  if (!gesture || e.pointerId !== gesture.id) return;
  const g = gesture;
  gesture = null;
  if (g.path) {
    undos.push({ type: 'stroke', node: g.path });
    afterPaint(chosen);
    return;
  }
  if (e.type === 'pointercancel') return;
  if (mode === 'free') fill(g.r, colourOf(chosen).hex, e.clientX, e.clientY);
  else wishTap(g.r, e.clientX, e.clientY);
}
function fill(r, hex, x, y) {
  const layer = layerOf(r);
  const removed = layer ? [...layer.childNodes] : [];
  undos.push({ type: 'fill', r, prev: fillOf(r), removed, layer });
  layer?.replaceChildren();
  setFill(r, hex);
  sounds.pop(COLOURS.findIndex((c) => c.hex === hex) + 1);
  if (x != null) sparkle(x, y, hex);
  afterPaint(chosen);
}
function afterPaint(id) {
  painted += 1;
  if (id !== ERASER.id) noteToday({ colour: id });
  if (painted % 5 === 0) mood('gillar', 1400);
  paintChosen();
}
function undo() {
  const last = undos.pop();
  if (!last) return;
  if (last.type === 'stroke') last.node.remove();
  else { setFill(last.r, last.prev); last.layer?.append(...last.removed); }
  painted = Math.max(0, painted - 1);
  sounds.pick(0);
  paintChosen();
}

// ======================================================================================
// Free painting: open a picture (or a saved painting), paint, "klar" saves it
// ======================================================================================
let editing = null; // the id of the saved painting being painted on, if any
let current = null; // the picture id
let intros = 0;
async function openPicture(id, saved) {
  mode = 'free';
  chosen = store.read().colour || 'rod';
  current = id;
  editing = saved?.id || null;
  undos = [];
  painted = saved ? 1 : 0;
  mount(saved ? saved.svg : await loadPicture(id));
  svg.setAttribute('aria-label', `Målarbild: ${PICTURES.find((p) => p.id === id)?.name || ''}`);
  buildPalette([...COLOURS.map((c) => c.id), ERASER.id], true);
  $('finish').hidden = false;
  $('tools').classList.remove('wishing');
  mood('vantar');
  show('paint');
  report('round_start');
  if (intros < 2) { intros += 1; speak('mala'); } else { lastLine = 'mala'; $('bubble').textContent = LINES.mala || ''; }
}
function gallery() { return store.read().gallery || []; }
function savePainting() {
  if (!svg || !painted) return null;
  svg.querySelectorAll('.blink').forEach((el) => el.classList.remove('blink'));
  const text = new XMLSerializer().serializeToString(svg);
  let list = gallery();
  const item = { id: editing || `p${Date.now()}`, pic: current, svg: text, at: Date.now() };
  list = [item, ...list.filter((p) => p.id !== item.id)];
  // full storage: let the oldest paintings go until it fits
  while (list.length > APP.gallerySize) list.pop();
  while (!store.write({ gallery: list }) && list.length > 1) list.pop();
  editing = item.id;
  return item;
}
const asImage = (text) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
function finishPainting() {
  if (busy) return;
  if (!painted) {
    mood('forsok', 1800);
    $('palette').classList.remove('nudge'); void $('palette').offsetWidth; $('palette').classList.add('nudge');
    speak('tomt');
    return;
  }
  const item = savePainting();
  if (item) noteToday({ painted: 1 });
  report('round_done', 100);
  painted = 0;
  celebrate('saved', item);
}

// ======================================================================================
// Kotten vill ha …: five wishes, each a picture with one part missing (it blinks)
// ======================================================================================
let level = Math.min(store.read().level || 1, APP.maxLevel);
let round = null;
let targets = [];
function pickWishes() {
  for (let tries = 0; tries < 50; tries++) {
    const list = shuffle(WISHES).slice(0, APP.roundLength);
    if (list.every((w, i) => i === 0 || (w.picture !== list[i - 1].picture && w.colour !== list[i - 1].colour))) return list;
  }
  return shuffle(WISHES).slice(0, APP.roundLength);
}
function startWishes() {
  mode = 'wish';
  round = { done: 0, firstTry: 0, streak: 0, list: pickWishes(), tries: 0 };
  report('round_start');
  report('level', level);
  nextWish(true);
}
function paintPips() {
  const pips = $('pips');
  pips.replaceChildren();
  for (let i = 0; i < APP.roundLength; i++) {
    const p = document.createElement('span');
    p.className = i < round.done ? 'pip full' : i === round.done ? 'pip now' : 'pip';
    p.textContent = i < round.done ? '★' : '';
    pips.append(p);
  }
  pips.setAttribute('aria-valuenow', String(round.done));
}
async function nextWish(first) {
  const w = round.list[round.done];
  round.tries = 0;
  chosen = null;
  undos = [];
  mount(await loadPicture(w.picture));
  svg.setAttribute('aria-label', `Målarbild: ${PICTURES.find((p) => p.id === w.picture)?.name || ''}`);
  const want = w.regions === 'all' || !Array.isArray(w.regions) ? null : new Set(w.regions);
  targets = regions.filter((r) => (want ? want.has(r.dataset.r) : !r.classList.contains('bg')));
  for (const r of regions) if (!targets.includes(r) && r.dataset.c) setFill(r, r.dataset.c);
  for (const r of targets) { r.classList.add('blink'); lineOf(r)?.classList.add('blink'); }
  const others = shuffle(COLOURS.filter((c) => c.id !== w.colour && !(c.id === 'ljusbla' && w.colour === 'bla') && !(c.id === 'bla' && w.colour === 'ljusbla')));
  buildPalette(shuffle([w.colour, ...others.slice(0, level).map((c) => c.id)]), false);
  $('finish').hidden = true;
  $('tools').classList.add('wishing');
  mood('granskar');
  show('paint');
  paintPips();
  busy = false;
  if (first) speak('utm-start', () => speak(w.id));
  else speak(w.id);
}
function flash(list) {
  for (const r of list) { const el = lineOf(r) || r; el.classList.remove('flash'); void el.getBoundingClientRect(); el.classList.add('flash'); }
}
function nearTarget(x, y) {
  const reach = Math.min(32, svg.getBoundingClientRect().width * 0.06);
  for (const d of [reach / 3, (reach * 2) / 3, reach]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const hit = regionAt(x + Math.cos(a) * d, y + Math.sin(a) * d);
      if (hit && targets.includes(hit)) return hit;
    }
  }
  return null;
}
function wishTap(r, x, y) {
  if (busy) return;
  const w = round.list[round.done];
  // small fingers on small parts: a tap just beside what blinks counts
  if (!targets.includes(r)) r = nearTarget(x, y) || r;
  if (!targets.includes(r)) { flash(targets); speak('hint-plats'); return; }
  if (!chosen) {
    $('palette').classList.remove('nudge'); void $('palette').offsetWidth; $('palette').classList.add('nudge');
    speak(w.id);
    return;
  }
  if (chosen === w.colour) { wishCome(x, y); return; }
  // a different colour: nothing is lost – Kotten says it again; after two tries Kotten shows
  round.tries += 1;
  round.streak = 0;
  report('hint');
  sounds.wrong();
  mood('forsok', 1600);
  const b = $('palette').querySelector(`[data-colour="${chosen}"]`);
  b?.classList.add('wrong');
  if (b) b.disabled = true;
  chosen = null;
  paintChosen();
  flash(targets);
  if (round.tries >= 2) { showAnswer(); return; }
  busy = true;
  speak('hint-farg', () => { busy = false; speak(w.id); });
}
async function colourTargets(hex) {
  const step = calm.matches ? 0 : Math.max(20, 300 / targets.length);
  for (const r of targets) {
    r.classList.remove('blink');
    lineOf(r)?.classList.remove('blink');
    setFill(r, hex);
    if (step) await later(step);
  }
}
async function wishCome(x, y) {
  busy = true;
  const w = round.list[round.done];
  const hex = colourOf(w.colour).hex;
  $('palette').querySelector(`[data-colour="${w.colour}"]`)?.classList.add('right');
  sounds.right();
  sparkle(x, y, hex);
  mood('gillar');
  noteToday({ colour: w.colour });
  await colourTargets(hex);
  const first = round.tries === 0;
  wishDone(first, pick(PRAISE));
}
async function showAnswer() {
  busy = true;
  const w = round.list[round.done];
  const b = $('palette').querySelector(`[data-colour="${w.colour}"]`);
  b?.classList.add('glow');
  chosen = w.colour;
  paintChosen();
  mood('granskar');
  if (level > 1) level -= 1;
  speak('visa', async () => {
    b?.classList.remove('glow');
    b?.classList.add('right');
    sounds.right();
    await colourTargets(colourOf(w.colour).hex);
    mood('gillar');
    await later(700);
    wishDone(false, null);
  });
}
function wishDone(first, praise) {
  round.done += 1;
  if (first) {
    round.firstTry += 1;
    round.streak += 1;
    if (round.streak >= 3 && level < APP.maxLevel) { level += 1; round.streak = 0; report('level', level); }
  }
  paintPips();
  const next = () => setTimeout(() => (round.done >= APP.roundLength ? finishWishes() : nextWish(false)), 350);
  if (praise) speak(praise, next);
  else next();
}
function stars(n) {
  const got = n >= APP.roundLength ? 3 : n >= APP.roundLength * 0.6 ? 2 : 1;
  return '★'.repeat(got) + '☆'.repeat(3 - got);
}
function finishWishes() {
  const best = Math.max(store.read().best || 0, round.firstTry);
  store.write({ level, best });
  noteToday({ wishes: 1 });
  report('round_done', Math.round((round.firstTry / APP.roundLength) * 100));
  celebrate('wish');
}

// ======================================================================================
// Kotten cheers
// ======================================================================================
function celebrate(kind, item) {
  const wish = kind === 'wish';
  $('saved').hidden = wish || !item;
  if (item) $('saved-img').src = asImage(item.svg);
  $('result').textContent = wish ? `${stars(round.firstTry)}  ${round.firstTry} av ${APP.roundLength} på första försöket` : '';
  $('again').hidden = !wish;
  $('more').hidden = wish;
  $('to-gallery').hidden = wish;
  const burst = $('burst');
  burst.replaceChildren();
  const bits = wish ? ['⭐', '🎉', '✨', '🌟', '🎈', '⭐', '✨', '🎉'] : COLOURS.slice(0, 8).map((c) => c.hex);
  bits.forEach((bit, i, all) => {
    const span = document.createElement('span');
    const angle = (i / all.length) * Math.PI * 2;
    if (bit.startsWith('#')) { span.className = 'drop'; span.style.background = bit; } else span.textContent = bit;
    span.style.setProperty('--dx', `${Math.cos(angle) * 6}em`);
    span.style.setProperty('--dy', `${Math.sin(angle) * 6}em`);
    burst.append(span);
  });
  show('done');
  sounds.done();
  setTimeout(() => speak(wish ? 'utm-klar' : pick(SAVED)), 500);
}

// ======================================================================================
// My pictures
// ======================================================================================
let viewing = null;
function openGallery() {
  const list = gallery();
  const grid = $('gallery-grid');
  grid.replaceChildren();
  for (const item of list) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'painting';
    b.setAttribute('aria-label', `Din målning: ${PICTURES.find((p) => p.id === item.pic)?.name || 'bild'}`);
    const img = document.createElement('img');
    img.alt = '';
    img.src = asImage(item.svg);
    b.append(img);
    b.addEventListener('click', () => openView(item));
    grid.append(b);
  }
  grid.classList.toggle('empty', !list.length);
  if (!list.length) {
    const hint = document.createElement('div');
    hint.className = 'empty-hint';
    hint.innerHTML = '<span aria-hidden="true">🖌️ ➜ ✓ ➜ 🖼️</span>';
    grid.append(hint);
  }
  show('gallery');
  speak(list.length ? 'galleri' : 'galleri-tom');
}
function openView(item) {
  viewing = item;
  $('view-img').src = asImage(item.svg);
  $('view-delete').classList.remove('confirm');
  $('view-delete').setAttribute('aria-label', 'Ta bort bilden');
  $('view-delete').textContent = '🗑️';
  show('view');
}
let deleteTimer;
function deleteViewing() {
  const b = $('view-delete');
  if (!b.classList.contains('confirm')) {
    b.classList.add('confirm');
    b.textContent = '🗑️ ?';
    b.setAttribute('aria-label', 'Tryck igen för att ta bort bilden');
    speak('ta-bort');
    clearTimeout(deleteTimer);
    deleteTimer = setTimeout(() => { b.classList.remove('confirm'); b.textContent = '🗑️'; b.setAttribute('aria-label', 'Ta bort bilden'); }, 6000);
    return;
  }
  clearTimeout(deleteTimer);
  store.write({ gallery: gallery().filter((p) => p.id !== viewing.id) });
  sounds.pick(0);
  openGallery();
}

// ======================================================================================
// The start screen
// ======================================================================================
function paintStart() {
  const n = gallery().length;
  $('gallery-count').textContent = n ? `(${n})` : '';
  const best = store.read().best;
  $('best').textContent = best ? `Kotten vill ha …: ${stars(best)}` : '';
}
function buildStart() {
  const grid = $('pictures');
  grid.replaceChildren();
  for (const p of PICTURES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'picture-tile';
    b.dataset.picture = p.id;
    b.setAttribute('aria-label', `Måla ${p.name.toLowerCase()}`);
    const img = document.createElement('img');
    img.src = `bilder/${p.id}.svg`;
    img.alt = '';
    b.append(img);
    b.addEventListener('click', () => openPicture(p.id));
    grid.append(b);
  }
}
function leave() {
  // leaving a painting keeps it: it goes to "Mina bilder" without the cheer
  if (screen === 'paint' && mode === 'free' && painted && undos.length) { savePainting(); noteToday({ painted: 1 }); }
  if (playing) { playing.onended = playing.onerror = null; playing.pause(); playing = null; }
  busy = false;
  mode = 'free';
  show('start');
}

// ---- wiring ----
document.title = 'Målarboken med Kotten';
buildStart();
paintSound();
show('start');
$('hello').addEventListener('click', () => { $('hello').classList.remove('hop'); void $('hello').offsetWidth; $('hello').classList.add('hop'); speak('hej'); });
$('wish').addEventListener('click', startWishes);
$('gallery-open').addEventListener('click', openGallery);
$('finish').addEventListener('click', finishPainting);
$('home').addEventListener('click', leave);
$('back').addEventListener('click', leave);
$('again').addEventListener('click', startWishes);
$('more').addEventListener('click', leave);
$('to-gallery').addEventListener('click', openGallery);
$('view-back').addEventListener('click', openGallery);
$('view-delete').addEventListener('click', deleteViewing);
$('view-paint').addEventListener('click', () => openPicture(viewing.pic, viewing));
$('coach').addEventListener('click', () => speak(lastLine));
$('speak').addEventListener('click', () => speak(lastLine));
$('adult').addEventListener('toggle', () => { paintToday(); if (!$('adult').open) $('start').scrollTop = 0; });
$('forget').addEventListener('click', () => {
  try { localStorage.removeItem(APP.storageKey); } catch { /* nothing saved */ }
  level = 1;
  show('start');
});
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  store.write({ sound: soundOn });
  if (!soundOn && playing) { playing.onended = playing.onerror = null; playing.pause(); playing = null; }
  if (!soundOn) report('sound_off');
  paintSound();
});
linesReady.then(() => { $('bubble').textContent = LINES.mala || ''; });
