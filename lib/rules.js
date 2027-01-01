// Plotland – Spielregeln ohne Datenbank (Server und Tests nutzen sie gleich).
import {PLOT, levelOf, DAILY_COINS, INCOME_CAP_HOURS, HEART_GIVE_COINS, HEART_GET_COINS, HEARTS_PER_DAY, dayKey} from './world.js';
import {item, incomeOf, REFUND} from './items.js';

export const keyOk = k => { const m = /^(\d+),(\d+)$/.exec(String(k || '')); return !!m && +m[1] < PLOT && +m[2] < PLOT; };

/**
 * Setzt oder entfernt etwas auf einem Feld des eigenen Grundstücks.
 * id = Bauteil; id = 'remove' entfernt den Gegenstand (oder den Boden, wenn kein Gegenstand da ist).
 * Gibt die neuen Felder und die Änderung an Talern/Erfahrung zurück – oder einen Fehlertext.
 */
export function place(tiles, player, key, id) {
  if (!keyOk(key)) return {error: 'Dieses Feld gehört nicht zu deinem Grundstück.'};
  const cur = {...(tiles[key] || {})};
  const L = levelOf(player.xp);
  if (id === 'remove') {
    const what = cur.t ? 't' : cur.g && cur.g !== 'grass' ? 'g' : null;
    if (!what) return {error: 'Hier gibt es nichts abzureißen.'};
    const it = item(cur[what]);
    const back = Math.floor((it?.cost || 0) * REFUND);
    delete cur[what];
    const next = {...tiles};
    if (cur.t || (cur.g && cur.g !== 'grass')) next[key] = cur; else delete next[key];
    return {tiles: next, coins: back, xp: 0, text: `${it?.name || 'Teil'} entfernt (+${back} Taler)`};
  }
  const it = item(id);
  if (!it) return {error: 'Unbekanntes Bauteil.'};
  if (it.level > L) return {error: `${it.name} gibt es ab Level ${it.level}.`};
  const layer = it.kind === 'ground' ? 'g' : 't';
  if (cur[layer] === id) return {error: 'Das steht hier schon.'};
  if (layer === 't' && cur.g === 'water') return {error: 'Auf dem Teich kann man nichts bauen.'};
  if (layer === 'g' && id === 'water' && cur.t) return {error: 'Räum das Feld erst frei, dann kannst du einen Teich anlegen.'};
  const old = cur[layer] ? item(cur[layer]) : null;
  const refund = old ? Math.floor(old.cost * REFUND) : 0;
  const cost = it.cost - refund;
  if (player.coins < cost) return {error: `Dafür fehlen dir ${cost - player.coins} Taler.`};
  if (id === 'grass') delete cur.g; else cur[layer] = id;
  const next = {...tiles};
  if (cur.t || cur.g) next[key] = cur; else delete next[key];
  return {tiles: next, coins: -cost, xp: it.xp || (it.kind === 'ground' ? 1 : 2), text: `${it.name} gebaut`};
}

/** Tägliche Belohnung: einmal je Kalendertag, +20 % je Tag in Folge (bis +100 %). */
export function daily(player, now = Date.now()) {
  const today = dayKey(now);
  if (player.last_daily === today) return null;
  const yesterday = dayKey(now - 864e5);
  const streak = player.last_daily === yesterday ? Math.min(30, (player.streak || 0) + 1) : 1;
  const coins = Math.round(DAILY_COINS * (1 + Math.min(1, (streak - 1) * 0.2)));
  return {last_daily: today, streak, coins};
}

/** Einnahmen seit dem letzten Einsammeln (höchstens 24 Stunden). */
export function income(tiles, collectedAt, now = Date.now()) {
  const h = Math.min(INCOME_CAP_HOURS, Math.max(0, (now - new Date(collectedAt || now).getTime()) / 36e5));
  return Math.floor(incomeOf(tiles) * h);
}

/** Herz für ein fremdes Grundstück: einmal je Grundstück und Tag, höchstens 20 Herzen am Tag. */
export function heartCheck({ownerId, playerId, givenToday, alreadyToday}) {
  if (ownerId === playerId) return 'Dein eigenes Grundstück kannst du nicht herzen.';
  if (alreadyToday) return 'Diesem Grundstück hast du heute schon ein Herz geschenkt.';
  if (givenToday >= HEARTS_PER_DAY) return `Du hast heute schon ${HEARTS_PER_DAY} Herzen verschenkt. Morgen wieder!`;
  return null;
}
export const HEART_REWARD = {give: HEART_GIVE_COINS, get: HEART_GET_COINS};
