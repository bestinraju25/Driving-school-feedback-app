// The student's side: tap a card, rate in the pop-up, then check and send.
// The address bar holds the current step, so the phone's Back button works.
const TEXT = {
  en: {
    name: 'Your name', phone: 'Phone number', phoneHint: 'One feedback per number. Only the school office sees your name and number.', noNameLink: 'Give feedback without my name', needName: 'Type your name, or choose the option below.', needPhone: 'Type a 10-digit mobile number.', replace: 'Replace my earlier feedback', askUpdate: 'This number already sent feedback. Do you want to update it?', update: 'Yes, update it', keep: 'OK', existsHint: 'This number already sent feedback. Press again to replace it.', twice: 'Feedback was already sent with this phone number.', twiceAnon: 'Feedback was already sent from this phone today.', start: 'Start', owner: 'Owner sign in',
    who: 'Who trained you?', whoHint: 'Tap a card to rate that person.', empty: 'No instructors listed here yet.',
    words: ['', 'Very poor', 'Poor', 'Weak', 'Below average', 'Average', 'Fair', 'Good', 'Very good', 'Excellent', 'Outstanding'], turn: 'Turn the dial or tap a number', rating: 'Rating from 1 to 10',
    comments: 'Your comments', commentHint: 'What went well? What could be better?', back: 'Back', all: 'All', tap: 'Tap to rate', rated: 'Rated', close: 'Close', ok: 'Done', review: n => `Review and send (${n})`, first: 'Tap a card to rate',
    office: 'Our office', officeHint: 'Licence papers, test dates and help from the staff.', well: 'What went well?', officeComment: 'Anything you want the owner to know',
    ready: 'Ready to send?', from: n => `From ${n}`, noName: 'a student without a name', nothing: 'Nothing to send yet', nothingHint: 'Go back and add a rating or a comment.', edit: 'Edit', send: 'Send feedback', sending: 'Sending…',
    finish: 'Finish', failed: "We couldn't open the form", again: 'Try again',
  },
  ml: {
    name: 'നിങ്ങളുടെ പേര്', phone: 'ഫോൺ നമ്പർ', phoneHint: 'ഒരു നമ്പറിൽ നിന്ന് ഒരു ഫീഡ്ബാക്ക്. പേരും നമ്പറും സ്കൂൾ ഓഫീസ് മാത്രമേ കാണൂ.', noNameLink: 'പേര് പറയാതെ അയക്കാം', needName: 'പേര് എഴുതൂ, അല്ലെങ്കിൽ താഴെയുള്ള വഴി തിരഞ്ഞെടുക്കൂ.', needPhone: '10 അക്ക മൊബൈൽ നമ്പർ എഴുതൂ.', replace: 'മുമ്പത്തെ ഫീഡ്ബാക്ക് മാറ്റി പുതിയത് അയക്കാം', askUpdate: 'ഈ നമ്പറിൽ നിന്ന് ഫീഡ്ബാക്ക് നേരത്തെ അയച്ചിട്ടുണ്ട്. അപ്ഡേറ്റ് ചെയ്യണോ?', update: 'അതെ, അപ്ഡേറ്റ് ചെയ്യാം', keep: 'ശരി', existsHint: 'ഈ നമ്പറിൽ നിന്ന് നേരത്തെ ഫീഡ്ബാക്ക് ഉണ്ട്. മാറ്റാൻ വീണ്ടും അമർത്തൂ.', twice: 'ഈ ഫോൺ നമ്പറിൽ നിന്ന് ഫീഡ്ബാക്ക് നേരത്തെ കിട്ടിയിട്ടുണ്ട്.', twiceAnon: 'ഈ ഫോണിൽ നിന്ന് ഇന്ന് ഫീഡ്ബാക്ക് അയച്ചുകഴിഞ്ഞു.', start: 'തുടങ്ങാം', owner: 'Owner sign in',
    who: 'ആരാണ് പഠിപ്പിച്ചത്?', whoHint: 'റേറ്റ് ചെയ്യാൻ ആളുടെ കാർഡിൽ തൊടൂ.', empty: 'ഇവിടെ ഇപ്പോൾ ആരുമില്ല.',
    words: ['', 'വളരെ മോശം', 'മോശം', 'തൃപ്തിയില്ല', 'ശരാശരിയിലും താഴെ', 'ശരാശരി', 'കുഴപ്പമില്ല', 'നല്ലത്', 'വളരെ നല്ലത്', 'ഉഗ്രൻ', 'അടിപൊളി!'], turn: 'മീറ്റർ തിരിക്കൂ, അല്ലെങ്കിൽ നമ്പർ തൊടൂ', rating: '1 മുതൽ 10 വരെ റേറ്റിംഗ്',
    comments: 'നിങ്ങളുടെ അഭിപ്രായം', commentHint: 'എന്താണ് ഇഷ്ടപ്പെട്ടത്? എന്താണ് മെച്ചപ്പെടുത്തേണ്ടത്?', back: 'പിന്നോട്ട്', all: 'എല്ലാം', tap: 'റേറ്റ് ചെയ്യാം', rated: 'റേറ്റ് ചെയ്തു', close: 'അടയ്ക്കാം', ok: 'ശരി', review: n => `നോക്കി അയക്കാം (${n})`, first: 'കാർഡിൽ തൊടൂ',
    office: 'ഞങ്ങളുടെ ഓഫീസ്', officeHint: 'ലൈസൻസ് പേപ്പറുകൾ, ടെസ്റ്റ് തീയതി, സ്റ്റാഫിന്റെ സഹായം.', well: 'എന്തൊക്കെ നന്നായി?', officeComment: 'ഉടമയോട് പറയാനുള്ളത് എഴുതാം',
    ready: 'അയക്കട്ടെ?', from: n => `അയക്കുന്നത്: ${n}`, noName: 'പേര് പറയാതെ', nothing: 'അയക്കാൻ ഒന്നുമില്ല', nothingHint: 'പിന്നോട്ട് പോയി റേറ്റിംഗോ അഭിപ്രായമോ ചേർക്കൂ.', edit: 'മാറ്റാം', send: 'ഫീഡ്ബാക്ക് അയക്കാം', sending: 'അയക്കുന്നു…',
    failed: 'ഫോം തുറക്കാനായില്ല', again: 'വീണ്ടും ശ്രമിക്കാം',
    // Words that arrive from the server in English.
    'Patient': 'ക്ഷമയോടെ പഠിപ്പിച്ചു', 'Explains clearly': 'വ്യക്തമായി പറഞ്ഞുതന്നു', 'Builds confidence': 'ആത്മവിശ്വാസം തന്നു', 'On time': 'കൃത്യസമയം പാലിച്ചു', 'Friendly': 'നല്ല പെരുമാറ്റം', 'Safe driving': 'സുരക്ഷിത ഡ്രൈവിംഗ്',
    'Smooth scheduling': 'സമയക്രമം', 'Friendly staff': 'സ്റ്റാഫിന്റെ പെരുമാറ്റം', 'Quick documentation': 'വേഗത്തിലുള്ള പേപ്പർവർക്ക്', 'Clear information': 'വ്യക്തമായ വിവരങ്ങൾ', 'Helpful support': 'സഹായം', 'Clean office': 'വൃത്തിയുള്ള ഓഫീസ്',
  },
};
const KEY = SLUG + '-draft-2';
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const blank = () => ({ name: '', phone: '', anon: false, reviews: {}, office: { rating: null, tags: [], comment: '' } });
let lang = store('alfa-lang') || (navigator.language.startsWith('ml') ? 'ml' : 'en'), T = TEXT[lang] || TEXT.en;
let info, tab = '', sent = false, draft = blank();
try { draft = { ...draft, ...JSON.parse(store(KEY)) }; } catch {}
const save = () => store(KEY, JSON.stringify(draft));
const phoneOf = v => /^(?:0|91|0091)?([6-9]\d{9})$/.exec(v.replace(/\D/g, ''))?.[1] || ''; // the server checks this too
const ready = () => draft.anon || !!(draft.name.trim() && phoneOf(draft.phone));
// What this phone has already sent. The server is what enforces one feedback per number; this only says so early.
const SENT = SLUG + '-sent';
let before = {};
try { before = JSON.parse(store(SENT)) || {}; } catch {}
const already = () => Date.now() - (before.anon || 0) < 864e5;
let replacing = false; // set when the server says this number already sent feedback
let prefilled = ''; // the number whose earlier feedback was loaded into the draft
const go = step => { location.hash = step; };
const given = r => !!r && !!(r.rating || r.comment?.trim() || r.tags?.length);
// Everyone who has been rated, in the order of the list; the office comes last.
const rated = () => info.people.filter(p => given(draft.reviews[p.id]));
const OFFICE = () => ({ id: 'office', office: true, name: T.office, role: T.officeHint, photo: info.look.office });
const word = k => esc(info.look?.words?.[lang]?.[k] || WORDS[lang][k]);
const local = s => esc(T[s] || s);

const bar = (back, label, extra = '') => `<div class="bar glass"><a class="btn round" href="#${back}" aria-label="${T.back}">${icon('back')}</a><button class="btn go" id="next" ${extra}>${label}</button></div>`;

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
  return `<div class="dial" id="dial"><svg viewBox="0 0 300 210" aria-hidden="true">${marks}<g class="needle"><path d="M145.500 62L150 40l4.500 22z" fill="currentColor"/></g></svg><output id="value"></output></div>
    <div class="nums" role="radiogroup" aria-label="${T.rating}">${T.words.slice(1).map((w, i) => `<button role="radio" aria-label="${i + 1}, ${w}" data-rate="${i + 1}">${i + 1}</button>`).join('')}</div>`;
}
function wireRater(r) {
  const dial = $('dial'), marks = dial.querySelectorAll('line'), needle = dial.querySelector('.needle');
  const draw = () => {
    const v = r.rating || 0;
    marks.forEach((m, i) => m.classList.toggle('on', v > 0 && i <= v * MARKS / 10));
    needle.style.transform = `rotate(${FROM - 270 + SWEEP * v / 10}deg)`;
    $('value').innerHTML = v ? `<b class="pop">${v}</b><span class="verdict" style="background:${shade(v / 10)}">${T.words[v]}</span>` : `<span class="soft">${T.turn}</span>`;
    document.querySelectorAll('[data-rate]').forEach(b => b.setAttribute('aria-checked', v === +b.dataset.rate));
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
  $('comment').oninput = e => { r.comment = e.target.value; save(); };
  draw();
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
      <header class="hero"><h1>${word('title')}</h1><p>${word('intro')}</p></header>
      <form class="box glass" id="who-form" novalidate><label class="f">${T.name}<input id="name" maxlength="80" autocomplete="name" value="${esc(draft.name)}"></label>
        <label class="f">${T.phone}<input id="phone" type="tel" inputmode="tel" maxlength="18" autocomplete="tel-national" aria-describedby="phone-hint" value="${esc(draft.phone)}"></label>
        <small id="phone-hint">${T.phoneHint}</small><button class="btn go" id="next">${T.start} ${icon('next')}</button>
        <button type="button" class="btn" id="anon">${T.noNameLink}</button></form><a class="link owner-link" href="${HOME}/admin">${T.owner}</a>`;
    for (const k of ['name', 'phone']) $(k).oninput = e => { draft[k] = e.target.value; replacing = false; save(); $('phone-hint').textContent = T.phoneHint; $('phone-hint').className = ''; };
    const refuse = (message, field) => { $('phone-hint').textContent = message; $('phone-hint').className = 'bad'; if (field) $(field).focus(); };
    // Named students: the server says whether this number already sent feedback, and the student chooses to update or keep it.
    const askNumber = async () => {
      const b = $('next'); b.disabled = true;
      try {
        const { exists } = await api('/check', 'POST', { phone: draft.phone });
        if (!exists) {
          replacing = false;
          if (prefilled && prefilled !== phoneOf(draft.phone)) { draft.reviews = {}; draft.office = blank().office; prefilled = ''; save(); } // earlier feedback belonged to another number
          return go('who');
        }
        const d = document.createElement('dialog');
        d.className = 'sheet'; d.setAttribute('aria-label', T.askUpdate);
        d.style.cssText = 'background:#fbfaf8;color:#15191c;opacity:1';
        d.innerHTML = `<div style="padding:28px 24px"><p style="font-size:1.1rem;line-height:1.5;color:#15191c;margin:0">${T.askUpdate}</p><div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap"><button id="upd" style="flex:1;min-width:160px;min-height:52px;border:0;border-radius:999px;background:#f5c96a;color:#15191c;font-weight:700;font-size:1rem;font-family:inherit;cursor:pointer">${T.update}</button><button id="keep" style="flex:1;min-width:120px;min-height:52px;border:1.5px solid #9aa0a4;border-radius:999px;background:#fff;color:#15191c;font-weight:700;font-size:1rem;font-family:inherit;cursor:pointer">${T.keep}</button></div></div>`;
        d.onclose = () => { d.remove(); b.disabled = false; };
        document.body.append(d);
        d.querySelector('#keep').onclick = () => d.close();
        d.querySelector('#upd').onclick = async () => {
          // Load the earlier feedback, so the student edits it rather than starting blank.
          try {
            const m = await api('/mine', 'POST', { phone: draft.phone });
            draft.reviews = Object.fromEntries((m.reviews || []).map(r => [r.id, { rating: r.rating, tags: r.tags, comment: r.comment }]));
            draft.office = m.office || blank().office;
            prefilled = phoneOf(draft.phone); save();
          } catch (err) { toast(err.message); return; }
          replacing = true; d.close(); go('who');
        };
        d.showModal();
      } catch (err) { b.disabled = false; toast(err.message); }
    };
    const begin = anon => {
      draft.anon = anon; save();
      if (!anon && !draft.name.trim()) return refuse(T.needName, 'name');
      if (!anon && !phoneOf(draft.phone)) return refuse(T.needPhone, 'phone');
      if (anon && already()) return refuse(T.twiceAnon); // a number is checked by the server, which also knows about deleted feedback
      if (!anon) return askNumber();
      go('who');
    };
    $('who-form').onsubmit = e => { e.preventDefault(); begin(false); };
    $('anon').onclick = () => begin(true);
    $('lang').onclick = () => { lang = lang === 'ml' ? 'en' : 'ml'; T = TEXT[lang]; store('alfa-lang', lang); show(); };
  },
  who() {
    const n = rated().length + given(draft.office), l = lang === 'ml' ? 1 : 0, used = Object.keys(KINDS).filter(k => info.people.some(p => kinds(p).includes(k)));
    if (!used.includes(tab)) tab = '';
    const list = info.people.filter(p => !tab || kinds(p).includes(tab));
    const chips = (r, pills) => `${pills}${given(r) ? `<i class="yes">${r.rating ? `${T.rated} ${r.rating}` : T.rated}</i>` : `<i class="tap">${T.tap}</i>`}`;
    $('app').innerHTML = `<header class="head"><h2>${T.who}</h2><p class="soft">${T.whoHint}</p></header>
      ${used.length > 1 ? `<div class="seg slide">${[['', T.all], ...used.map(k => [k, KINDS[k][l]])].map(([k, name]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${name}</button>`).join('')}</div>` : ''}
      <div class="cards">${list.map(p => card({ ...p, role: roleOf(p, l) }, chips(draft.reviews[p.id], kindPills(p, l)), `data-open="${esc(p.id)}"`)).join('') || `<p class="soft">${T.empty}</p>`}${card(OFFICE(), chips(draft.office, ''), 'data-open="office"')}</div>
      ${bar('home', n ? T.review(n) + icon('next') : T.first, n ? '' : 'disabled')}`;
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; screens.who(); });
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { stepped = true; go('rate-' + b.dataset.open); });
    $('next').onclick = () => go('check');
  },
  check() {
    const rows = rated().map(p => [p, draft.reviews[p.id]]);
    if (given(draft.office)) rows.push([OFFICE(), draft.office]);
    $('app').innerHTML = `<header class="head"><h2>${rows.length ? T.ready : T.nothing}</h2><p class="soft">${rows.length ? T.from(esc(draft.anon ? T.noName : `${draft.name.trim()}, ${phoneOf(draft.phone)}`)) : T.nothingHint}</p></header>
      <section class="box glass"><div class="list">${rows.map(([p, r]) => `<div><div class="row"><span class="pose s">${portrait(p)}</span><h3 class="grow">${esc(p.name)}</h3><span class="score ${r.rating ? '' : 'none'}"${r.rating ? ` style="background:${shade(r.rating / 10)};color:#1c1206"` : ''}>${r.rating || '–'}</span><a class="link" href="#rate-${esc(p.id)}" aria-label="${T.edit}: ${esc(p.name)}">${T.edit}</a></div>
        ${r.tags?.length ? `<p class="soft" style="margin-top:8px">${r.tags.map(local).join(', ')}</p>` : ''}${r.comment.trim() ? `<p class="quote" style="margin-top:8px">${esc(r.comment.trim())}</p>` : ''}</div>`).join('')}</div></section>
      ${bar('who', replacing ? T.replace : T.send, rows.length ? '' : 'disabled')}`;
    document.querySelectorAll('.list .link').forEach(a => a.onclick = () => { stepped = true; });
    $('next').onclick = async e => {
      const b = e.currentTarget;
      b.disabled = true; b.textContent = T.sending;
      try {
        await api('/feedback', 'POST', { ...(draft.anon ? {} : { student: draft.name, phone: draft.phone, replace: replacing }), reviews: rated().map(p => ({ id: p.id, ...draft.reviews[p.id] })), office: given(draft.office) ? draft.office : null });
        if (draft.anon) { before = { ...before, anon: Date.now() }; store(SENT, JSON.stringify(before)); }
        replacing = false;
        draft = blank(); sent = true; save();
        location.replace('#done');
      } catch (err) {
        if (err.code === 'exists') { replacing = true; toast(T.existsHint); b.textContent = T.replace; }
        else { toast(err.message); b.textContent = T.send; }
        b.disabled = false;
      }
    };
  },
  done() {
    if (!sent) return location.replace('#home');
    // No button: the feedback is sent, so the page only says so. The tab closes itself where the browser allows it.
    $('app').innerHTML = `${brand(info.school)}<div class="thanks" role="status">
      <span class="tick-badge" aria-hidden="true">${icon('tick')}</span>
      <h1>${word('thanks')}</h1><p>${word('done')}</p>
      <small>${lang === 'ml' ? 'ഇനി ഈ ടാബ് അടയ്ക്കാം.' : 'You can close this tab now.'}</small></div>`;
    confetti();
    setTimeout(() => window.close(), 1500); // browsers only allow this for some tabs; the text above covers the rest
  },
};

// The rating pop-up. It has its own address (#rate-name), so the phone's Back button closes it.
// Everything typed is kept as it is typed; Done only closes the pop-up.
let base = '', stepped = false;
function openSheet(p, r) {
  r.tags ??= []; // a draft from before instructors had highlights
  const d = document.createElement('dialog');
  d.className = 'sheet glass'; d.id = 'sheet';
  d.setAttribute('aria-labelledby', 'sheet-name');
  d.innerHTML = `<header class="sheet-top"><span class="pose">${portrait(p)}</span><div class="grow"><h2 id="sheet-name">${esc(p.name)}</h2><p class="soft">${esc(roleOf(p, lang === 'ml' ? 1 : 0))}</p></div><button class="btn round x" aria-label="${T.close}">${icon('close')}</button></header>
    <div class="box">${rater(r)}<div role="group" aria-label="${T.well}"><b>${T.well}</b><div class="chips" style="margin-top:8px">${(p.office ? info.tags : info.skills).map(t => `<button data-tag="${esc(t)}" aria-pressed="${r.tags.includes(t)}">${local(t)}</button>`).join('')}</div></div>
    <label class="f">${T.comments}<textarea id="comment" rows="3" maxlength="1000" placeholder="${p.office ? T.officeComment : T.commentHint}">${esc(r.comment)}</textarea></label><button class="btn go ok">${T.ok}</button></div>`;
  d.dataset.id = p.id;
  document.body.append(d);
  wireRater(r);
  d.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => {
    const t = b.dataset.tag, on = !r.tags.includes(t);
    r.tags = on ? [...r.tags, t] : r.tags.filter(x => x !== t);
    b.setAttribute('aria-pressed', on); save();
  });
  d.querySelector('.x').onclick = d.querySelector('.ok').onclick = () => d.close();
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onclose = () => {
    if (!location.hash.startsWith('#rate-')) return;
    if (stepped) history.back(); else location.replace('#' + base);
  };
  d.showModal();
  d.querySelector('.ok').focus({ preventScroll: true, focusVisible: false });
  d.scrollTop = 0;
}

function show() {
  let [, name, id] = /^#?([a-z]*)-?(.*)$/.exec(location.hash) || [];
  if (['who', 'check', 'rate'].includes(name) && !ready()) return location.replace('#home'); // a name or the no-name choice comes first
  const old = $('sheet'), person = name === 'rate' && (id === 'office' ? OFFICE() : info.people.find(p => p.id === id));
  document.documentElement.lang = lang;
  if (person) {
    if (!base || base === 'home') { base = 'who'; view(false); screens.who(); }
    old?.remove();
    return openSheet(person, person.office ? draft.office : draft.reviews[person.id] ??= { rating: null, tags: [], comment: '' });
  }
  if (!Object.hasOwn(screens, name)) name = name === 'rate' ? 'who' : 'home';
  if (name !== 'done') sent = false;
  const back = old && name === base; // returning from the pop-up: same place, no entrance animation
  $('app').classList.toggle('still', !!back);
  const y = scrollY;
  base = name; stepped = false;
  view(name === 'home' || name === 'done');
  screens[name]();
  if (old) { old.close(); old.remove(); }
  scrollTo(0, back ? y : 0);
  if (back) document.querySelector(`[data-open="${CSS.escape(old.dataset.id)}"]`)?.focus({ preventScroll: true, focusVisible: false });
}
async function start() {
  try { info = await api('/start'); applyLook(info.look); document.title = info.school; }
  catch (e) {
    applyLook(); view(false);
    $('app').innerHTML = `<section class="box glass"><h2>${T.failed}</h2><p>${esc(e.message)}</p><button class="btn go" id="next">${T.again}</button></section>`;
    $('next').onclick = start;
    return;
  }
  onhashchange = show;
  show();
}
start();
