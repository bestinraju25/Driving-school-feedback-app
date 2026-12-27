// Rayloom Nest: shop, orders, payments and owner panel. One Worker, one D1 database.
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const text = (v, max) => String(v ?? '').trim().slice(0, max);
const whole = (v, max, name) => { if (v === null || v === undefined || v === '') return null; const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > max) throw new Fail(400, `Check the ${name}: use a whole number.`); return n; };
const MIN = 60000;

// ---------- Database ----------
const TABLES = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT '', size TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', price INTEGER, mrp INTEGER, stock INTEGER CHECK (stock IS NULL OR stock >= 0), images TEXT NOT NULL DEFAULT '[]', featured INTEGER NOT NULL DEFAULT 0, cloth TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '#39422d', visible INTEGER NOT NULL DEFAULT 1, deleted INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (no INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, town TEXT NOT NULL, pin TEXT NOT NULL, note TEXT NOT NULL, items TEXT NOT NULL, subtotal INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL, method TEXT NOT NULL, pay TEXT NOT NULL DEFAULT 'pending', status TEXT NOT NULL DEFAULT 'new', reserved INTEGER NOT NULL DEFAULT 1, rzp_order TEXT, rzp_payment TEXT, utr TEXT, tracking TEXT NOT NULL DEFAULT '')`,
  `CREATE INDEX IF NOT EXISTS orders_wait ON orders (method, pay, status)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tries (kind TEXT NOT NULL, who TEXT NOT NULL, at INTEGER NOT NULL)`,
];
const SEED = [
  ['stripe', 'Sweet Heart Stripe', 'Red and white stripes with little hearts.', '#8f1820'],
  ['berry', 'Silver Berry', 'Soft grey leaves dotted with red berries.', '#545e60'],
  ['forest', 'Festive Forest', 'Red reindeer, green trees and snowflakes.', '#124832'],
];
let ready;
const prepare = db => ready ??= db.batch([
  ...TABLES.map(s => db.prepare(s)),
  ...SEED.map(([id, name, about, color], i) => db.prepare(`INSERT INTO products (id,name,category,size,text,images,featured,cloth,color,created) SELECT ?,?,'Bedsheets','King size',?,?,1,?,?,? WHERE NOT EXISTS (SELECT 1 FROM settings WHERE key='seeded')`).bind(id, name, about, JSON.stringify([`/seed/${id}.jpg`]), id, color, i)),
  db.prepare(`INSERT OR IGNORE INTO settings VALUES ('seeded','1')`),
]).catch(e => { ready = undefined; throw e; });

const DEFAULTS = { delivery: 0, freeAbove: null, cod: false, upi: false, upiId: '', upiName: 'Rayloom Nest', online: false, rzpKey: '', phone: '', whatsapp: '', email: '', address: '', shipping: '', returns: '' };
async function settings(db) {
  const { results } = await db.prepare(`SELECT key, value FROM settings WHERE key IN ('shop','rzpSecret')`).all();
  const m = Object.fromEntries(results.map(r => [r.key, r.value]));
  return { ...DEFAULTS, ...JSON.parse(m.shop || '{}'), secret: m.rzpSecret || '' };
}
const methods = s => [s.online && s.rzpKey && s.secret && 'online', s.upi && s.upiId && 'upi', s.cod && 'cod'].filter(Boolean);
const publicProduct = p => ({ id: p.id, name: p.name, category: p.category, size: p.size, text: p.text, price: p.price, mrp: p.mrp, stock: p.stock, images: JSON.parse(p.images), featured: !!p.featured, cloth: p.cloth, color: p.color });

// ---------- Limits ----------
async function limit(db, kind, who, max, minutes) {
  await db.prepare(`DELETE FROM tries WHERE at < ?`).bind(Date.now() - 60 * MIN).run();
  const n = await db.prepare(`SELECT COUNT(*) n FROM tries WHERE kind=? AND who=? AND at>?`).bind(kind, who, Date.now() - minutes * MIN).first('n');
  if (n >= max) throw new Fail(429, 'Too many tries. Please wait a few minutes.');
}
const tried = (db, kind, who) => db.prepare(`INSERT INTO tries VALUES (?,?,?)`).bind(kind, who, Date.now()).run();

// ---------- Orders and stock ----------
const HAS = `EXISTS (SELECT 1 FROM orders WHERE token=? AND reserved=?)`;
const release = (db, o, status) => db.batch([
  ...JSON.parse(o.items).map(i => db.prepare(`UPDATE products SET stock=stock+? WHERE id=? AND stock IS NOT NULL AND ${HAS}`).bind(i.qty, i.id, o.token, 1)),
  db.prepare(`UPDATE orders SET reserved=0, status=? WHERE token=?`).bind(status, o.token),
]);
const reserve = (db, o, status) => db.batch([
  ...JSON.parse(o.items).map(i => db.prepare(`UPDATE products SET stock=MAX(0,stock-?) WHERE id=? AND stock IS NOT NULL AND ${HAS}`).bind(i.qty, i.id, o.token, 0)),
  db.prepare(`UPDATE orders SET reserved=1, status=? WHERE token=?`).bind(status, o.token),
]);
const find = (db, token) => db.prepare(`SELECT * FROM orders WHERE token=?`).bind(token).first();
async function markPaid(db, o, payment) {
  await db.prepare(`UPDATE orders SET pay='paid', rzp_payment=COALESCE(?,rzp_payment) WHERE token=?`).bind(payment || null, o.token).run();
  if (o.status === 'expired') await reserve(db, o, 'new'); // paid after its stock was freed
}
const view = (o, s) => ({ token: o.token, no: 1000 + o.no, created: o.created, name: o.name, items: JSON.parse(o.items), subtotal: o.subtotal, delivery: o.delivery, total: o.total, method: o.method, pay: o.pay, status: o.status, utr: o.utr, tracking: o.tracking,
  town: o.town, contact: { phone: s.phone, whatsapp: s.whatsapp, email: s.email },
  ...(o.method === 'upi' && o.pay !== 'paid' && o.status !== 'cancelled' ? { upi: { id: s.upiId, name: s.upiName } } : {}),
  ...(o.method === 'online' && o.pay !== 'paid' && o.status === 'new' ? { rzp: { key: s.rzpKey, order: o.rzp_order, phone: o.phone } } : {}) });

// ---------- Razorpay ----------
async function rzp(env, s, path, body) {
  const r = await fetch((env.RZP_BASE || 'https://api.razorpay.com') + '/v1' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Basic ' + btoa(`${s.rzpKey}:${s.secret}`), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`Razorpay ${path} ${r.status}`);
  return r.json();
}
// Asks Razorpay itself whether the order is paid. True, false, or an exception when it can't be reached.
async function syncPayment(env, s, o) {
  if (o.pay === 'paid') return true;
  if (!o.rzp_order) return false;
  const { items } = await rzp(env, s, `/orders/${o.rzp_order}/payments`);
  let p = items.find(p => p.status === 'captured' && p.amount === o.total * 100);
  if (!p) { const a = items.find(p => p.status === 'authorized' && p.amount === o.total * 100); if (a) { const c = await rzp(env, s, `/payments/${a.id}/capture`, { amount: a.amount, currency: 'INR' }); if (c.status === 'captured') p = c; } }
  if (!p) return false;
  await markPaid(env.DB, o, p.id);
  return true;
}
async function sweep(env) {
  await prepare(env.DB);
  const s = await settings(env.DB);
  const { results } = await env.DB.prepare(`SELECT * FROM orders WHERE method='online' AND pay='pending' AND status='new' AND created<? ORDER BY no LIMIT 15`).bind(Date.now() - 30 * MIN).all();
  for (const o of results) try { if (!await syncPayment(env, s, o)) await release(env.DB, o, 'expired'); } catch (e) { console.error('sweep', o.no, e.message); }
  await env.DB.prepare(`DELETE FROM sessions WHERE expires<?`).bind(Date.now()).run();
}

// ---------- Public API ----------
async function placeOrder(env, b, ip) {
  const db = env.DB, token = text(b.token, 40);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token)) throw new Fail(400, 'Please reload the page and try again.');
  const s = await settings(db), old = await find(db, token);
  if (old) return view(old, s);
  await limit(db, 'order', ip, 15, 60);
  const c = { name: text(b.name, 80), phone: text(b.phone, 20).replace(/\D/g, '').slice(-10), address: text(b.address, 400), town: text(b.town, 120), pin: text(b.pin, 10).replace(/\s/g, ''), note: text(b.note, 500) };
  if (!c.name) throw new Fail(400, 'Please enter your name.');
  if (!/^[6-9]\d{9}$/.test(c.phone)) throw new Fail(400, 'Please enter a 10-digit mobile number.');
  if (c.address.length < 5) throw new Fail(400, 'Please enter your address.');
  if (!c.town) throw new Fail(400, 'Please enter your town and state.');
  if (!/^[1-9]\d{5}$/.test(c.pin)) throw new Fail(400, 'Please enter a 6-digit PIN code.');
  if (!methods(s).includes(b.method)) throw new Fail(400, 'Please choose a way to pay.');
  const want = new Map();
  for (const i of Array.isArray(b.items) ? b.items.slice(0, 50) : []) { const q = Number(i?.qty); if (!Number.isInteger(q) || q < 1 || q > 20) throw new Fail(400, 'Please check the quantities.'); want.set(String(i.id), (want.get(String(i.id)) || 0) + q); }
  if (!want.size) throw new Fail(400, 'Your basket is empty.');
  const items = [];
  for (const [id, qty] of want) {
    const p = await db.prepare(`SELECT * FROM products WHERE id=? AND visible=1 AND deleted=0`).bind(id).first();
    if (!p || p.price === null) throw new Fail(409, 'An item in your basket is no longer available. Please reload the page.');
    if (p.stock !== null && p.stock < qty) throw new Fail(409, p.stock ? `Only ${p.stock} left of ${p.name}.` : `${p.name} is sold out.`);
    items.push({ id, qty, name: p.name, size: p.size, price: p.price, image: JSON.parse(p.images)[0] || '' });
  }
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const delivery = s.freeAbove !== null && subtotal >= s.freeAbove ? 0 : s.delivery, total = subtotal + delivery;
  if (b.total !== total) throw new Fail(409, 'A price has changed. Please reload the page and check the new total.');
  if (total < 1) throw new Fail(400, 'This order cannot be placed.');
  try {
    await db.batch([ // all or nothing: the stock check in the table stops overselling
      ...items.map(i => db.prepare(`UPDATE products SET stock=stock-? WHERE id=? AND stock IS NOT NULL`).bind(i.qty, i.id)),
      db.prepare(`INSERT INTO orders (token,created,name,phone,address,town,pin,note,items,subtotal,delivery,total,method) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(token, Date.now(), c.name, c.phone, c.address, c.town, c.pin, c.note, JSON.stringify(items), subtotal, delivery, total, b.method),
    ]);
  } catch (e) {
    const twin = await find(db, token); if (twin) return view(twin, s);
    if (/CHECK/i.test(e.message)) throw new Fail(409, 'An item just sold out. Please reload the page.');
    throw e;
  }
  await tried(db, 'order', ip);
  let o = await find(db, token);
  if (b.method === 'online') {
    try {
      const r = await rzp(env, s, '/orders', { amount: total * 100, currency: 'INR', receipt: 'RN' + (1000 + o.no), payment_capture: 1 });
      await db.prepare(`UPDATE orders SET rzp_order=? WHERE token=?`).bind(r.id, token).run();
      o = await find(db, token);
    } catch (e) { console.error(e.message); await release(db, o, 'expired'); throw new Fail(502, 'Online payment is not working right now. Please try again, or choose another way to pay.'); }
  }
  return view(o, s);
}
async function customer(env, req, token, action) {
  const db = env.DB, s = await settings(db); let o = await find(db, token);
  if (!o) throw new Fail(404, 'This order was not found.');
  if (req.method === 'POST' && action === 'paid') {
    const b = await req.json(), key = await crypto.subtle.importKey('raw', enc.encode(s.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const good = o.rzp_order && s.secret && same(hex(await crypto.subtle.sign('HMAC', key, enc.encode(`${o.rzp_order}|${text(b.payment, 60)}`))), text(b.signature, 100));
    if (!good) throw new Fail(400, 'The payment could not be confirmed.');
    let done = false; try { done = await syncPayment(env, s, o); } catch (e) { console.error(e.message); }
    if (!done) await markPaid(db, o, text(b.payment, 60)); // signed by Razorpay
  } else if (req.method === 'POST' && action === 'utr') {
    const utr = text((await req.json()).utr, 30).replace(/\s/g, '');
    if (!/^[A-Za-z0-9]{8,30}$/.test(utr)) throw new Fail(400, 'Enter the 12-digit UPI reference number from your payment app.');
    if (o.method !== 'upi' || o.pay === 'paid' || o.status === 'cancelled') throw new Fail(400, 'This order does not need a reference number.');
    await db.prepare(`UPDATE orders SET utr=?, pay='claimed' WHERE token=?`).bind(utr, token).run();
  } else if (req.method === 'POST' && action === 'check') {
    if (o.method === 'online' && o.pay !== 'paid') try { await syncPayment(env, s, o); } catch (e) { console.error(e.message); }
  } else if (req.method !== 'GET' || action) throw new Fail(404, 'Not found.');
  return view(await find(db, token), s);
}

// ---------- Owner ----------
// Only the holder of the setup code can create the first password. This is its SHA-256, not the code.
const SETUP = '437e4e52d5ff1ed9f0db9320ee173687a05d110a789ad41f9a1b64301992c4c1';
// The browser stretches the password (PBKDF2, see admin.html) and sends only that 64-character key,
// because the free plan allows very little computing per request. The key is salted and hashed again here.
const hashPassword = (key, salt) => sha(salt + key);
async function newPassword(db, pw, first) {
  if (!/^[0-9a-f]{64}$/.test(pw)) throw new Fail(400, 'Please reload the page and try again.');
  const salt = random(), v = `${salt}:${await hashPassword(pw, salt)}`;
  const r = await db.prepare(`INSERT ${first ? 'OR IGNORE' : 'OR REPLACE'} INTO settings VALUES ('password',?)`).bind(v).run();
  if (first && !r.meta.changes) throw new Fail(409, 'A password already exists. Please sign in.');
}
async function goodPassword(db, pw) {
  const v = await db.prepare(`SELECT value FROM settings WHERE key='password'`).first('value');
  if (!v) return false; const [salt, h] = v.split(':');
  return same(await hashPassword(String(pw ?? '').slice(0, 200), salt), h);
}
const cookie = (req, v, age) => `rn=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${new URL(req.url).protocol === 'https:' ? '; Secure' : ''}`;
async function session(db, req) {
  const t = random(); await db.prepare(`INSERT INTO sessions VALUES (?,?)`).bind(await sha(t), Date.now() + 30 * 864e5).run();
  return json({ ok: true }, 200, { 'set-cookie': cookie(req, t, 30 * 86400) });
}
async function admin(env, req, path, ip) {
  const db = env.DB, M = req.method, body = () => req.json();
  const t = /(?:^|;\s*)rn=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1];
  const inside = !!t && !!await db.prepare(`SELECT 1 FROM sessions WHERE hash=? AND expires>?`).bind(await sha(t), Date.now()).first();
  if (path === 'state') return json({ inside, setup: !await db.prepare(`SELECT 1 FROM settings WHERE key='password'`).first() });
  if (path === 'setup' && M === 'POST') {
    const b = await body(); await limit(db, 'login', ip, 8, 15);
    if (!same(await sha(text(b.code, 40)), SETUP)) { await tried(db, 'login', ip); throw new Fail(403, 'The setup code is wrong.'); }
    await newPassword(db, b.password, true); return session(db, req); }
  if (path === 'login' && M === 'POST') {
    await limit(db, 'login', ip, 8, 15);
    if (!await goodPassword(db, (await body()).password)) { await tried(db, 'login', ip); throw new Fail(401, 'Wrong password.'); }
    return session(db, req);
  }
  if (!inside) throw new Fail(401, 'Please sign in.');
  if (path === 'logout' && M === 'POST') { await db.prepare(`DELETE FROM sessions WHERE hash=?`).bind(await sha(t)).run(); return json({ ok: true }, 200, { 'set-cookie': cookie(req, '', 0) }); }
  if (path === 'password' && M === 'POST') {
    const b = await body(); await limit(db, 'login', ip, 8, 15);
    if (!await goodPassword(db, b.old)) { await tried(db, 'login', ip); throw new Fail(400, 'The current password is wrong.'); }
    await newPassword(db, b.password); await db.prepare(`DELETE FROM sessions`).run(); return session(db, req);
  }
  if (path === 'products' && M === 'GET') return json((await db.prepare(`SELECT * FROM products WHERE deleted=0 ORDER BY created DESC`).all()).results.map(p => ({ ...publicProduct(p), visible: !!p.visible })));
  if (path === 'products' && M === 'POST') {
    const b = await body(), name = text(b.name, 80); if (!name) throw new Fail(400, 'Enter the item name.');
    const images = (Array.isArray(b.images) ? b.images : []).filter(u => /^\/(img|seed)\/[\w.-]+$/.test(u)).slice(0, 6), price = whole(b.price, 1e6, 'price'), mrp = whole(b.mrp, 1e6, 'old price');
    if (price === 0) throw new Fail(400, 'The price must be at least ₹1.');
    const v = [name, text(b.category, 40), text(b.size, 60), text(b.text, 1000), price, mrp && price && mrp > price ? mrp : null, whole(b.stock, 1e5, 'stock'), JSON.stringify(images), b.featured && images.length ? 1 : 0, /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#39422d', b.visible ? 1 : 0];
    if (b.id) {
      const old = await db.prepare(`SELECT * FROM products WHERE id=? AND deleted=0`).bind(String(b.id)).first(); if (!old) throw new Fail(404, 'This item was removed.');
      const cloth = JSON.parse(old.images)[0] === images[0] ? old.cloth : ''; // a new main photo replaces the drawn print
      // Stock is written only when the owner changed it, so orders placed meanwhile still count.
      const keep = whole(b.stockWas, 1e5, 'stock') === v[6];
      await db.prepare(`UPDATE products SET name=?,category=?,size=?,text=?,price=?,mrp=?,stock=${keep ? 'IIF(? IS NULL, stock, stock)' : '?'},images=?,featured=?,color=?,visible=?,cloth=? WHERE id=?`).bind(...v, cloth, old.id).run();
      return json({ id: old.id });
    }
    const id = random().slice(0, 12);
    await db.prepare(`INSERT INTO products (name,category,size,text,price,mrp,stock,images,featured,color,visible,id,created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(...v, id, Date.now()).run();
    return json({ id });
  }
  if (path.startsWith('products/') && M === 'DELETE') { await db.prepare(`UPDATE products SET deleted=1, visible=0 WHERE id=?`).bind(path.slice(9)).run(); return json({ ok: true }); }
  if (path === 'images' && M === 'POST') {
    if (Number(req.headers.get('content-length')) > 1.5e6) throw new Fail(413, 'This photo is too large.');
    const d = await req.arrayBuffer(), h = new Uint8Array(d);
    if (d.byteLength > 1.5e6) throw new Fail(413, 'This photo is too large.');
    if (h[0] !== 0xff || h[1] !== 0xd8) throw new Fail(400, 'This photo could not be read.');
    const id = random().slice(0, 20); await db.prepare(`INSERT INTO images VALUES (?,?,?)`).bind(id, 'image/jpeg', d).run();
    return json({ url: '/img/' + id });
  }
  if (path === 'orders' && M === 'GET') return json((await db.prepare(`SELECT * FROM orders WHERE status!='expired' ORDER BY no DESC LIMIT 500`).all()).results.map(o => ({ ...o, no: 1000 + o.no, items: JSON.parse(o.items) })));
  if (path.startsWith('orders/') && M === 'POST') {
    const o = await find(db, path.slice(7)), b = await body(); if (!o) throw new Fail(404, 'Order not found.');
    if (b.check && o.method === 'online') { const paid = await syncPayment(env, await settings(db), o).catch(() => { throw new Fail(502, 'Razorpay did not answer. Try again.'); }); return json({ paid }); }
    if ('tracking' in b) await db.prepare(`UPDATE orders SET tracking=? WHERE token=?`).bind(text(b.tracking, 200), o.token).run();
    if (b.pay === 'paid' && o.method !== 'online') await markPaid(db, o);
    if (b.pay === 'pending' && o.method !== 'online') await db.prepare(`UPDATE orders SET pay='pending', utr=NULL WHERE token=?`).bind(o.token).run();
    if (b.status) {
      if (!['new', 'packed', 'shipped', 'delivered', 'cancelled'].includes(b.status)) throw new Fail(400, 'Unknown status.');
      if (b.status === 'cancelled') await release(db, o, 'cancelled'); else await reserve(db, o, b.status);
    }
    return json({ ok: true });
  }
  if (path === 'settings' && M === 'GET') { const { secret, ...s } = await settings(db); return json({ ...s, hasSecret: !!secret }); }
  if (path === 'settings' && M === 'POST') {
    const b = await body(), old = await settings(db);
    const n = { delivery: whole(b.delivery, 1e5, 'delivery charge') ?? 0, freeAbove: whole(b.freeAbove, 1e6, 'free delivery amount'), cod: !!b.cod, upi: !!b.upi, online: !!b.online, upiId: text(b.upiId, 80), upiName: text(b.upiName, 60) || 'Rayloom Nest', rzpKey: text(b.rzpKey, 60), phone: text(b.phone, 20), whatsapp: text(b.whatsapp, 20).replace(/\D/g, ''), email: text(b.email, 100), address: text(b.address, 300), shipping: text(b.shipping, 3000), returns: text(b.returns, 3000) };
    if (n.whatsapp.length === 10) n.whatsapp = '91' + n.whatsapp;
    if (n.upi && !/^[\w.-]{2,}@[a-z][\w.-]+$/i.test(n.upiId)) throw new Fail(400, 'Check the UPI ID. It looks like name@bank.');
    const secret = text(b.secret, 100) || old.secret;
    if (n.online) {
      if (!/^rzp_(test|live)_\w+$/.test(n.rzpKey) || !secret) throw new Fail(400, 'Online payment needs the Razorpay Key ID and Key Secret.');
      if (n.rzpKey !== old.rzpKey || secret !== old.secret || !old.online) try { await rzp(env, { rzpKey: n.rzpKey, secret }, '/orders?count=1'); } catch (e) { throw new Fail(400, /401/.test(e.message) ? 'Razorpay did not accept these keys. Copy them again.' : 'Razorpay did not answer. Try again.'); }
    }
    await db.batch([db.prepare(`INSERT OR REPLACE INTO settings VALUES ('shop',?)`).bind(JSON.stringify(n)), ...(secret ? [db.prepare(`INSERT OR REPLACE INTO settings VALUES ('rzpSecret',?)`).bind(secret)] : [])]);
    return json({ ok: true });
  }
  throw new Fail(404, 'Not found.');
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), p = url.pathname;
    try {
      if (p.startsWith('/order/')) return env.ASSETS.fetch(new Request(new URL('/order', url)));
      await prepare(env.DB);
      if (p.startsWith('/img/')) {
        const r = await env.DB.prepare(`SELECT type, data FROM images WHERE id=?`).bind(p.slice(5)).first();
        return r ? new Response(new Uint8Array(r.data), { headers: { 'content-type': r.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } }) : new Response('Not found', { status: 404 });
      }
      if (req.method !== 'GET') { const o = req.headers.get('origin'); if (o && o !== url.origin) throw new Fail(403, 'Not allowed.'); }
      const ip = await sha('rn' + (req.headers.get('cf-connecting-ip') || 'local'));
      if (p.startsWith('/api/admin/')) return await admin(env, req, p.slice(11), ip);
      if (p === '/api/shop' && req.method === 'GET') {
        const s = await settings(env.DB), { results } = await env.DB.prepare(`SELECT * FROM products WHERE visible=1 AND deleted=0 ORDER BY created DESC`).all();
        return json({ products: results.map(publicProduct), delivery: s.delivery, freeAbove: s.freeAbove, methods: methods(s), test: s.rzpKey.startsWith('rzp_test_'), phone: s.phone, whatsapp: s.whatsapp, email: s.email, address: s.address, shipping: s.shipping, returns: s.returns });
      }
      if (p === '/api/orders' && req.method === 'POST') return json(await placeOrder(env, await req.json(), ip));
      const m = /^\/api\/orders\/([0-9a-f-]{36})(?:\/(paid|utr|check))?$/.exec(p);
      if (m) return json(await customer(env, req, m[1], m[2]));
      throw new Fail(404, 'Not found.');
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      if (e instanceof SyntaxError) return json({ error: 'The request could not be read.' }, 400);
      console.error(e.stack || e); return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
  async scheduled(_, env, ctx) { ctx.waitUntil(sweep(env)); },
};
