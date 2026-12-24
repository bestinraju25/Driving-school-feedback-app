// ALFA Driving School feedback: the server.
// Runs on Cloudflare Workers (free plan) and keeps everything in one D1 database.
// Tables are created on the first request, so there is no SQL to run by hand.

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS instructors (
     id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, role TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
     photo BLOB, photo_v INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS submissions (
     id TEXT PRIMARY KEY, student TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS reviews (
     submission_id TEXT NOT NULL, instructor_id TEXT NOT NULL, rating INTEGER, comment TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]',
     PRIMARY KEY (submission_id, instructor_id))`,
  `CREATE TABLE IF NOT EXISTS office (
     submission_id TEXT PRIMARY KEY, rating INTEGER, tags TEXT NOT NULL, comment TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS images (key TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, v INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS submissions_time ON submissions (created_at)`,
];
const STARTERS = [
  ['jinosh', 'Jinosh', '4W', 'Car instructor'],
  ['sijimon', 'Sijimon', '4W', 'Car instructor'],
  ['anil', 'Anil', '4W', 'Car instructor'],
  ['two-wheeler-1', 'Two-wheeler coach 1', '2W', 'Two-wheeler instructor'],
  ['two-wheeler-2', 'Two-wheeler coach 2', '2W', 'Two-wheeler instructor'],
];
const TAGS = ['Smooth scheduling', 'Friendly staff', 'Quick documentation', 'Clear information', 'Helpful support', 'Clean office'];

// What the owner can restyle: words in two languages, highlights, a colour and two pictures.
const WORDS = ['title', 'intro', 'thanks', 'done'], PICTURES = ['photo', 'logo', 'office'];
const parse = (v, fallback) => { try { return JSON.parse(v) ?? fallback; } catch { return fallback; } };
const tagsOf = s => parse(s.tags, TAGS);
async function look(db, s) {
  const { results } = await db.prepare(`SELECT key, v FROM images`).all();
  return { color: s.color || '', words: parse(s.words, {}), ...Object.fromEntries(results.map(r => [r.key, `/api/image/${r.key}?v=${r.v}`])) };
}

// The same for instructors.
const SKILLS = ['Patient', 'Explains clearly', 'Builds confidence', 'On time', 'Friendly', 'Safe driving'];
const skillsOf = s => parse(s.skills, SKILLS);

class Fail extends Error { constructor(status, message) { super(message); this.status = status; } }
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const text = (v, max) => String(v ?? '').trim().slice(0, max);

let ready;
function prepare(db) {
  ready ??= (async () => {
    await db.batch(SCHEMA.map(q => db.prepare(q)));
    // Databases made before instructors had highlights lack this column.
    const table = await db.prepare(`SELECT sql FROM sqlite_master WHERE name = 'reviews'`).first();
    if (!/\btags\b/.test(table.sql)) await db.prepare(`ALTER TABLE reviews ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'`).run().catch(e => { if (!/duplicate column/i.test(e.message)) throw e; });
    const seeded = await db.prepare(`SELECT 1 FROM settings WHERE key = 'secret'`).first();
    if (!seeded) {
      await db.batch([
        ...STARTERS.map((s, i) => db.prepare(`INSERT OR IGNORE INTO instructors (id, name, category, role, sort) VALUES (?, ?, ?, ?, ?)`).bind(...s, i)),
        db.prepare(`INSERT OR IGNORE INTO settings VALUES ('school', 'ALFA Driving School')`),
        db.prepare(`INSERT OR IGNORE INTO settings VALUES ('secret', ?)`).bind(random(32)),
      ]);
    }
  })().catch(e => { ready = undefined; throw e; });
  return ready;
}

async function settings(db) {
  const { results } = await db.prepare(`SELECT key, value FROM settings`).all();
  return Object.fromEntries(results.map(r => [r.key, r.value]));
}
const put = (db, key, value) =>
  db.prepare(`INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`).bind(key, value);

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Signing with the stored password hash means a password change ends every other session.
const sign = (s, exp) => hmac(s.secret, `session:${exp}:${s.password}`);
async function sessionCookie(s) {
  const exp = Date.now() + 30 * 864e5;
  return { 'Set-Cookie': `alfa_owner=${exp}.${await sign(s, exp)}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=2592000` };
}
async function signedIn(req, s) {
  const [exp, sig] = (/(?:^|;\s*)alfa_owner=([^;]+)/.exec(req.headers.get('Cookie') || '')?.[1] || '').split('.');
  return !!(s.password && sig && Number(exp) > Date.now() && same(sig, await sign(s, exp)));
}

// The browser stretches the password (PBKDF2) and sends only the resulting key, because the
// free plan allows very little CPU per request. The key is hashed again here before storage.
async function hashKey(key, salt) {
  if (!/^[0-9a-f]{64}$/.test(key || '')) throw new Fail(400, 'Enter a password.');
  return `${salt}:${await hmac(salt, key)}`;
}
const checkKey = async (key, stored) => same(await hashKey(key, stored.split(':')[0]), stored);

// Counts attempts per visitor. Addresses are stored only as a keyed hash and cleared afterwards.
async function limit(db, req, s, what, max, minutes) {
  const now = Date.now();
  const key = what + ':' + (await hmac(s.secret, req.headers.get('CF-Connecting-IP') || 'local')).slice(0, 32);
  const [, row] = await db.batch([
    db.prepare(`DELETE FROM hits WHERE until < ?`).bind(now),
    db.prepare(`INSERT INTO hits VALUES (?, 1, ?) ON CONFLICT (key) DO UPDATE SET n = n + 1 RETURNING n`).bind(key, now + minutes * 6e4),
  ]);
  if (row.results[0].n > max) throw new Fail(429, 'Too many attempts. Please wait a few minutes and try again.');
}

// What someone teaches, as a list such as "4W,2W"; empty for office staff.
const KINDS = ['4W', '2W', '3W', 'HV'];
// The titles the app used to fill in by itself count as no title.
const title = role => ['Car instructor', 'Two-wheeler instructor'].includes(role) ? '' : role;
// active: 1 shown to students, 0 hidden, -1 removed (kept only so that past results still have a name).
const person = r => ({ id: r.id, name: r.name, category: r.category, role: title(r.role), active: r.active === 1, removed: r.active === -1, cut: !!r.cut, photo: r.photo_v ? `/api/photo/${r.id}?v=${r.photo_v}` : '' });
// A cut-out (PNG or WebP) is recognised by its first byte; a JPEG starts with FF.
const PEOPLE = `SELECT id, name, category, role, active, photo_v, photo IS NOT NULL AND hex(substr(photo, 1, 1)) <> 'FF' AS cut FROM instructors`;

function rating(v) {
  if (v === null || v === undefined) return null;
  if (!Number.isInteger(v) || v < 1 || v > 10) throw new Fail(400, 'Ratings go from 1 to 10.');
  return v;
}

async function submit(db, body, s, ctx) {
  const list = Array.isArray(body.reviews) ? body.reviews.slice(0, 40) : [];
  const seen = new Map();
  for (const r of list) {
    const clean = { id: text(r?.id, 64), rating: rating(r?.rating), comment: text(r?.comment, 1000), tags: skillsOf(s).filter(t => r?.tags?.includes?.(t)) };
    if (clean.rating || clean.comment || clean.tags.length) seen.set(clean.id, clean);
  }
  const reviews = [...seen.values()];
  let office = null;
  if (body.office) {
    const o = { rating: rating(body.office.rating), comment: text(body.office.comment, 1000), tags: tagsOf(s).filter(t => body.office.tags?.includes?.(t)) };
    if (o.rating || o.comment || o.tags.length) office = o;
  }
  if (!reviews.length && !office) throw new Fail(400, 'Add a rating or a comment first.');

  const { results } = await db.prepare(`${PEOPLE} WHERE active = 1`).all();
  const names = new Map(results.map(r => [r.id, r.name]));
  if (reviews.some(r => !names.has(r.id))) throw new Fail(409, 'The instructor list has changed. Please reload the page.');

  const id = random(8), student = text(body.student, 80);
  // One batch is one transaction: feedback is saved whole or not at all.
  await db.batch([
    db.prepare(`INSERT INTO submissions VALUES (?, ?, ?)`).bind(id, student, Date.now()),
    ...reviews.map(r => db.prepare(`INSERT INTO reviews (submission_id, instructor_id, rating, comment, tags) VALUES (?, ?, ?, ?, ?)`).bind(id, r.id, r.rating, r.comment, JSON.stringify(r.tags))),
    ...(office ? [db.prepare(`INSERT INTO office VALUES (?, ?, ?, ?)`).bind(id, office.rating, JSON.stringify(office.tags), office.comment)] : []),
  ]);

  if (s.tg_token && s.tg_chat) {
    const line = (name, r) => `${name}: ${r.rating ? r.rating + '/10' : 'no rating'}${r.tags.length ? '\n' + r.tags.join(', ') : ''}${r.comment ? '\n' + r.comment : ''}`;
    const parts = [`New feedback from ${student || 'a student (no name)'}`, ...reviews.map(r => line(names.get(r.id), r))];
    if (office) parts.push(line('Office', office));
    ctx.waitUntil(telegram(s.tg_token, 'sendMessage', { chat_id: s.tg_chat, text: parts.join('\n\n').slice(0, 4000) }).catch(e => console.error('Telegram:', e.message)));
  }
}

async function telegram(token, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) throw new Fail(400, 'Telegram did not accept that. Check the bot token and try again.');
  return d.result;
}

async function dashboard(db, s) {
  const [people, scores, totals, subs, revs, office] = (await db.batch([
    db.prepare(`${PEOPLE} ORDER BY sort, name`),
    db.prepare(`SELECT instructor_id id, COUNT(*) n, AVG(rating) avg FROM reviews GROUP BY instructor_id`),
    db.prepare(`SELECT (SELECT COUNT(*) FROM submissions) total, (SELECT AVG(rating) FROM reviews) avg,
                       (SELECT AVG(rating) FROM office) officeAvg, (SELECT COUNT(*) FROM office) officeCount`),
    db.prepare(`SELECT * FROM submissions ORDER BY created_at DESC LIMIT 300`),
    db.prepare(`SELECT * FROM reviews WHERE submission_id IN (SELECT id FROM submissions ORDER BY created_at DESC LIMIT 300)`),
    db.prepare(`SELECT * FROM office WHERE submission_id IN (SELECT id FROM submissions ORDER BY created_at DESC LIMIT 300)`),
  ])).map(r => r.results);
  const by = new Map(subs.map(x => [x.id, { id: x.id, student: x.student, at: x.created_at, reviews: [], office: null }]));
  for (const r of revs) by.get(r.submission_id)?.reviews.push({ id: r.instructor_id, rating: r.rating, comment: r.comment, tags: parse(r.tags, []) });
  for (const o of office) { const x = by.get(o.submission_id); if (x) x.office = { rating: o.rating, comment: o.comment, tags: JSON.parse(o.tags) }; }
  const score = new Map(scores.map(x => [x.id, x]));
  return {
    school: s.school, telegram: !!(s.tg_token && s.tg_chat), ...totals[0], feedback: [...by.values()],
    people: people.map(p => ({ ...person(p), count: score.get(p.id)?.n || 0, avg: score.get(p.id)?.avg ?? null })),
  };
}

// Everything the Results page needs for one period: each person's reviews per day (also for the
// period before, to compare), highlights counted, and their best and lowest rated comments.
async function periodStats(db, q) {
  const [from, to, before] = ['from', 'to', 'before'].map(k => Number(q.get(k)));
  if (![from, to, before].every(Number.isInteger) || before > from || from > to || to - before > 800) throw new Fail(400, 'Choose another period.');
  const ms = day => day * 864e5 - 198e5; // a day starts at midnight in India
  const rows = `submissions s JOIN (SELECT submission_id, instructor_id id, rating, comment, tags FROM reviews
      UNION ALL SELECT submission_id, 'office', rating, comment, tags FROM office) r ON r.submission_id = s.id`;
  const within = `s.created_at >= ? AND s.created_at < ?`;
  const [days, tags, comments, students] = (await db.batch([
    db.prepare(`SELECT r.id, CAST((s.created_at + 19800000) / 86400000 AS INTEGER) day, COUNT(*) n, COUNT(r.rating) rated, SUM(r.rating) sum
      FROM ${rows} WHERE ${within} GROUP BY 1, 2`).bind(ms(before), ms(to + 1)),
    db.prepare(`SELECT r.id, j.value tag, COUNT(*) n FROM ${rows}, json_each(r.tags) j WHERE ${within} GROUP BY 1, 2 ORDER BY n DESC, tag`).bind(ms(from), ms(to + 1)),
    db.prepare(`SELECT id, comment, rating, student FROM (SELECT r.id, r.comment, r.rating, s.student,
        ROW_NUMBER() OVER (PARTITION BY r.id ORDER BY r.rating DESC, s.created_at DESC) best,
        ROW_NUMBER() OVER (PARTITION BY r.id ORDER BY COALESCE(r.rating, 11), s.created_at DESC) lowest
      FROM ${rows} WHERE ${within} AND r.comment <> '') WHERE best <= 3 OR lowest <= 2 ORDER BY best`).bind(ms(from), ms(to + 1)),
    db.prepare(`SELECT COUNT(*) n FROM submissions s WHERE ${within}`).bind(ms(from), ms(to + 1)),
  ])).map(r => r.results);
  return { days, tags, comments, students: students[0].n };
}

// Someone with reviews is only marked as removed; without any, nothing needs to be kept.
async function removePerson(db, id) {
  const used = await db.prepare(`SELECT 1 FROM reviews WHERE instructor_id = ? LIMIT 1`).bind(id).first();
  await db.prepare(used ? `UPDATE instructors SET active = -1 WHERE id = ?` : `DELETE FROM instructors WHERE id = ?`).bind(id).run();
}

async function exportCsv(db) {
  const { results } = await db.prepare(`
    SELECT s.created_at t, s.student, i.name about, r.rating, r.comment, r.tags FROM reviews r
      JOIN submissions s ON s.id = r.submission_id LEFT JOIN instructors i ON i.id = r.instructor_id
    UNION ALL
    SELECT s.created_at, s.student, 'Office', o.rating, o.comment, o.tags FROM office o JOIN submissions s ON s.id = o.submission_id
    ORDER BY t DESC`).all();
  // A leading apostrophe stops a spreadsheet from running text that looks like a formula.
  const cell = v => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = results.map(r => [new Date(r.t + 198e5).toISOString().slice(0, 16).replace('T', ' '), r.student, r.about, r.rating, r.comment, r.tags ? JSON.parse(r.tags).join(', ') : '']);
  const csv = '\ufeff' + [['Date (IST)', 'Student', 'About', 'Rating', 'Comment', 'Highlights'], ...rows].map(r => r.map(cell).join(',')).join('\r\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="alfa-feedback.csv"', 'Cache-Control': 'no-store' } });
}

function picture(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new Fail(400, 'That photo could not be read.');
  return { type: m[1], data: Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)) };
}

// Saves only the parts that were sent. An empty picture goes back to the original one.
async function saveLook(db, b) {
  const jobs = [];
  if ('school' in b) jobs.push(put(db, 'school', text(b.school, 60) || 'ALFA Driving School'));
  if ('color' in b) {
    if (b.color && !/^#[0-9a-f]{6}$/.test(b.color)) throw new Fail(400, 'Choose one of the colours.');
    jobs.push(put(db, 'color', b.color || ''));
  }
  if (b.words) jobs.push(put(db, 'words', JSON.stringify(Object.fromEntries(['en', 'ml'].map(l => [l, Object.fromEntries(WORDS.map(w => [w, text(b.words[l]?.[w], 160)]).filter(x => x[1]))])))));
  for (const key of ['tags', 'skills']) if (Array.isArray(b[key])) {
    const list = [...new Set(b[key].map(t => text(t, 40)).filter(Boolean))].slice(0, 12);
    jobs.push(list.length ? put(db, key, JSON.stringify(list)) : db.prepare(`DELETE FROM settings WHERE key = ?`).bind(key));
  }
  for (const key of PICTURES) if (key in b) {
    const p = b[key] && picture(b[key]);
    jobs.push(p ? db.prepare(`INSERT INTO images VALUES (?, ?, ?, ?) ON CONFLICT (key) DO UPDATE SET type = excluded.type, data = excluded.data, v = excluded.v`).bind(key, p.type, p.data, Date.now())
      : db.prepare(`DELETE FROM images WHERE key = ?`).bind(key));
  }
  if (jobs.length) await db.batch(jobs);
}

async function savePerson(db, id, b) {
  const name = text(b.name, 60);
  if (!name) throw new Fail(400, 'Enter a name.');
  const chosen = String(b.category ?? '').split(','), category = KINDS.filter(k => chosen.includes(k)).join(',');
  const role = title(text(b.role, 60));
  const photo = b.photo ? picture(b.photo).data : null;
  const active = b.active === false ? 0 : 1;
  if (id) {
    const r = await db.prepare(`UPDATE instructors SET name = ?, category = ?, role = ?, active = ? WHERE id = ?`).bind(name, category, role, active, id).run();
    if (!r.meta.changes) throw new Fail(404, 'That instructor no longer exists.');
  } else {
    id = random(8);
    await db.prepare(`INSERT INTO instructors (id, name, category, role, active, sort) VALUES (?, ?, ?, ?, ?, (SELECT COUNT(*) FROM instructors))`).bind(id, name, category, role, active).run();
  }
  if (photo) await db.prepare(`UPDATE instructors SET photo = ?, photo_v = ? WHERE id = ?`).bind(photo, Date.now(), id).run();
}

async function api(req, env, ctx) {
  const url = new URL(req.url), path = url.pathname.slice(4), at = `${req.method} ${path}`, db = env.DB;
  if (req.method !== 'GET' && req.headers.get('Origin') !== url.origin) throw new Fail(403, 'Request refused.');
  if (Number(req.headers.get('Content-Length')) > 15e5) throw new Fail(413, 'That is too large.');
  await prepare(db);

  const photo = /^GET \/photo\/([\w-]+)$/.exec(at);
  if (photo) {
    const r = await db.prepare(`SELECT photo FROM instructors WHERE id = ?`).bind(photo[1]).first();
    if (!r?.photo) throw new Fail(404, 'No photo.');
    const bytes = new Uint8Array(r.photo), type = { 0x89: 'image/png', 0x52: 'image/webp' }[bytes[0]] || 'image/jpeg';
    return new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  }

  const image = /^GET \/image\/(photo|logo|office)$/.exec(at);
  if (image) {
    const r = await db.prepare(`SELECT type, data FROM images WHERE key = ?`).bind(image[1]).first();
    if (!r) throw new Fail(404, 'No image.');
    return new Response(new Uint8Array(r.data), { headers: { 'Content-Type': r.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  }

  const s = await settings(db);
  const body = req.method === 'GET' ? {} : (await req.json().catch(() => null)) || {};

  if (at === 'GET /start') {
    const { results } = await db.prepare(`${PEOPLE} WHERE active = 1 ORDER BY sort, name`).all();
    return json({ school: s.school, people: results.map(person), tags: tagsOf(s), skills: skillsOf(s), look: await look(db, s) });
  }
  if (at === 'POST /feedback') {
    await limit(db, req, s, 'feedback', 40, 60); // generous: a whole class may share one Wi-Fi
    await submit(db, body, s, ctx);
    return json({ ok: true }, 201);
  }
  if (at === 'GET /owner/state') return json({ school: s.school, look: await look(db, s), setup: !s.password, signedIn: await signedIn(req, s) });
  if (at === 'POST /owner/setup') {
    const hash = await hashKey(body.key, random(16));
    const r = await db.prepare(`INSERT OR IGNORE INTO settings VALUES ('password', ?)`).bind(hash).run();
    if (!r.meta.changes) throw new Fail(409, 'A password is already set. Sign in instead.');
    return json({ ok: true }, 200, await sessionCookie({ ...s, password: hash }));
  }
  if (at === 'POST /owner/login') {
    await limit(db, req, s, 'login', 8, 15);
    if (!s.password || !(await checkKey(body.key, s.password))) throw new Fail(401, 'Wrong password.');
    return json({ ok: true }, 200, await sessionCookie(s));
  }
  if (at === 'POST /owner/logout') return json({ ok: true }, 200, { 'Set-Cookie': 'alfa_owner=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0' });

  if (!path.startsWith('/owner/')) throw new Fail(404, 'Not found.');
  if (!(await signedIn(req, s))) throw new Fail(401, 'Please sign in again.');

  if (at === 'GET /owner/period') return json(await periodStats(db, url.searchParams));
  if (at === 'GET /owner/data') return json({ ...await dashboard(db, s), tags: tagsOf(s), skills: skillsOf(s), look: await look(db, s) });
  if (at === 'GET /owner/export.csv') return exportCsv(db);
  if (at === 'POST /owner/people') { await savePerson(db, null, body); return json({ ok: true }, 201); }
  const one = /^(PUT|DELETE) \/owner\/(people|feedback)\/([\w-]+)$/.exec(at);
  if (one?.[1] === 'PUT' && one[2] === 'people') { await savePerson(db, one[3], body); return json({ ok: true }); }
  if (one?.[1] === 'DELETE' && one[2] === 'people') { await removePerson(db, one[3]); return json({ ok: true }); }
  if (one?.[1] === 'DELETE' && one[2] === 'feedback') {
    await db.batch([['submissions', 'id'], ['reviews', 'submission_id'], ['office', 'submission_id']].map(([t, c]) => db.prepare(`DELETE FROM ${t} WHERE ${c} = ?`).bind(one[3])));
    return json({ ok: true });
  }
  if (at === 'POST /owner/look') { await saveLook(db, body); return json({ ok: true }); }
  if (at === 'POST /owner/password') {
    await limit(db, req, s, 'login', 8, 15);
    if (!(await checkKey(body.old, s.password))) throw new Fail(400, 'The current password is wrong.');
    const password = await hashKey(body.key, random(16));
    await put(db, 'password', password).run();
    return json({ ok: true }, 200, await sessionCookie({ ...s, password }));
  }
  if (at === 'POST /owner/telegram') {
    const token = text(body.token, 100);
    if (!/^\d+:[\w-]{30,}$/.test(token)) throw new Fail(400, 'That does not look like a bot token.');
    const updates = await telegram(token, 'getUpdates', {});
    const chat = updates.map(u => u.message?.chat).filter(c => c?.type === 'private').pop();
    if (!chat) throw new Fail(400, 'Open your bot in Telegram, send it "hi", then press Connect again.');
    await telegram(token, 'sendMessage', { chat_id: chat.id, text: `${s.school}: connected. New feedback will arrive here.` });
    await db.batch([put(db, 'tg_token', token), put(db, 'tg_chat', String(chat.id))]);
    return json({ ok: true });
  }
  if (at === 'DELETE /owner/telegram') {
    await db.prepare(`DELETE FROM settings WHERE key IN ('tg_token', 'tg_chat')`).run();
    return json({ ok: true });
  }
  throw new Fail(404, 'Not found.');
}

export default {
  async fetch(req, env, ctx) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      return await api(req, env, ctx);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
