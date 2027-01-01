// Plotland – die Welt lesen. GET /api/world?px0&py0&px1&py1[&since=ISO][&ev=letzte Ereignis-Nummer]
// oder GET /api/world?plot=ID für ein einzelnes Grundstück (geteilte Links).
import {store, publicPlot} from './_store.js';

const int = (v, d) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? n : d; };
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    const db = await store(), q = req.query || {};
    if (q.plot) { const p = await db.plotById(int(q.plot, 0)); res.setHeader('Cache-Control', 'no-store'); return p ? res.status(200).json({plot: publicPlot(p)}) : res.status(404).json({error: 'Grundstück nicht gefunden.'}); }
    const b = {px0: int(q.px0, -3), py0: int(q.py0, -3), px1: int(q.px1, 3), py1: int(q.py1, 3)};
    if (b.px1 - b.px0 > 30) b.px1 = b.px0 + 30; if (b.py1 - b.py0 > 30) b.py1 = b.py0 + 30;
    const since = q.since && !Number.isNaN(Date.parse(q.since)) ? new Date(q.since).toISOString() : null;
    const [plots, stats, events] = await Promise.all([db.plotsIn(b, since), db.stats(), db.events(int(q.ev, 0))]);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({plots: plots.map(publicPlot), stats, events: events.map(e => ({id: Number(e.id), at: new Date(e.at).toISOString(), plot_id: e.plot_id, text: e.text})), now: new Date().toISOString()});
  } catch (e) { console.error('world', e?.message); return res.status(500).json({error: 'Die Welt ist gerade nicht erreichbar.'}); }
}
