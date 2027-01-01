import { startScene } from './scene.js';
import { makeSound } from './sound.js';
import beeFile from './bee.mp3';

const $ = s => document.querySelector(s);
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const TEXT = {
  ml: {
    invite: 'സ്നേഹപൂർവ്വം ക്ഷണിക്കുന്നു', ceremony: '7th Month Ceremony', hero: 'ഏഴാം മാസത്തെ കൂട്ടിക്കൊണ്ടുപോകൽ ചടങ്ങിലേക്ക് സ്വാഗതം', fly: 'കൂട്ടിലേക്ക് പറക്കാം',
    home: m => `തേനീച്ച കൂടണയുന്നതുപോലെ ${m} സ്വന്തം വീട്ടിലേക്ക് പോകുന്നു`, coming: 'ഈ കൂട്ടിലേക്ക് ഒരു കുഞ്ഞുതേനീച്ച വരുന്നുണ്ട്',
    q1: 'വരുന്നത് ആരാണെന്ന് ഊഹിക്കാമോ?', boy: 'ആൺകുഞ്ഞ്', girl: 'പെൺകുഞ്ഞ്',
    ask: (n, w) => n === 1 ? `ഹായ്! ഞാൻ ${w}. എനിക്ക് എന്ത് പേരിടും?` : `ഇനി എന്റെ ഊഴം! ഞാൻ ${w}. എനിക്കും ഒരു പേര് പറയാമോ?`, boyBee: 'ബേബി ബോയ് ബീ', girlBee: 'ബേബി ഗേൾ ബീ', nice: n => `${n}! ഹായ്, നല്ല പേര്!`, name: 'നിങ്ങൾ നിർദ്ദേശിക്കുന്ന പേര്', nameHint: 'പേര് എഴുതൂ',
    q4: 'ഞാനാണ് ആ കുഞ്ഞുതേനീച്ച! ആശംസ തരാമോ?', you: 'നിങ്ങളുടെ പേര്', wish: 'ആശംസ (വേണമെങ്കിൽ മാത്രം)',
    next: 'അടുത്തത്', skip: 'പേര് തോന്നുന്നില്ല', back: 'പിന്നോട്ട്', send: 'അയയ്ക്കാം', sending: 'അയയ്ക്കുന്നു', needYou: 'നിങ്ങളുടെ പേര് എഴുതൂ.', fail: 'അയയ്ക്കാനായില്ല. ഇന്റർനെറ്റ് നോക്കൂ.',
    live: 'ഇപ്പോഴത്തെ വോട്ടുകൾ', thanks: n => `നന്ദി, ${n}!`, mine: 'നിങ്ങളുടെ ഊഹം', ahead: (w, n) => `${w} ${n} വോട്ടിന് മുന്നിൽ!`, tie: 'രണ്ടും ഒപ്പത്തിനൊപ്പം!', boyNames: 'ആൺപേരുകൾ', girlNames: 'പെൺപേരുകൾ', none: 'ആരും പറഞ്ഞിട്ടില്ല', again: 'വീണ്ടും അയയ്ക്കാം', sound: 'ശബ്ദം', change: 'എന്റെ ഉത്തരം മാറ്റാം', another: 'മറ്റൊരാൾക്ക് ഊഹിക്കാം', lang: 'English'
  },
  en: {
    invite: 'With love, we invite you', ceremony: '7th Month Ceremony', hero: 'Welcome to our seventh month homecoming ceremony', fly: 'Fly to the hive',
    home: m => `Like a bee flying home to her hive, ${m} is going home`, coming: 'A little bee is on the way to this hive',
    q1: 'Who do you think is coming?', boy: 'Baby boy', girl: 'Baby girl',
    ask: (n, w) => n === 1 ? `Hi! I’m the ${w}. What will you name me?` : `My turn! I’m the ${w}. Can you name me too?`, boyBee: 'baby boy bee', girlBee: 'baby girl bee', nice: n => `${n}! Ooh, I love it!`, name: 'Your suggestion', nameHint: 'Type a name',
    q4: 'I’m the little bee on the way! Do you have a wish for me?', you: 'Your name', wish: 'Your wish (optional)',
    next: 'Next', skip: 'No name in mind', back: 'Back', send: 'Send', sending: 'Sending', needYou: 'Enter your name.', fail: 'Not sent yet. Check your internet.',
    live: 'Live votes', thanks: n => `Thank you, ${n}!`, mine: 'Your guess', ahead: (w, n) => `${w} leads by ${n}!`, tie: 'It’s a tie!', boyNames: 'Boy names', girlNames: 'Girl names', none: 'None yet', again: 'Send again', sound: 'Sound', change: 'Change my answer', another: 'Let someone else guess', lang: 'മലയാളം'
  }
};
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
// the family's live preview (…/#board): only the board, from the live results; nothing is saved from it
const PREVIEW = location.hash === '#board';
let lang = store.get('lang') || 'ml', info = {}, step = 0, ans = PREVIEW ? { id: newId() } : store.get('answer') || { id: newId() }, tally = null, busy = false;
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

const sound = makeSound(store.get('mute') === true);
const BEE = Uint8Array.from(atob(beeFile), c => c.charCodeAt(0)).buffer; sound.file('bee', BEE);
let scene = null;
try { scene = startScene($('#sky')); } catch (e) { console.warn(e); document.body.classList.add('flat'); }

const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
const who = k => info[k + '_' + lang] || info[k + '_' + (lang === 'ml' ? 'en' : 'ml')] || '';
// both names in one script: the page's language if both are there, otherwise the other one
const couple = () => { for (const l of [lang, 'en', 'ml']) if (info['mother_' + l] && info['father_' + l]) return `${info['mother_' + l]} & ${info['father_' + l]}`; return who('mother') && who('father') ? `${who('mother')} & ${who('father')}` : ''; };
const bee = girl => `<svg viewBox="0 0 100 92" aria-hidden="true"><g fill="#fff" opacity=".85"><ellipse cx="22" cy="42" rx="20" ry="12" transform="rotate(24 22 42)"/><ellipse cx="78" cy="42" rx="20" ry="12" transform="rotate(-24 78 42)"/></g><ellipse cx="50" cy="65" rx="20" ry="25" fill="#ffc62b"/><path d="M31 60h38M31 71h38M37 82h26" stroke="#3b1c06" stroke-width="6"/><path d="M42 16Q38 6 31 5M58 16Q62 6 69 5" fill="none" stroke="#3b1c06" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="33" r="21" fill="#ffc62b"/><circle cx="42" cy="32" r="3.500" fill="#3b1c06"/><circle cx="58" cy="32" r="3.500" fill="#3b1c06"/><path d="M44 41q6 6 12 0" fill="none" stroke="#3b1c06" stroke-width="2.500" stroke-linecap="round"/>${girl ? '<g fill="#fff">' + [[31, 20], [37, 14], [44, 11], [51, 10], [58, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500"/>`).join('') + '</g>' : '<path d="M50 54l-12-6v12zM50 54l12-6v12z" fill="#fff"/><circle cx="50" cy="54" r="3" fill="#3b1c06"/>'}</svg>`;

function words() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  document.querySelectorAll('[data-names]').forEach(e => { e.textContent = couple(); e.hidden = !e.textContent; });
  $('#home').textContent = t('home')(who('mother') || 'Mom to Bee');
  $('#when').textContent = [info.date, info.place, info.note].filter(Boolean).join('\n');
  $('#lang').textContent = t('lang'); $('#snd').ariaLabel = t('sound');
  document.title = 'MOM TO BEE! 7th Month Ceremony';
  show();
}
// the bee that the guest guessed comes first, the other one after it
const sex = n => n === 1 ? ans.guess || 'boy' : ans.guess === 'girl' ? 'boy' : 'girl';
const beeAt = n => n === 1 || n === 2 ? (sex(n) === 'boy' ? 1 : 2) : n; // its number in the scene
const line = n => n === 3 ? t('q4') : t('ask')(n, t(sex(n) + 'Bee'));
const wait = ms => new Promise(r => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let typing = 0;
function say(text) { // the bee speaks letter by letter; screen readers get the whole line at once
  clearInterval(typing); const b = $('#bubble'), h = el('h2', { 'aria-label': text }), bits = [...new Intl.Segmenter(lang).segment(text)].map(x => el('i', { textContent: x.segment }));
  h.append(...bits); b.replaceChildren(h); b.hidden = false; let i = 0; const all = calm || document.body.classList.contains('flat');
  if (all) return bits.forEach(x => x.style.opacity = 1);
  sound.pop(); scene?.say(bits.length * .036 + .2); typing = setInterval(() => { if (i >= bits.length) return clearInterval(typing); if (i % 3 === 0) sound.talk(beeAt(step)); bits[i++].style.opacity = 1; }, 36);
}
function hush() { clearInterval(typing); $('#bubble').hidden = true; }
function room() { // tell the scene where the free space between the bubble and the card is
  const g = $('#game'), s = spot(); g.style.setProperty('--top', s - g.offsetTop + 'px');
  if (step < 1 || step > 3) return scene?.seat(0, PREVIEW ? .72 : .3, PREVIEW ? .2 : .3);
  const b = $('#bubble'), wide = innerWidth >= 900 && innerWidth > innerHeight, top = b.offsetTop - (s - g.offsetTop) + b.offsetHeight + 26, bottom = wide ? innerHeight - 30 : $('#card').offsetTop + g.offsetTop - s + 14, h = Math.max(90, bottom - top), mid = top + h / 2;
  $('#perch').style.top = s - g.offsetTop + mid - 60 + 'px';
  scene?.seat((b.offsetLeft + b.offsetWidth / 2) / innerWidth * 2 - 1, 1 - mid / innerHeight * 2, Math.min(h, innerWidth * .62) / innerHeight);
}
async function next(to) { // every step change is a small flight
  if (busy) return; busy = true;
  const g = $('#game'), name = to === step + 1 && (step === 1 || step === 2 ? ans[sex(step)] : '')?.trim();
  if (name) { say(t('nice')(name)); scene?.cheer(); if (!calm) await wait(1500); }
  hush(); g.classList.add('away'); if (!calm) await wait(380);
  sound.whoosh(); sound.buzz(2.4, .3, beeAt(to) === 2 ? 1.75 : to === 3 ? 2.1 : 1.45); if (to === 4) { sound.win(); seen = { boy: 0, girl: 0 }; shownAt = Date.now() + 1300; }
  if (to === 3) pull();
  step = to; show(true); scene?.go(beeAt(to)); if (scene && !calm) await wait(to && to < 4 ? 1900 : 900);
  g.classList.remove('away'); busy = false;
  if (to > 0 && to < 4) say(line(to));
}

function show(moved) {
  const talks = step > 0 && step < 4; $('#game').classList.toggle('talk', talks);
  if (talks && !moved) say(line(step));
  if (talks && moved) { const h = el('h2', { textContent: line(step) }); $('#bubble').replaceChildren(h); } // sized before it is shown
  $('#perch').innerHTML = talks ? bee(beeAt(step) === 2) : '';
  const box = $('#step'), k = (tag, p, ...c) => el(tag, p, ...c);
  [...$('#cells').children].forEach((c, i) => c.classList.toggle('on', i < step));
  const back = k('button', { type: 'button', className: 'plain', textContent: t('back'), onclick: () => next(step - 1) });
  if (step === 0) {
    const pair = k('div', { className: 'pair' });
    for (const g of ['boy', 'girl']) {
      const b = k('button', { type: 'button', className: `pick ${g[0]}${ans.guess && ans.guess !== g ? ' dim' : ''}`, 'aria-pressed': String(ans.guess === g), onclick: () => { ans.guess = g; keep(); scene?.cheer(); sound.pick(g === 'girl'); sound.buzz(1.1, .16, 1.5); show(); box.querySelector(`.${g[0]}`).focus({ preventScroll: true }); } });
      const s = k('span'); s.innerHTML = bee(g === 'girl'); b.append(s, el('em', {}, t(g))); pair.append(b);
    }
    box.replaceChildren(k('h2', { textContent: t('q1') }), pair, k('div', { className: 'row' }, k('button', { type: 'submit', className: 'go', disabled: !ans.guess, textContent: t('next') })));
  } else if (step < 3) {
    const g = sex(step);
    const inp = k('input', { id: 'nm', maxLength: 40, autocomplete: 'off', enterKeyHint: 'next', ariaLabel: t('name'), placeholder: t('nameHint'), value: ans[g] || '' });
    const go = k('button', { type: 'submit', className: 'go' }), label = () => go.textContent = inp.value.trim() ? t('next') : t('skip');
    inp.oninput = () => { ans[g] = inp.value; keep(); label(); sound.key(); }; label();
    box.replaceChildren(k('span', { className: 'tag' }, inp), k('div', { className: 'row' }, back, go));
  } else if (step === 3) {
    const you = k('input', { id: 'you', maxLength: 40, autocomplete: 'name', ariaLabel: t('you'), placeholder: t('you'), value: ans.guest || '', oninput: e => { ans.guest = e.target.value; keep(); sound.key(); } });
    const wish = k('textarea', { id: 'wish', maxLength: 300, rows: 2, ariaLabel: t('wish'), placeholder: t('wish'), value: ans.wish || '', oninput: e => { ans.wish = e.target.value; keep(); sound.key(); } });
    box.replaceChildren(k('span', { className: 'tag' }, you), wish, k('p', { className: 'err', role: 'alert' }), k('div', { className: 'row' }, back, k('button', { type: 'submit', className: 'go', textContent: t('send') })));
  } else {
    box.replaceChildren(...board());
  }
  room();
  if (moved) { const h = box.querySelector('h2') || box; h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); scrollTo({ top: spot(), behavior: 'instant' }); }
}
// where to stop: the scene and the whole question, and on short screens the button first
const spot = () => { const g = $('#game'); return g.offsetTop + (step < 4 ? Math.max(0, g.offsetHeight - innerHeight) : 0); };
let late = false;
async function deliver() { // one answer at a time, up to four tries
  const mine = ans, body = JSON.stringify(ans);
  for (let i = 0; i < 4; i++) {
    try { const r = await call('/api/guess', { method: 'POST', body }); if (mine !== ans) return; if (body === JSON.stringify(ans)) { delete ans.due; ans.saved = ans.guess; keep(); late = false; fresh(r); } return; }
    catch { await wait(1200 * (i + 1)); if (mine !== ans) return; }
  }
  late = true; if (step === 4) show();
}
let shownAt = 0;
const fresh = r => {
  const left = shownAt + 3000 - Date.now(); if (step === 4 && left > 0) return setTimeout(() => fresh(r), left); // let the first count finish
  const same = JSON.stringify(r) === JSON.stringify(tally); if (ans.due) return;
  const gain = PREVIEW && tally ? ['boy', 'girl'].filter(g => r[g] > tally[g]) : [];
  const apply = () => { tally = r; if (step === 4 && !same) show(); }; // the numbers change once the bee has been to its card
  if (!gain.length) return apply();
  Promise.all(gain.map(previewVote)).then(apply); };
// a new vote on the screen: the bee of that side comes in front of the board, circles its card, and only then the number goes up
function previewVote(g) {
  return new Promise(done => {
    const s = document.querySelector('.side.' + g[0]); if (!s || calm) return done();
    const q = s.getBoundingClientRect(), W = innerWidth, H = innerHeight, size = Math.min(W, H) * .15;
    const cx = q.left + q.width / 2, cy = q.top + q.height / 2, rx = q.width * .4, ry = q.height * .34;
    const fly = document.createElement('div'); fly.className = 'fly'; fly.style.width = fly.style.height = size + 'px';
    fly.innerHTML = s.querySelector('svg').outerHTML; document.body.append(fly);
    const at = (x, y, sc) => ({ transform: `translate(${x - size / 2}px, ${y - size / 2}px) scale(${sc})` }), frames = [], offsets = [];
    frames.push(at(W / 2, H + size, .4)); offsets.push(0);
    frames.push(at(W / 2, H * .4, 1.6)); offsets.push(.2);
    const N = 18;
    for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + i / N * 2.5 * Math.PI; frames.push(at(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 1.05)); offsets.push(.24 + i / N * .5); }
    frames.push(at(cx, H + size, .4)); offsets.push(1);
    sound.pick(g === 'girl'); sound.buzz(3, .22, g === 'girl' ? 1.7 : 1.4);
    const anim = fly.animate(frames.map((f, i) => ({ ...f, offset: offsets[i] })), { duration: 3200, easing: 'ease-in-out', fill: 'forwards' });
    setTimeout(done, 1700); anim.onfinish = () => fly.remove();
  });
}
let seen = { boy: 0, girl: 0 };
function board() {
  const r = tally || { boy: 0, girl: 0, boyNames: [], girlNames: [] }, gap = r.boy - r.girl, lead = gap > 0 ? 'boy' : gap < 0 ? 'girl' : '', k = (tag, p, ...c) => el(tag, p, ...c), CELLS = 12, still = calm || (seen.boy === r.boy && seen.girl === r.girl);
  const score = k('div', { className: 'score' }), rope = k('div', { className: 'rope' });
  for (const g of ['boy', 'girl']) {
    const num = k('b', { textContent: seen[g] }), s = k('button', { type: 'button', className: `side ${g[0]}${lead === g ? ' lead' : ''}`, ariaLabel: `${t(g)} ${r[g]}` });
    s.innerHTML = bee(g === 'girl'); s.append(num, t(g), k('small', { textContent: ans.guess === g ? t('mine') : '' }));
    s.onclick = () => { s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); scene?.hop(g === 'boy' ? 1 : 2); sound.pick(g === 'girl'); sound.buzz(1.6, .2, g === 'girl' ? 1.7 : 1.4); };
    score.append(s);
    const from = seen[g], to = r[g], n = Math.min(14, Math.abs(to - from)); // the count runs up
    for (let i = 1; i <= n; i++) setTimeout(() => { num.textContent = Math.round(from + (to - from) * i / n); if (g === 'boy' || r.boy < r.girl) sound.tick(i); if (i === n) s.classList.add('bump'); }, calm ? 0 : 500 + i * 80);
  }
  const b = r.boy + r.girl ? Math.round(r.boy / (r.boy + r.girl) * CELLS) : CELLS / 2;
  for (let i = 0; i < CELLS; i++) { const c = k('i'); rope.append(c); setTimeout(() => c.className = i < b ? 'b' : 'g', still ? 0 : 500 + Math.min(i, CELLS - 1 - i) * 90); }
  score.append(rope, k('p', { textContent: (lead ? t('ahead')(t(lead), Math.abs(gap)) : t('tie')) + (demo ? (lang === 'ml' ? ' (സാമ്പിൾ)' : ' (sample)') : '') }));
  seen = { boy: r.boy, girl: r.girl };
  const lists = k('div', { className: 'names2' });
  for (const g of ['boy', 'girl']) {
    const L = r[g + 'Names'], top = Math.max(1, ...L.map(x => x.n)), ol = k('ol');
    for (const x of L) { const li = k('li', { className: x.name.toLowerCase() === ans[g]?.trim().toLowerCase() ? 'mine' : '' }, k('span', { textContent: x.name }), k('b', { textContent: x.n })); li.style.setProperty('--w', x.n / top * 100 + '%'); ol.append(li); }
    lists.append(k('section', { className: g[0] }, k('h3', { textContent: t(g + 'Names') }), L.length ? ol : k('p', { className: 'none', textContent: t('none') })));
  }
  return [k('h2', { textContent: PREVIEW ? t('live') : t('thanks')(ans.guest) }),...(late ? [k('p', { className: 'retry' }, t('fail') + ' ', k('button', { type: 'button', className: 'plain', textContent: t('again'), onclick: () => { late = false; show(); deliver(); } }))] : []), score, lists,
    ...(PREVIEW ? [] : [k('div', { className: 'row' }, k('button', { type: 'button', className: 'plain', textContent: t('change'), onclick: () => next(0) }), k('button', { type: 'button', className: 'plain', textContent: t('another'), onclick: () => { ans = { id: newId() }; late = false; keep(); next(0); } }))])];
}
const pull = () => call('/api/results').then(fresh).catch(() => { });
if (!demo) setInterval(() => { if (step === 4 && !document.hidden && !busy && !ans.due) pull(); }, PREVIEW ? 5000 : 20000); // the board stays live
const keep = () => store.set('answer', ans);

$('#card').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  document.activeElement?.blur();
  if (step === 0) { if (ans.guess) next(1); return; }
  if (step < 3) return next(step + 1);
  if (step > 3) return;
  const err = $('.err'), go = $('#step .go');
  if (!ans.guest?.trim()) { err.textContent = t('needYou'); room(); $('#you').focus(); return; }
  if (!ans.guess) return next(0);
  // the guest goes straight on; the answer travels in the background and is tried again if it does not arrive
  const r = tally ? structuredClone(tally) : { boy: 0, girl: 0, boyNames: [], girlNames: [] }, old = ans.saved;
  if (!old) { r[ans.guess]++; for (const g of ['boy', 'girl']) { const n = ans[g]?.trim(), x = n && r[g + 'Names'].find(y => y.name.toLowerCase() === n.toLowerCase()); if (x) x.n++; else if (n) r[g + 'Names'].unshift({ name: n, n: 1 }); } }
  else if (old !== ans.guess) { r[ans.guess]++; r[old] = Math.max(0, r[old] - 1); }
  tally = r; ans.sent = true; ans.due = true; keep(); deliver(); next(4);
});
document.addEventListener('click', e => { if (e.target.closest('.go,.plain,#lang')) sound.click(); });
const mute = v => { store.set('mute', v); sound.mute(v); $('#snd').ariaPressed = String(!v); };
$('#snd').ariaPressed = String(store.get('mute') !== true); $('#snd').onclick = () => mute($('#snd').ariaPressed === 'true');
setInterval(() => sound.fly(Math.abs(scrollY - lastY)), 150);
$('#lang').onclick = () => { lang = lang === 'ml' ? 'en' : 'ml'; store.set('lang', lang); words(); };

/* the flight follows the scroll; words come toward the guest and pass by */
const beats = [['#b1', -1, 0, .05, .11], ['#b2', .12, .17, .42, .47], ['#b3', .53, .58, .84, .89]].map(([s, ...v]) => [$(s), ...v]);
// how far the flight is at each point of the scroll: it slows down while there is something to read
const PATH = [[0, 0], [.17, .2], [.42, .29], [.58, .53], [.84, .72], [1, 1]], CLOCK = [[0, 0], [2.6, .17], [8.6, .42], [11.4, .58], [17.4, .84], [20.2, 1]];
const along = (pts, v) => { const i = Math.max(1, pts.findIndex(k => v <= k[0])), [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0]))); };
let lastY = 0;
function place() {
  if (PREVIEW) return scene?.jump(1); // the screen view stays where the board is
  sound.fly(Math.abs(scrollY - lastY) / 14); lastY = scrollY;
  const p = Math.min(1, Math.max(0, scrollY / $('#game').offsetTop)); scene?.set(along(PATH, p));
  for (const [e, a, b, c, d] of beats) {
    const vis = p > a && p < d, i = Math.min(1, Math.max(0, (p - a) / (b - a))), o = Math.min(1, Math.max(0, (p - c) / (d - c)));
    e.style.visibility = vis ? 'visible' : 'hidden'; e.style.opacity = i * (1 - o); e.style.transform = `translate3d(0,${-o * 40}px,${(i - 1) * 500 + o * 420}px)`;
  }
}
addEventListener('scroll', place, { passive: true }); addEventListener('resize', () => { place(); room(); });
// the one-tap flight: a touch, wheel or key press pauses it for three seconds, then it carries on from where it stopped
const inv = y => { const i = Math.max(1, CLOCK.findIndex(k => y <= k[1])), [a, b] = [CLOCK[i - 1], CLOCK[i]]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1]))); }; // progress -> seconds into the flight
$('#fly').onclick = () => {
  const end = spot(); if (calm || !end) return scrollTo(0, end);
  const HALT = ['touchstart', 'wheel', 'keydown'];
  let raf = 0, pause = 0, run = false;
  const stop = () => { // the flight is over: forget the pauses
    run = false; cancelAnimationFrame(raf); clearTimeout(pause); for (const n of HALT) removeEventListener(n, halt);
  };
  const go = () => { // carry on from the current scroll position, along the rest of the flight
    cancelAnimationFrame(raf); run = true;
    const from = inv(Math.min(1, scrollY / end)), t0 = performance.now();
    const f = n => {
      if (!run) return;
      const t = from + (n - t0) / 1000;
      if (t >= 20.2) { scrollTo(0, end); return stop(); }
      scrollTo(0, Math.max(scrollY, end * along(CLOCK, t))); raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };
  const halt = () => { run = false; cancelAnimationFrame(raf); clearTimeout(pause); pause = setTimeout(go, 3000); };
  for (const n of HALT) addEventListener(n, halt, { passive: true });
  go();
};


history.scrollRestoration = 'manual';
words();
const shown = new Promise(r => setTimeout(r, 2900));
const got = call('/api/info').then(d => { info = d; words(); for (const k of ['music', 'bee']) if (d['sound_' + k]) fetch(`/api/sound/${k}?${d['sound_' + k]}`).then(r => r.ok ? r.blob() : Promise.reject()).then(async b => sound.file(k, k === 'bee' ? await b.arrayBuffer() : new Blob([b], { type: 'audio/mpeg' }))).catch(() => { }); }).catch(() => { });
if (PREVIEW) { step = 4; document.body.classList.add('screen'); scene?.screen(true); scene?.go(4); show(); pull(); }
else if (ans.sent) { step = 4; if (!ans.due) ans.saved ??= ans.guess; scene?.go(4); if (ans.due) deliver(); else pull(); }
document.documentElement.style.overflow = 'hidden';
Promise.all([shown, Promise.race([got, new Promise(r => setTimeout(r, 5000))]), document.fonts.ready]).then(() => {
  document.documentElement.style.overflow = ''; scrollTo(0, PREVIEW ? spot() : 0); place(); $('#load').classList.add('open');
  setTimeout(() => $('#load').remove(), 1400);
});
window.__scene = scene;
