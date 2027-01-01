// Plotland 0.1 – das Spiel im Browser.
import {PLOT, CELL, cellOf, plotOrigin, levelProgress} from '/lib/world.js';
import {ITEMS, GROUPS, item, incomeOf, valueOf} from '/lib/items.js';
import {TW, TH, ground, thing, diamond, forSale} from '/sprites.js';

const $ = id => document.getElementById(id);
const cv = $('map'), cx = cv.getContext('2d');
const KEY = 'plotland-key';
const S = {key: null, me: null, plot: null, plots: new Map(), byPos: new Map(), stats: {plots: 0, ring: 0}, ev: 0, firstEv: true, mode: 'look', sel: 'tree', group: 'Gebäude', pending: 0, incomePerHour: 0, busy: false};
const cam = {x: 0, y: 0, z: 1};
let W = 0, H = 0, DPR = 1, dirty = true, anim = null;
try { S.key = localStorage.getItem(KEY); } catch {}

// ---------- Kamera ----------
const iso = (tx, ty) => [(tx - ty) * TW / 2, (tx + ty) * TH / 2];
const toScreen = (tx, ty) => { const [ix, iy] = iso(tx, ty); return [(ix - cam.x) * cam.z + W / 2, (iy - cam.y) * cam.z + H / 2]; };
function toTile(sx, sy) { const ix = (sx - W / 2) / cam.z + cam.x, iy = (sy - H / 2) / cam.z + cam.y; const a = ix / (TW / 2), b = iy / (TH / 2); return [Math.round((a + b) / 2), Math.round((b - a) / 2)]; }
const plotCenter = (px, py) => { const o = plotOrigin(px, py); return iso(o.tx + (PLOT - 1) / 2, o.ty + (PLOT - 1) / 2); };
function flyTo(px, py, z = 1.25, ms = 1100, lift = 0) { const [tx, ty0] = plotCenter(px, py), from = {...cam}, t0 = performance.now(); cancelAnimationFrame(anim);
  const ty = ty0 - 30 + lift / z;
  const step = now => { const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3); cam.x = from.x + (tx - from.x) * e; cam.y = from.y + (ty - from.y) * e; cam.z = from.z + (z - from.z) * e; dirty = true; if (k < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step); }
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; dirty = true; }
addEventListener('resize', resize); resize();

// ---------- Zeichnen ----------
function landRing() { return S.stats.ring + 1; }
function groundAt(tx, ty) {
  const c = cellOf(tx, ty), R = landRing();
  const inLand = Math.abs(c.px) <= R && Math.abs(c.py) <= R;
  if (!inLand) { // Strand: ein Feld breiter Saum um die Insel
    const o0 = plotOrigin(-R, -R), o1 = plotOrigin(R, R); const minT = o0.tx - 1, maxT = o1.tx + PLOT;
    if (tx >= minT && tx <= maxT && ty >= minT && ty <= maxT) return {g: 'beach'};
    return null;
  }
  if (c.road) return {g: 'road'};
  const p = S.byPos.get(c.px + ',' + c.py);
  if (!p) return {g: 'free', free: true, px: c.px, py: c.py, lx: c.lx, ly: c.ly};
  const v = p.tiles[c.lx + ',' + c.ly] || {};
  return {g: v.g || 'grass', t: v.t, plot: p, lx: c.lx, ly: c.ly};
}
function draw(now) {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, W, H);
  const s = cam.z, pad = 3;
  const corners = [toTile(0, -80), toTile(W, -80), toTile(0, H + 160), toTile(W, H + 160)];
  const x0 = Math.min(...corners.map(c => c[0])) - pad, x1 = Math.max(...corners.map(c => c[0])) + pad, y0 = Math.min(...corners.map(c => c[1])) - pad, y1 = Math.max(...corners.map(c => c[1])) + pad;
  const things = [];
  for (let d = x0 + y0; d <= x1 + y1; d++) for (let tx = Math.max(x0, d - y1); tx <= Math.min(x1, d - y0); tx++) {
    const ty = d - tx, [sx, sy] = toScreen(tx, ty);
    if (sx < -TW * s || sx > W + TW * s || sy < -TH * s * 3 || sy > H + 160 * s) continue;
    const g = groundAt(tx, ty); if (!g) continue;
    ground(cx, sx, sy, s, g.g, (tx + ty) & 1);
    if (g.plot && g.plot.id === S.plot?.id && S.mode === 'build') diamond(cx, sx, sy, s * 0.96, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.55)');
    if (g.t) things.push([sx, sy, g.t]);
    if (g.free && g.lx === 2 && g.ly === 2 && s > 0.35) things.push([sx, sy, '@free']);
  }
  for (const [sx, sy, id] of things) id === '@free' ? forSale(cx, sx, sy, s) : thing(cx, sx, sy, s, id, now);
  // eigenes Grundstück umranden
  if (S.plot) outline(S.plot.px, S.plot.py, S.mode === 'build' ? '#ffd23f' : 'rgba(255,210,63,.75)', S.mode === 'build' ? 3 : 2);
  // Namensschilder
  if (s > 0.42) for (const p of S.plots.values()) { const [ix, iy] = plotCenter(p.px, p.py); const sx = (ix - cam.x) * s + W / 2, sy = (iy - cam.y) * s + H / 2 - (PLOT / 2) * TH * s - 14; if (sx < -100 || sx > W + 100 || sy < -30 || sy > H + 30) continue; label(sx, sy, p); }
}
function outline(px, py, col, lw) { const o = plotOrigin(px, py); const pts = [[o.tx - 0.5, o.ty - 0.5], [o.tx + PLOT - 0.5, o.ty - 0.5], [o.tx + PLOT - 0.5, o.ty + PLOT - 0.5], [o.tx - 0.5, o.ty + PLOT - 0.5]].map(([a, b]) => toScreen(a, b));
  cx.beginPath(); pts.forEach(([x, y], k) => k ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(S.mode === 'build' ? [] : [6, 5]); cx.stroke(); cx.setLineDash([]); }
function label(x, y, p) { const own = p.id === S.plot?.id; const text = `${p.name}${p.hearts ? '  ❤️ ' + p.hearts : ''}`; cx.font = '800 12px Nunito, system-ui, sans-serif'; const w = cx.measureText(text).width + 16;
  cx.fillStyle = own ? 'rgba(255,210,63,.95)' : 'rgba(255,253,247,.88)'; roundRect(x - w / 2, y - 11, w, 22, 11); cx.fill(); cx.fillStyle = '#1d2a33'; cx.textAlign = 'center'; cx.fillText(text, x, y + 4); cx.textAlign = 'start'; }
function roundRect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
const ANIMATED = new Set(['palm', 'fountain', 'swing', 'lighthouse']);
let lastFrame = 0;
function loop(now) { const animate = [...S.plots.values()].some(p => Object.values(p.tiles).some(v => ANIMATED.has(v.t)));
  if (dirty || (animate && now - lastFrame > 50)) { draw(now); dirty = false; lastFrame = now; } requestAnimationFrame(loop); }
requestAnimationFrame(loop);
if (location.hostname === 'localhost') window.plotland = {S, cam, toScreen, plotOrigin};

// ---------- Bedienung: ziehen, zoomen, tippen ----------
const ptrs = new Map(); let drag = null, pinch = null;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY}); cancelAnimationFrame(anim);
  if (ptrs.size === 1) drag = {x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, t: performance.now(), moved: 0};
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z}; drag = null; } });
cv.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d); }
  else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy)); if (drag.moved > 6) { cv.classList.add('dragging'); cam.x = drag.cx - dx / cam.z; cam.y = drag.cy - dy / cam.z; dirty = true; } } });
const up = e => { const d = drag; ptrs.delete(e.pointerId); cv.classList.remove('dragging'); if (ptrs.size < 2) pinch = null;
  if (d && d.moved <= 6 && performance.now() - d.t < 500) tap(e.clientX, e.clientY); drag = null; if (d && d.moved > 6) loadSoon(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * Math.exp(-e.deltaY * 0.0015)); }, {passive: false});
function zoomAt(sx, sy, z) { z = Math.max(0.25, Math.min(2.6, z)); const bx = (sx - W / 2) / cam.z + cam.x, by = (sy - H / 2) / cam.z + cam.y; cam.z = z; cam.x = bx - (sx - W / 2) / z; cam.y = by - (sy - H / 2) / z; dirty = true; loadSoon(); }

function tap(sx, sy) {
  const [tx, ty] = toTile(sx, sy); const g = groundAt(tx, ty); closeCard();
  if (!g) return;
  if (g.plot && g.plot.id === S.plot?.id && S.mode === 'build') return build(g.lx + ',' + g.ly);
  if (g.plot) return showPlot(g.plot);
  if (g.free) return showFree();
}

// ---------- Server ----------
async function api(action, data = {}) {
  const r = await fetch('/api/game', {method: 'POST', headers: {'Content-Type': 'application/json', ...(S.key ? {'x-plotland-key': S.key} : {})}, body: JSON.stringify({action, ...data})});
  const j = await r.json().catch(() => ({error: 'Keine Verbindung.'}));
  if (r.status === 401 && action !== 'join') { S.key = null; try { localStorage.removeItem(KEY); } catch {} }
  if (!r.ok) throw Error(j.error || 'Fehler'); return j;
}
function viewPlots() { const c = [toTile(0, 0), toTile(W, 0), toTile(0, H), toTile(W, H)].map(([tx, ty]) => cellOf(tx, ty));
  return {px0: Math.min(...c.map(x => x.px)) - 1, px1: Math.max(...c.map(x => x.px)) + 1, py0: Math.min(...c.map(x => x.py)) - 1, py1: Math.max(...c.map(x => x.py)) + 1}; }
let loading = false, loadTimer = null;
function loadSoon() { clearTimeout(loadTimer); loadTimer = setTimeout(loadWorld, 250); }
async function loadWorld() {
  if (loading) return; loading = true;
  try { const b = viewPlots(); const q = new URLSearchParams({px0: b.px0, py0: b.py0, px1: b.px1, py1: b.py1, ev: S.ev});
    const r = await fetch('/api/world?' + q); const j = await r.json(); if (!r.ok) throw Error(j.error);
    for (const p of j.plots) addPlot(p);
    const grew = j.stats.ring !== S.stats.ring || j.stats.plots !== S.stats.plots; S.stats = j.stats; if (grew) dirty = true;
    $('count').querySelector('b').textContent = S.stats.plots.toLocaleString('de-DE'); $('wCount').textContent = S.stats.plots.toLocaleString('de-DE');
    const evs = j.events.slice().reverse(); if (evs.length) { const show = S.firstEv ? evs.slice(-2) : evs; show.forEach((e, k) => setTimeout(() => ticker(e.text), k * 900)); S.ev = Math.max(S.ev, ...evs.map(e => e.id)); }
    S.firstEv = false; dirty = true;
  } catch {} finally { loading = false; }
}
function addPlot(p) { const old = S.plots.get(p.id); if (old && old.updated_at === p.updated_at) return; S.plots.set(p.id, p); S.byPos.set(p.px + ',' + p.py, p); if (S.plot && p.id === S.plot.id) S.plot = p; dirty = true; }
setInterval(() => { if (!document.hidden) loadWorld(); }, 4000);
setInterval(() => { if (!document.hidden && S.key) refreshMe(); }, 60000);

// ---------- Anzeige ----------
function hud() { if (!S.me) return; $('coins').querySelector('b').textContent = S.me.coins.toLocaleString('de-DE'); const lp = levelProgress(S.me.xp);
  $('level').querySelector('b').textContent = lp.level; $('level').querySelector('u').style.width = Math.round(lp.into / lp.need * 100) + '%';
  const c = $('btnCollect'); c.disabled = !S.pending; c.querySelector('.badge')?.remove(); if (S.pending) c.insertAdjacentHTML('beforeend', `<i class="badge">${S.pending}</i>`); }
let toastT = null;
function toast(text, err) { const t = $('toast'); t.textContent = text; t.className = 'show' + (err ? ' err' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2300); }
function ticker(text) { const d = document.createElement('div'); d.textContent = text; $('ticker').prepend(d); setTimeout(() => d.remove(), 6200); while ($('ticker').children.length > 3) $('ticker').lastChild.remove(); }
function confetti() { const cols = ['#ffd23f', '#e0475b', '#3f9d3b', '#2b8fc9', '#ff8f3f', '#b36bff']; for (let k = 0; k < 90; k++) { const e = document.createElement('i'); e.className = 'confetti'; e.style.left = Math.random() * 100 + 'vw'; e.style.background = cols[k % cols.length]; e.style.animationDuration = 1.8 + Math.random() * 1.8 + 's'; e.style.animationDelay = Math.random() * 0.5 + 's'; document.body.append(e); setTimeout(() => e.remove(), 4500); } }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function closeCard() { $('card').hidden = true; }
function card(html) { const c = $('card'); c.innerHTML = `<button class="x" aria-label="Schließen">×</button>` + html; c.hidden = false; c.querySelector('.x').onclick = closeCard; $('palette').hidden = true; setMode('look'); return c; }
function showPlot(p) {
  const own = p.id === S.plot?.id, things = Object.values(p.tiles).filter(v => v.t).length;
  const c = card(`<h3>${esc(p.name)}</h3><p>${own ? 'Dein Grundstück' : 'von ' + esc(p.owner_name)} · ❤️ ${p.hearts} · ${things} ${things === 1 ? 'Teil' : 'Teile'} gebaut · Wert ${valueOf(p.tiles).toLocaleString('de-DE')} Taler${own ? ` · bringt ${incomeOf(p.tiles)} Taler je Stunde` : ''}</p>
   ${own ? `<input id="cName" maxlength="28" value="${esc(p.name)}" aria-label="Name des Grundstücks"><div class="row"><button id="cRename">Namen speichern</button><button id="cBuild" class="on">🏗️ Bauen</button></div>` : `<div class="row"><button id="cHeart" class="heart">❤️ Herz schenken</button><button id="cShare">🔗 Teilen</button></div>`}`);
  if (own) { c.querySelector('#cRename').onclick = () => act(async () => { const j = await api('rename', {plotName: c.querySelector('#cName').value}); addPlot(j.plot); toast(j.text); closeCard(); }); c.querySelector('#cBuild').onclick = () => { closeCard(); openBuild(); }; }
  else { c.querySelector('#cHeart').onclick = () => { if (!S.key) return askJoin('Sichere dir zuerst ein Grundstück, dann kannst du Herzen verschenken.'); act(async () => { const j = await api('heart', {plotId: p.id}); S.me = j.me; addPlot(j.plot); hud(); toast(j.text); closeCard(); }); };
    c.querySelector('#cShare').onclick = () => share(p); }
}
function showFree() { const c = card(`<h3>Freies Grundstück</h3><p>Neue Grundstücke werden der Reihe nach vergeben – so wächst die Insel von innen nach außen.</p>${S.key ? '' : '<div class="row"><button id="cJoin" class="on">Grundstück sichern</button></div>'}`); c.querySelector('#cJoin')?.addEventListener('click', () => { closeCard(); askJoin(); }); }
async function share(p) { const url = `${location.origin}/p/${p.id}`; const text = `Schau dir ${p.name} auf Plotland an – und sichere dir dein eigenes Grundstück!`;
  try { if (navigator.share) { await navigator.share({title: 'Plotland', text, url}); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Link kopiert!'); } catch { prompt('Link zum Teilen:', url); } }
async function act(fn) { if (S.busy) return; S.busy = true; try { await fn(); } catch (e) { toast(e.message, true); } finally { S.busy = false; } }

// ---------- Bauen ----------
function setMode(m) { S.mode = m; $('btnBuild').classList.toggle('on', m === 'build'); dirty = true; }
function openBuild() { if (!S.key) return askJoin(); closeCard(); setMode('build'); $('palette').hidden = false; renderPalette(); if (S.plot) flyTo(S.plot.px, S.plot.py, Math.max(cam.z, 1.3), 700, Math.min(170, H * 0.2)); }
function renderPalette() {
  const L = levelProgress(S.me?.xp || 0).level;
  $('tabs').innerHTML = [...GROUPS, 'Abreißen'].map(g => `<button data-g="${g}" class="${S.group === g ? 'on' : ''}">${g === 'Abreißen' ? '🧹 Abreißen' : g}</button>`).join('');
  $('tabs').querySelectorAll('button').forEach(b => b.onclick = () => { S.group = b.dataset.g; if (S.group === 'Abreißen') S.sel = 'remove'; else if (!item(S.sel) || item(S.sel).group !== S.group) S.sel = ITEMS.find(i => i.group === S.group && i.level <= L)?.id || S.sel; renderPalette(); });
  if (S.group === 'Abreißen') { $('items').innerHTML = '<p class="hint" style="padding:6px">Tippe auf ein Feld, um den Gegenstand zu entfernen. Du bekommst die Hälfte der Taler zurück.</p>'; $('hint').textContent = ''; return; }
  $('items').innerHTML = ITEMS.filter(i => i.group === S.group).map(i => `<button data-id="${i.id}" class="${S.sel === i.id ? 'sel' : ''} ${i.level > L ? 'locked' : ''}"><canvas width="128" height="116"></canvas><b>${i.name}</b><small>${i.level > L ? '🔒 Level ' + i.level : i.cost ? '🪙 ' + i.cost : 'kostenlos'}${i.income ? ' · +' + i.income + '/h' : ''}</small></button>`).join('');
  $('items').querySelectorAll('button').forEach(b => { const it = item(b.dataset.id), c = b.querySelector('canvas').getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    if (it.kind === 'ground') ground(c, 32, 36, 0.85, it.id); else { ground(c, 32, 46, 0.7, 'grass'); const big = ['tower', 'lighthouse'].includes(it.id) ? 0.42 : ['villa', 'shop', 'cafe', 'house', 'fountain', 'statue'].includes(it.id) ? 0.62 : 0.8; thing(c, 32, 46, big, it.id, 0); }
    b.onclick = () => { if (it.level > L) return toast(`${it.name} gibt es ab Level ${it.level}.`, true); S.sel = it.id; renderPalette(); }; });
  $('hint').textContent = 'Tippe auf ein Feld deines Grundstücks (gelb umrandet).';
}
function build(key) { act(async () => { const j = await api('place', {key, id: S.sel}); S.me = j.me; addPlot(j.plot); hud(); if (j.levelUp) { confetti(); toast(`⭐ Level ${j.levelUp}! Neue Bauteile freigeschaltet.`); renderPalette(); } else if (S.sel === 'remove') toast(j.text); }); }

// ---------- Ankommen ----------
function askJoin(msg) { $('welcome').hidden = false; if (msg) { $('wVisit').hidden = false; $('wVisit').textContent = msg; } setTimeout(() => $('wName').focus(), 50); }
$('wGo').onclick = () => act(async () => { $('wErr').hidden = true; let j; try { j = await api('join', {name: $('wName').value, plotName: $('wPlot').value}); } catch (e) { $('wErr').textContent = e.message; $('wErr').hidden = false; return; } S.key = j.key; try { localStorage.setItem(KEY, j.key); } catch {}
  S.me = j.me; S.plot = j.plot; addPlot(j.plot); $('welcome').hidden = true; showGame(); await loadWorld(); flyTo(j.plot.px, j.plot.py, 1.3, 1600); confetti();
  setTimeout(() => { toast(`Willkommen, ${j.me.name}! Du hast ${j.welcome} Taler zum Bauen.`); openBuild(); }, 1700); });
$('wName').addEventListener('keydown', e => { if (e.key === 'Enter') $('wGo').click(); });
$('wLook').onclick = () => { $('welcome').hidden = true; showGame(); };
function showGame() { $('hud').hidden = false; $('bar').hidden = false; hud(); }
$('btnBuild').onclick = () => S.mode === 'build' ? (setMode('look'), $('palette').hidden = true) : openBuild();
$('btnHome').onclick = () => { if (!S.plot) return askJoin(); closeCard(); flyTo(S.plot.px, S.plot.py, 1.3); };
$('btnCollect').onclick = () => act(async () => { const j = await api('collect'); S.me = j.me; S.pending = 0; hud(); toast(`+${j.coins} Taler eingesammelt!`); });
$('btnShare').onclick = () => S.plot ? share(S.plot) : share({id: '', name: 'Plotland'});

async function refreshMe() { try { const j = await api('me'); S.me = j.me; S.plot = j.plot; if (j.plot) addPlot(j.plot); S.pending = j.pending; S.incomePerHour = j.incomePerHour; hud(); if (j.bonus) { confetti(); toast(`Tagesbonus: +${j.bonus.coins} Taler${j.bonus.streak > 1 ? ` (${j.bonus.streak} Tage in Folge!)` : ''}`); } return true; } catch { return false; } }

(async function start() {
  const m = /^\/p\/(\d+)/.exec(location.pathname) || (new URLSearchParams(location.search).get('plot') ? [0, new URLSearchParams(location.search).get('plot')] : null);
  let visit = null; if (m) { try { const r = await fetch('/api/world?plot=' + encodeURIComponent(m[1])); if (r.ok) visit = (await r.json()).plot; } catch {} }
  if (visit) { addPlot(visit); const [x, y] = plotCenter(visit.px, visit.py); cam.x = x; cam.y = y - 30; cam.z = 1.2; } else { cam.z = 0.9; }
  if (S.key && await refreshMe()) { showGame(); if (!visit && S.plot) { const [x, y] = plotCenter(S.plot.px, S.plot.py); cam.x = x; cam.y = y - 30; cam.z = 1.2; } }
  else { $('welcome').hidden = false; if (visit) { $('wVisit').hidden = false; $('wVisit').textContent = `Du besuchst „${visit.name}“ von ${visit.owner_name}. Sichere dir dein eigenes Grundstück auf der Insel!`; } }
  await loadWorld(); dirty = true;
})();
