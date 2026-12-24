// The owner's side: results, comments, instructors, settings.
const TABS = [['home', 'Results', 'home'], ['chat', 'Feedback', 'chat'], ['manage', 'Manage', 'gear']];
let data, tab = 'home', filter = '', find = '';
const FIELDS = { title: 'Heading', intro: 'Line under the heading', thanks: 'Thank-you heading', done: 'Thank-you line' };
const COLORS = [['', 'Amber'], ['#7fe0b0', 'Green'], ['#8fc9ff', 'Blue'], ['#ff9c8a', 'Coral'], ['#d9b8ff', 'Violet'], ['#cfe76a', 'Lime']];
const one = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toString();
// One scale everywhere: a colour and a word for every rating.
const level = v => !v ? ['none', 'No rating'] : v >= 8.5 ? ['good', 'Excellent'] : v >= 7 ? ['good', 'Good'] : v >= 5 ? ['mid', 'Average'] : ['low', 'Poor'];
const score = v => `<span class="score ${level(v)[0]}">${one(v)}</span>`;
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
  home: resultsShell,
  chat() {
    return `<section class="box glass tight"><select id="filter" aria-label="Show feedback about"><option value="">All feedback</option>${data.people.filter(p => !p.removed || p.count).map(p => `<option value="${esc(p.id)}" ${filter === p.id ? 'selected' : ''}>About ${esc(p.name)}</option>`).join('')}<option value="office" ${filter === 'office' ? 'selected' : ''}>About the office</option></select>
      <input id="find" type="search" placeholder="Search" aria-label="Search names and comments" value="${esc(find)}"></section><div id="found" style="display:grid;gap:14px"></div>`;
  },
  manage() {
    const group = (title, rows) => `<section class="box glass"><h3>${title}</h3><div class="list menu">${rows.join('')}</div></section>`;
    const page = id => `<button data-go="${id}"><span>${PAGES[id][0]}<small>${PAGES[id][1]()}</small></span>${icon('forward')}</button>`;
    return group('Team', [page('team')])
      + group('Student page', [`<button id="copy"><span>Copy the student link<small>${esc(location.host)}</small></span>${icon('forward')}</button>`, `<a href="./" target="_blank" rel="noopener"><span>Open the student page</span>${icon('forward')}</a>`, page('name'), page('photo'), page('words'), page('ticks')])
      + group('Account', [`<a href="/api/owner/export.csv"><span>Download for Excel<small>All feedback in one file</small></span>${icon('forward')}</a>`, page('alerts'), page('pass'), `<button id="out"><span>Sign out</span>${icon('forward')}</button>`]);
  },
  team() {
const gone = data.people.filter(p => p.removed);
    return `<button class="btn go" data-edit="">${icon('plus')}Add a person</button><div class="cards">${data.people.filter(p => !p.removed).map(p => card(p, `${kindPills(p)}${p.active ? '' : '<i class="no">Hidden</i>'}`, `data-edit="${esc(p.id)}"`, '<em>Edit</em>')).join('')}
      ${card({ office: true, name: 'Office', role: 'The school or office itself', photo: data.look.office }, '', 'id="office"', `<em>${data.look.office ? 'Change photo' : 'Add a photo'}</em>`)}</div>
      ${gone.length ? `<details class="box glass"><summary><h3>Removed (${gone.length})</h3>${icon('forward')}</summary><div class="list">${gone.map(p => `<div class="row"><b class="grow">${esc(p.name)}</b><button class="btn sm" data-back="${esc(p.id)}">Bring back</button></div>`).join('')}</div></details>` : ''}`;
  },
  name() {
    return `<form class="box glass" id="name"><label class="f">School name<input name="school" maxlength="60" required value="${esc(data.school)}"></label>
      <label class="f">Logo<input name="logo" type="file" accept="image/*"></label>${data.look.logo ? '<label class="check"><input type="checkbox" name="nologo">Remove my logo</label>' : ''}<button class="btn go">Save</button></form>`;
  },
  photo() {
    const l = data.look;
    return `<form class="box glass" id="photo"><div><h3>Background photo</h3><p class="soft">Shown on the first and last student pages. A tall photo works best.</p></div>
        <input name="photo" type="file" accept="image/*" aria-label="Background photo" required><button class="btn go">Use this photo</button>${l.photo ? '<button type="button" class="btn" id="original">Go back to the original photo</button>' : ''}</form>
      <section class="box glass"><h3>Button colour</h3><div class="swatches">${COLORS.map(([c, n]) => `<button style="background:${c || '#ffc56b'}" data-color="${c}" aria-label="${n}" aria-pressed="${(l.color || '') === c}">${icon('tick')}</button>`).join('')}</div></section>`;
  },
  words() {
    const w = (lang, k) => `<input name="${lang}-${k}" maxlength="160" lang="${lang}" aria-label="${FIELDS[k]}, ${lang === 'ml' ? 'Malayalam' : 'English'}" placeholder="${esc(WORDS[lang][k])}" value="${esc(data.look.words?.[lang]?.[k])}">`;
    return `<form class="box glass" id="words"><p class="soft">Leave a box empty to keep the words shown in it.</p>${Object.entries(FIELDS).map(([k, label]) => `<div class="f"><b>${label}</b>${w('en', k)}${w('ml', k)}</div>`).join('')}<button class="btn go">Save</button></form>`;
  },
  ticks() {
    const form = (id, title) => `<form class="box glass" id="${id}"><h3>${title}</h3><textarea name="${id}" aria-label="${title}" rows="7">${esc(data[id].join('\n'))}</textarea><button class="btn go">Save</button></form>`;
    return `<p class="soft pad">Good points a student can tick. Write one on each line, up to 12.</p>${form('skills', 'About an instructor')}${form('tags', 'About the office')}`;
  },
  alerts() {
    return data.telegram ? `<section class="box glass"><h3>Alerts are on</h3><p class="soft">Each new feedback is sent to your Telegram.</p><button class="btn red" id="tgoff">Turn off</button></section>`
      : `<form class="box glass" id="tg"><p>Get a Telegram message for each new feedback.</p><ol class="soft"><li>In Telegram, open @BotFather and send /newbot.</li><li>Send "hi" to your new bot.</li><li>Paste the bot's token here.</li></ol><input name="token" aria-label="Bot token" autocomplete="off" required placeholder="Bot token"><button class="btn go">Connect</button></form>`;
  },
  pass() {
    return `<form class="box glass" id="pass"><input name="username" value="owner" autocomplete="username" hidden><label class="f">Current password<input name="old" type="password" required autocomplete="current-password"></label><label class="f">New password (10 characters or more)<input name="p" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn go">Change password</button></form>`;
  },
};
// The pages inside Manage: a title and one line on what is there.
const PAGES = {
  team: ['People and office', () => 'Add, edit, remove, photos'], name: ['School name and logo', () => esc(data.school)], photo: ['Photo and colour', () => 'Background and buttons'],
  words: ['Words students see', () => 'English and Malayalam'], ticks: ['Good points to tick', () => 'For instructors and the office'],
  alerts: ['Telegram alerts', () => data.telegram ? 'On' : 'Off'], pass: ['Change password', () => 'Owner sign-in'],
};

function found() {
  const names = new Map(data.people.map(p => [p.id, p])), q = find.toLowerCase();
  const list = data.feedback.filter(f => (!filter || (filter === 'office' ? f.office : f.reviews.some(r => r.id === filter)))
    && (!q || [f.student, f.office?.comment, ...f.reviews.flatMap(r => [r.comment, names.get(r.id)?.name])].join('\n').toLowerCase().includes(q)));
  const item = (name, r) => `<div><div class="row"><b class="grow">${esc(name)}</b>${score(r.rating)}</div>${r.tags?.length ? `<p class="soft">${esc(r.tags.join(', '))}</p>` : ''}${r.comment ? `<p class="quote">${esc(r.comment)}</p>` : ''}</div>`;
  $('found').innerHTML = list.map(f => `<article class="box glass"><div class="row"><div class="grow"><h3>${esc(f.student || 'No name given')}</h3><small>${when(f.at)}</small></div><button class="link quiet" data-del="${esc(f.id)}">Delete</button></div>
    <div class="list">${f.reviews.map(r => item(names.get(r.id)?.name || 'Former instructor', r)).join('')}${f.office ? item('Office', f.office) : ''}</div></article>`).join('') || `<section class="box glass"><p>${data.feedback.length ? 'Nothing matches.' : 'No feedback yet. Send the student link to get started.'}</p></section>`;
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete forever?'; return; }
    try { await api('/owner/feedback/' + b.dataset.del, 'DELETE'); await load(); toast('Deleted'); } catch (e) { toast(e.message); }
  });
}

function edit(id) {
  const p = data.people.find(x => x.id === id) || { name: '', role: '', category: '', active: true };
  const d = document.createElement('dialog');
  d.className = 'sheet glass';
  d.innerHTML = `<form class="box"><h2>${id ? 'Edit details' : 'Add a person'}</h2>
    <div class="photo-pick"><span class="pose" id="pose">${portrait(p)}</span><div class="grow"><label class="f">Photo<input name="photo" type="file" accept="image/*"></label><p class="soft" id="photo-note" role="status">Any clear photo from the waist up. The background is removed for you.</p>
      <label class="check"><input id="cut" type="checkbox" checked>Remove the background</label></div></div><label class="f">Name<input name="name" required maxlength="60" value="${esc(p.name)}"></label>
    <fieldset><legend>Teaches</legend><div class="ticks">${Object.entries(KINDS).map(([k, [name]]) => `<label class="check"><input type="checkbox" name="category" value="${k}" ${kinds(p).includes(k) ? 'checked' : ''}>${name}</label>`).join('')}</div><small>Tick all that apply. Leave empty for office staff.</small></fieldset>
    <label class="f">Title (optional)<input name="role" maxlength="60" placeholder="For example: Senior instructor" value="${esc(p.role)}"></label>
    <label class="check"><input name="active" type="checkbox" ${p.active ? 'checked' : ''}>Show to students</label>
    <div class="row"><button type="button" class="btn grow" id="cancel">Cancel</button><button class="btn go grow">Save</button></div>${id ? '<button type="button" class="btn red" id="remove">Remove this person</button><small id="remove-note" hidden>Students will no longer see them. Their past reviews stay in your results. Tap again to remove.</small>' : ''}</form>`;
  document.body.append(d);
  d.onclose = () => d.remove();
  d.querySelector('#cancel').onclick = () => d.close();
  if (id) $('remove').onclick = async e => {
    if ($('remove-note').hidden) { $('remove-note').hidden = false; e.target.textContent = `Yes, remove ${p.name}`; $('remove-note').scrollIntoView({ block: 'end' }); return; }
    e.target.disabled = true;
    try { await api('/owner/people/' + id, 'DELETE'); d.close(); await load(); toast('Removed'); } catch (err) { e.target.disabled = false; toast(err.message); }
  };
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
      await api('/owner/people' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', { name: f.get('name'), category: f.getAll('category').join(','), role: f.get('role'), active: f.has('active'), photo });
    } catch (e) { d.close(); throw e; }
    d.close(); await load(); toast('Saved');
  });
  d.showModal();
}
function officePhoto() {
  const d = document.createElement('dialog');
  d.className = 'sheet glass';
  d.innerHTML = `<form class="box"><h2>Office photo</h2><div class="photo-pick"><span class="pose" id="pose">${portrait({ office: true, photo: data.look.office })}</span><label class="f">Photo<input name="photo" type="file" accept="image/*" required></label></div>
    <div class="row"><button type="button" class="btn grow" id="cancel">Cancel</button><button class="btn go grow">Save</button></div>${data.look.office ? '<button type="button" class="btn red" id="remove">Remove the photo</button>' : ''}</form>`;
  document.body.append(d);
  d.onclose = () => d.remove();
  const send = async office => { try { await api('/owner/look', 'POST', { office }); } finally { d.close(); } await load(); toast('Saved'); };
  const form = d.querySelector('form'), small = async () => shrink(await readImage(form.photo.files[0]));
  form.photo.onchange = async () => { try { if (form.photo.files[0]) $('pose').innerHTML = portrait({ photo: await small() }); } catch (e) { toast(e.message); } };
  onSubmit(form, async () => send(await small()));
  $('cancel').onclick = () => d.close();
  if ($('remove')) $('remove').onclick = () => send('').catch(e => toast(e.message));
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

// The address holds the open page (#manage, #team), so the phone's Back button works here too.
function show() {
  const id = location.hash.slice(1);
  tab = Object.hasOwn(views, id) ? id : 'home';
  view(false);
  const page = PAGES[tab], main = page ? 'manage' : tab;
  $('app').innerHTML = `${page ? `<header class="sub"><a class="btn round glass" href="#manage" aria-label="Back to Manage">${icon('back')}</a><h2>${page[0]}</h2></header>` : brand(data.school)}${views[tab]()}
    <nav class="bar glass" aria-label="Sections">${TABS.map(([t, label, i]) => `<button data-go="${t}" ${main === t ? 'aria-current="page"' : ''}>${icon(i)}${label}</button>`).join('')}</nav>`;
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go === 'chat') filter = find = ''; if (b.dataset.go === tab) show(); else location.hash = b.dataset.go; });
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => edit(b.dataset.edit));
  const after = async m => { await load(); toast(m); }, act = work => async () => { try { await work(); } catch (e) { toast(e.message); } };
  const put = async (b, m = 'Saved') => { await api('/owner/look', 'POST', b); await after(m); };
  ({
    home: loadResults,
    chat() {
      $('find').oninput = e => { find = e.target.value; found(); };
      $('filter').onchange = e => { filter = e.target.value; found(); };
      found();
    },
    manage() {
      $('copy').onclick = act(async () => { await navigator.clipboard.writeText(location.origin); toast('Student link copied'); });
      $('out').onclick = act(async () => { await api('/owner/logout', 'POST', {}); data = null; history.replaceState(null, '', '#home'); await start(); });
    },
    team() {
      $('office').onclick = officePhoto;
      document.querySelectorAll('[data-back]').forEach(b => b.onclick = act(async () => { const p = data.people.find(x => x.id === b.dataset.back); await api('/owner/people/' + p.id, 'PUT', { name: p.name, category: p.category, role: p.role, active: true }); await after(`${p.name} is back`); }));
    },
    name() { onSubmit($('name'), async f => put({ school: f.get('school'), ...(f.has('nologo') ? { logo: '' } : f.get('logo').size ? { logo: await shrinkLogo(f.get('logo')) } : {}) })); },
    photo() {
      onSubmit($('photo'), async f => put(await backdrop(f.get('photo')), 'New background is live'));
      if ($('original')) $('original').onclick = act(() => put({ photo: '' }));
      document.querySelectorAll('[data-color]').forEach(b => b.onclick = act(() => put({ color: b.dataset.color })));
    },
    words() { onSubmit($('words'), async f => put({ words: Object.fromEntries(['en', 'ml'].map(l => [l, Object.fromEntries(Object.keys(FIELDS).map(k => [k, f.get(`${l}-${k}`)]))])) })); },
    ticks() { for (const id of ['skills', 'tags']) onSubmit($(id), async f => put({ [id]: f.get(id).split('\n') })); },
    alerts() {
      if ($('tg')) onSubmit($('tg'), async f => { await api('/owner/telegram', 'POST', { token: f.get('token') }); await after('Telegram connected'); });
      if ($('tgoff')) $('tgoff').onclick = act(async () => { await api('/owner/telegram', 'DELETE'); await after('Telegram alerts are off'); });
    },
    pass() { onSubmit($('pass'), async f => { await api('/owner/password', 'POST', { old: await stretch(f.get('old')), key: await stretch(f.get('p')) }); await after('Password changed'); }); },
  })[tab]?.();
}
onhashchange = () => { if (!data) return; document.querySelector('dialog[open]')?.close(); show(); scrollTo(0, 0); };
async function load() { data = await api('/owner/data'); applyLook(data.look); show(); }
async function start() {
  try { const s = await api('/owner/state'); applyLook(s.look); if (s.signedIn) await load(); else { data = null; gate(s); } }
  catch (e) { applyLook(); view(false); $('app').innerHTML = `<section class="box glass"><h2>We couldn't open this page</h2><p>${esc(e.message)}</p><button class="btn go" id="again">Try again</button></section>`; $('again').onclick = start; }
}
start();
