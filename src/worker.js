// Cloudflare Pages worker: page files plus a small API on a D1 database.
// The family page is opened with a private link; only the hash of its key is kept here.
const KEY_HASH = '__KEY_HASH__';
const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const FIELDS = { mother_ml: 40, father_ml: 40, mother_en: 40, father_en: 40, date: 60, place: 120, note: 300, qr_line: 60 };
const PART = 1e6, MAX_SOUND = 8e6;
let ready;
const setup = db => ready ??= db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS guesses (id TEXT PRIMARY KEY, guest TEXT NOT NULL, guess TEXT NOT NULL, boy TEXT NOT NULL, girl TEXT NOT NULL, wish TEXT NOT NULL, at INTEGER NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS sounds (k TEXT, part INTEGER, data BLOB NOT NULL, PRIMARY KEY (k, part))'),
  db.prepare('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)')
]).catch(e => { ready = null; throw e; });
const info = async db => Object.fromEntries((await db.prepare('SELECT k, v FROM settings').all()).results.filter(r => r.k in FIELDS || r.k.startsWith('sound_')).map(r => [r.k, r.v]));
async function isFamily(req) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(req.headers.get('x-key') || ''));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('') === KEY_HASH;
}
// The database is far from the guests, so everything a request needs goes there in one trip.
const TALLY = ["SELECT guess, COUNT(*) n FROM guesses GROUP BY guess", ...['boy', 'girl'].map(c => `SELECT ${c} name, COUNT(*) n FROM guesses WHERE ${c} <> '' GROUP BY lower(${c}) ORDER BY n DESC, MAX(at) DESC LIMIT 40`)];
const tally = ([c, b, g]) => { const n = x => c.results.find(r => r.guess === x)?.n || 0; return { boy: n('boy'), girl: n('girl'), boyNames: b.results, girlNames: g.results }; };
async function trip(db, first = []) {
  const run = () => db.batch([...first, ...TALLY.map(q => db.prepare(q))]);
  const out = await run().catch(async e => { if (!/no such table/.test(e.message)) throw e; await setup(db); return run(); });
  return { first: out.slice(0, first.length), ...tally(out.slice(first.length)) };
}
const results = async db => { const { first, ...r } = await trip(db); return r; };
async function api(req, env, path) {
  const db = env.DB, m = req.method;
  if (path === '/api/info' && m === 'GET') { await setup(db); return json(await info(db)); }
  const snd = path.match(/^\/api\/(family\/)?sound\/(music|bee)$/);
  if (snd && !snd[1] && m === 'GET') { // the version in the address changes with every new file, so phones may keep it
    const { results: p } = await db.prepare('SELECT data FROM sounds WHERE k=? ORDER BY part').bind(snd[2]).all();
    return p.length ? new Response(new Blob(p.map(r => new Uint8Array(r.data))), { headers: { 'content-type': 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable' } }) : json({ error: 'not found' }, 404);
  }
  if (path === '/api/results' && m === 'GET') return json(await results(db));
  if (path === '/api/guess' && m === 'POST') {
    const b = JSON.parse((await req.text()).slice(0, 4000));
    const id = clean(b.id, 40), guest = clean(b.guest, 40), guess = b.guess;
    if (!/^[\w-]{16,40}$/.test(id) || !guest || !['boy', 'girl'].includes(guess)) return json({ error: 'incomplete' }, 400);
    const { first: [w], ...r } = await trip(db, [db.prepare('INSERT INTO guesses SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM guesses) < 5000 ON CONFLICT(id) DO UPDATE SET guest=excluded.guest, guess=excluded.guess, boy=excluded.boy, girl=excluded.girl, wish=excluded.wish')
      .bind(id, guest, guess, clean(b.boy, 40), clean(b.girl, 40), clean(b.wish, 300), Date.now())]);
    return w.meta.changes ? json(r) : json({ error: 'full' }, 429);
  }
  if (path.startsWith('/api/family')) {
    if (!await isFamily(req)) return json({ error: 'key' }, 403);
    await setup(db);
    if (path === '/api/family' && m === 'GET') return json({ info: await info(db), ...await results(db), list: (await db.prepare('SELECT id, guest, guess, boy, girl, wish, at FROM guesses ORDER BY at DESC').all()).results });
    if (path === '/api/family' && m === 'PUT') {
      const b = await req.json();
      await db.batch(Object.keys(FIELDS).map(k => db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').bind(k, clean(b[k], FIELDS[k]))));
      return json(await info(db));
    }
    if (snd && (m === 'PUT' || m === 'DELETE')) {
      const k = snd[2], buf = m === 'PUT' ? await req.arrayBuffer() : null; if (buf && (!buf.byteLength || buf.byteLength > MAX_SOUND)) return json({ error: 'size' }, 413);
      const todo = [db.prepare('DELETE FROM sounds WHERE k=?').bind(k), db.prepare('DELETE FROM settings WHERE k=?').bind('sound_' + k)];
      if (buf) { for (let i = 0; i * PART < buf.byteLength; i++) todo.push(db.prepare('INSERT INTO sounds VALUES (?,?,?)').bind(k, i, buf.slice(i * PART, (i + 1) * PART))); todo.push(db.prepare('INSERT INTO settings VALUES (?,?)').bind('sound_' + k, Date.now().toString(36))); }
      await db.batch(todo); return json(await info(db));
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
