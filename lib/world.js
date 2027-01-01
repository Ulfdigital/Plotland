// Plotland – Regeln der gemeinsamen Welt (läuft im Browser und auf dem Server).
// Die Insel besteht aus Grundstücken mit je PLOT×PLOT Feldern. Zwischen den Grundstücken liegen Wege.
// Neue Grundstücke werden spiralförmig um die Mitte vergeben – so wächst die Insel von innen nach außen.

export const PLOT = 6;           // Felder je Grundstücksseite
export const CELL = PLOT + 1;    // Grundstück + 1 Feld Weg
export const START_COINS = 300;
export const DAILY_COINS = 100;
export const HEART_GIVE_COINS = 5, HEART_GET_COINS = 10, HEARTS_PER_DAY = 20;
export const INCOME_CAP_HOURS = 24;

/** n-tes Grundstück (0 = Mitte) → Lage {px,py} auf dem Grundstücksraster, spiralförmig nach außen. */
export function spiral(n) {
  if (n <= 0) return {px: 0, py: 0};
  const k = Math.ceil((Math.sqrt(n + 1) - 1) / 2), s = (2 * k - 1) ** 2, o = n - s, side = Math.floor(o / (2 * k)), pos = o % (2 * k);
  if (side === 0) return {px: k, py: -k + 1 + pos};
  if (side === 1) return {px: k - 1 - pos, py: k};
  if (side === 2) return {px: -k, py: k - 1 - pos};
  return {px: -k + 1 + pos, py: -k};
}
/** Umkehrung: Lage → Nummer (für Tests und Links). */
export function spiralIndex(px, py) {
  const k = Math.max(Math.abs(px), Math.abs(py));
  if (k === 0) return 0;
  const s = (2 * k - 1) ** 2;
  let o;
  if (px === k && py > -k) o = py + k - 1;
  else if (py === k) o = 2 * k + (k - 1 - px);
  else if (px === -k) o = 4 * k + (k - 1 - py);
  else o = 6 * k + (px + k - 1);
  return s + o;
}

/** Feld (tx,ty) in der Welt → welches Grundstück und welches Feld darin; null = Weg. */
export function cellOf(tx, ty) {
  const px = Math.floor(tx / CELL), py = Math.floor(ty / CELL);
  const lx = tx - px * CELL, ly = ty - py * CELL;
  if (lx >= PLOT || ly >= PLOT) return {px, py, road: true};
  return {px, py, lx, ly, road: false};
}
export const plotOrigin = (px, py) => ({tx: px * CELL, ty: py * CELL});

/** Level aus Erfahrungspunkten: jedes Level braucht etwas mehr. */
export function levelOf(xp) { let L = 1, need = 100; xp = Math.max(0, xp | 0); while (xp >= need && L < 99) { xp -= need; L++; need = Math.round(need * 1.18); } return L; }
export function levelProgress(xp) { let L = 1, need = 100; xp = Math.max(0, xp | 0); while (xp >= need && L < 99) { xp -= need; L++; need = Math.round(need * 1.18); } return {level: L, into: xp, need}; }

/** Namen säubern: 2–20 Zeichen, nur Buchstaben, Zahlen, Leerzeichen und einfache Zeichen. */
const BAD = ['arsch', 'fick', 'fuck', 'fck', 'fuk', 'nazi', 'hitler', 'hure', 'fotze', 'wichser', 'nigger', 'neger', 'schlampe', 'bitch', 'porn', 'sex'];
export function cleanName(s, max = 20) {
  const t = String(s || '').normalize('NFC').replace(/[^\p{L}\p{N} .'’&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
  if (t.length < 2) return null;
  const flat = t.toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e');
  if (BAD.some(w => flat.includes(w))) return null;
  return t;
}
export const dayKey = (ms = Date.now()) => new Date(ms + 3600e3).toISOString().slice(0, 10);   // Tag nach deutscher Zeit (ungefähr)
