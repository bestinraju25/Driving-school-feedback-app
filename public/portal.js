// The portal admin's page: every school, and one pop-up per school to manage it.
let data;
const link = (slug, owner) => `${location.origin}/${slug}${owner ? '/admin' : ''}`;
const copy = async (text, message) => { try { await navigator.clipboard.writeText(text); toast(message); } catch { toast('Copying is not allowed here. Press and hold the text instead.'); } };
const day = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

// Letters and numbers that are hard to mix up; about 54 bits.
function newPassword() {
  const set = 'abcdefghjkmnpqrstuvwxyz23456789', out = [];
  while (out.length < 11) { const n = crypto.getRandomValues(new Uint8Array(1))[0]; if (n < 248) out.push(set[n % 31]); }
  return out.join('').replace(/^(.{4})(.{4})/, '$1-$2-');
}
// "ALFA Driving School" becomes "alfa".
const suggest = name => { const all = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); return (all.replace(/(^|-)(the|motor|driving|school|institute|academy|of|and)(?=-|$)/g, '').replace(/^-+|-+$/g, '') || all).slice(0, 30).replace(/-+$/, ''); };

function gate(state) {
  view(true);
  $('app').innerHTML = `${brand('Driving School Feedback')}<span></span><form class="box glass" style="align-self:center"><h2>${state.setup ? 'Create the portal password' : 'Portal admin'}</h2>
    ${state.setup ? '<p class="soft">With this password you manage every school. Only you should have it.</p>' : ''}
    ${state.setup && state.proof ? `<label class="f">Owner password of ${esc(state.proof)}<input name="proof" type="password" required autocomplete="off"></label>` : ''}
    <input name="username" value="portal" autocomplete="username" hidden>
    <label class="f">${state.setup ? 'New portal password (10 characters or more)' : 'Password'}<input name="p" type="password" required minlength="${state.setup ? 10 : 1}" autocomplete="${state.setup ? 'new' : 'current'}-password"></label>
    <button class="btn go">${state.setup ? 'Save and open' : 'Sign in'}</button></form>`;
  onSubmit(document.querySelector('form'), async f => {
    const proof = f.get('proof');
    await api(state.setup ? '/portal/setup' : '/portal/login', 'POST', { key: await stretch(f.get('p')), ...(proof ? { proof: await stretch(proof) } : {}) });
    await load();
  });
}

function show() {
  view(false);
  const month = data.schools.reduce((n, s) => n + s.month, 0);
  $('app').innerHTML = `<header class="head"><h2>Schools</h2><p class="soft">${plural(data.schools.length, 'school')}, ${plural(month, 'student')} gave feedback this month</p></header>
    <button class="btn go" id="add">${icon('plus')}Add a school</button>
    ${data.schools.length > 6 ? '<input id="find" type="search" placeholder="Search schools" aria-label="Search schools">' : ''}
    <div class="cards">${data.schools.map(s => `<button class="school glass" data-school="${s.slug}">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : '<span class="plate" aria-hidden="true">L</span>'}<span class="grow"><b>${esc(s.name)}</b><small>/${s.slug}</small><small>${s.active ? `${plural(s.month, 'student')} this month` : '<span class="change down">Paused</span>'}</small></span>${score(s.avg)}</button>`).join('')}</div>
    <section class="box glass"><div class="list menu"><button id="pass"><span>Change portal password</span>${icon('forward')}</button><button id="out"><span>Sign out</span>${icon('forward')}</button></div></section>`;
  $('add').onclick = add;
  document.querySelectorAll('[data-school]').forEach(b => b.onclick = () => manage(data.schools.find(s => s.slug === b.dataset.school)));
  if ($('find')) $('find').oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll('[data-school]').forEach(b => { b.hidden = !b.innerText.toLowerCase().includes(q); }); };
  $('pass').onclick = password;
  $('out').onclick = async () => { try { await api('/portal/logout', 'POST', {}); data = null; await start(); } catch (e) { toast(e.message); } };
}

function sheet(title, html) {
  document.querySelector('dialog')?.remove();
  const d = document.createElement('dialog');
  d.className = 'sheet glass';
  d.innerHTML = `<div class="box"><div class="row"><h2 class="grow">${title}</h2><button type="button" class="btn round x" aria-label="Close">${icon('close')}</button></div>${html}</div>`;
  document.body.append(d);
  d.onclose = () => d.remove();
  d.querySelector('.x').onclick = () => d.close();
  d.showModal();
  return d;
}
// Runs a button's work once at a time and shows any error.
const act = (id, work) => { $(id).onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await work(b); } catch (err) { if (err.status === 401) return start(); toast(err.message); } finally { b.disabled = false; } }; };

function add() {
  const d = sheet('Add a school', `<form class="box flat"><label class="f">School name<input name="name" maxlength="60" required placeholder="For example: Raju Driving School"></label>
    <label class="f">Address<span class="address"><span>${esc(location.host)}/</span><input name="slug" maxlength="30" required autocapitalize="none" autocomplete="off" spellcheck="false" pattern="[a-z0-9][a-z0-9\\-]*[a-z0-9]" title="Small letters, numbers and hyphens"></span></label>
    <p class="soft">Short is best. The address cannot be changed later.</p><button class="btn go">Add school</button></form>`);
  const form = d.querySelector('form'), { slug } = form.elements;
  let typed = false;
  form.elements.name.oninput = () => { if (!typed) slug.value = suggest(form.elements.name.value); };
  slug.oninput = () => { typed = !!slug.value; slug.value = slug.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); };
  onSubmit(form, async f => {
    const secret = newPassword(), school = { name: f.get('name').trim(), slug: f.get('slug') };
    await api('/portal/schools', 'POST', { ...school, key: await stretch(secret) });
    await load();
    handover(school, secret, 'School added');
  });
}
// The only time the password is visible: the server keeps just a hash of it.
function handover(s, secret, title) {
  const message = `${s.name}: student feedback\n\nLink for students:\n${link(s.slug)}\n\nOwner page:\n${link(s.slug, true)}\nPassword: ${secret}\n\nPlease change the password after signing in: Manage, Change password.`;
  sheet(title, `<p>Send this to the owner of ${esc(s.name)}. The password is shown only now.</p>
    <dl class="facts"><dt>Link for students</dt><dd>${esc(link(s.slug))}</dd><dt>Owner page</dt><dd>${esc(link(s.slug, true))}</dd><dt>Owner password</dt><dd class="secret">${secret}</dd></dl>
    <button class="btn go" id="copy-all">Copy the message for the owner</button><a class="btn" href="/${s.slug}/admin" target="_blank" rel="noopener">Set up the school myself</a>`);
  $('copy-all').onclick = () => copy(message, 'Copied. Paste it in WhatsApp.');
}

function manage(s) {
  const d = sheet(esc(s.name), `<div class="overall"><span class="score ${level(s.avg)[0]}">${one(s.avg)}</span><div><h3>${s.active ? level(s.avg)[1] + (s.avg ? ' this month' : '') : 'Paused'}</h3><p class="soft">${plural(s.month, 'student')} this month, ${s.total} in all. ${s.people} staff listed.${s.last ? ` Last feedback ${day(s.last)}.` : ''}</p></div></div>
    <div class="list menu"><a href="/${s.slug}/admin" target="_blank" rel="noopener"><span>Open the owner page<small>See results, add staff, change the design</small></span>${icon('forward')}</a>
      <a href="/${s.slug}" target="_blank" rel="noopener"><span>Open the student page<small>${esc(link(s.slug).replace(/^https?:\/\//, ''))}</small></span>${icon('forward')}</a>
      <button id="copy-link"><span>Copy the student link</span>${icon('forward')}</button>
      <button id="reset"><span>New owner password<small>If the owner forgot it. The old one stops working.</small></span>${icon('forward')}</button>
      <button id="pause"><span>${s.active ? 'Pause this school<small>Closes the student and owner pages. Nothing is deleted.</small>' : 'Open this school again<small>The student and owner pages work again.</small>'}</span>${icon('forward')}</button>
      <button id="delete"><span class="danger">Delete this school</span>${icon('forward')}</button></div>
    <form class="box flat" id="sure" hidden><p>This deletes all of ${esc(s.name)}'s feedback, staff and photos for ever. Type <b>${s.slug}</b> to confirm.</p><input name="confirm" autocomplete="off" autocapitalize="none" required aria-label="Type ${s.slug} to confirm"><button class="btn red go-red">Delete for ever</button></form>`);
  $('copy-link').onclick = () => copy(link(s.slug), 'Student link copied');
  let asked = false;
  act('reset', async b => {
    if (!asked) { asked = true; b.querySelector('span').firstChild.textContent = 'Tap again to make a new password'; return; }
    const secret = newPassword();
    await api('/portal/schools/' + s.slug, 'PUT', { key: await stretch(secret) });
    handover(s, secret, 'New password');
  });
  act('pause', async () => { await api('/portal/schools/' + s.slug, 'PUT', { active: !s.active }); d.close(); await load(); toast(s.active ? 'Paused' : 'Open again'); });
  $('delete').onclick = () => { $('sure').hidden = false; $('sure').scrollIntoView({ block: 'end' }); $('sure').confirm.focus(); };
  $('sure').onsubmit = async e => {
    e.preventDefault();
    const b = e.target.querySelector('button');
    b.disabled = true;
    try { await api('/portal/schools/' + s.slug, 'DELETE', { confirm: e.target.confirm.value.trim().toLowerCase() }); d.close(); await load(); toast('Deleted'); }
    catch (err) { toast(err.message); b.disabled = false; }
  };
}
function password() {
  const d = sheet('Change portal password', `<form class="box flat"><input name="username" value="portal" autocomplete="username" hidden><label class="f">Current password<input name="old" type="password" required autocomplete="current-password"></label><label class="f">New password (10 characters or more)<input name="p" type="password" required minlength="10" autocomplete="new-password"></label><button class="btn go">Change password</button></form>`);
  onSubmit(d.querySelector('form'), async f => { await api('/portal/password', 'POST', { old: await stretch(f.get('old')), key: await stretch(f.get('p')) }); d.close(); toast('Password changed'); });
}

async function load() { data = await api('/portal/schools'); show(); }
async function start() {
  applyLook();
  document.querySelector('dialog')?.remove();
  try { const s = await api('/portal/state'); if (s.signedIn) await load(); else { data = null; gate(s); } }
  catch (e) { view(false); $('app').innerHTML = `<section class="box glass"><h2>We couldn't open this page</h2><p>${esc(e.message)}</p><button class="btn go" id="again">Try again</button></section>`; $('again').onclick = start; }
}
start();
