// Driving school feedback: the server for every school in the portal.
//   /alfa          student page of the school "alfa"      /api/s/alfa/...
//   /alfa/admin    that school's owner page               /api/s/alfa/owner/...
//   /portal        the portal admin, who adds schools     /api/portal/...
// Every query about a school names that school, so one owner can never reach another's data.
// Runs on Cloudflare Workers (free plan) and keeps everything in one D1 database.
// Tables are created on the first request, so there is no SQL to run by hand.

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS portal (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS schools (slug TEXT PRIMARY KEY, active INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS school_settings (school TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (school, key))`,
  `CREATE TABLE IF NOT EXISTS school_images (school TEXT NOT NULL, key TEXT NOT NULL, type TEXT NOT NULL, data BLOB NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (school, key))`,
  `CREATE TABLE IF NOT EXISTS instructors (
     id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, role TEXT NOT NULL,
     active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
     photo BLOB, photo_v INTEGER NOT NULL DEFAULT 0, school TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS submissions (
     id TEXT PRIMARY KEY, student TEXT NOT NULL, created_at INTEGER NOT NULL, school TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS reviews (
     submission_id TEXT NOT NULL, instructor_id TEXT NOT NULL, rating INTEGER, comment TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '[]',
     PRIMARY KEY (submission_id, instructor_id))`,
  `CREATE TABLE IF NOT EXISTS office (
     submission_id TEXT PRIMARY KEY, rating INTEGER, tags TEXT NOT NULL, comment TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`,
];
// The app began as a single-school app for ALFA. Its data becomes the school "alfa"; the old
// settings and images tables are copied, not moved, and stay behind as a backup.
const MOVE_ALFA = [
  `ALTER TABLE submissions ADD COLUMN school TEXT NOT NULL DEFAULT 'alfa'`,
  `ALTER TABLE instructors ADD COLUMN school TEXT NOT NULL DEFAULT 'alfa'`,
  `INSERT OR IGNORE INTO schools SELECT 'alfa', 1, COALESCE(MIN(created_at), CAST(strftime('%s') AS INTEGER) * 1000) FROM submissions`,
  `INSERT OR IGNORE INTO school_settings SELECT 'alfa', key, value FROM settings`,
  `INSERT OR IGNORE INTO school_images SELECT 'alfa', key, type, data, v FROM images`,
];
// Names that cannot be a school's address, because the portal uses them itself.
const RESERVED = ['api', 'admin', 'portal', 'school', 'owner', 'index', 'cutout', 'www', 'login', 'help', 's'];
const TAGS = ['Smooth scheduling', 'Friendly staff', 'Quick documentation', 'Clear information', 'Helpful support', 'Clean office'];

// What the owner can restyle: words in two languages, highlights, a colour and two pictures.
const WORDS = ['title', 'intro', 'thanks', 'done'], PICTURES = ['photo', 'logo', 'office'];
const parse = (v, fallback) => { try { return JSON.parse(v) ?? fallback; } catch { return fallback; } };
const tagsOf = s => parse(s.tags, TAGS);
async function look(db, s) {
  const { results } = await db.prepare(`SELECT key, v FROM school_images WHERE school = ?`).bind(s.slug).all();
  return { color: s.color || '', words: parse(s.words, {}), ...Object.fromEntries(results.map(r => [r.key, `/api/s/${s.slug}/image/${r.key}?v=${r.v}`])) };
}

// The same for instructors.
const SKILLS = ['Patient', 'Explains clearly', 'Builds confidence', 'On time', 'Friendly', 'Safe driving'];
const skillsOf = s => parse(s.skills, SKILLS);

class Fail extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const text = (v, max) => String(v ?? '').trim().slice(0, max);

let ready;
function prepare(db) {
  ready ??= (async () => {
    const old = await db.prepare(`SELECT sql FROM sqlite_master WHERE name = 'submissions'`).first();
    await db.batch(SCHEMA.map(q => db.prepare(q)));
    // One batch is one transaction. If two copies of the server start together, the second one's fails harmlessly.
    if (old && !/\bschool\b/.test(old.sql)) await db.batch(MOVE_ALFA.map(q => db.prepare(q))).catch(e => { if (!/duplicate column/i.test(e.message)) throw e; });
    // Databases made before students gave a phone number.
    if (old && !/\bphone\b/.test(old.sql)) await db.prepare(`ALTER TABLE submissions ADD COLUMN phone TEXT NOT NULL DEFAULT ''`).run().catch(e => { if (!/duplicate column/i.test(e.message)) throw e; });
    await db.batch([
      db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS submissions_phone ON submissions (school, phone) WHERE phone <> ''`), // one feedback per number
      db.prepare(`CREATE INDEX IF NOT EXISTS submissions_school ON submissions (school, created_at)`),
      db.prepare(`CREATE INDEX IF NOT EXISTS instructors_school ON instructors (school)`),
      db.prepare(`INSERT OR IGNORE INTO portal VALUES ('secret', ?)`).bind(random(32)),
    ]);
  })().catch(e => { ready = undefined; throw e; });
  return ready;
}

const pairs = rows => Object.fromEntries(rows.map(r => [r.key, r.value]));
// A school with its settings, or undefined. `slug` is its address, such as "alfa".
async function school(db, slug) {
  const [found, rows] = await db.batch([
    db.prepare(`SELECT slug, active FROM schools WHERE slug = ?`).bind(slug),
    db.prepare(`SELECT key, value FROM school_settings WHERE school = ?`).bind(slug),
  ]);
  return found.results[0] && { ...pairs(rows.results), slug, active: !!found.results[0].active };
}
const portalSettings = async db => ({ ...pairs((await db.prepare(`SELECT key, value FROM portal`).all()).results), slug: 'portal' });
const put = (db, s, key, value) =>
  db.prepare(`INSERT INTO school_settings VALUES (?, ?, ?) ON CONFLICT (school, key) DO UPDATE SET value = excluded.value`).bind(s.slug, key, value);
const drop = (db, s, key) => db.prepare(`DELETE FROM school_settings WHERE school = ? AND key = ?`).bind(s.slug, key);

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
// Each school has its own cookie, and so has the portal. A slug never contains "_".
const cookie = (s, value, age) => ({ 'Set-Cookie': `${s.slug}_owner=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${age}` });
async function sessionCookie(s) {
  const exp = Date.now() + 30 * 864e5;
  return cookie(s, `${exp}.${await sign(s, exp)}`, 2592000);
}
async function signedIn(req, s) {
  const found = (req.headers.get('Cookie') || '').split(/;\s*/).find(c => c.startsWith(s.slug + '_owner='));
  const [exp, sig] = (found?.split('=')[1] || '').split('.');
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
  const key = `${s.slug}:${what}:` + (await hmac(s.secret, req.headers.get('CF-Connecting-IP') || 'local')).slice(0, 32);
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
const person = s => r => ({ id: r.id, name: r.name, category: r.category, role: title(r.role), active: r.active === 1, removed: r.active === -1, cut: !!r.cut, photo: r.photo_v ? `/api/s/${s.slug}/photo/${r.id}?v=${r.photo_v}` : '' });
// A cut-out (PNG or WebP) is recognised by its first byte; a JPEG starts with FF.
const PEOPLE = `SELECT id, name, category, role, active, photo_v, photo IS NOT NULL AND hex(substr(photo, 1, 1)) <> 'FF' AS cut FROM instructors WHERE school = ?`;

function rating(v) {
  if (v === null || v === undefined) return null;
  if (!Number.isInteger(v) || v < 1 || v > 10) throw new Fail(400, 'Ratings go from 1 to 10.');
  return v;
}

// Ten digits, however the number was typed: 98470 12345, 098470..., +91 98470...
const phoneOf = v => /^(?:0|91|0091)?([6-9]\d{9})$/.exec(String(v ?? '').replace(/\D/g, ''))?.[1] || '';

async function submit(db, body, s, ctx) {
  // Either a name and a number, or neither.
  const student = text(body.student, 80), phone = phoneOf(body.phone);
  if (student && !phone) throw new Fail(400, 'Add your phone number, or send it without a name. If you see no box for it, reload the page.');
  if (phone && !student) throw new Fail(400, 'Add your name.');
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

  const { results } = await db.prepare(`${PEOPLE} AND active = 1`).bind(s.slug).all();
  const names = new Map(results.map(r => [r.id, r.name]));
  if (reviews.some(r => !names.has(r.id))) throw new Fail(409, 'The instructor list has changed. Please reload the page.');

  const id = random(8);
  // A student who sends again with "replace" takes the earlier feedback from this number away first.
  const replace = body.replace === true && !!phone;
  // One batch is one transaction: feedback is saved whole or not at all.
  await db.batch([
    ...(replace ? [
      db.prepare(`DELETE FROM reviews WHERE submission_id IN (SELECT id FROM submissions WHERE school = ? AND phone = ?)`).bind(s.slug, phone),
      db.prepare(`DELETE FROM office WHERE submission_id IN (SELECT id FROM submissions WHERE school = ? AND phone = ?)`).bind(s.slug, phone),
      db.prepare(`DELETE FROM submissions WHERE school = ? AND phone = ?`).bind(s.slug, phone),
    ] : []),
    db.prepare(`INSERT INTO submissions (id, student, created_at, school, phone) VALUES (?, ?, ?, ?, ?)`).bind(id, student, Date.now(), s.slug, phone),
    ...reviews.map(r => db.prepare(`INSERT INTO reviews (submission_id, instructor_id, rating, comment, tags) VALUES (?, ?, ?, ?, ?)`).bind(id, r.id, r.rating, r.comment, JSON.stringify(r.tags))),
    ...(office ? [db.prepare(`INSERT INTO office VALUES (?, ?, ?, ?)`).bind(id, office.rating, JSON.stringify(office.tags), office.comment)] : []),
  ]).catch(e => { throw /UNIQUE.*phone/i.test(e.message) ? new Fail(409, 'Feedback was already sent with this phone number.', 'exists') : e; });

  if (s.tg_token && s.tg_chat) {
    const line = (name, r) => `${name}: ${r.rating ? r.rating + '/10' : 'no rating'}${r.tags.length ? '\n' + r.tags.join(', ') : ''}${r.comment ? '\n' + r.comment : ''}`;
    const parts = [`New feedback from ${student ? `${student}, ${phone}` : 'a student (no name)'}`, ...reviews.map(r => line(names.get(r.id), r))];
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
    db.prepare(`${PEOPLE} ORDER BY sort, name`).bind(s.slug),
    db.prepare(`SELECT r.instructor_id id, COUNT(*) n, AVG(r.rating) avg FROM reviews r JOIN submissions s ON s.id = r.submission_id WHERE s.school = ? GROUP BY 1`).bind(s.slug),
    db.prepare(`SELECT COUNT(*) total FROM submissions WHERE school = ?`).bind(s.slug),
    db.prepare(`SELECT id, student, phone, created_at FROM submissions WHERE school = ? ORDER BY created_at DESC LIMIT 300`).bind(s.slug),
    ...['reviews', 'office'].map(t => db.prepare(`SELECT * FROM ${t} WHERE submission_id IN (SELECT id FROM submissions WHERE school = ? ORDER BY created_at DESC LIMIT 300)`).bind(s.slug)),
  ])).map(r => r.results);
  const by = new Map(subs.map(x => [x.id, { id: x.id, student: x.student, phone: x.phone, at: x.created_at, reviews: [], office: null }]));
  for (const r of revs) by.get(r.submission_id)?.reviews.push({ id: r.instructor_id, rating: r.rating, comment: r.comment, tags: parse(r.tags, []) });
  for (const o of office) { const x = by.get(o.submission_id); if (x) x.office = { rating: o.rating, comment: o.comment, tags: JSON.parse(o.tags) }; }
  const score = new Map(scores.map(x => [x.id, x]));
  return {
    school: s.school, telegram: !!(s.tg_token && s.tg_chat), firstPassword: !!s.first_password, ...totals[0], feedback: [...by.values()],
    people: people.map(p => ({ ...person(s)(p), count: score.get(p.id)?.n || 0, avg: score.get(p.id)?.avg ?? null })),
  };
}

// Everything the Results page needs for one period: each person's reviews per day (also for the
// period before, to compare), highlights counted, and their best and lowest rated comments.
async function periodStats(db, s, q) {
  const [from, to, before] = ['from', 'to', 'before'].map(k => Number(q.get(k)));
  if (![from, to, before].every(Number.isInteger) || before > from || from > to || to - before > 800) throw new Fail(400, 'Choose another period.');
  const ms = day => day * 864e5 - 198e5; // a day starts at midnight in India
  const rows = `submissions s JOIN (SELECT submission_id, instructor_id id, rating, comment, tags FROM reviews
      UNION ALL SELECT submission_id, 'office', rating, comment, tags FROM office) r ON r.submission_id = s.id`;
  const within = `s.school = ? AND s.created_at >= ? AND s.created_at < ?`;
  const [days, tags, comments, students] = (await db.batch([
    db.prepare(`SELECT r.id, CAST((s.created_at + 19800000) / 86400000 AS INTEGER) day, COUNT(*) n, COUNT(r.rating) rated, SUM(r.rating) sum
      FROM ${rows} WHERE ${within} GROUP BY 1, 2`).bind(s.slug, ms(before), ms(to + 1)),
    db.prepare(`SELECT r.id, j.value tag, COUNT(*) n FROM ${rows}, json_each(r.tags) j WHERE ${within} GROUP BY 1, 2 ORDER BY n DESC, tag`).bind(s.slug, ms(from), ms(to + 1)),
    db.prepare(`SELECT id, comment, rating, student FROM (SELECT r.id, r.comment, r.rating, s.student,
        ROW_NUMBER() OVER (PARTITION BY r.id ORDER BY r.rating DESC, s.created_at DESC) best,
        ROW_NUMBER() OVER (PARTITION BY r.id ORDER BY COALESCE(r.rating, 11), s.created_at DESC) lowest
      FROM ${rows} WHERE ${within} AND r.comment <> '') WHERE best <= 3 OR lowest <= 2 ORDER BY best`).bind(s.slug, ms(from), ms(to + 1)),
    db.prepare(`SELECT COUNT(*) n FROM submissions s WHERE ${within}`).bind(s.slug, ms(from), ms(to + 1)),
  ])).map(r => r.results);
  return { days, tags, comments, students: students[0].n };
}

// Someone with reviews is only marked as removed; without any, nothing needs to be kept.
async function removePerson(db, s, id) {
  const used = await db.prepare(`SELECT 1 FROM reviews WHERE instructor_id = ? LIMIT 1`).bind(id).first();
  await db.prepare(used ? `UPDATE instructors SET active = -1 WHERE id = ? AND school = ?` : `DELETE FROM instructors WHERE id = ? AND school = ?`).bind(id, s.slug).run();
}

async function exportCsv(db, s) {
  const { results } = await db.prepare(`
    SELECT s.created_at t, s.student, s.phone, i.name about, r.rating, r.comment, r.tags FROM reviews r
      JOIN submissions s ON s.id = r.submission_id LEFT JOIN instructors i ON i.id = r.instructor_id WHERE s.school = ?1
    UNION ALL
    SELECT s.created_at, s.student, s.phone, 'Office', o.rating, o.comment, o.tags FROM office o JOIN submissions s ON s.id = o.submission_id WHERE s.school = ?1
    ORDER BY t DESC`).bind(s.slug).all();
  // A leading apostrophe stops a spreadsheet from running text that looks like a formula.
  const cell = v => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = results.map(r => [new Date(r.t + 198e5).toISOString().slice(0, 16).replace('T', ' '), r.student || 'Without name', r.phone, r.about, r.rating, r.comment, r.tags ? JSON.parse(r.tags).join(', ') : '']);
  const csv = '\ufeff' + [['Date (IST)', 'Student', 'Phone', 'About', 'Rating', 'Comment', 'Highlights'], ...rows].map(r => r.map(cell).join(',')).join('\r\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${s.slug}-feedback.csv"`, 'Cache-Control': 'no-store' } });
}

function picture(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new Fail(400, 'That photo could not be read.');
  return { type: m[1], data: Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)) };
}

// Saves only the parts that were sent. An empty picture goes back to the original one.
async function saveLook(db, s, b) {
  const jobs = [];
  if ('school' in b) jobs.push(put(db, s, 'school', text(b.school, 60) || s.school));
  if ('color' in b) {
    if (b.color && !/^#[0-9a-f]{6}$/.test(b.color)) throw new Fail(400, 'Choose one of the colours.');
    jobs.push(put(db, s, 'color', b.color || ''));
  }
  if (b.words) jobs.push(put(db, s, 'words', JSON.stringify(Object.fromEntries(['en', 'ml'].map(l => [l, Object.fromEntries(WORDS.map(w => [w, text(b.words[l]?.[w], 160)]).filter(x => x[1]))])))));
  for (const key of ['tags', 'skills']) if (Array.isArray(b[key])) {
    const list = [...new Set(b[key].map(t => text(t, 40)).filter(Boolean))].slice(0, 12);
    jobs.push(list.length ? put(db, s, key, JSON.stringify(list)) : drop(db, s, key));
  }
  for (const key of PICTURES) if (key in b) {
    const p = b[key] && picture(b[key]);
    jobs.push(p ? db.prepare(`INSERT INTO school_images VALUES (?, ?, ?, ?, ?) ON CONFLICT (school, key) DO UPDATE SET type = excluded.type, data = excluded.data, v = excluded.v`).bind(s.slug, key, p.type, p.data, Date.now())
      : db.prepare(`DELETE FROM school_images WHERE school = ? AND key = ?`).bind(s.slug, key));
  }
  if (jobs.length) await db.batch(jobs);
}

async function savePerson(db, s, id, b) {
  const name = text(b.name, 60);
  if (!name) throw new Fail(400, 'Enter a name.');
  const chosen = String(b.category ?? '').split(','), category = KINDS.filter(k => chosen.includes(k)).join(',');
  const role = title(text(b.role, 60));
  const photo = b.photo ? picture(b.photo).data : null;
  const active = b.active === false ? 0 : 1;
  if (id) {
    const r = await db.prepare(`UPDATE instructors SET name = ?, category = ?, role = ?, active = ? WHERE id = ? AND school = ?`).bind(name, category, role, active, id, s.slug).run();
    if (!r.meta.changes) throw new Fail(404, 'That instructor no longer exists.');
  } else {
    id = random(8);
    await db.prepare(`INSERT INTO instructors (id, name, category, role, active, sort, school) VALUES (?1, ?2, ?3, ?4, ?5, (SELECT COUNT(*) FROM instructors WHERE school = ?6), ?6)`).bind(id, name, category, role, active, s.slug).run();
  }
  if (photo) await db.prepare(`UPDATE instructors SET photo = ?, photo_v = ? WHERE id = ? AND school = ?`).bind(photo, Date.now(), id, s.slug).run();
}

// The portal admin: adds schools, gives owners their password, pauses or deletes a school.
async function portalApi(db, req, at, body) {
  const p = await portalSettings(db);
  // Until the portal has a password, only someone who knows the first school's owner password may
  // choose it. Otherwise the first visitor could take over every school.
  const first = p.password ? null : await db.prepare(`SELECT p.value password, n.value name FROM schools s JOIN school_settings p ON p.school = s.slug AND p.key = 'password'
    JOIN school_settings n ON n.school = s.slug AND n.key = 'school' ORDER BY s.created_at LIMIT 1`).first();
  if (at === 'GET /state') return json({ setup: !p.password, proof: first?.name || '', signedIn: await signedIn(req, p) });
  if (at === 'POST /setup') {
    await limit(db, req, p, 'login', 8, 15);
    if (p.password) throw new Fail(409, 'A password is already set. Sign in instead.');
    if (first && !(await checkKey(body.proof, first.password))) throw new Fail(401, `That is not the owner password of ${first.name}.`);
    const password = await hashKey(body.key, random(16));
    const done = await db.prepare(`INSERT OR IGNORE INTO portal VALUES ('password', ?)`).bind(password).run();
    if (!done.meta.changes) throw new Fail(409, 'A password is already set. Sign in instead.');
    return json({ ok: true }, 200, await sessionCookie({ ...p, password }));
  }
  if (at === 'POST /login') {
    await limit(db, req, p, 'login', 8, 15);
    if (!p.password || !(await checkKey(body.key, p.password))) throw new Fail(401, 'Wrong password.');
    return json({ ok: true }, 200, await sessionCookie(p));
  }
  if (at === 'POST /logout') return json({ ok: true }, 200, cookie(p, '', 0));
  if (!(await signedIn(req, p))) throw new Fail(401, 'Please sign in again.');

  if (at === 'GET /schools') {
    const now = new Date(Date.now() + 198e5), month = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 198e5;
    const [schools, scores] = (await db.batch([
      db.prepare(`SELECT s.slug, s.active, s.created_at, n.value name, (SELECT v FROM school_images WHERE school = s.slug AND key = 'logo') logo,
          (SELECT 1 FROM school_settings WHERE school = s.slug AND key = 'first_password') first_password,
          (SELECT COUNT(*) FROM instructors WHERE school = s.slug AND active = 1) people, COUNT(f.id) total, SUM(f.created_at >= ?) month, MAX(f.created_at) last
        FROM schools s LEFT JOIN school_settings n ON n.school = s.slug AND n.key = 'school' LEFT JOIN submissions f ON f.school = s.slug
        GROUP BY s.slug ORDER BY name COLLATE NOCASE`).bind(month),
      db.prepare(`SELECT f.school, AVG(r.rating) avg FROM reviews r JOIN submissions f ON f.id = r.submission_id WHERE f.created_at >= ? GROUP BY 1`).bind(month),
    ])).map(r => r.results);
    const avg = new Map(scores.map(x => [x.school, x.avg]));
    return json({ schools: schools.map(x => ({ slug: x.slug, name: x.name || x.slug, active: !!x.active, firstPassword: !!x.first_password, created: x.created_at, people: x.people, total: x.total, month: x.month || 0, last: x.last,
      avg: avg.get(x.slug) ?? null, logo: x.logo ? `/api/s/${x.slug}/image/logo?v=${x.logo}` : '' })) });
  }
  if (at === 'POST /schools') {
    const name = text(body.name, 60), slug = text(body.slug, 40).toLowerCase();
    if (!name) throw new Fail(400, 'Enter the school name.');
    if (!/^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])$/.test(slug)) throw new Fail(400, 'The address needs 2 to 30 small letters or numbers. A hyphen is fine in between.');
    if (RESERVED.includes(slug)) throw new Fail(400, 'That address is used by the portal. Choose another.');
    const password = await hashKey(body.key, random(16)), s = { slug };
    const taken = () => new Fail(409, 'Another school already has that address.');
    if (await school(db, slug)) throw taken();
    await db.batch([
      db.prepare(`INSERT INTO schools VALUES (?, 1, ?)`).bind(slug, Date.now()),
      put(db, s, 'school', name), put(db, s, 'secret', random(32)), put(db, s, 'password', password), put(db, s, 'first_password', '1'),
    ]).catch(e => { throw /UNIQUE/i.test(e.message) ? taken() : e; });
    return json({ slug }, 201);
  }
  if (at === 'POST /password') {
    await limit(db, req, p, 'login', 8, 15);
    if (!(await checkKey(body.old, p.password))) throw new Fail(400, 'The current password is wrong.');
    const password = await hashKey(body.key, random(16));
    await db.prepare(`UPDATE portal SET value = ? WHERE key = 'password'`).bind(password).run();
    return json({ ok: true }, 200, await sessionCookie({ ...p, password }));
  }
  const [, method, slug] = /^(PUT|DELETE) \/schools\/([a-z0-9-]+)$/.exec(at) || [];
  const s = slug && await school(db, slug);
  if (!s) throw new Fail(404, 'That school does not exist.');
  if (method === 'PUT') {
    if (typeof body.active === 'boolean') await db.prepare(`UPDATE schools SET active = ? WHERE slug = ?`).bind(+body.active, slug).run();
    if (body.key) await db.batch([put(db, s, 'password', await hashKey(body.key, random(16))), put(db, s, 'first_password', '1')]); // also signs the owner out everywhere
    return json({ ok: true });
  }
  if (body.confirm !== slug) throw new Fail(400, `Type ${slug} to delete this school.`);
  await db.batch([
    ...['reviews', 'office'].map(t => db.prepare(`DELETE FROM ${t} WHERE submission_id IN (SELECT id FROM submissions WHERE school = ?)`).bind(slug)),
    ...['submissions', 'instructors', 'school_settings', 'school_images'].map(t => db.prepare(`DELETE FROM ${t} WHERE school = ?`).bind(slug)),
    db.prepare(`DELETE FROM schools WHERE slug = ?`).bind(slug),
  ]);
  return json({ ok: true });
}

// alfa-feedback.* was ALFA's own address before the portal existed. Links already sent out keep working.
const alfaHost = url => url.hostname.startsWith('alfa-feedback.');

async function api(req, env, ctx) {
  const url = new URL(req.url), db = env.DB;
  if (req.method !== 'GET' && req.headers.get('Origin') !== url.origin) throw new Fail(403, 'Request refused.');
  if (Number(req.headers.get('Content-Length')) > 15e5) throw new Fail(413, 'That is too large.');
  await prepare(db);
  const body = req.method === 'GET' ? {} : (await req.json().catch(() => null)) || {};
  const whole = url.pathname.slice(4);
  if (whole.startsWith('/portal/')) return portalApi(db, req, `${req.method} ${whole.slice(7)}`, body);

  let [, slug, path] = /^\/s\/([a-z0-9-]+)(\/.*)$/.exec(whole) || [];
  if (!slug && alfaHost(url)) [slug, path] = ['alfa', whole]; // a page opened before the portal update
  const at = `${req.method} ${path}`, s = slug && await school(db, slug);
  if (!s) throw new Fail(404, 'There is no school at this address. Please check the link.');

  const photo = /^GET \/photo\/([\w-]+)$/.exec(at);
  if (photo) {
    const r = await db.prepare(`SELECT photo FROM instructors WHERE id = ? AND school = ?`).bind(photo[1], slug).first();
    if (!r?.photo) throw new Fail(404, 'No photo.');
    const bytes = new Uint8Array(r.photo), type = { 0x89: 'image/png', 0x52: 'image/webp' }[bytes[0]] || 'image/jpeg';
    return new Response(bytes, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  }

  const image = /^GET \/image\/(photo|logo|office)$/.exec(at);
  if (image) {
    const r = await db.prepare(`SELECT type, data FROM school_images WHERE school = ? AND key = ?`).bind(slug, image[1]).first();
    if (!r) throw new Fail(404, 'No image.');
    return new Response(new Uint8Array(r.data), { headers: { 'Content-Type': r.type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  }

  if (!s.active) throw new Fail(403, 'This page is closed for now. Please ask the school.');

  if (at === 'GET /start') {
    const { results } = await db.prepare(`${PEOPLE} AND active = 1 ORDER BY sort, name`).bind(slug).all();
    return json({ school: s.school, people: results.map(person(s)), tags: tagsOf(s), skills: skillsOf(s), look: await look(db, s) });
  }
  if (at === 'POST /check') {
    // Asked on the first step, so a student who already sent feedback sees the update choice before rating.
    await limit(db, req, s, 'check', 60, 60);
    const p = phoneOf(body.phone);
    const found = p ? await db.prepare(`SELECT 1 AS x FROM submissions WHERE school = ? AND phone = ?`).bind(slug, p).first() : null;
    return json({ exists: !!found });
  }
  if (at === 'POST /mine') {
    // The earlier feedback from this number, so an update starts from what was sent before.
    await limit(db, req, s, 'mine', 30, 60);
    const p = phoneOf(body.phone);
    const sub = p ? await db.prepare(`SELECT id, student FROM submissions WHERE school = ? AND phone = ?`).bind(slug, p).first() : null;
    if (!sub) return json({ found: false });
    const { results: rs } = await db.prepare(`SELECT instructor_id, rating, comment, tags FROM reviews WHERE submission_id = ?`).bind(sub.id).all();
    const o = await db.prepare(`SELECT rating, comment, tags FROM office WHERE submission_id = ?`).bind(sub.id).first();
    const tagList = t => JSON.parse(t || '[]');
    return json({ found: true, student: sub.student,
      reviews: rs.map(r => ({ id: r.instructor_id, rating: r.rating, comment: r.comment, tags: tagList(r.tags) })),
      office: o ? { rating: o.rating, comment: o.comment, tags: tagList(o.tags) } : null });
  }
  if (at === 'POST /feedback') {
    await limit(db, req, s, 'feedback', 40, 60); // generous: a whole class may share one Wi-Fi
    await submit(db, body, s, ctx);
    return json({ ok: true }, 201);
  }
  if (at === 'GET /owner/state') return json({ school: s.school, look: await look(db, s), signedIn: await signedIn(req, s) });
  if (at === 'POST /owner/login') {
    await limit(db, req, s, 'login', 8, 15);
    if (!s.password || !(await checkKey(body.key, s.password))) throw new Fail(401, 'Wrong password.');
    return json({ ok: true }, 200, await sessionCookie(s));
  }
  if (at === 'POST /owner/logout') return json({ ok: true }, 200, cookie(s, '', 0));

  if (!path.startsWith('/owner/')) throw new Fail(404, 'Not found.');
  if (!(await signedIn(req, s))) throw new Fail(401, 'Please sign in again.');

  if (at === 'GET /owner/period') return json(await periodStats(db, s, url.searchParams));
  if (at === 'GET /owner/data') return json({ ...await dashboard(db, s), tags: tagsOf(s), skills: skillsOf(s), look: await look(db, s) });
  if (at === 'GET /owner/export.csv') return exportCsv(db, s);
  // The order of the list, top to bottom. Students see the same order.
  if (at === 'POST /owner/order') {
    const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (!ids.length || ids.length > 200) throw new Fail(400, 'Send the list of people in their new order.');
    await db.batch(ids.map((id, i) => db.prepare(`UPDATE instructors SET sort = ? WHERE id = ? AND school = ?`).bind(i, id, slug)));
    return json({ ok: true });
  }
  if (at === 'POST /owner/people') { await savePerson(db, s, null, body); return json({ ok: true }, 201); }
  const one = /^(PUT|DELETE) \/owner\/(people|feedback)\/([\w-]+)$/.exec(at);
  if (one?.[1] === 'PUT' && one[2] === 'people') { await savePerson(db, s, one[3], body); return json({ ok: true }); }
  if (one?.[1] === 'DELETE' && one[2] === 'people') { await removePerson(db, s, one[3]); return json({ ok: true }); }
  if (one?.[1] === 'DELETE' && one[2] === 'feedback') {
    if (!await db.prepare(`SELECT 1 FROM submissions WHERE id = ? AND school = ?`).bind(one[3], slug).first()) throw new Fail(404, 'That feedback no longer exists.');
    await db.batch([['submissions', 'id'], ['reviews', 'submission_id'], ['office', 'submission_id']].map(([t, c]) => db.prepare(`DELETE FROM ${t} WHERE ${c} = ?`).bind(one[3])));
    return json({ ok: true });
  }
  if (at === 'POST /owner/look') { await saveLook(db, s, body); return json({ ok: true }); }
  if (at === 'POST /owner/password') {
    await limit(db, req, s, 'login', 8, 15);
    if (!(await checkKey(body.old, s.password))) throw new Fail(400, 'The current password is wrong.');
    const password = await hashKey(body.key, random(16));
    await db.batch([put(db, s, 'password', password), drop(db, s, 'first_password')]);
    return json({ ok: true }, 200, await sessionCookie({ ...s, password }));
  }
  if (at === 'POST /owner/telegram') {
    const token = text(body.token, 100);
    if (!/^\d+:[\w-]{30,}$/.test(token)) throw new Fail(400, 'That does not look like a bot token.');
    const updates = await telegram(token, 'getUpdates', {});
    const chat = updates.map(u => u.message?.chat).filter(c => c?.type === 'private').pop();
    if (!chat) throw new Fail(400, 'Open your bot in Telegram, send it "hi", then press Connect again.');
    await telegram(token, 'sendMessage', { chat_id: chat.id, text: `${s.school}: connected. New feedback will arrive here.` });
    await db.batch([put(db, s, 'tg_token', token), put(db, s, 'tg_chat', String(chat.id))]);
    return json({ ok: true });
  }
  if (at === 'DELETE /owner/telegram') {
    await db.batch([drop(db, s, 'tg_token'), drop(db, s, 'tg_chat')]);
    return json({ ok: true });
  }
  throw new Fail(404, 'Not found.');
}

// Pages. Everything that is not a file in /public arrives here, and so does "/".
async function page(req, env) {
  const url = new URL(req.url), file = name => env.ASSETS.fetch(new Request(new URL(name, url), { headers: req.headers }));
  const [, slug, owner] = /^\/([a-z0-9-]*)(\/admin)?\/?$/.exec(url.pathname.toLowerCase().replace(/^\/admin\.html$/, '/admin')) || [];
  if (alfaHost(url) && (slug === '' || slug === 'admin') && !owner) return Response.redirect(url.origin + (slug ? '/alfa/admin' : '/alfa'), 302);
  if (slug === 'admin' && !owner) return Response.redirect(url.origin + '/portal', 302);
  if (!slug || RESERVED.includes(slug)) return url.pathname === '/' ? file('/') : Response.redirect(url.origin + '/', 302);
  await prepare(env.DB);
  const s = await school(env.DB, slug), html = await file(owner ? '/owner' : '/school');
  if (!s) return new Response(html.body, { status: 404, headers: html.headers });
  // The school's own name in the page, so that a link shared on WhatsApp shows it.
  const name = owner ? `${s.school}: owner` : `${s.school} feedback`;
  return new HTMLRewriter()
    .on('title', { element: e => { e.setInnerContent(name); } })
    .on('meta[property="og:title"]', { element: e => { e.setAttribute('content', name); } })
    .transform(html);
}

export default {
  async fetch(req, env, ctx) {
    const isApi = new URL(req.url).pathname.startsWith('/api/');
    try {
      return isApi ? await api(req, env, ctx) : await page(req, env);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message, ...(e.code && { code: e.code }) }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};
