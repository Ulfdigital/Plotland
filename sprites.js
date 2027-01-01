// Plotland – alle Bilder werden mit Canvas gezeichnet (keine Bilddateien).
// Koordinaten: (x,y) = Mitte der Raute eines Felds, s = Maßstab (1 = Feld 64×32 Pixel).
export const TW = 64, TH = 32;

const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const t = f < 0 ? 0 : 255, p = Math.abs(f); r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b); return `rgb(${r},${g},${b})`; };

/** Raute (Boden eines Felds). */
export function diamond(c, x, y, s, fill, stroke) {
  const w = TW / 2 * s, h = TH / 2 * s;
  c.beginPath(); c.moveTo(x, y - h); c.lineTo(x + w, y); c.lineTo(x, y + h); c.lineTo(x - w, y); c.closePath();
  c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
/** Quader: Grundfläche fw×fd (Anteil eines Felds), Höhe h (in Pixeln bei s=1). */
function box(c, x, y, s, fw, fd, h, col, top) {
  const w = TW / 2 * s * fw, d = TH / 2 * s * fd, H = h * s;
  c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y + d); c.lineTo(x, y + d - H); c.lineTo(x - w, y - H); c.closePath(); c.fillStyle = shade(col, -0.12); c.fill();
  c.beginPath(); c.moveTo(x + w, y); c.lineTo(x, y + d); c.lineTo(x, y + d - H); c.lineTo(x + w, y - H); c.closePath(); c.fillStyle = shade(col, -0.28); c.fill();
  c.beginPath(); c.moveTo(x, y - d - H); c.lineTo(x + w, y - H); c.lineTo(x, y + d - H); c.lineTo(x - w, y - H); c.closePath(); c.fillStyle = top || col; c.fill();
}
/** Satteldach über einem Quader. */
function roof(c, x, y, s, fw, fd, h, rh, col) {
  const w = TW / 2 * s * fw, d = TH / 2 * s * fd, H = h * s, R = rh * s;
  c.beginPath(); c.moveTo(x - w, y - H); c.lineTo(x, y + d - H); c.lineTo(x + w * 0.02, y + d * 0.02 - H - R); c.lineTo(x - w * 1.0, y - H - R * 0.02 - R + R * 0.02); c.closePath();
  c.beginPath(); c.moveTo(x - w - 2 * s, y - H + 1 * s); c.lineTo(x, y + d - H + 2 * s); c.lineTo(x + w + 2 * s, y - H + 1 * s); c.lineTo(x + w * 0.5, y - H - R + d * 0.5); c.lineTo(x - w * 0.5, y - H - R - d * 0.5); c.closePath(); c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(x, y + d - H + 2 * s); c.lineTo(x + w + 2 * s, y - H + 1 * s); c.lineTo(x + w * 0.5, y - H - R + d * 0.5); c.closePath(); c.fillStyle = shade(col, -0.25); c.fill();
}
function pyramid(c, x, y, s, fw, h, rh, col) { const w = TW / 2 * s * fw, d = TH / 2 * s * fw, H = h * s, R = rh * s;
  c.beginPath(); c.moveTo(x - w - s, y - H); c.lineTo(x, y + d - H + s); c.lineTo(x, y - H - R); c.closePath(); c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(x + w + s, y - H); c.lineTo(x, y + d - H + s); c.lineTo(x, y - H - R); c.closePath(); c.fillStyle = shade(col, -0.25); c.fill(); }
const circle = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); };
const shadow = (c, x, y, s, r = 14) => { c.beginPath(); c.ellipse(x, y + 2 * s, r * s, r * 0.45 * s, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(20,50,20,.22)'; c.fill(); };
const win = (c, x, y, s, col = '#bfe3ff') => { c.fillStyle = col; c.fillRect(x - 2.5 * s, y - 3 * s, 5 * s, 6 * s); };

export const GROUND = {grass: '#7ccb5b', path: '#d9c79a', sand: '#f0dc9a', tiles: '#c9c3b6', water: '#4fb6e3', field: '#9a6a3f', road: '#cdbf99', beach: '#f3e2a4', free: '#a8dd8c'};
export function ground(c, x, y, s, id, alt) {
  const col = GROUND[id] || GROUND.grass;
  diamond(c, x, y, s, alt ? shade(col, -0.04) : col);
  if (id === 'tiles') { c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = s; c.beginPath(); c.moveTo(x - TW / 4 * s, y - TH / 4 * s); c.lineTo(x + TW / 4 * s, y + TH / 4 * s); c.moveTo(x + TW / 4 * s, y - TH / 4 * s); c.lineTo(x - TW / 4 * s, y + TH / 4 * s); c.stroke(); }
  if (id === 'field') { c.strokeStyle = '#7a4f2a'; c.lineWidth = 1.5 * s; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x - TW / 4 * s + k * 9 * s, y - TH / 4 * s + k * 4.5 * s + 4 * s); c.lineTo(x + TW / 4 * s + k * 9 * s - 14 * s, y + TH / 4 * s + k * 4.5 * s - 3 * s); c.stroke(); } c.fillStyle = '#5fae3a'; for (let k = -1; k <= 1; k++) circle(c, x + k * 9 * s, y + k * 2 * s - 2 * s, 2.2 * s, '#5fae3a'); }
  if (id === 'water') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4 * s; c.beginPath(); c.moveTo(x - 10 * s, y); c.quadraticCurveTo(x - 5 * s, y - 3 * s, x, y); c.quadraticCurveTo(x + 5 * s, y + 3 * s, x + 10 * s, y); c.stroke(); }
}

/** Gegenstand/Gebäude auf einem Feld. */
export function thing(c, x, y, s, id, t = 0) {
  switch (id) {
    case 'flowers': for (const [dx, dy, col] of [[-8, -1, '#ff6b8a'], [5, -3, '#ffd23f'], [-1, 4, '#b36bff'], [9, 3, '#ff8f3f'], [-10, 5, '#ffffff']]) { c.fillStyle = '#3f8f35'; c.fillRect(x + dx * s - 0.5 * s, y + dy * s - 4 * s, s, 4 * s); circle(c, x + dx * s, y + dy * s - 5 * s, 2.6 * s, col); circle(c, x + dx * s, y + dy * s - 5 * s, 1 * s, '#fff3a0'); } break;
    case 'sunflower': for (const [dx, dy] of [[-7, 0], [6, -2], [0, 5]]) { c.fillStyle = '#3f8f35'; c.fillRect(x + dx * s - s, y + dy * s - 16 * s, 2 * s, 16 * s); circle(c, x + dx * s, y + dy * s - 17 * s, 5 * s, '#ffc928'); circle(c, x + dx * s, y + dy * s - 17 * s, 2.3 * s, '#6b3f1a'); } break;
    case 'bush': shadow(c, x, y, s, 12); circle(c, x - 5 * s, y - 6 * s, 8 * s, '#3f9d3b'); circle(c, x + 5 * s, y - 7 * s, 8 * s, '#48a843'); circle(c, x, y - 11 * s, 8 * s, '#56b94f'); break;
    case 'tree': case 'apple': shadow(c, x, y, s, 14); c.fillStyle = '#7a4b28'; c.fillRect(x - 2.5 * s, y - 18 * s, 5 * s, 18 * s);
      circle(c, x - 8 * s, y - 24 * s, 11 * s, '#2f8a35'); circle(c, x + 8 * s, y - 25 * s, 11 * s, '#34963a'); circle(c, x, y - 34 * s, 13 * s, '#3fa844'); circle(c, x - 3 * s, y - 37 * s, 6 * s, 'rgba(255,255,255,.12)');
      if (id === 'apple') for (const [dx, dy] of [[-9, -22], [7, -27], [-1, -36], [10, -19], [-4, -29]]) circle(c, x + dx * s, y + dy * s, 2.6 * s, '#e0392b'); break;
    case 'pine': shadow(c, x, y, s, 11); c.fillStyle = '#6b4226'; c.fillRect(x - 2 * s, y - 8 * s, 4 * s, 8 * s);
      for (const [yy, w] of [[-8, 14], [-20, 11], [-31, 8]]) { c.beginPath(); c.moveTo(x - w * s, y + yy * s); c.lineTo(x + w * s, y + yy * s); c.lineTo(x, y + (yy - 16) * s); c.closePath(); c.fillStyle = '#2d7a3a'; c.fill(); c.beginPath(); c.moveTo(x, y + yy * s); c.lineTo(x + w * s, y + yy * s); c.lineTo(x, y + (yy - 16) * s); c.closePath(); c.fillStyle = '#25682f'; c.fill(); } break;
    case 'palm': { shadow(c, x, y, s, 12); c.strokeStyle = '#9a6a3a'; c.lineWidth = 4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 3 * s, y - 38 * s); c.stroke();
      const tx = x + 3 * s, ty = y - 39 * s, sway = Math.sin(t / 900) * 0.08; c.fillStyle = '#3aa34a';
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + sway; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 14 * s, ty + Math.sin(a) * 5 * s - 8 * s, tx + Math.cos(a) * 22 * s, ty + Math.sin(a) * 8 * s + 4 * s); c.quadraticCurveTo(tx + Math.cos(a) * 12 * s, ty + Math.sin(a) * 5 * s, tx, ty); c.fill(); }
      circle(c, tx - 2 * s, ty + 2 * s, 2.4 * s, '#7a4b28'); circle(c, tx + 2 * s, ty + 3 * s, 2.4 * s, '#6b3f1a'); break; }
    case 'fence': c.fillStyle = '#f4ead6'; for (const dx of [-14, -5, 4, 13]) c.fillRect(x + dx * s - 1.5 * s, y + dx * 0.5 * s - 11 * s, 3 * s, 11 * s); c.strokeStyle = '#e6d8bb'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x - 15 * s, y - 15 * s / 2 - 1 * s); c.lineTo(x + 15 * s, y + 0 * s); c.moveTo(x - 15 * s, y - 11 * s); c.lineTo(x + 15 * s, y + 3.5 * s); c.stroke(); break;
    case 'bench': box(c, x, y - 4 * s, s, 0.5, 0.25, 3, '#a8743e'); c.fillStyle = '#8a5a2e'; c.fillRect(x - 14 * s, y - 14 * s, 3 * s, 10 * s); c.fillRect(x + 11 * s, y - 14 * s, 3 * s, 10 * s); box(c, x - 1 * s, y - 10 * s, s, 0.5, 0.06, 5, '#b98148'); break;
    case 'lamp': c.fillStyle = '#34414a'; c.fillRect(x - 1.5 * s, y - 34 * s, 3 * s, 34 * s); box(c, x, y - 32 * s, s, 0.14, 0.14, 7, '#34414a', '#ffe9a0'); { const glow = c.createRadialGradient(x, y - 36 * s, 0, x, y - 36 * s, 16 * s); glow.addColorStop(0, 'rgba(255,230,140,.55)'); glow.addColorStop(1, 'rgba(255,230,140,0)'); c.fillStyle = glow; c.fillRect(x - 16 * s, y - 52 * s, 32 * s, 32 * s); } break;
    case 'mailbox': c.fillStyle = '#6b4a2a'; c.fillRect(x - 1.5 * s, y - 16 * s, 3 * s, 16 * s); box(c, x, y - 15 * s, s, 0.22, 0.14, 9, '#2f6fbf'); c.fillStyle = '#e0392b'; c.fillRect(x + 6 * s, y - 30 * s, 2 * s, 9 * s); c.fillRect(x + 8 * s, y - 30 * s, 5 * s, 4 * s); break;
    case 'fountain': box(c, x, y, s, 0.9, 0.9, 6, '#c9c3b6', '#5cc3ea'); box(c, x, y - 6 * s, s, 0.2, 0.2, 14, '#d8d2c6'); box(c, x, y - 20 * s, s, 0.45, 0.45, 3, '#c9c3b6', '#7fd6f2');
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + t / 400; circle(c, x + Math.cos(a) * 8 * s, y - 25 * s - Math.abs(Math.sin(t / 300 + k)) * 6 * s, 1.6 * s, 'rgba(255,255,255,.9)'); } break;
    case 'statue': box(c, x, y, s, 0.55, 0.55, 12, '#b9b3a6'); c.fillStyle = '#d9c06a'; circle(c, x, y - 36 * s, 5 * s, '#e2c86e'); c.beginPath(); c.moveTo(x - 7 * s, y - 14 * s); c.lineTo(x + 7 * s, y - 14 * s); c.lineTo(x + 4 * s, y - 31 * s); c.lineTo(x - 4 * s, y - 31 * s); c.fill(); c.fillRect(x + 4 * s, y - 40 * s, 2.4 * s, 12 * s); circle(c, x + 5 * s, y - 42 * s, 3 * s, '#ffe58a'); break;
    case 'swing': { c.strokeStyle = '#8a5a2e'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(x - 16 * s, y); c.lineTo(x - 10 * s, y - 34 * s); c.lineTo(x - 4 * s, y + 3 * s); c.moveTo(x + 4 * s, y - 3 * s); c.lineTo(x + 10 * s, y - 38 * s); c.lineTo(x + 16 * s, y - 2 * s); c.moveTo(x - 10 * s, y - 34 * s); c.lineTo(x + 10 * s, y - 38 * s); c.stroke();
      const sw = Math.sin(t / 500) * 5 * s; c.strokeStyle = '#555'; c.lineWidth = s; c.beginPath(); c.moveTo(x - 3 * s, y - 35 * s); c.lineTo(x - 3 * s + sw, y - 12 * s); c.moveTo(x + 3 * s, y - 36 * s); c.lineTo(x + 3 * s + sw, y - 13 * s); c.stroke(); c.fillStyle = '#e0392b'; c.fillRect(x - 5 * s + sw, y - 14 * s, 10 * s, 3 * s); break; }
    case 'tent': shadow(c, x, y, s, 14); c.beginPath(); c.moveTo(x - 18 * s, y + 1 * s); c.lineTo(x, y + 9 * s); c.lineTo(x + 2 * s, y - 20 * s); c.closePath(); c.fillStyle = '#ff8f3f'; c.fill(); c.beginPath(); c.moveTo(x, y + 9 * s); c.lineTo(x + 18 * s, y); c.lineTo(x + 2 * s, y - 20 * s); c.closePath(); c.fillStyle = '#d96a22'; c.fill(); c.beginPath(); c.moveTo(x - 6 * s, y + 5 * s); c.lineTo(x, y + 9 * s); c.lineTo(x - 1 * s, y - 6 * s); c.closePath(); c.fillStyle = '#5a2f12'; c.fill(); break;
    case 'hut': box(c, x, y, s, 0.62, 0.62, 16, '#b98148'); roof(c, x, y, s, 0.62, 0.62, 16, 14, '#8a4b2a'); c.fillStyle = '#5a3418'; c.fillRect(x + 6 * s, y - 6 * s, 6 * s, 11 * s); break;
    case 'house': box(c, x, y, s, 0.8, 0.8, 22, '#f2e6c9'); roof(c, x, y, s, 0.8, 0.8, 22, 18, '#d2452f'); win(c, x - 14 * s, y - 10 * s, s); win(c, x - 5 * s, y - 6 * s, s); c.fillStyle = '#7a4b28'; c.fillRect(x + 8 * s, y - 7 * s, 7 * s, 12 * s); circle(c, x + 13 * s, y - 1 * s, 0.8 * s, '#ffd23f');
      c.fillStyle = '#9a8a7a'; c.fillRect(x - 8 * s, y - 50 * s, 5 * s, 10 * s); break;
    case 'cafe': box(c, x, y, s, 0.85, 0.85, 24, '#fff4e0'); pyramid(c, x, y, s, 0.85, 24, 10, '#6b3f1a');
      for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + (2 + k * 5) * s, y + (10 - k * 2.5) * s - 18 * s); c.lineTo(x + (7 + k * 5) * s, y + (7.5 - k * 2.5) * s - 18 * s); c.lineTo(x + (8 + k * 5) * s, y + (9 - k * 2.5) * s - 12 * s); c.lineTo(x + (3 + k * 5) * s, y + (11.5 - k * 2.5) * s - 12 * s); c.closePath(); c.fillStyle = k % 2 ? '#fff' : '#e0475b'; c.fill(); }
      win(c, x - 14 * s, y - 10 * s, s, '#ffe9a0'); win(c, x - 5 * s, y - 6 * s, s, '#ffe9a0'); c.font = `${9 * s}px sans-serif`; c.fillText('☕', x + 6 * s, y - 28 * s); break;
    case 'shop': box(c, x, y, s, 0.9, 0.9, 26, '#cfe6f7'); box(c, x, y - 26 * s, s, 0.92, 0.92, 4, '#2f6fbf');
      c.fillStyle = '#bfe3ff'; c.beginPath(); c.moveTo(x + 3 * s, y + 10 * s); c.lineTo(x + 24 * s, y - 1 * s); c.lineTo(x + 24 * s, y - 15 * s); c.lineTo(x + 3 * s, y - 4 * s); c.closePath(); c.fill();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(x - 24 * s, y - 20 * s); c.lineTo(x - 4 * s, y - 10 * s); c.lineTo(x - 4 * s, y - 16 * s); c.lineTo(x - 24 * s, y - 26 * s); c.closePath(); c.fill(); break;
    case 'villa': box(c, x - 4 * s, y + 2 * s, s, 0.95, 0.95, 20, '#fbf3e3'); box(c, x + 6 * s, y - 20 * s + 4 * s, s, 0.55, 0.55, 14, '#fbf3e3'); pyramid(c, x + 6 * s, y - 16 * s, s, 0.6, 14, 14, '#c0522f');
      win(c, x - 20 * s, y - 8 * s, s); win(c, x - 11 * s, y - 4 * s, s); win(c, x + 8 * s, y - 4 * s, s); win(c, x + 16 * s, y - 8 * s, s); win(c, x + 2 * s, y - 28 * s, s); c.fillStyle = '#e0c06a'; c.fillRect(x - 30 * s, y - 20 * s, 56 * s, 2 * s); break;
    case 'tower': box(c, x, y, s, 0.6, 0.6, 58, '#d8d2c6'); for (let k = 0; k < 5; k++) win(c, x - 7 * s, y - (10 + k * 10) * s, s, k === 4 ? '#ffe9a0' : '#bfe3ff'); pyramid(c, x, y, s, 0.65, 58, 20, '#2f6fbf'); c.fillStyle = '#e0392b'; c.fillRect(x - 0.5 * s, y - 92 * s, 1.5 * s, 12 * s); c.fillRect(x + s, y - 92 * s, 7 * s, 4 * s); break;
    case 'lighthouse': { box(c, x, y, s, 0.7, 0.7, 6, '#9a9a9a'); for (let k = 0; k < 6; k++) box(c, x, y - (6 + k * 10) * s, s, 0.46 - k * 0.02, 0.46 - k * 0.02, 10, k % 2 ? '#ffffff' : '#e0392b');
      box(c, x, y - 66 * s, s, 0.34, 0.34, 9, '#34414a', '#ffe9a0'); pyramid(c, x, y - 66 * s, s, 0.36, 9, 9, '#e0392b');
      const a = t / 700; c.fillStyle = 'rgba(255,240,170,.28)'; c.beginPath(); c.moveTo(x, y - 71 * s); c.lineTo(x + Math.cos(a) * 90 * s, y - 71 * s + Math.sin(a) * 20 * s - 12 * s); c.lineTo(x + Math.cos(a) * 90 * s, y - 71 * s + Math.sin(a) * 20 * s + 12 * s); c.closePath(); c.fill(); break; }
    default: circle(c, x, y - 8 * s, 6 * s, '#999');
  }
}
/** Schild „Frei“ auf einem noch nicht vergebenen Grundstück. */
export function forSale(c, x, y, s) { c.fillStyle = '#6b4a2a'; c.fillRect(x - 1.5 * s, y - 22 * s, 3 * s, 22 * s); c.fillStyle = '#fffdf7'; c.fillRect(x - 14 * s, y - 32 * s, 28 * s, 12 * s); c.strokeStyle = '#3f9d3b'; c.lineWidth = 1.5 * s; c.strokeRect(x - 14 * s, y - 32 * s, 28 * s, 12 * s); c.fillStyle = '#3f9d3b'; c.font = `800 ${8 * s}px sans-serif`; c.textAlign = 'center'; c.fillText('FREI', x, y - 23 * s); c.textAlign = 'start'; }
