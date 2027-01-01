// Plotland – Prüfseite: Ist die Datenbank eingerichtet und erreichbar? Zeigt nie Passwörter oder Adressen.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const out = {ok: false, db: process.env.DATABASE_URL ? 'eingerichtet' : 'fehlt', node: process.version, at: new Date().toISOString()};
  if (process.env.DATABASE_URL) {
    const u = (() => { try { return new URL(process.env.DATABASE_URL); } catch { return null; } })();
    out.format = u && /^postgres(ql)?:$/.test(u.protocol) ? 'ok' : 'falsch (muss mit postgresql:// beginnen)';
    out.host = u ? u.hostname.replace(/^([^.]{0,12}).*?(\.[a-z-]+\.aws\.neon\.tech)?$/, '$1…$2') : null;
    try { const {neon} = await import('@neondatabase/serverless'); const sql = neon(process.env.DATABASE_URL); const r = await sql`select count(*)::int n from pl_plots`; out.ok = true; out.plots = r[0].n; }
    catch (e) { out.error = String(e?.message || e).replace(/postgres(ql)?:\/\/[^\s]+/g, '[Adresse]').slice(0, 200); }
  }
  return res.status(200).json(out);
}
