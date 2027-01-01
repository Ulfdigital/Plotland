// Plotland – Datenzugriff. Zwei Varianten mit gleichen Funktionen:
// Neon/Postgres (DATABASE_URL gesetzt) oder Arbeitsspeicher (PLOTLAND_MEMORY=1, nur für lokale Tests).
import {spiral} from '../lib/world.js';

let cached = null;
/** Datenbank-Adresse: die erste gültige aus den Einstellungen, die Vercel oder Neon setzen (DATABASE_URL, POSTGRES_URL …). */
export const DB_VARS = ['DATABASE_URL', 'POSTGRES_URL', 'NEON_DATABASE_URL', 'DATABASE_URL_UNPOOLED', 'POSTGRES_URL_NON_POOLING', 'POSTGRES_PRISMA_URL'];
export function dbUrl(env = process.env) { for (const k of DB_VARS) { const v = String(env[k] || '').trim(); if (/^postgres(ql)?:\/\/\S+$/.test(v)) return {name: k, url: v}; } return null; }
/** Tabellen anlegen, falls es sie noch nicht gibt (einmal je Serverstart). */
export const SCHEMA = [
 `create table if not exists pl_players (id uuid primary key default gen_random_uuid(), token_hash text not null unique, name text not null, coins integer not null default 300 check (coins >= 0), xp integer not null default 0, streak integer not null default 0, last_daily text not null default '', created_at timestamptz not null default now(), last_seen timestamptz not null default now())`,
 `create table if not exists pl_plots (id serial primary key, idx integer not null unique, px integer not null, py integer not null, owner uuid not null unique references pl_players(id), name text not null, tiles jsonb not null default '{}'::jsonb, hearts integer not null default 0, collected_at timestamptz not null default now(), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique (px, py))`,
 `create index if not exists pl_plots_updated on pl_plots (updated_at)`,
 `create table if not exists pl_hearts (plot_id integer not null references pl_plots(id), player_id uuid not null references pl_players(id), day text not null, created_at timestamptz not null default now(), primary key (plot_id, player_id, day))`,
 `create index if not exists pl_hearts_player_day on pl_hearts (player_id, day)`,
 `create table if not exists pl_events (id bigserial primary key, at timestamptz not null default now(), plot_id integer references pl_plots(id), text text not null)`];
export async function ensureSchema(sql) { for (const q of SCHEMA) await sql.query(q); }
export async function store() {
  if (cached) return cached;
  const db = dbUrl();
  if (db) { const {neon} = await import('@neondatabase/serverless'); const sql = neon(db.url); await ensureSchema(sql); cached = neonStore(sql); }
  else if (process.env.PLOTLAND_MEMORY === '1') cached = memoryStore();
  else throw Error('Keine Datenbank eingerichtet.');
  return cached;
}
export const publicPlot = p => p && ({id: p.id, idx: p.idx, px: p.px, py: p.py, name: p.name, owner_name: p.owner_name, tiles: p.tiles || {}, hearts: p.hearts | 0, updated_at: new Date(p.updated_at).toISOString()});

function neonStore(sql) {
  const plotSel = (where) => where;   // nur zur Lesbarkeit
  return {
    async playerByToken(hash) { return (await sql`update pl_players set last_seen=now() where token_hash=${hash} returning *`)[0] || null; },
    async playerById(id) { return (await sql`select * from pl_players where id=${id}`)[0] || null; },
    async join(hash, name, plotName) {
      const [p] = await sql`insert into pl_players (token_hash,name) values (${hash},${name}) returning *`;
      for (let attempt = 0; attempt < 8; attempt++) {
        const n = Number((await sql`select coalesce(max(idx)+1,0) n from pl_plots`)[0].n) + attempt;
        const {px, py} = spiral(n);
        const r = await sql`insert into pl_plots (idx,px,py,owner,name) values (${n},${px},${py},${p.id},${plotName}) on conflict do nothing returning *`;
        if (r[0]) return {player: p, plot: {...r[0], owner_name: p.name}};
      }
      throw Error('Gerade ist viel los – bitte gleich noch einmal versuchen.');
    },
    async plotOfOwner(id) { return (await sql`select t.*, p.name owner_name from pl_plots t join pl_players p on p.id=t.owner where t.owner=${id}`)[0] || null; },
    async plotById(id) { return (await sql`select t.*, p.name owner_name from pl_plots t join pl_players p on p.id=t.owner where t.id=${id}`)[0] || null; },
    async plotsIn(b, since) {
      return since
        ? sql`select t.*, p.name owner_name from pl_plots t join pl_players p on p.id=t.owner where t.px between ${b.px0} and ${b.px1} and t.py between ${b.py0} and ${b.py1} and t.updated_at > ${since}::timestamptz order by t.idx limit 400`
        : sql`select t.*, p.name owner_name from pl_plots t join pl_players p on p.id=t.owner where t.px between ${b.px0} and ${b.px1} and t.py between ${b.py0} and ${b.py1} order by t.idx limit 400`;
    },
    async stats() { const [r] = await sql`select count(*)::int plots, coalesce(max(greatest(abs(px),abs(py))),0)::int ring from pl_plots`; return r; },
    /** Taler/Erfahrung ändern, Taler nie unter 0. Gibt den Spieler zurück oder null. */
    async addCoins(id, coins, xp = 0, extra = {}) {
      const r = extra.last_daily != null
        ? await sql`update pl_players set coins=coins+${coins}, xp=xp+${xp}, last_daily=${extra.last_daily}, streak=${extra.streak} where id=${id} and coins+${coins}>=0 and last_daily<>${extra.last_daily} returning *`
        : await sql`update pl_players set coins=coins+${coins}, xp=xp+${xp} where id=${id} and coins+${coins}>=0 returning *`;
      return r[0] || null;
    },
    /** Felder nur speichern, wenn sich seit dem Lesen nichts geändert hat. */
    async saveTiles(plotId, owner, before, tiles) {
      const r = await sql`update pl_plots set tiles=${JSON.stringify(tiles)}::jsonb, updated_at=now() where id=${plotId} and owner=${owner} and tiles=${JSON.stringify(before)}::jsonb returning *`;
      return r[0] || null;
    },
    async rename(plotId, owner, name) { return (await sql`update pl_plots set name=${name}, updated_at=now() where id=${plotId} and owner=${owner} returning *`)[0] || null; },
    async collect(plotId, owner, before) { return (await sql`update pl_plots set collected_at=now() where id=${plotId} and owner=${owner} and collected_at=${before}::timestamptz returning *`)[0] || null; },
    async heartsToday(playerId, day) { return Number((await sql`select count(*) n from pl_hearts where player_id=${playerId} and day=${day}`)[0].n); },
    async addHeart(plotId, playerId, day) {
      const r = await sql`insert into pl_hearts (plot_id,player_id,day) values (${plotId},${playerId},${day}) on conflict do nothing returning plot_id`;
      if (!r[0]) return null;
      return (await sql`update pl_plots set hearts=hearts+1, updated_at=now() where id=${plotId} returning *`)[0];
    },
    async hasHeart(plotId, playerId, day) { return !!(await sql`select 1 from pl_hearts where plot_id=${plotId} and player_id=${playerId} and day=${day}`)[0]; },
    async event(plotId, text) { await sql`insert into pl_events (plot_id,text) values (${plotId},${text})`; },
    async events(afterId) { return sql`select id, at, plot_id, text from pl_events where id > ${afterId} order by id desc limit 15`; },
  };
}

function memoryStore() {
  const players = new Map(), plots = new Map(), hearts = new Set(), events = [];
  let plotId = 0, evId = 0;
  const withOwner = t => t && {...t, owner_name: players.get(t.owner)?.name};
  const uuid = () => crypto.randomUUID();
  return {
    async playerByToken(hash) { for (const p of players.values()) if (p.token_hash === hash) { p.last_seen = new Date(); return {...p}; } return null; },
    async playerById(id) { const p = players.get(id); return p ? {...p} : null; },
    async join(hash, name, plotName) {
      const p = {id: uuid(), token_hash: hash, name, coins: 300, xp: 0, streak: 0, last_daily: '', created_at: new Date(), last_seen: new Date()}; players.set(p.id, p);
      const n = plots.size, {px, py} = spiral(n);
      const t = {id: ++plotId, idx: n, px, py, owner: p.id, name: plotName, tiles: {}, hearts: 0, collected_at: new Date(), created_at: new Date(), updated_at: new Date()}; plots.set(t.id, t);
      return {player: {...p}, plot: withOwner({...t})};
    },
    async plotOfOwner(id) { for (const t of plots.values()) if (t.owner === id) return withOwner({...t}); return null; },
    async plotById(id) { return withOwner(plots.get(Number(id)) && {...plots.get(Number(id))}); },
    async plotsIn(b, since) { return [...plots.values()].filter(t => t.px >= b.px0 && t.px <= b.px1 && t.py >= b.py0 && t.py <= b.py1 && (!since || t.updated_at > new Date(since))).map(t => withOwner({...t})); },
    async stats() { let ring = 0; for (const t of plots.values()) ring = Math.max(ring, Math.abs(t.px), Math.abs(t.py)); return {plots: plots.size, ring}; },
    async addCoins(id, coins, xp = 0, extra = {}) { const p = players.get(id); if (!p || p.coins + coins < 0) return null; if (extra.last_daily != null) { if (p.last_daily === extra.last_daily) return null; p.last_daily = extra.last_daily; p.streak = extra.streak; } p.coins += coins; p.xp += xp; return {...p}; },
    async saveTiles(id, owner, before, tiles) { const t = plots.get(id); if (!t || t.owner !== owner || JSON.stringify(t.tiles) !== JSON.stringify(before)) return null; t.tiles = tiles; t.updated_at = new Date(); return withOwner({...t}); },
    async rename(id, owner, name) { const t = plots.get(id); if (!t || t.owner !== owner) return null; t.name = name; t.updated_at = new Date(); return withOwner({...t}); },
    async collect(id, owner, before) { const t = plots.get(id); if (!t || t.owner !== owner || +new Date(t.collected_at) !== +new Date(before)) return null; t.collected_at = new Date(); return {...t}; },
    async heartsToday(pid, day) { let n = 0; for (const k of hearts) if (k.endsWith('|' + pid + '|' + day)) n++; return n; },
    async addHeart(plotId, pid, day) { const k = plotId + '|' + pid + '|' + day; if (hearts.has(k)) return null; hearts.add(k); const t = plots.get(plotId); t.hearts++; t.updated_at = new Date(); return {...t}; },
    async hasHeart(plotId, pid, day) { return hearts.has(plotId + '|' + pid + '|' + day); },
    async event(plotId, text) { events.push({id: ++evId, at: new Date(), plot_id: plotId, text}); if (events.length > 200) events.shift(); },
    async events(after) { return events.filter(e => e.id > after).slice(-15).reverse(); },
  };
}
