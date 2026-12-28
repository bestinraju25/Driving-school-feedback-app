import { startScene } from './scene.js';

const $ = s => document.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const TEXT = {
  ml: {
    invite: 'സ്നേഹപൂർവ്വം ക്ഷണിക്കുന്നു', ceremony: '7th Month Ceremony', hero: 'ഏഴാം മാസത്തെ കൂട്ടിക്കൊണ്ടുപോകൽ ചടങ്ങിലേക്ക് സ്വാഗതം', fly: 'കൂട്ടിലേക്ക് പറക്കാം',
    home: m => `തേനീച്ച കൂടണയുന്നതുപോലെ ${m} സ്വന്തം വീട്ടിലേക്ക്`, coming: 'ഈ കൂട്ടിലേക്ക് ഒരു കുഞ്ഞുതേനീച്ച വരുന്നുണ്ട്',
    q1: 'വരുന്നത് ആരാണെന്ന് ഊഹിക്കാമോ?', boy: 'ആൺകുഞ്ഞ്', girl: 'പെൺകുഞ്ഞ്',
    q2: 'ആൺകുഞ്ഞാണെങ്കിൽ എന്ത് പേരിടാം?', q3: 'പെൺകുഞ്ഞാണെങ്കിൽ എന്ത് പേരിടാം?', name: 'നിങ്ങൾ നിർദ്ദേശിക്കുന്ന പേര്', nameHint: 'പേര് എഴുതൂ',
    q4: 'കുഞ്ഞുതേനീച്ചയ്ക്ക് ഒരു ആശംസ', you: 'നിങ്ങളുടെ പേര്', youHint: 'ഉദാ: സുമ ആന്റി', wish: 'ആശംസ (വേണമെങ്കിൽ മാത്രം)', wishHint: 'കുഞ്ഞിനോട് പറയാനുള്ളത്',
    next: 'അടുത്തത്', skip: 'പേര് തോന്നുന്നില്ല', back: 'പിന്നോട്ട്', send: 'അയയ്ക്കാം', sending: 'അയയ്ക്കുന്നു', needYou: 'നിങ്ങളുടെ പേര് എഴുതൂ.', fail: 'അയയ്ക്കാനായില്ല. ഇന്റർനെറ്റ് നോക്കി വീണ്ടും അമർത്തൂ.',
    thanks: n => `നന്ദി, ${n}!`, tally: 'എല്ലാവരുടെയും ഊഹം ഇതുവരെ', wall: 'അതിഥികൾ നിർദ്ദേശിച്ച പേരുകൾ', change: 'എന്റെ ഉത്തരം മാറ്റാം', another: 'മറ്റൊരാൾക്ക് ഊഹിക്കാം', lang: 'English'
  },
  en: {
    invite: 'With love, we invite you', ceremony: '7th Month Ceremony', hero: 'Welcome to our seventh month homecoming ceremony', fly: 'Fly to the hive',
    home: m => `Like a bee flying home to her hive, ${m} is going home`, coming: 'A little bee is on the way to this hive',
    q1: 'Who do you think is coming?', boy: 'Baby boy', girl: 'Baby girl',
    q2: 'If it’s a boy, what should we name him?', q3: 'If it’s a girl, what should we name her?', name: 'Your suggestion', nameHint: 'Type a name',
    q4: 'A wish for the little bee', you: 'Your name', youHint: 'e.g. Suma aunty', wish: 'Your wish (optional)', wishHint: 'Something to tell the baby',
    next: 'Next', skip: 'No name in mind', back: 'Back', send: 'Send', sending: 'Sending', needYou: 'Enter your name.', fail: 'Not sent. Check your internet and press Send again.',
    thanks: n => `Thank you, ${n}!`, tally: 'Everyone’s guesses so far', wall: 'Names suggested by guests', change: 'Change my answer', another: 'Let someone else guess', lang: 'മലയാളം'
  }
};
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
let lang = store.get('lang') || 'ml', info = {}, step = 0, ans = store.get('answer') || { id: newId() }, tally = null, busy = false;
const t = k => TEXT[lang][k];

/* a sample page has no server: answers stay on this phone */
const demo = window.DEMO;
async function call(path, opt) {
  if (demo) {
    const d = demo.results; if (!opt) return path === '/api/info' ? demo.info : d;
    const b = JSON.parse(opt.body), r = structuredClone(d); r[b.guess]++; for (const k of ['boy', 'girl']) if (b[k]) r[k + 'Names'].unshift({ name: b[k], n: 1 }); return r;
  }
  const r = await fetch(path, { signal: AbortSignal.timeout(12000), ...opt }); if (!r.ok) throw Error(r.status); return r.json();
}

let scene = null;
try { scene = startScene($('#sky')); } catch (e) { console.warn(e); document.body.classList.add('flat'); }

const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
const who = k => info[k + '_' + lang] || info[k + '_' + (lang === 'ml' ? 'en' : 'ml')] || '';
const bee = girl => `<svg viewBox="0 0 100 92" aria-hidden="true"><g fill="#fff" opacity=".85"><ellipse cx="22" cy="42" rx="20" ry="12" transform="rotate(24 22 42)"/><ellipse cx="78" cy="42" rx="20" ry="12" transform="rotate(-24 78 42)"/></g><ellipse cx="50" cy="65" rx="20" ry="25" fill="#ffc62b"/><path d="M31 60h38M31 71h38M37 82h26" stroke="#3b1c06" stroke-width="6"/><path d="M42 16Q38 6 31 5M58 16Q62 6 69 5" fill="none" stroke="#3b1c06" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="33" r="21" fill="#ffc62b"/><circle cx="42" cy="32" r="3.500" fill="#3b1c06"/><circle cx="58" cy="32" r="3.500" fill="#3b1c06"/><path d="M44 41q6 6 12 0" fill="none" stroke="#3b1c06" stroke-width="2.500" stroke-linecap="round"/>${girl ? '<g fill="#fff">' + [[31, 20], [37, 14], [44, 11], [51, 10], [58, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500"/>`).join('') + '</g>' : '<path d="M50 54l-12-6v12zM50 54l12-6v12z" fill="#fff"/><circle cx="50" cy="54" r="3" fill="#3b1c06"/>'}</svg>`;

function words() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll('[data-names]').forEach(e => { e.textContent = [who('mother'), who('father')].filter(Boolean).join(' & '); e.hidden = !e.textContent; });
  $('#home').textContent = t('home')(who('mother') || 'Mom to Bee');
  $('#when').textContent = [info.date, info.place, info.note].filter(Boolean).join('\n');
  $('#lang').textContent = t('lang');
  document.title = 'MOM TO BEE! 7th Month Ceremony';
  show();
}
function next(to) { step = to; scene?.cheer(); show(true); }

function show(moved) {
  const box = $('#step'), k = (tag, p, ...c) => el(tag, p, ...c);
  [...$('#cells').children].forEach((c, i) => c.classList.toggle('on', i < step));
  const back = k('button', { type: 'button', className: 'plain', textContent: t('back'), onclick: () => { step--; show(true); } });
  if (step === 0) {
    const pair = k('div', { className: 'pair' });
    for (const g of ['boy', 'girl']) {
      const b = k('button', { type: 'button', className: `pick ${g[0]}${ans.guess && ans.guess !== g ? ' dim' : ''}`, 'aria-pressed': String(ans.guess === g), onclick: () => { ans.guess = g; keep(); scene?.cheer(); show(); box.querySelector(`.${g[0]}`).focus({ preventScroll: true }); } });
      const s = k('span'); s.innerHTML = bee(g === 'girl'); b.append(s, el('em', {}, t(g))); pair.append(b);
    }
    box.replaceChildren(k('h2', { textContent: t('q1') }), pair, k('div', { className: 'row' }, k('button', { type: 'submit', className: 'go', disabled: !ans.guess, textContent: t('next') })));
  } else if (step < 3) {
    const g = step === 1 ? 'boy' : 'girl';
    const inp = k('input', { id: 'nm', maxLength: 40, autocomplete: 'off', enterKeyHint: 'next', placeholder: t('nameHint'), value: ans[g] || '' });
    const go = k('button', { type: 'submit', className: 'go' }), label = () => go.textContent = inp.value.trim() ? t('next') : t('skip');
    inp.oninput = () => { ans[g] = inp.value; keep(); label(); }; label();
    box.replaceChildren(k('h2', { textContent: t(step === 1 ? 'q2' : 'q3') }), k('label', {}, t('name'), inp), k('div', { className: 'row' }, back, go));
  } else if (step === 3) {
    const you = k('input', { id: 'you', maxLength: 40, autocomplete: 'name', placeholder: t('youHint'), value: ans.guest || '', oninput: e => { ans.guest = e.target.value; keep(); } });
    const wish = k('textarea', { id: 'wish', maxLength: 300, rows: 2, placeholder: t('wishHint'), value: ans.wish || '', oninput: e => { ans.wish = e.target.value; keep(); } });
    box.replaceChildren(k('h2', { textContent: t('q4') }), k('label', {}, t('you'), you), k('label', {}, t('wish'), wish), k('p', { className: 'err', role: 'alert' }), k('div', { className: 'row' }, back, k('button', { type: 'submit', className: 'go', textContent: t('send') })));
  } else {
    const r = tally || { boy: 0, girl: 0, boyNames: [], girlNames: [] }, top = Math.max(1, r.boy, r.girl), jars = k('div', { className: 'jars' });
    for (const g of ['boy', 'girl']) { const i = k('i'); jars.append(k('div', { className: g[0] }, k('div', { className: 'jar' }, i, k('b', { textContent: r[g] })), t(g))); setTimeout(() => i.style.height = r[g] / top * 84 + '%', 60); }
    const wall = k('ul', { className: 'wall' });
    for (const g of ['boy', 'girl']) for (const x of r[g + 'Names']) wall.append(k('li', { className: g[0], textContent: x.n > 1 ? `${x.name} ×${x.n}` : x.name }));
    box.replaceChildren(k('h2', { textContent: t('thanks')(ans.guest) }), k('p', { textContent: t('tally') + (demo ? (lang === 'ml' ? ' (സാമ്പിൾ)' : ' (sample)') : '') }), jars, ...(wall.children.length ? [k('p', { textContent: t('wall') }), wall] : []),
      k('div', { className: 'row' }, k('button', { type: 'button', className: 'plain', textContent: t('change'), onclick: () => next(0) }), k('button', { type: 'button', className: 'plain', textContent: t('another'), onclick: () => { ans = { id: newId() }; keep(); next(0); } })));
  }
  if (moved) { const h = box.querySelector('h2'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); scrollTo({ top: spot(), behavior: 'instant' }); }
}
// where to stop: the scene and the whole question, and on short screens the button first
const spot = () => { const g = $('#game'); return g.offsetTop + (step < 4 ? Math.max(0, g.offsetHeight - innerHeight) : 0); };
const keep = () => store.set('answer', ans);

$('#card').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  document.activeElement?.blur();
  if (step === 0) { if (ans.guess) next(1); return; }
  if (step < 3) return next(step + 1);
  if (step > 3) return;
  const err = $('.err'), go = $('#step .go');
  if (!ans.guest?.trim()) { err.textContent = t('needYou'); $('#you').focus(); return; }
  if (!ans.guess) return next(0);
  busy = true; go.disabled = true; go.textContent = t('sending'); err.textContent = '';
  try { tally = await call('/api/guess', { method: 'POST', body: JSON.stringify(ans) }); ans.sent = true; keep(); next(4); }
  catch { err.textContent = t('fail'); go.disabled = false; go.textContent = t('send'); }
  busy = false;
});
$('#lang').onclick = () => { lang = lang === 'ml' ? 'en' : 'ml'; store.set('lang', lang); words(); };

/* the flight follows the scroll; words come toward the guest and pass by */
const beats = [['#b1', -1, 0, .07, .16], ['#b2', .17, .22, .3, .37], ['#b3', .5, .57, .7, .78]].map(([s, ...v]) => [$(s), ...v]);
function place() {
  const p = Math.min(1, Math.max(0, scrollY / $('#game').offsetTop)); scene?.set(p);
  for (const [e, a, b, c, d] of beats) {
    const vis = p > a && p < d, i = Math.min(1, Math.max(0, (p - a) / (b - a))), o = Math.min(1, Math.max(0, (p - c) / (d - c)));
    e.style.visibility = vis ? 'visible' : 'hidden'; e.style.opacity = i * (1 - o); e.style.transform = `translate3d(0,${-o * 40}px,${(i - 1) * 500 + o * 420}px)`;
  }
}
addEventListener('scroll', place, { passive: true }); addEventListener('resize', place);
$('#fly').onclick = () => { // one tap plays the whole flight; touching the screen stops it
  const end = spot(), from = scrollY, ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 11000; let t0, stop = false;
  if (!ms) return scrollTo(0, end);
  const halt = () => stop = true; for (const n of ['touchstart', 'wheel', 'keydown']) addEventListener(n, halt, { once: true, passive: true });
  requestAnimationFrame(function f(n) { t0 ??= n; const k = Math.min(1, (n - t0) / ms); if (stop) return; scrollTo(0, from + (end - from) * (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2)); if (k < 1) requestAnimationFrame(f); });
};

history.scrollRestoration = 'manual';
words();
const shown = new Promise(r => setTimeout(r, 2900));
const got = call('/api/info').then(d => { info = d; words(); }).catch(() => { });
if (ans.sent) { step = 4; call('/api/results').then(r => { tally = r; show(); }).catch(() => { }); }
document.documentElement.style.overflow = 'hidden';
Promise.all([shown, Promise.race([got, new Promise(r => setTimeout(r, 5000))]), document.fonts.ready]).then(() => {
  document.documentElement.style.overflow = ''; scrollTo(0, 0); place(); $('#load').classList.add('open');
  setTimeout(() => $('#load').remove(), 1400);
});
window.__scene = scene;
