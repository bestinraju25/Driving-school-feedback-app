// The owner's Results page: who got the most reviews, what students highlighted,
// and a line for every instructor, for one week, month or year at a time.
const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Days are counted in Indian time. Day 0 was a Thursday.
const dayNow = () => Math.floor((Date.now() + 198e5) / 864e5);
const dayOf = (y, m, d) => Date.UTC(y, m, d) / 864e5;
const parts = day => { const t = new Date(day * 864e5); return [t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()]; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

let span = 'month', anchor = dayNow(), metric = 'rating', focus = '', stats = null, request = 0;

// The chosen period, the one before it, and the points on the rating graph.
function period() {
  const [y, m] = parts(anchor), now = dayNow();
  let from, to, before, title, points;
  if (span === 'week') {
    from = anchor - (anchor + 3) % 7; to = from + 6; before = from - 7;
    const [, m1, d1] = parts(from), [, m2, d2] = parts(to);
    title = m1 === m2 ? `${d1} – ${d2} ${MONTHS[m2]}` : `${d1} ${MONTHS[m1]} – ${d2} ${MONTHS[m2]}`;
    points = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({ label, from: from + i, to: from + i }));
  } else if (span === 'month') {
    from = dayOf(y, m, 1); to = dayOf(y, m + 1, 0); before = dayOf(y, m - 1, 1);
    title = `${MONTHS[m]} ${y}`;
    points = [1, 8, 15, 22, 29].filter(d => from + d - 1 <= to).map(d => { const end = Math.min(from + d + 5, to); return { label: `${d}–${parts(end)[2]}`, from: from + d - 1, to: end }; });
  } else {
    from = dayOf(y, 0, 1); to = dayOf(y, 11, 31); before = dayOf(y - 1, 0, 1);
    title = String(y);
    points = MONTHS.map((label, i) => ({ label, from: dayOf(y, i, 1), to: dayOf(y, i + 1, 0) }));
  }
  const current = to >= now;
  return { from, to, before, title, points: points.filter(p => p.from <= now), slots: points, current, name: current ? `this ${span}` : title };
}
const step = back => { const p = period(); anchor = back ? p.before : Math.min(p.to + 1, dayNow()); return loadResults(); };

// Adds up one person's days. `id` is an instructor or "office".
function sum(id, from, to) {
  let n = 0, rated = 0, total = 0;
  for (const d of stats.days) if (d.id === id && d.day >= from && d.day <= to) { n += d.n; rated += d.rated; total += d.sum || 0; }
  return { n, rated, total, avg: rated ? total / rated : null };
}
function profile(p, i) {
  const r = stats.range, now = sum(p.id, r.from, r.to), old = sum(p.id, r.before, r.from - 1);
  return { ...p, ...now, color: SERIES[i] || '#8a9196', change: now.avg !== null && old.avg !== null ? Math.round((now.avg - old.avg) * 10) / 10 : null,
    tags: stats.tags.filter(t => t.id === p.id), comments: stats.comments.filter(c => c.id === p.id) };
}
const change = v => v === null ? '' : v === 0 ? '<span class="change">No change</span>' : `<span class="change ${v > 0 ? 'up' : 'down'}">${v > 0 ? '▲' : '▼'} ${one(Math.abs(v))}<span class="sr"> ${v > 0 ? 'higher' : 'lower'} than the ${span} before</span></span>`;
const quote = c => `<blockquote><p class="quote">${esc(c.comment)}</p><small>${esc(c.student || 'No name given')}${c.rating ? `, rated ${c.rating}` : ''}</small></blockquote>`;

function resultsShell() {
  return `<div class="seg" role="group" aria-label="Period">${['week', 'month', 'year'].map(s => `<button data-span="${s}" aria-pressed="${span === s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
    <div class="stepper"><button class="btn round glass" id="earlier" aria-label="Earlier">${icon('back')}</button><h2 id="period" aria-live="polite"></h2><button class="btn round glass" id="later" aria-label="Later">${icon('forward')}</button></div>
    <div id="results" class="results"></div>`;
}
async function loadResults() {
  const mine = ++request, r = period();
  $('period').textContent = r.title;
  $('later').disabled = r.current;
  document.querySelectorAll('[data-span]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.span === span);
    b.onclick = () => { span = b.dataset.span; anchor = Math.min(anchor, dayNow()); loadResults(); };
  });
  $('earlier').onclick = () => step(true);
  $('later').onclick = () => step(false);
  $('results').classList.add('busy');
  let got;
  try { got = await api(`/owner/period?from=${r.from}&to=${r.to}&before=${r.before}`); }
  catch (e) {
    if (e.status === 401) return start();
    if (mine === request && $('results')) { $('results').classList.remove('busy'); $('results').innerHTML = `<section class="box glass"><p>${esc(e.message)}</p><button class="btn go" id="again">Try again</button></section>`; $('again').onclick = loadResults; }
    return;
  }
  if (mine !== request || !$('results')) return; // a later tap won, or another tab is open
  stats = { ...got, range: r };
  drawResults();
}

function drawResults() {
  const r = stats.range, box = $('results');
  const everyone = data.people.map(profile), team = everyone.filter(p => p.n).sort((a, b) => b.n - a.n || (b.avg ?? 0) - (a.avg ?? 0));
  const office = profile({ id: 'office', office: true, name: 'Office', role: 'Licence papers, test dates and staff' }, 99);
  box.classList.remove('busy');
  if (!team.length && !office.n) {
    box.innerHTML = `<section class="box glass"><h3>No feedback ${r.current ? r.name : 'in ' + r.title} yet</h3><p class="soft">${r.current ? 'New feedback appears here as soon as a student sends it. Use the left arrow to see earlier results.' : 'Use the arrows to look at another period.'}</p></section>`;
    return;
  }
  const all = team.reduce((a, p) => ({ rated: a.rated + p.rated, total: a.total + p.total }), { rated: 0, total: 0 });
  const top = team[0], best = team.filter(p => p.rated >= 3).sort((a, b) => b.avg - a.avg || b.n - a.n)[0];
  const praise = top?.comments.find(c => (c.rating ?? 10) >= 7);
  box.innerHTML = `${top ? `<section class="champ glass"><div class="champ-top"><span class="pose">${portrait(top)}</span><div class="about"><span class="pills"><i class="first">Most reviews ${r.current ? r.name : 'in ' + r.title}</i></span><b>${esc(top.name)}</b><p><span class="big">${top.n}</span> review${top.n === 1 ? '' : 's'}</p><p class="soft">Average ${one(top.avg)} of 10 ${change(top.change)}</p></div></div>
      <div class="box">${top.tags.length ? `<div><h3>Students highlighted</h3><div class="pills" style="margin:10px 0 0">${top.tags.slice(0, 4).map(t => `<i class="yes">${esc(t.tag)} · ${t.n}</i>`).join('')}</div></div>` : ''}${praise ? quote(praise) : ''}<button class="btn" data-person="${esc(top.id)}">See everything about ${esc(top.name)}</button></div></section>` : ''}
    <section class="box glass"><div class="stats"><div><span class="big">${stats.students}</span><small>Students</small></div><div><span class="big">${one(all.rated ? all.total / all.rated : null)}</span><small>Instructors, out of 10</small></div><div><span class="big">${one(office.avg)}</span><small>Office, out of 10</small></div></div></section>
    ${team.length ? `<section class="box glass graph"><div><h3 id="graph-title"></h3><p class="soft" id="graph-note"></p></div>
      <div class="seg" role="group" aria-label="Show"><button data-metric="rating">Rating</button><button data-metric="reviews">Reviews</button></div>
      <div class="plot" id="plot" tabindex="0" role="img"></div>
      <div class="chips legend">${team.map(p => `<button data-focus="${esc(p.id)}"><i style="background:${p.color}"></i>${esc(p.name)}</button>`).join('')}</div></section>
    <section class="box glass"><h3>All instructors</h3><div class="list">${team.map((p, i) => `<button class="row person" data-person="${esc(p.id)}"><span class="rank">${i + 1}</span><span class="pose s">${portrait(p)}</span><span class="grow"><b>${esc(p.name)}</b><small>${plural(p.n, 'review')} ${change(p.change)}</small></span>${score(p.avg)}</button>`).join('')}</div>${best && best.id !== top.id ? `<p class="soft">Highest rating: <b>${esc(best.name)}</b>, ${one(best.avg)} from ${plural(best.rated, 'rating')}.</p>` : ''}</section>` : ''}
    ${office.n ? `<section class="box glass"><h3>Office</h3><button class="row person" data-person="office"><span class="pose s">${portrait(office)}</span><span class="grow"><b>${office.tags.length ? esc(office.tags[0].tag) : 'Office'}</b><small>${office.tags.length ? 'Highlighted most, ' : ''}${plural(office.n, 'review')} ${change(office.change)}</small></span>${score(office.avg)}</button></section>` : ''}`;
  box.querySelectorAll('[data-person]').forEach(b => b.onclick = () => openPerson([...team, office].find(p => p.id === b.dataset.person)));
  if (!team.length) return;
  if (!team.some(p => p.id === focus)) focus = '';
  const graph = () => {
    box.querySelectorAll('[data-metric]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.metric === metric); b.onclick = () => { metric = b.dataset.metric; graph(); }; });
    box.querySelectorAll('[data-focus]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.focus === focus); b.onclick = () => { focus = focus === b.dataset.focus ? '' : b.dataset.focus; graph(); }; });
    drawGraph(team);
  };
  graph();
  resizer.disconnect();
  resizer.observe($('plot'));
  lastTeam = team;
}
let lastTeam = [], lastWidth = 0;
const resizer = new ResizeObserver(([e]) => { if ($('plot') && Math.abs(e.contentRect.width - lastWidth) > 1) drawGraph(lastTeam); });

// Rating: the average at each point, so lines rise and fall. Reviews: a running total, like runs in a match.
function drawGraph(team) {
  const plot = $('plot'), r = stats.range, W = lastWidth = plot.clientWidth, H = 250, L = 26, R = 44, T = 14, B = 30, counting = metric === 'reviews';
  $('graph-title').textContent = counting ? 'Reviews adding up' : 'Ratings, up and down';
  $('graph-note').textContent = counting ? 'Running total for each instructor. Touch the graph to see the numbers.' : `Average rating ${{ week: 'each day', month: 'each week of the month', year: 'each month' }[span]}. Touch the graph to see the numbers.`;
  const last = Math.min(r.to, dayNow());
  const xs = counting ? Array.from({ length: last - r.from + 1 }, (_, i) => ({ from: r.from, to: r.from + i, at: r.from + i })) : r.points;
  const room = counting ? r.to - r.from : r.slots.length - 1, X = i => L + 8 + (W - L - R - 16) * i / Math.max(1, room);
  const lines = team.map(p => ({ p, v: xs.map(b => { const s = sum(p.id, b.from, b.to); return counting ? s.n : s.avg; }) }));
  const values = lines.flatMap(l => l.v).filter(v => v !== null);
  const low = counting ? 0 : Math.max(0, Math.floor(Math.min(...values, 9)) - 1), top = counting ? Math.max(4, ...values) : 10;
  const gap = Math.max(1, Math.ceil((top - low) / 5)), high = counting ? low + Math.ceil((top - low) / gap) * gap : 10;
  const Y = v => T + (H - T - B) * (1 - (v - low) / (high - low));
  const ticks = []; for (let v = high; v >= low; v -= gap) ticks.push(v);
  const slots = counting && span !== 'week' ? r.slots.map(s => ({ label: span === 'year' ? s.label : String(parts(s.from)[2]), x: X(s.from - r.from) })) : r.slots.map((s, i) => ({ label: s.label, x: X(i) }));
  const every = slots.length > 7 && W < 520 ? 2 : 1;
  // Faces at the line ends, moved apart when they would touch.
  const ends = lines.map(l => { const i = l.v.findLastIndex(v => v !== null); return i < 0 ? null : { l, i, y: Y(l.v[i]) }; }).filter(Boolean).sort((a, b) => a.y - b.y);
  const size = Math.min(26, (H - T - B + 20) / ends.length);
  ends.forEach((e, i) => { e.at = Math.max(e.y, i ? ends[i - 1].at + size : T); });
  for (let i = ends.length - 1, max = H - B + 8; i >= 0; i--) { ends[i].at = Math.min(ends[i].at, max); max = ends[i].at - size; }
  const dim = id => focus && focus !== id;
  const order = [...ends].sort((a, b) => (a.l.p.id === focus) - (b.l.p.id === focus));
  plot.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">
    ${ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${slots.map((s, i) => i % every ? '' : `<text x="${s.x}" y="${H - 8}" text-anchor="middle">${s.label}</text>`).join('')}
    <line id="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
    ${order.map(({ l, i, y, at }) => {
      const pts = l.v.map((v, k) => v === null ? null : [X(k), Y(v)]).filter(Boolean), c = dim(l.p.id) ? '#c9cdca' : l.p.color;
      return `<g stroke="${c}" fill="none"><path d="M${X(i)} ${y}H${Math.max(X(i), W - R - 8)}L${W - R + 14} ${at}" stroke-width="1.5" stroke-dasharray="2 4"/><path d="M${pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}" stroke-width="${l.p.id === focus ? 3.5 : 2.5}" stroke-linejoin="round" stroke-linecap="round"/>${counting ? '' : pts.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="4.5" fill="${c}" stroke="#fbfaf8" stroke-width="2"/>`).join('')}</g>`;
    }).join('')}</svg>
    ${ends.map(({ l, at }) => `<span class="end${dim(l.p.id) ? ' dim' : ''}" style="top:${at}px;border-color:${l.p.color}">${l.p.photo ? `<img src="${esc(l.p.photo)}" alt="">` : esc([...l.p.name][0])}</span>`).join('')}
    <div class="tip" id="tip" hidden></div>`;
  plot.setAttribute('aria-label', `${$('graph-title').textContent}, ${r.title}. ${ends.map(({ l, i }) => `${l.p.name} ${one(l.v[i])}`).join(', ')}. Left and right arrow keys read each point.`);

  let at = -1;
  const show = k => {
    at = Math.max(0, Math.min(xs.length - 1, k));
    const rows = lines.map(l => [l.p, l.v[at]]).filter(x => x[1] !== null && !dim(x[0].id)).sort((a, b) => b[1] - a[1]), x = X(at), tip = $('tip');
    const [, m, d] = parts(xs[at].to), name = counting ? `Up to ${d} ${MONTHS[m]}` : span === 'week' ? `${xs[at].label} ${d} ${MONTHS[m]}` : span === 'month' ? `${xs[at].label} ${MONTHS[m]}` : xs[at].label;
    $('cross').setAttribute('x1', x); $('cross').setAttribute('x2', x); $('cross').setAttribute('visibility', 'visible');
    tip.innerHTML = `<b>${name}</b>${rows.map(([p, v]) => `<span><i style="background:${p.color}"></i>${esc(p.name)}<strong>${one(v)}</strong></span>`).join('') || '<span>No ratings</span>'}`;
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x < W / 2 ? x + 12 : x - tip.offsetWidth - 12)) + 'px';
  };
  const hide = () => { at = -1; $('tip').hidden = true; $('cross').setAttribute('visibility', 'hidden'); };
  plot.onpointerdown = plot.onpointermove = e => show(Math.round((e.clientX - plot.getBoundingClientRect().left - L - 8) / ((W - L - R - 16) / Math.max(1, room))));
  plot.onpointerleave = e => { if (e.pointerType === 'mouse') hide(); };
  plot.onblur = hide;
  plot.onkeydown = e => {
    if (e.key === 'Escape') return hide();
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (move) { e.preventDefault(); show(at < 0 ? (move > 0 ? 0 : xs.length - 1) : at + move); }
  };
}

function openPerson(p) {
  const d = document.createElement('dialog'), most = p.tags[0]?.n || 1;
  const good = p.comments.filter(c => (c.rating ?? 10) >= 7).slice(0, 3), low = p.comments.filter(c => c.rating && c.rating < 7).sort((a, b) => a.rating - b.rating).slice(0, 2);
  d.className = 'sheet glass';
  d.setAttribute('aria-labelledby', 'person-name');
  d.innerHTML = `<header class="sheet-top"><span class="pose">${portrait(p)}</span><div class="grow"><h2 id="person-name">${esc(p.name)}</h2><p>${esc(stats.range.title)}</p></div><button class="btn round x" aria-label="Close">${icon('close')}</button></header>
    <div class="box"><div class="stats"><div><span class="big">${p.n}</span><small>Reviews</small></div><div><span class="big">${one(p.avg)}</span><small>Out of 10</small></div><div><span class="big">${p.change === null ? '–' : (p.change > 0 ? '+' : p.change < 0 ? '−' : '') + one(Math.abs(p.change))}</span><small>Against the ${span} before</small></div></div>
      ${p.tags.length ? `<div><h3>What students highlighted</h3>${p.tags.map(t => `<div class="bar-row"><span>${esc(t.tag)}</span><b>${t.n}</b><div class="track"><i style="width:${t.n / most * 100}%"></i></div></div>`).join('')}</div>` : ''}
      ${good.length ? `<div><h3>What they liked</h3>${good.map(quote).join('')}</div>` : ''}${low.length ? `<div><h3>What could be better</h3>${low.map(quote).join('')}</div>` : ''}
      ${p.tags.length || p.comments.length ? '' : '<p class="soft">Only ratings so far, no comments or highlights.</p>'}
      <button class="btn go ok">See all feedback</button></div>`;
  document.body.append(d);
  d.onclose = () => d.remove();
  d.onclick = e => { if (e.target === d) d.close(); };
  d.querySelector('.x').onclick = () => d.close();
  d.querySelector('.ok').onclick = () => { d.close(); filter = p.id; find = ''; tab = 'chat'; show(); scrollTo(0, 0); };
  d.showModal();
}
