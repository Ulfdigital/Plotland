// Plotland – Spielaktionen. POST /api/game {action, ...}; Anmeldung über den Schlüssel im Header „x-plotland-key“.
import {createHash, randomBytes} from 'node:crypto';
import {store, publicPlot} from './_store.js';
import {cleanName, levelProgress, dayKey, START_COINS} from '../lib/world.js';
import {place, daily, income, heartCheck, HEART_REWARD} from '../lib/rules.js';
import {item, incomeOf} from '../lib/items.js';

const hash = k => createHash('sha256').update(String(k)).digest('hex');
const keyOf = req => { const k = String(req.headers['x-plotland-key'] || ''); return /^[A-Za-z0-9_-]{30,80}$/.test(k) ? k : null; };
const me = (p, extra = {}) => ({id: p.id, name: p.name, coins: p.coins, xp: p.xp, streak: p.streak, ...levelProgress(p.xp), ...extra});
// Einfache Bremse gegen zu viele Aktionen (je Serverinstanz).
const hits = new Map();
function tooFast(id, max = 40) { const now = Date.now(), w = hits.get(id) || []; const recent = w.filter(t => now - t < 10000); recent.push(now); hits.set(id, recent); if (hits.size > 5000) hits.clear(); return recent.length > max; }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({error: 'Nur POST'});
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  try {
    const db = await store();
    if (body.action === 'join') {
      const name = cleanName(body.name), plotName = cleanName(body.plotName, 28) || (name ? `${name}s Grundstück` : null);
      if (!name) return res.status(400).json({error: 'Bitte einen Namen mit 2 bis 20 Zeichen wählen (ohne Schimpfwörter).'});
      const key = randomBytes(32).toString('base64url');
      const {player, plot} = await db.join(hash(key), name, plotName);
      await db.event(plot.id, `🏡 ${name} hat ein Grundstück auf der Insel bekommen`);
      return res.status(200).json({key, me: me(player), plot: publicPlot(plot), welcome: START_COINS});
    }
    const key = keyOf(req); if (!key) return res.status(401).json({error: 'Nicht angemeldet.'});
    let player = await db.playerByToken(hash(key)); if (!player) return res.status(401).json({error: 'Nicht angemeldet.'});
    if (tooFast(player.id)) return res.status(429).json({error: 'Langsam, langsam! Kurz durchatmen.'});
    const plot = await db.plotOfOwner(player.id);

    if (body.action === 'me') {
      let bonus = null; const d = daily(player);
      if (d) { const p = await db.addCoins(player.id, d.coins, 0, {last_daily: d.last_daily, streak: d.streak}); if (p) { player = p; bonus = {coins: d.coins, streak: d.streak}; } }
      return res.status(200).json({me: me(player), plot: publicPlot(plot), bonus, pending: income(plot?.tiles, plot?.collected_at), incomePerHour: incomeOf(plot?.tiles)});
    }
    if (body.action === 'place') {
      if (!plot) return res.status(400).json({error: 'Du hast noch kein Grundstück.'});
      const r = place(plot.tiles || {}, player, body.key, String(body.id || ''));
      if (r.error) return res.status(400).json({error: r.error});
      const paid = await db.addCoins(player.id, r.coins, r.xp);
      if (!paid) return res.status(400).json({error: 'Dafür reichen deine Taler nicht.'});
      const saved = await db.saveTiles(plot.id, player.id, plot.tiles || {}, r.tiles);
      if (!saved) { await db.addCoins(player.id, -r.coins, -r.xp); return res.status(409).json({error: 'Dein Grundstück hat sich gerade geändert – bitte noch einmal tippen.'}); }
      const it = item(body.id); if (it && it.kind === 'thing' && it.cost >= 250) await db.event(plot.id, `✨ ${player.name} hat ${it.name === 'Villa' || it.name === 'Statue' ? 'eine' : 'ein'} ${it.name} gebaut`);
      const before = levelProgress(player.xp).level, after = levelProgress(paid.xp).level;
      if (after > before) await db.event(plot.id, `⭐ ${player.name} ist jetzt Level ${after}`);
      return res.status(200).json({me: me(paid), plot: publicPlot(saved), text: r.text, levelUp: after > before ? after : null});
    }
    if (body.action === 'collect') {
      if (!plot) return res.status(400).json({error: 'Du hast noch kein Grundstück.'});
      const coins = income(plot.tiles, plot.collected_at);
      if (coins < 1) return res.status(400).json({error: 'Noch nichts zum Einsammeln. Gebäude wie Hütte, Haus und Café bringen Taler.'});
      const ok = await db.collect(plot.id, player.id, new Date(plot.collected_at).toISOString()); if (!ok) return res.status(409).json({error: 'Schon eingesammelt.'});
      const p = await db.addCoins(player.id, coins, Math.ceil(coins / 10));
      return res.status(200).json({me: me(p), coins});
    }
    if (body.action === 'heart') {
      const target = await db.plotById(Number(body.plotId)); if (!target) return res.status(404).json({error: 'Grundstück nicht gefunden.'});
      const day = dayKey();
      const err = heartCheck({ownerId: target.owner, playerId: player.id, givenToday: await db.heartsToday(player.id, day), alreadyToday: await db.hasHeart(target.id, player.id, day)});
      if (err) return res.status(400).json({error: err});
      const saved = await db.addHeart(target.id, player.id, day); if (!saved) return res.status(400).json({error: 'Diesem Grundstück hast du heute schon ein Herz geschenkt.'});
      const p = await db.addCoins(player.id, HEART_REWARD.give, 2); await db.addCoins(target.owner, HEART_REWARD.get, 5);
      await db.event(target.id, `❤️ ${player.name} mag ${target.name}`);
      return res.status(200).json({me: me(p), plot: publicPlot({...saved, owner_name: target.owner_name}), text: `Herz verschenkt! +${HEART_REWARD.give} Taler für dich, +${HEART_REWARD.get} für ${target.owner_name}.`});
    }
    if (body.action === 'rename') {
      const name = cleanName(body.plotName, 28); if (!name || !plot) return res.status(400).json({error: 'Bitte einen Namen mit 2 bis 28 Zeichen wählen (ohne Schimpfwörter).'});
      const saved = await db.rename(plot.id, player.id, name);
      return res.status(200).json({plot: publicPlot({...saved, owner_name: player.name}), text: 'Name gespeichert.'});
    }
    return res.status(400).json({error: 'Unbekannte Aktion.'});
  } catch (e) { console.error('game', e?.message); return res.status(500).json({error: 'Da ist etwas schiefgegangen. Bitte gleich noch einmal versuchen.'}); }
}
