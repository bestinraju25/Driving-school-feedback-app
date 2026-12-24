// Shared by every page.
// The school's address: "alfa" in /alfa and /alfa/admin. The portal pages do not use it.
const SLUG = location.pathname.split('/')[1].toLowerCase(), HOME = '/' + SLUG;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ICONS = {
  close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', forward: 'M9 5l7 7-7 7', next: 'M5 12h14M13 6l6 6-6 6', tick: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', chat: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-5 4v-4a1 1 0 0 1-1-1z',
  team: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500',  brush: 'M14.500 4.500l5 5L10 19H5v-5zM12 7l5 5', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
// The large portrait on a card: a cut-out, a plain photo, or a drawn figure when there is none.
const FIGURES = {
  person: '<circle cx="60" cy="44" r="23"/><path d="M8 120c2-32 21-46 52-46s50 14 52 46z"/>',
  office: '<path d="M18 120V34l42-20v106zM64 120V52l38 12v56z"/><path class="hole" d="M29 48h9v11h-9zM45 42h8v13h-8zM29 71h9v11h-9zM45 68h8v12h-8zM29 94h9v11h-9zM45 93h8v12h-8zM75 72h7v10h-7zM88 76h6v9h-6zM75 94h7v26h-7z"/>',
};
const portrait = p => p.photo ? `<img class="portrait${p.cut ? '' : ' framed'}" src="${esc(p.photo)}" alt="">` : `<svg class="portrait" viewBox="0 0 120 120" aria-hidden="true">${FIGURES[p.office ? 'office' : 'person']}</svg>`;
// What people teach: English, Malayalam.
const KINDS = { '4W': ['Car', 'കാർ'], '2W': ['Two-wheeler', 'ടൂവീലർ'], '3W': ['Auto-rickshaw', 'ഓട്ടോ'], HV: ['Heavy vehicle', 'ഹെവി'] };
const kinds = p => (p.category || '').split(',').filter(k => KINDS[k]);
const kindPills = (p, l = 0) => kinds(p).map(k => `<i>${KINDS[k][l]}</i>`).join('');
const roleOf = (p, l = 0) => p.role || (kinds(p).length ? ['Instructor', 'പരിശീലകൻ'] : ['Staff', 'സ്റ്റാഫ്'])[l];
const card = (p, chips, attrs, foot = '') => `<button class="card glass" ${attrs}><span class="pose">${portrait(p)}</span><span class="about"><span class="pills">${chips}</span><b>${esc(p.name)}</b><small>${esc(roleOf(p))}</small>${foot}</span></button>`;

// "open" pages show the photograph; the others are light and plain.
const view = open => {
  document.body.dataset.view = open ? 'open' : '';
  $('app').classList.toggle('open', open);
  document.querySelector('meta[name=theme-color]').content = open ? '#0f2a3a' : '#f1f0ec';
};
let logo = '';
const brand = school => `<div class="brand${logo ? ' own-logo' : ' glass'}">${logo ? `<img class="logo" src="${esc(logo)}" alt="">` : '<span class="plate" aria-hidden="true">L</span>'}<span>${esc(school)}</span></div>`;

// The words an owner can replace. Anything left empty keeps the text here.
const WORDS = {
  en: { title: 'How was your drive with us?', intro: 'One minute. Honest words. Only the owner sees them.', thanks: 'Thank you!', done: 'Your feedback has reached the owner. Drive safely.' },
  ml: { title: 'നിങ്ങളുടെ ഡ്രൈവിംഗ് പഠനം എങ്ങനെ?', intro: 'ഒരു മിനിറ്റ് മതി. ഉള്ളത് തുറന്നു പറയാം, ഉടമ മാത്രമേ കാണൂ.', thanks: 'നന്ദി!', done: 'നിങ്ങളുടെ ഫീഡ്ബാക്ക് ഉടമയ്ക്ക് കിട്ടി. സുരക്ഷിതമായി ഓടിക്കൂ.' },
};
// Puts the owner's pictures and colour on the page, before the first screen is drawn.
function applyLook(l = {}) {
  const css = document.documentElement.style, own = !!l.photo;
  const url = u => `url("${new URL(u, document.baseURI).href}")`;
  css.setProperty('--photo', url(l.photo || '/road.webp'));
  css.setProperty('--dim', own ? .3 : 0);
  document.documentElement.classList.toggle('own', own);
  if (l.color) css.setProperty('--go', l.color); else css.removeProperty('--go');
  logo = l.logo || '';
  document.querySelector('link[rel=icon]').href = logo || '/icon.svg';
}

let toastTimer;
function toast(message) {
  const t = $('toast');
  t.textContent = message;
  // As a popover it is drawn above an open pop-up, which would otherwise hide it.
  if (t.showPopover) { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); }
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3500);
}
const apiUrl = path => path.startsWith('/portal/') ? '/api' + path : `/api/s/${SLUG}${path}`;
async function api(path, method = 'GET', body) {
  let r;
  try {
    r = await fetch(apiUrl(path), { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  } catch { throw new Error('No internet connection. Please try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
