// The student's side: choose instructors, rate each one, rate the office, send.
// The address bar holds the current step, so the phone's Back button works.
const KEY = 'alfa-draft-2';
const WORDS = ['', 'Very poor', 'Poor', 'Weak', 'Below average', 'Average', 'Fair', 'Good', 'Very good', 'Excellent', 'Outstanding'];
const blank = () => ({ name: '', picked: [], reviews: {}, office: { rating: null, tags: [], comment: '' } });
let info, tab = '4W', sent = false, draft = blank();
try { draft = { ...draft, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch {} };
const go = step => { location.hash = step; };
const people = () => draft.picked.map(id => info.people.find(p => p.id === id)).filter(Boolean);
const given = r => !!r && !!(r.rating || r.comment?.trim() || r.tags?.length);

const bar = (back, label, extra = '') => `<div class="bar glass">${back ? `<a class="btn round" href="#${back}" aria-label="Back">${icon('back')}</a>` : ''}<button class="btn go" id="next" ${extra}>${label}</button></div>`;
const dots = n => `<div class="dots" role="img" aria-label="Step ${n} of 4">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;

const point = (deg, r) => [120 + r * Math.cos(deg * Math.PI / 180), 120 + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
function meter(v) {
  const color = v > 7 ? 'var(--go)' : v > 4 ? 'light-dark(#b86a00,#ffc46b)' : 'var(--red)';
  const arcs = Array.from({ length: 10 }, (_, i) => `<path class="t${i < v ? ' on' : ''}" d="M${point(180 + i * 18 + 1.5, 96)}A96 96 0 0 1 ${point(180 + i * 18 + 16.5, 96)}"/>`).join('');
  return `<svg class="gauge" viewBox="0 0 240 172" style="--c:${color}" aria-hidden="true">${arcs}
    <g class="n" style="transform:rotate(${v ? v * 18 - 99 : -90}deg)"><path d="M115 120L120 44l5 76z" fill="var(--ink)"/></g><circle cx="120" cy="120" r="11" fill="var(--ink)"/>
    <text x="120" y="162" font-size="20" font-weight="700">${v ? `${v} · ${WORDS[v]}` : 'Tap a number'}</text></svg>`;
}
const rater = r => `<div id="meter">${meter(r.rating)}</div><div class="nums" role="radiogroup" aria-label="Rating from 1 to 10">${WORDS.slice(1).map((w, i) => `<button role="radio" aria-checked="${r.rating === i + 1}" aria-label="${i + 1}, ${w}" data-rate="${i + 1}">${i + 1}</button>`).join('')}</div>`;

function wireRater(r) {
  const label = () => { $('next').innerHTML = (given(r) ? 'Continue' : 'Skip') + icon('next'); };
  document.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => {
    r.rating = r.rating === +b.dataset.rate ? null : +b.dataset.rate;
    save(); label();
    $('meter').innerHTML = meter(r.rating);
    document.querySelectorAll('[data-rate]').forEach(x => x.setAttribute('aria-checked', r.rating === +x.dataset.rate));
  });
  $('comment').oninput = e => { r.comment = e.target.value; save(); label(); };
  label();
  return label;
}

const screens = {
  home() {
    $('app').innerHTML = `${brand(info.school)}
      <div style="height:clamp(150px,34dvh,330px)"></div>
      <section class="box glass"><h1>How was your training?</h1>
        <p>Rate your instructors and our office. It takes about a minute, and only the owner sees it.</p>
        <label class="f">Your name (optional)<input id="name" maxlength="80" autocomplete="name" value="${esc(draft.name)}"></label>
        <button class="btn go" id="next">Give feedback ${icon('next')}</button></section>
      <a class="btn sm glass" style="justify-self:center" href="admin.html">Owner sign in</a>`;
    $('name').oninput = e => { draft.name = e.target.value; save(); };
    $('next').onclick = () => go('who');
  },
  who() {
    const list = info.people.filter(p => p.category === tab);
    $('app').innerHTML = `${dots(1)}<section class="box glass"><div><h2>Who trained you?</h2><p class="soft">Choose everyone you want to rate.</p></div>
      <div class="seg"><button data-tab="4W" aria-pressed="${tab === '4W'}">Car</button><button data-tab="2W" aria-pressed="${tab === '2W'}">Two-wheeler</button></div>
      <div class="people">${list.map(p => `<button class="who" data-id="${esc(p.id)}" aria-pressed="${draft.picked.includes(p.id)}"><span class="tick">${icon('tick')}</span>${face(p)}<b>${esc(p.name)}</b><small>${esc(p.role)}</small></button>`).join('') || '<p class="soft">No instructors listed here yet.</p>'}</div></section>
      ${bar('home', '')}`;
    const label = () => { const n = people().length; $('next').innerHTML = (n ? `Rate ${n} instructor${n > 1 ? 's' : ''}` : 'Only rate the office') + icon('next'); };
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; screens.who(); });
    document.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      const id = b.dataset.id, on = !draft.picked.includes(id);
      draft.picked = on ? [...draft.picked, id] : draft.picked.filter(x => x !== id);
      b.setAttribute('aria-pressed', on); save(); label();
    });
    $('next').onclick = () => go(people().length ? 'rate-1' : 'office');
    label();
  },
  rate(n) {
    const all = people(), p = all[n - 1];
    if (!p) return go('who');
    const r = draft.reviews[p.id] ??= { rating: null, comment: '' };
    $('app').innerHTML = `${dots(2)}<section class="box glass"><div class="row">${face(p, true)}<div class="grow"><h2>${esc(p.name)}</h2><small>${esc(p.role)}${all.length > 1 ? `, ${n} of ${all.length}` : ''}</small></div></div>
      ${rater(r)}<label class="f">Your comments<textarea id="comment" maxlength="1000" placeholder="What went well? What could be better?">${esc(r.comment)}</textarea></label></section>${bar(n > 1 ? `rate-${n - 1}` : 'who', '')}`;
    wireRater(r);
    $('next').onclick = () => go(n < all.length ? `rate-${n + 1}` : 'office');
  },
  office() {
    const o = draft.office;
    $('app').innerHTML = `${dots(3)}<section class="box glass"><div><h2>And our office?</h2><p class="soft">Licence papers, test dates and help from the staff.</p></div>
      ${rater(o)}<div class="f" role="group" aria-label="What went well"><b>What went well?</b><div class="chips" style="margin-top:8px">${info.tags.map(t => `<button data-tag="${esc(t)}" aria-pressed="${o.tags.includes(t)}">${esc(t)}</button>`).join('')}</div></div>
      <label class="f">Your comments<textarea id="comment" maxlength="1000" placeholder="Anything you want the owner to know">${esc(o.comment)}</textarea></label></section>${bar(people().length ? `rate-${people().length}` : 'who', '')}`;
    const label = wireRater(o);
    document.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => {
      const t = b.dataset.tag, on = !o.tags.includes(t);
      o.tags = on ? [...o.tags, t] : o.tags.filter(x => x !== t);
      b.setAttribute('aria-pressed', on); save(); label();
    });
    $('next').onclick = () => go('check');
  },
  check() {
    const rows = people().map((p, i) => [p, draft.reviews[p.id], `rate-${i + 1}`]).filter(x => given(x[1]));
    if (given(draft.office)) rows.push([{ name: 'Office' }, draft.office, 'office']);
    $('app').innerHTML = `${dots(4)}<section class="box glass"><div><h2>${rows.length ? 'Ready to send?' : 'Nothing to send yet'}</h2><p class="soft">${rows.length ? `From ${esc(draft.name.trim() || 'a student (no name)')}` : 'Go back and add a rating or a comment.'}</p></div>
      <div class="list">${rows.map(([p, r, step]) => `<div><div class="row">${face(p, true)}<h3 class="grow">${esc(p.name)}</h3><span class="score ${r.rating ? '' : 'none'}">${r.rating || '–'}</span><a class="link" href="#${step}" aria-label="Edit ${esc(p.name)}">Edit</a></div>
        ${r.tags?.length ? `<p class="soft" style="margin-top:8px">${esc(r.tags.join(', '))}</p>` : ''}${r.comment.trim() ? `<p class="quote" style="margin-top:8px">${esc(r.comment.trim())}</p>` : ''}</div>`).join('')}</div></section>
      ${bar('office', 'Send feedback', rows.length ? '' : 'disabled')}`;
    $('next').onclick = async e => {
      const b = e.currentTarget;
      b.disabled = true; b.textContent = 'Sending…';
      try {
        await api('/feedback', 'POST', { student: draft.name, reviews: people().map(p => ({ id: p.id, ...draft.reviews[p.id] })).filter(given), office: given(draft.office) ? draft.office : null });
        draft = blank(); sent = true;
        try { localStorage.removeItem(KEY); } catch {}
        location.replace('#done');
      } catch (err) { toast(err.message); b.disabled = false; b.textContent = 'Send feedback'; }
    };
  },
  done() {
    if (!sent) return location.replace('#home');
    $('app').innerHTML = `${brand(info.school)}<div style="height:clamp(120px,28dvh,280px)"></div><section class="box glass"><h1>Thank you!</h1><p>Your feedback has reached the owner. Drive safely.</p><a class="btn" href="#home">Finish</a></section>`;
  },
};

function show() {
  const [name, n] = (location.hash.slice(1) || 'home').split('-');
  if (name !== 'done') sent = false;
  (Object.hasOwn(screens, name) ? screens[name] : screens.home)(+n || 1);
  scrollTo(0, 0);
}
async function start() {
  try { info = await api('/start'); }
  catch (e) {
    $('app').innerHTML = `<section class="box glass"><h2>We couldn't open the form</h2><p>${esc(e.message)}</p><button class="btn go" id="next">Try again</button></section>`;
    $('next').onclick = start;
    return;
  }
  onhashchange = show;
  show();
}
start();
