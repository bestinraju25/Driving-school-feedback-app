// The owner's side: results, comments, instructors, settings.
const TABS = [['home', 'Results', 'home'], ['chat', 'Feedback', 'chat'], ['team', 'Team', 'team'], ['look', 'Design', 'brush'], ['gear', 'Settings', 'gear']];
let data, tab = 'home', filter = '', find = '';
const FIELDS = { title: 'Heading', intro: 'Line under the heading', thanks: 'Thank-you heading', done: 'Thank-you line' };
const COLORS = [['', 'Amber'], ['#7fe0b0', 'Green'], ['#8fc9ff', 'Blue'], ['#ff9c8a', 'Coral'], ['#d9b8ff', 'Violet'], ['#cfe76a', 'Lime']];
const one = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toString();
const score = v => `<span class="score ${v ? (v < 5 ? 'low' : '') : 'none'}">${one(v)}</span>`;
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

// Slow on purpose: it makes guessing passwords expensive. Only the result leaves the phone.
async function stretch(password) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('alfa-feedback-owner'), iterations: 300000 }, k, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Runs a form's work once at a time and shows any error.
function onSubmit(form, work) {
  form.onsubmit = async e => {
    e.preventDefault();
    const b = form.querySelector('.go');
    b.disabled = true;
    try { await work(new FormData(form)); }
    catch (err) { if (err.status === 401 && data) return start(); toast(err.message); }
    finally { b.disabled = false; }
  };
}

function gate(state) {
  const setup = state.setup;
  view(true);
  $('app').innerHTML = `${brand(state.school)}<span></span><form class="box glass" style="align-self:center"><div><h2>${setup ? 'Create the owner password' : 'Owner sign in'}</h2>
    ${setup ? '<p class="soft">This is the first visit. Choose a password only you know.</p>' : ''}</div>
    <input name="username" value="owner" autocomplete="username" hidden>
    <label class="f">Password<input name="p" type="password" required minlength="${setup ? 10 : 1}" autocomplete="${setup ? 'new' : 'current'}-password"></label>
    ${setup ? '<small>At least 10 characters.</small>' : ''}
    <button class="btn go">${setup ? 'Save and open' : 'Sign in'}</button><a class="link" style="justify-self:center" href="./">Student page</a></form>`;
  onSubmit(document.querySelector('form'), async f => { await api(setup ? '/owner/setup' : '/owner/login', 'POST', { key: await stretch(f.get('p')) }); await load(); });
}

const views = {
  home() {
    const today = Math.floor((Date.now() + 198e5) / 864e5), counts = new Map(data.days.map(d => [d.day, d.n]));
    const days = Array.from({ length: 30 }, (_, i) => counts.get(today - 29 + i) || 0), max = Math.max(1, ...days), month = days.reduce((a, b) => a + b, 0);
    const ranked = data.people.filter(p => p.count).sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));
    return `<section class="box glass"><div class="stats"><div><span class="big">${data.total}</span><small>Students</small></div><div><span class="big">${one(data.avg)}</span><small>Instructors, out of 10</small></div><div><span class="big">${one(data.officeAvg)}</span><small>Office, out of 10</small></div></div></section>
      <section class="box glass"><div><h3>${month} in the last 30 days</h3></div><div class="days" role="img" aria-label="${month} responses in the last 30 days">${days.map(n => `<i class="${n ? 'on' : ''}" style="height:${n / max * 100}%"></i>`).join('')}</div><div class="row"><small class="grow">30 days ago</small><small>Today</small></div></section>
      <section class="box glass"><h3>Instructor ratings</h3><div class="list">${ranked.map(p => `<div class="row"><span class="pose s">${portrait(p)}</span><div class="grow"><b>${esc(p.name)}</b> <small>${p.count} review${p.count > 1 ? 's' : ''}</small><div class="track"><i style="width:${(p.avg || 0) * 10}%"></i></div></div>${score(p.avg)}</div>`).join('') || '<p class="soft">Ratings appear here after the first student sends feedback.</p>'}</div></section>`;
  },
  chat() {
    return `<section class="box glass"><input id="find" type="search" placeholder="Search names and comments" aria-label="Search" value="${esc(find)}">
      <select id="filter" aria-label="Show feedback about"><option value="">Everyone</option><option value="office" ${filter === 'office' ? 'selected' : ''}>Office</option>${data.people.map(p => `<option value="${esc(p.id)}" ${filter === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <a class="btn sm" href="/api/owner/export.csv" id="csv">Download for Excel</a></section><div id="found" style="display:grid;gap:14px"></div>`;
  },
  team() {
    return `<button class="btn go" data-edit="">${icon('plus')}Add instructor</button><div class="cards">${data.people.map(p => card(p, `<i>${p.category === '2W' ? 'Two-wheeler' : 'Car'}</i>${p.active ? '' : '<i class="no">Hidden</i>'}${p.avg ? `<i class="yes">${one(p.avg)} of 10</i>` : ''}`, `data-edit="${esc(p.id)}"`, '<em>Edit</em>')).join('')}</div>`;
  },
  look() {
    const l = data.look, w = (lang, k) => `<input name="${lang}-${k}" maxlength="160" lang="${lang}" aria-label="${FIELDS[k]}, ${lang === 'ml' ? 'Malayalam' : 'English'}" placeholder="${esc(WORDS[lang][k])}" value="${esc(l.words?.[lang]?.[k])}">`;
    return `<a class="btn glass" href="./" target="_blank" rel="noopener">Open the student page</a>
      <form class="box glass" id="name"><h3>Name and logo</h3><label class="f">School name<input name="school" maxlength="60" required value="${esc(data.school)}"></label>
        <label class="f">Logo<input name="logo" type="file" accept="image/*"></label>${l.logo ? '<label class="check"><input type="checkbox" name="nologo">Remove my logo</label>' : ''}<button class="btn go">Save</button></form>
      <form class="box glass" id="photo"><div><h3>Background photo</h3><p class="soft">Shown on the first and last student pages. A tall photo works best. It is darkened a little so the words stay readable.</p></div>
        <input name="photo" type="file" accept="image/*" aria-label="Background photo" required><button class="btn go">Use this photo</button>${l.photo ? '<button type="button" class="btn" id="original">Go back to the original photo</button>' : ''}</form>
      <section class="box glass"><h3>Colour</h3><div class="swatches">${COLORS.map(([c, n]) => `<button style="background:${c || '#ffc56b'}" data-color="${c}" aria-label="${n}" aria-pressed="${(l.color || '') === c}">${icon('tick')}</button>`).join('')}</div></section>
      <form class="box glass" id="words"><div><h3>Words</h3><p class="soft">Leave a box empty to keep the words shown in it.</p></div>${Object.entries(FIELDS).map(([k, label]) => `<div class="f"><b>${label}</b>${w('en', k)}${w('ml', k)}</div>`).join('')}<button class="btn go">Save words</button></form>
      <form class="box glass" id="tags"><div><h3>Office highlights</h3><p class="soft">What students can tick about the office. One on each line, up to 12.</p></div><textarea name="tags" aria-label="Office highlights" rows="7">${esc(data.tags.join('\n'))}</textarea><button class="btn go">Save highlights</button></form>`;
  },
  gear() {
    return `${data.telegram ? `<section class="box glass"><h3>Telegram alerts are on</h3><p class="soft">Each new feedback is sent to your Telegram.</p><button class="btn red" id="tgoff">Turn off</button></section>`
        : `<form class="box glass" id="tg"><h3>Telegram alerts (optional)</h3><p class="soft">In Telegram, open @BotFather and send /newbot. Send "hi" to your new bot, then paste its token here.</p><input name="token" aria-label="Bot token" autocomplete="off" required placeholder="Bot token"><button class="btn go">Connect</button></form>`}
      <form class="box glass" id="pass"><h3>Change password</h3><input name="username" value="owner" autocomplete="username" hidden><label class="f">Current password<input name="old" type="password" required autocomplete="current-password"></label><label class="f">New password (10 characters or more)<input name="p" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn go">Change password</button></form>
      <button class="btn glass" id="out">Sign out</button>`;
  },
};

function found() {
  const names = new Map(data.people.map(p => [p.id, p])), q = find.toLowerCase();
  const list = data.feedback.filter(f => (!filter || (filter === 'office' ? f.office : f.reviews.some(r => r.id === filter)))
    && (!q || [f.student, f.office?.comment, ...f.reviews.flatMap(r => [r.comment, names.get(r.id)?.name])].join('\n').toLowerCase().includes(q)));
  const item = (name, r) => `<div><div class="row"><b class="grow">${esc(name)}</b>${score(r.rating)}</div>${r.tags?.length ? `<p class="soft">${esc(r.tags.join(', '))}</p>` : ''}${r.comment ? `<p class="quote">${esc(r.comment)}</p>` : ''}</div>`;
  $('found').innerHTML = list.map(f => `<article class="box glass"><div class="row"><div class="grow"><h3>${esc(f.student || 'No name given')}</h3><small>${when(f.at)}</small></div><button class="btn sm red" data-del="${esc(f.id)}">Delete</button></div>
    <div class="list">${f.reviews.map(r => item(names.get(r.id)?.name || 'Former instructor', r)).join('')}${f.office ? item('Office', f.office) : ''}</div></article>`).join('') || `<section class="box glass"><p>${data.feedback.length ? 'Nothing matches.' : 'No feedback yet. Share the student page to get started.'}</p></section>`;
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete forever?'; return; }
    try { await api('/owner/feedback/' + b.dataset.del, 'DELETE'); await load(); toast('Deleted'); } catch (e) { toast(e.message); }
  });
}

function edit(id) {
  const p = data.people.find(x => x.id === id) || { name: '', role: '', category: '4W', active: true };
  const d = document.createElement('dialog');
  d.className = 'sheet glass';
  d.innerHTML = `<form class="box"><h2>${id ? 'Edit instructor' : 'Add instructor'}</h2>
    <div class="photo-pick"><span class="pose" id="pose">${portrait(p)}</span><div class="grow"><label class="f">Photo<input name="photo" type="file" accept="image/*"></label><p class="soft" id="photo-note" role="status">Any clear photo from the waist up. The background is removed for you.</p>
      <label class="check"><input id="cut" type="checkbox" checked>Remove the background</label></div></div><label class="f">Name<input name="name" required maxlength="60" value="${esc(p.name)}"></label>
    <label class="f">Teaches<select name="category"><option value="4W">Car</option><option value="2W" ${p.category === '2W' ? 'selected' : ''}>Two-wheeler</option></select></label>
    <label class="f">Title (optional)<input name="role" maxlength="60" value="${esc(p.role)}"></label>
    <label class="check"><input name="active" type="checkbox" ${p.active ? 'checked' : ''}>Show to students</label>
    <div class="row"><button type="button" class="btn grow" id="cancel">Cancel</button><button class="btn go grow">Save</button></div></form>`;
  document.body.append(d);
  d.onclose = () => d.remove();
  d.querySelector('#cancel').onclick = () => d.close();
  // The picture is prepared as soon as it is chosen, so the owner sees the result before saving.
  const form = d.querySelector('form'), save = form.querySelector('.go'), note = $('photo-note');
  let photo, turn = 0;
  const prepare = async () => {
    const file = form.photo.files[0], mine = ++turn;
    if (!file) return;
    save.disabled = true; photo = undefined;
    let cut = $('cut').checked, message = 'This is how it will look.';
    note.textContent = cut ? 'Removing the background…' : 'Preparing the photo…';
    try {
      const img = await readImage(file);
      let out;
      if (cut) try { out = await cutOut(img); } catch (e) { console.warn(e); cut = false; message = 'The background could not be removed, so the photo is used as it is. A clearer photo may work.'; }
      out ??= shrink(img);
      if (mine !== turn) return;
      photo = out;
      $('pose').innerHTML = portrait({ photo, cut });
    } catch (e) { message = e.message; }
    if (mine === turn) { note.textContent = message; save.disabled = false; }
  };
  form.photo.onchange = $('cut').onchange = prepare;
  onSubmit(form, async f => {
    try {
      await api('/owner/people' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { name: f.get('name'), category: f.get('category'), role: f.get('role'), active: f.has('active'), photo });
    } catch (e) { d.close(); throw e; }
    d.close(); await load(); toast('Saved');
  });
  d.showModal();
}
async function readImage(file) {
  try { return await createImageBitmap(file); } catch { throw new Error('That photo could not be read. Try a JPG or PNG.'); }
}
function draw(img, w, h, sx = 0, sy = 0, sw = img.width, sh = img.height) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w; c.height = h;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  return c;
}
// Crops to a square and shrinks, so photos stay small and load fast.
function shrink(img) {
  const n = Math.min(img.width, img.height);
  return draw(img, 400, 400, (img.width - n) / 2, (img.height - n) / 4, n, n).toDataURL('image/jpeg', .85);
}
async function backdrop(file) {
  const img = await readImage(file), k = Math.min(1, 1920 / Math.max(img.width, img.height));
  const big = draw(img, Math.round(img.width * k), Math.round(img.height * k));
  let photo, q = .82;
  do { photo = big.toDataURL('image/jpeg', q); q -= .12; } while (photo.length > 9e5 && q > .3);
  return { photo };
}
async function shrinkLogo(file) {
  const img = await readImage(file), k = Math.min(1, 320 / Math.max(img.width, img.height));
  return draw(img, Math.round(img.width * k), Math.round(img.height * k)).toDataURL('image/png');
}

function show() {
  view(false);
  $('app').innerHTML = `${brand(data.school)}${views[tab]()}<nav class="bar glass" aria-label="Sections">${TABS.map(([id, label, i]) => `<button data-go="${id}" ${tab === id ? 'aria-current="page"' : ''}>${icon(i)}${label}</button>`).join('')}</nav>`;
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; show(); scrollTo(0, 0); });
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => edit(b.dataset.edit));
  if (tab === 'chat') {
    $('find').oninput = e => { find = e.target.value; found(); };
    $('filter').onchange = e => { filter = e.target.value; found(); };
    if (window.demoApi) $('csv').onclick = e => { e.preventDefault(); toast('The download works in the real app.'); };
    found();
  }
  const after = async m => { await load(); toast(m); };
  if (tab === 'look') {
    const put = async (b, m = 'Saved') => { await api('/owner/look', 'POST', b); await after(m); };
    onSubmit($('name'), async f => put({ school: f.get('school'), ...(f.has('nologo') ? { logo: '' } : f.get('logo').size ? { logo: await shrinkLogo(f.get('logo')) } : {}) }));
    onSubmit($('photo'), async f => put(await backdrop(f.get('photo')), 'New background is live'));
    onSubmit($('words'), async f => put({ words: Object.fromEntries(['en', 'ml'].map(l => [l, Object.fromEntries(Object.keys(FIELDS).map(k => [k, f.get(`${l}-${k}`)]))])) }));
    onSubmit($('tags'), async f => put({ tags: f.get('tags').split('\n') }));
    if ($('original')) $('original').onclick = () => put({ photo: '' }).catch(e => toast(e.message));
    document.querySelectorAll('[data-color]').forEach(b => b.onclick = () => put({ color: b.dataset.color }).catch(e => toast(e.message)));
  }
  if (tab === 'gear') {
    onSubmit($('pass'), async f => { await api('/owner/password', 'POST', { old: await stretch(f.get('old')), key: await stretch(f.get('p')) }); await after('Password changed'); });
    if ($('tg')) onSubmit($('tg'), async f => { await api('/owner/telegram', 'POST', { token: f.get('token') }); await after('Telegram connected'); });
    if ($('tgoff')) $('tgoff').onclick = async () => { try { await api('/owner/telegram', 'DELETE'); await after('Telegram alerts are off'); } catch (e) { toast(e.message); } };
    $('out').onclick = async () => { try { await api('/owner/logout', 'POST', {}); data = null; tab = 'home'; await start(); } catch (e) { toast(e.message); } };
  }
}
async function load() { data = await api('/owner/data'); applyLook(data.look); show(); }
async function start() {
  try { const s = await api('/owner/state'); applyLook(s.look); if (s.signedIn) await load(); else { data = null; gate(s); } }
  catch (e) { applyLook(); view(false); $('app').innerHTML = `<section class="box glass"><h2>We couldn't open this page</h2><p>${esc(e.message)}</p><button class="btn go" id="again">Try again</button></section>`; $('again').onclick = start; }
}
start();
