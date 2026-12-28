// Cloudflare Pages worker: page files plus a small API on a D1 database.
// The family page is opened with a private link; only the hash of its key is kept here.
const KEY_HASH = '__KEY_HASH__';
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const FIELDS = { mother_ml: 40, father_ml: 40, mother_en: 40, father_en: 40, date: 60, place: 120, note: 300, qr_line: 60 };
let ready;
const setup = db => ready ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS guesses (id TEXT PRIMARY KEY, guest TEXT NOT NULL, guess TEXT NOT NULL, boy TEXT NOT NULL, girl TEXT NOT NULL, wish TEXT NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)')
]).catch(e => { ready = null; throw e; });
const info = async db => Object.fromEntries((await db.prepare('SELECT k, v FROM settings').all()).results.filter(r => r.k in FIELDS).map(r => [r.k, r.v]));
async function isFamily(req) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(req.headers.get('x-key') || ''));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') === KEY_HASH;
}
async function results(db) {
  const { results: c } = await db.prepare('SELECT guess, COUNT(*) n FROM guesses GROUP BY guess').all();
  const n = g => c.find(r => r.guess === g)?.n || 0;
  const names = async col => (await db.prepare(`SELECT ${col} name, COUNT(*) n FROM guesses WHERE ${col} <> '' GROUP BY lower(${col}) ORDER BY n DESC, MAX(at) DESC LIMIT 14`).all()).results;
  return { boy: n('boy'), girl: n('girl'), boyNames: await names('boy'), girlNames: await names('girl') };
}
async function api(req, env, path) {
  const db = env.DB, m = req.method; await setup(db);
  if (path === '/api/info' && m === 'GET') return json(await info(db));
  if (path === '/api/results' && m === 'GET') return json(await results(db));
  if (path === '/api/guess' && m === 'POST') {
    const b = JSON.parse((await req.text()).slice(0, 4000));
    const id = clean(b.id, 40), guest = clean(b.guest, 40), guess = b.guess;
    if (!/^[\w-]{16,40}$/.test(id) || !guest || !['boy', 'girl'].includes(guess)) return json({ error: 'incomplete' }, 400);
    if ((await db.prepare('SELECT COUNT(*) n FROM guesses').first()).n >= 5000) return json({ error: 'full' }, 429);
    await db.prepare('INSERT INTO guesses VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET guest=excluded.guest, guess=excluded.guess, boy=excluded.boy, girl=excluded.girl, wish=excluded.wish')
      .bind(id, guest, guess, clean(b.boy, 40), clean(b.girl, 40), clean(b.wish, 300), Date.now()).run();
    return json(await results(db));
  }
  if (path.startsWith('/api/family')) {
    if (!await isFamily(req)) return json({ error: 'key' }, 403);
    if (path === '/api/family' && m === 'GET') return json({ info: await info(db), ...await results(db), list: (await db.prepare('SELECT id, guest, guess, boy, girl, wish, at FROM guesses ORDER BY at DESC').all()).results });
    if (path === '/api/family' && m === 'PUT') {
      const b = await req.json();
      await db.batch(Object.keys(FIELDS).map(k => db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, clean(b[k], FIELDS[k]))));
      return json(await info(db));
    }
    const id = path.slice('/api/family/'.length);
    if (m === 'PUT') {
      const b = await req.json(), guest = clean(b.guest, 40);
      if (!guest || !['boy', 'girl'].includes(b.guess)) return json({ error: 'incomplete' }, 400);
      await db.prepare('UPDATE guesses SET guest=?, guess=?, boy=?, girl=?, wish=? WHERE id=?').bind(guest, b.guess, clean(b.boy, 40), clean(b.girl, 40), clean(b.wish, 300), id).run();
      return json({ ok: true });
    }
    if (m === 'DELETE' && id === 'all') { await db.prepare('DELETE FROM guesses').run(); return json({ ok: true }); }
    if (m === 'DELETE') { await db.prepare('DELETE FROM guesses WHERE id=?').bind(id).run(); return json({ ok: true }); }
  }
  return json({ error: 'not found' }, 404);
}
export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await api(req, env, path); } catch (e) { console.error(e); return json({ error: 'server' }, 500); }
  }
};
