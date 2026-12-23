// The student's side: choose instructors, rate each one, rate the office, send.
// The address bar holds the current step, so the phone's Back button works.
const TEXT = {
  en: {
    title: 'How was your drive with us?', intro: 'One minute. Honest words. Only the owner sees them.', name: 'Your name (optional)', start: 'Start', owner: 'Owner sign in',
    who: 'Who trained you?', whoHint: 'Choose everyone you want to rate.', car: 'Car', bike: 'Two-wheeler', empty: 'No instructors listed here yet.', rateN: n => `Rate ${n} instructor${n > 1 ? 's' : ''}`, onlyOffice: 'Only rate the office',
    words: ['', 'Very poor', 'Poor', 'Weak', 'Below average', 'Average', 'Fair', 'Good', 'Very good', 'Excellent', 'Outstanding'], turn: 'Turn the dial or tap a number', rating: 'Rating from 1 to 10',
    comments: 'Your comments', commentHint: 'What went well? What could be better?', of: (n, all) => `${n} of ${all}`, next: 'Continue', skip: 'Skip', back: 'Back', step: n => `Step ${n} of 4`,
    office: 'And our office?', officeHint: 'Licence papers, test dates and help from the staff.', well: 'What went well?', officeComment: 'Anything you want the owner to know', officeName: 'Office',
    ready: 'Ready to send?', from: n => `From ${n}`, noName: 'a student (no name)', nothing: 'Nothing to send yet', nothingHint: 'Go back and add a rating or a comment.', edit: 'Edit', send: 'Send feedback', sending: 'Sending…',
    thanks: 'Thank you!', done: 'Your feedback has reached the owner. Drive safely.', finish: 'Finish', failed: "We couldn't open the form", again: 'Try again',
  },
  ml: {
    title: 'നിങ്ങളുടെ ഡ്രൈവിംഗ് പഠനം എങ്ങനെ?', intro: 'ഒരു മിനിറ്റ് മതി. ഉള്ളത് തുറന്നു പറയാം, ഉടമ മാത്രമേ കാണൂ.', name: 'നിങ്ങളുടെ പേര് (വേണമെങ്കിൽ)', start: 'തുടങ്ങാം', owner: 'Owner sign in',
    who: 'ആരാണ് പഠിപ്പിച്ചത്?', whoHint: 'റേറ്റ് ചെയ്യേണ്ട എല്ലാവരെയും തിരഞ്ഞെടുക്കൂ.', car: 'കാർ', bike: 'ടൂവീലർ', empty: 'ഇവിടെ ഇപ്പോൾ ആരുമില്ല.', rateN: n => `${n} പേരെ റേറ്റ് ചെയ്യാം`, onlyOffice: 'ഓഫീസ് മാത്രം റേറ്റ് ചെയ്യാം',
    words: ['', 'വളരെ മോശം', 'മോശം', 'തൃപ്തിയില്ല', 'ശരാശരിയിലും താഴെ', 'ശരാശരി', 'കുഴപ്പമില്ല', 'നല്ലത്', 'വളരെ നല്ലത്', 'ഉഗ്രൻ', 'അടിപൊളി!'], turn: 'മീറ്റർ തിരിക്കൂ, അല്ലെങ്കിൽ നമ്പർ തൊടൂ', rating: '1 മുതൽ 10 വരെ റേറ്റിംഗ്',
    comments: 'നിങ്ങളുടെ അഭിപ്രായം', commentHint: 'എന്താണ് ഇഷ്ടപ്പെട്ടത്? എന്താണ് മെച്ചപ്പെടുത്തേണ്ടത്?', of: (n, all) => `${all}-ൽ ${n}`, next: 'തുടരാം', skip: 'ഒഴിവാക്കാം', back: 'പിന്നോട്ട്', step: n => `4-ൽ ${n}-ാം ഘട്ടം`,
    office: 'ഓഫീസ് എങ്ങനെയുണ്ടായിരുന്നു?', officeHint: 'ലൈസൻസ് പേപ്പറുകൾ, ടെസ്റ്റ് തീയതി, സ്റ്റാഫിന്റെ സഹായം.', well: 'എന്തൊക്കെ നന്നായി?', officeComment: 'ഉടമയോട് പറയാനുള്ളത് എഴുതാം', officeName: 'ഓഫീസ്',
    ready: 'അയക്കട്ടെ?', from: n => `അയക്കുന്നത്: ${n}`, noName: 'പേര് ചേർത്തിട്ടില്ല', nothing: 'അയക്കാൻ ഒന്നുമില്ല', nothingHint: 'പിന്നോട്ട് പോയി റേറ്റിംഗോ അഭിപ്രായമോ ചേർക്കൂ.', edit: 'മാറ്റാം', send: 'ഫീഡ്ബാക്ക് അയക്കാം', sending: 'അയക്കുന്നു…',
    thanks: 'നന്ദി!', done: 'നിങ്ങളുടെ ഫീഡ്ബാക്ക് ഉടമയ്ക്ക് കിട്ടി. സുരക്ഷിതമായി ഓടിക്കൂ.', finish: 'കഴിഞ്ഞു', failed: 'ഫോം തുറക്കാനായില്ല', again: 'വീണ്ടും ശ്രമിക്കാം',
    // Words that arrive from the server in English.
    'Car instructor': 'കാർ പരിശീലകൻ', 'Two-wheeler instructor': 'ടൂവീലർ പരിശീലകൻ', 'Smooth scheduling': 'സമയക്രമം', 'Friendly staff': 'സ്റ്റാഫിന്റെ പെരുമാറ്റം', 'Quick documentation': 'വേഗത്തിലുള്ള പേപ്പർവർക്ക്', 'Clear information': 'വ്യക്തമായ വിവരങ്ങൾ', 'Helpful support': 'സഹായം', 'Clean office': 'വൃത്തിയുള്ള ഓഫീസ്',
  },
};
const KEY = 'alfa-draft-2';
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const blank = () => ({ name: '', picked: [], reviews: {}, office: { rating: null, tags: [], comment: '' } });
let lang = store('alfa-lang') || (navigator.language.startsWith('ml') ? 'ml' : 'en'), T = TEXT[lang] || TEXT.en;
let info, tab = '4W', sent = false, draft = blank();
try { draft = { ...draft, ...JSON.parse(store(KEY)) }; } catch {}
const save = () => store(KEY, JSON.stringify(draft));
const go = step => { location.hash = step; };
const people = () => draft.picked.map(id => info.people.find(p => p.id === id)).filter(Boolean);
const given = r => !!r && !!(r.rating || r.comment?.trim() || r.tags?.length);
const local = s => esc(T[s] || s);

const bar = (back, label, extra = '') => `<div class="bar glass">${back ? `<a class="btn round" href="#${back}" aria-label="${T.back}">${icon('back')}</a>` : ''}<button class="btn go" id="next" ${extra}>${label}</button></div>`;
const dots = n => `<div class="dots" role="img" aria-label="${T.step(n)}">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;

// The speedometer: 41 marks over 220 degrees, running red, amber, green.
const MARKS = 40, FROM = 160, SWEEP = 220;
const mix = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
const shade = f => `rgb(${f < .5 ? mix([255, 92, 77], [255, 190, 84], f * 2) : mix([255, 190, 84], [92, 226, 160], f * 2 - 1)})`;
function rater(r) {
  const at = (f, d) => { const a = (FROM + SWEEP * f) * Math.PI / 180; return [150 + d * Math.cos(a), 152 + d * Math.sin(a)].map(v => v.toFixed(1)); };
  const marks = Array.from({ length: MARKS + 1 }, (_, i) => {
    const f = i / MARKS, big = i % 4 === 0, [x1, y1] = at(f, big ? 114 : 120), [x2, y2] = at(f, 136);
    return `<line class="${big ? 'big' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="--c:${shade(f)};transition-delay:${i * 7}ms"/>`;
  }).join('');
  return `<div class="dial" id="dial"><svg viewBox="0 0 300 210" aria-hidden="true">${marks}<g class="needle"><path d="M145.500 62L150 40l4.500 22z" fill="#fff"/></g></svg><output id="value"></output></div>
    <div class="nums" role="radiogroup" aria-label="${T.rating}">${T.words.slice(1).map((w, i) => `<button role="radio" aria-label="${i + 1}, ${w}" data-rate="${i + 1}">${i + 1}</button>`).join('')}</div>`;
}
function wireRater(r) {
  const dial = $('dial'), marks = dial.querySelectorAll('line'), needle = dial.querySelector('.needle');
  const label = () => { $('next').innerHTML = (given(r) ? T.next : T.skip) + icon('next'); };
  const draw = () => {
    const v = r.rating || 0;
    marks.forEach((m, i) => m.classList.toggle('on', v > 0 && i <= v * MARKS / 10));
    needle.style.transform = `rotate(${FROM - 270 + SWEEP * v / 10}deg)`;
    $('value').innerHTML = v ? `<b class="pop">${v}</b><span style="color:${shade(v / 10)}">${T.words[v]}</span>` : `<span class="soft">${T.turn}</span>`;
    document.querySelectorAll('[data-rate]').forEach(b => b.setAttribute('aria-checked', v === +b.dataset.rate));
    label();
  };
  const set = v => { if (v === r.rating) return; r.rating = v; save(); draw(); try { navigator.vibrate?.(12); } catch {} };
  document.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => set(r.rating === +b.dataset.rate ? null : +b.dataset.rate));
  const turn = e => {
    const b = dial.getBoundingClientRect(), k = 300 / b.width;
    let a = Math.atan2((e.clientY - b.top) * k - 152, (e.clientX - b.left) * k - 150) * 180 / Math.PI;
    if (a < 90) a += 360;
    set(Math.min(10, Math.max(1, Math.ceil((a - FROM) / SWEEP * 10))));
  };
  dial.onpointerdown = e => { dial.setPointerCapture(e.pointerId); turn(e); };
  dial.onpointermove = e => { if (dial.hasPointerCapture(e.pointerId)) turn(e); };
  $('comment').oninput = e => { r.comment = e.target.value; save(); label(); };
  draw();
  return label;
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, t0 = performance.now();
  c.className = 'confetti';
  document.body.append(c);
  const colors = ['#ffc56b', '#ff7a66', '#5ce2a0', '#f7f4ee', '#6fc3e8'];
  const bits = Array.from({ length: 130 }, (_, i) => ({ x: W * (i % 2), y: H * .55, vx: (i % 2 ? -1 : 1) * (100 + Math.random() * W * 1.1), vy: -H * (.5 + Math.random() * .75), s: 5 + Math.random() * 7, r: Math.random() * 6, c: colors[i % 5] }));
  const frame = now => {
    const t = (now - t0) / 1000;
    x.clearRect(0, 0, W, H);
    if (t > 3.5) return c.remove();
    for (const b of bits) {
      x.save(); x.globalAlpha = Math.min(1, 3.5 - t); x.fillStyle = b.c;
      x.translate(b.x + b.vx * t * (1 - t * .12), b.y + b.vy * t + H * .55 * t * t); x.rotate(b.r + t * 5); x.scale(1, Math.cos(t * 7 + b.r));
      x.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); x.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const screens = {
  home() {
    $('app').innerHTML = `<div class="top">${brand(info.school)}<button class="btn sm glass" id="lang" lang="${lang === 'ml' ? 'en' : 'ml'}">${lang === 'ml' ? 'English' : 'മലയാളം'}</button></div>
      <header class="hero"><h1>${T.title}</h1><p>${T.intro}</p></header>
      <section class="box glass"><label class="f">${T.name}<input id="name" maxlength="80" autocomplete="name" value="${esc(draft.name)}"></label>
        <button class="btn go" id="next">${T.start} ${icon('next')}</button><a class="link" style="justify-self:center;margin:-8px 0 -12px" href="admin.html">${T.owner}</a></section>`;
    $('name').oninput = e => { draft.name = e.target.value; save(); };
    $('next').onclick = () => go('who');
    $('lang').onclick = () => { lang = lang === 'ml' ? 'en' : 'ml'; T = TEXT[lang]; store('alfa-lang', lang); show(); };
  },
  who() {
    const list = info.people.filter(p => p.category === tab);
    $('app').innerHTML = `${dots(1)}<section class="box glass"><div><h2>${T.who}</h2><p class="soft">${T.whoHint}</p></div>
      <div class="seg"><button data-tab="4W" aria-pressed="${tab === '4W'}">${T.car}</button><button data-tab="2W" aria-pressed="${tab === '2W'}">${T.bike}</button></div>
      <div class="people">${list.map(p => `<button class="who" data-id="${esc(p.id)}" aria-pressed="${draft.picked.includes(p.id)}"><span class="tick">${icon('tick')}</span>${face(p)}<b>${esc(p.name)}</b><small>${local(p.role)}</small></button>`).join('') || `<p class="soft">${T.empty}</p>`}</div></section>
      ${bar('home', '')}`;
    const label = () => { const n = people().length; $('next').innerHTML = (n ? T.rateN(n) : T.onlyOffice) + icon('next'); };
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
    $('app').innerHTML = `${dots(2)}<section class="box glass"><div class="row">${face(p, true)}<div class="grow"><h2>${esc(p.name)}</h2><small>${local(p.role)}${all.length > 1 ? `, ${T.of(n, all.length)}` : ''}</small></div></div>
      ${rater(r)}<label class="f">${T.comments}<textarea id="comment" maxlength="1000" placeholder="${T.commentHint}">${esc(r.comment)}</textarea></label></section>${bar(n > 1 ? `rate-${n - 1}` : 'who', '')}`;
    wireRater(r);
    $('next').onclick = () => go(n < all.length ? `rate-${n + 1}` : 'office');
  },
  office() {
    const o = draft.office;
    $('app').innerHTML = `${dots(3)}<section class="box glass"><div><h2>${T.office}</h2><p class="soft">${T.officeHint}</p></div>
      ${rater(o)}<div role="group" aria-label="${T.well}"><b>${T.well}</b><div class="chips" style="margin-top:8px">${info.tags.map(t => `<button data-tag="${esc(t)}" aria-pressed="${o.tags.includes(t)}">${local(t)}</button>`).join('')}</div></div>
      <label class="f">${T.comments}<textarea id="comment" maxlength="1000" placeholder="${T.officeComment}">${esc(o.comment)}</textarea></label></section>${bar(people().length ? `rate-${people().length}` : 'who', '')}`;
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
    if (given(draft.office)) rows.push([{ name: T.officeName }, draft.office, 'office']);
    $('app').innerHTML = `${dots(4)}<section class="box glass"><div><h2>${rows.length ? T.ready : T.nothing}</h2><p class="soft">${rows.length ? T.from(esc(draft.name.trim() || T.noName)) : T.nothingHint}</p></div>
      <div class="list">${rows.map(([p, r, step]) => `<div><div class="row">${face(p, true)}<h3 class="grow">${esc(p.name)}</h3><span class="score ${r.rating ? '' : 'none'}"${r.rating ? ` style="background:${shade(r.rating / 10)};color:#1c1206"` : ''}>${r.rating || '–'}</span><a class="link" href="#${step}" aria-label="${T.edit}: ${esc(p.name)}">${T.edit}</a></div>
        ${r.tags?.length ? `<p class="soft" style="margin-top:8px">${r.tags.map(local).join(', ')}</p>` : ''}${r.comment.trim() ? `<p class="quote" style="margin-top:8px">${esc(r.comment.trim())}</p>` : ''}</div>`).join('')}</div></section>
      ${bar('office', T.send, rows.length ? '' : 'disabled')}`;
    $('next').onclick = async e => {
      const b = e.currentTarget;
      b.disabled = true; b.textContent = T.sending;
      try {
        await api('/feedback', 'POST', { student: draft.name, reviews: people().map(p => ({ id: p.id, ...draft.reviews[p.id] })).filter(given), office: given(draft.office) ? draft.office : null });
        draft = blank(); sent = true; save();
        location.replace('#done');
      } catch (err) { toast(err.message); b.disabled = false; b.textContent = T.send; }
    };
  },
  done() {
    if (!sent) return location.replace('#home');
    $('app').innerHTML = `${brand(info.school)}<header class="hero"><h1>${T.thanks}</h1><p>${T.done}</p></header><a class="btn go" href="#home">${T.finish}</a>`;
    confetti();
  },
};

function show() {
  let [name, n] = (location.hash.slice(1) || 'home').split('-');
  if (!Object.hasOwn(screens, name)) name = 'home';
  if (name !== 'done') sent = false;
  document.documentElement.lang = lang;
  view(name === 'home' || name === 'done');
  screens[name](+n || 1);
  scrollTo(0, 0);
}
async function start() {
  try { info = await api('/start'); }
  catch (e) {
    $('app').innerHTML = `<section class="box glass"><h2>${T.failed}</h2><p>${esc(e.message)}</p><button class="btn go" id="next">${T.again}</button></section>`;
    $('next').onclick = start;
    return;
  }
  onhashchange = show;
  show();
}
start();
