// Shared by the student and owner pages.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ICONS = {
  back: 'M15 5l-7 7 7 7', next: 'M5 12h14M13 6l6 6-6 6', tick: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14',
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', chat: 'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H10l-5 4v-4a1 1 0 0 1-1-1z',
  team: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3 2.800 3 5.500',  brush: 'M14.500 4.500l5 5L10 19H5v-5zM12 7l5 5', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const face = (p, small) => p.photo ? `<img class="face${small ? ' s' : ''}" src="${esc(p.photo)}" alt="">` : `<span class="face${small ? ' s' : ''}" aria-hidden="true">${esc([...p.name][0] || '?')}</span>`;
// "open" pages show the photograph; the others blur it behind the glass.
const view = open => { document.body.dataset.view = open ? 'open' : ''; $('app').classList.toggle('open', open); };
let logo = '';
const brand = school => `<div class="brand glass">${logo ? `<img class="logo" src="${esc(logo)}" alt="">` : '<span class="plate" aria-hidden="true">L</span>'}<span>${esc(school)}</span></div>`;

// The words an owner can replace. Anything left empty keeps the text here.
const WORDS = {
  en: { title: 'How was your drive with us?', intro: 'One minute. Honest words. Only the owner sees them.', thanks: 'Thank you!', done: 'Your feedback has reached the owner. Drive safely.' },
  ml: { title: 'നിങ്ങളുടെ ഡ്രൈവിംഗ് പഠനം എങ്ങനെ?', intro: 'ഒരു മിനിറ്റ് മതി. ഉള്ളത് തുറന്നു പറയാം, ഉടമ മാത്രമേ കാണൂ.', thanks: 'നന്ദി!', done: 'നിങ്ങളുടെ ഫീഡ്ബാക്ക് ഉടമയ്ക്ക് കിട്ടി. സുരക്ഷിതമായി ഓടിക്കൂ.' },
};
// Puts the owner's pictures and colour on the page, before the first screen is drawn.
function applyLook(l = {}) {
  const css = document.documentElement.style, own = !!l.photo;
  const url = u => `url("${new URL(u, document.baseURI).href}")`;
  css.setProperty('--photo', url(l.photo || 'road.webp'));
  css.setProperty('--soft-photo', url(l.soft || 'road-soft.webp'));
  css.setProperty('--dim', own ? .3 : 0);
  document.documentElement.classList.toggle('own', own);
  if (l.color) css.setProperty('--go', l.color); else css.removeProperty('--go');
  logo = l.logo || '';
  document.querySelector('link[rel=icon]').href = logo || 'icon.svg';
}

let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3500);
}
// window.demoApi is set only in the design preview, which has no server.
async function api(path, method = 'GET', body) {
  if (window.demoApi) return window.demoApi(path, method, body);
  let r;
  try {
    r = await fetch('/api' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  } catch { throw new Error('No internet connection. Please try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
