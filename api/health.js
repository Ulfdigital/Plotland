// Plotland – Prüfseite: Ist die Datenbank eingerichtet und erreichbar? Zeigt nie Passwörter oder Adressen.
import {DB_VARS, dbUrl, ensureSchema} from './_store.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const found = DB_VARS.filter(k => process.env[k]);
  const db = dbUrl();
  const out = {ok: false, einstellungen: found, benutzt: db?.name || null, hinweis: null, node: process.version, at: new Date().toISOString()};
  if (!db) out.hinweis = found.length ? 'Die vorhandene Einstellung enthält keine Datenbank-Adresse (muss mit postgresql:// beginnen).' : 'Es ist keine Datenbank verbunden.';
  else { try { const {neon} = await import('@neondatabase/serverless'); const sql = neon(db.url); await ensureSchema(sql); const r = await sql`select count(*)::int n from pl_plots`; out.ok = true; out.plots = r[0].n; }
    catch (e) { out.hinweis = String(e?.message || e).replace(/postgres(ql)?:\/\/[^\s)]+/g, '[Adresse]').slice(0, 200); } }
  return res.status(200).json(out);
}
