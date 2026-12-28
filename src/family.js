import QR from 'qrcode';
const el = (tag, p = {}, ...c) => { const e = Object.assign(document.createElement(tag), p); e.append(...c); return e; };
const m = document.querySelector('#m');
let key = location.hash.slice(1); try { if (key) localStorage.setItem('family', key); else key = localStorage.getItem('family') || ''; } catch { }
history.replaceState(null, '', location.pathname);
const api = async (path = '', method = 'GET', body) => { const r = await fetch('/api/family' + path, { method, headers: { 'x-key': key }, body: body && JSON.stringify(body) }); if (!r.ok) throw Error(r.status); return r.json(); };
const QR_LINE = 'Scan to guess: boy or girl?';
const NAME = { boy: 'ആൺകുഞ്ഞ്', girl: 'പെൺകുഞ്ഞ്' };
const save = (name, blob) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
async function poster(info) {
  const c = el('canvas', { id: 'qr', width: 1080, height: 1440 }), x = c.getContext('2d'), q = document.createElement('canvas');
  await Promise.all([document.fonts.load('800 80px "Baloo Chettan 2"', 'Aഅ'), document.fonts.load('600 40px "Baloo Chettan 2"', 'Aഅ')]);
  x.fillStyle = '#ffb71b'; x.fillRect(0, 0, 1080, 1440);
  const hex = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
  x.strokeStyle = '#ffd257'; x.lineWidth = 10; for (let j = -1; j < 14; j++) for (let i = -1; i < 9; i++) { hex((i + (j & 1) * .5) * 139, j * 120, 80); x.stroke(); }
  hex(540, 800, 520); x.fillStyle = '#fff8df'; x.fill(); x.strokeStyle = '#3b1c06'; x.lineWidth = 16; x.stroke();
  await QR.toCanvas(q, location.origin + '/', { width: 640, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#2a1203', light: '#ffffff' } }); x.drawImage(q, 220, 480, 640, 640);
  x.fillStyle = '#3b1c06'; x.textAlign = 'center';
  const line = (s, y, size, w) => { do x.font = `${w} ${size}px "Baloo Chettan 2"`; while (x.measureText(s).width > 960 && (size -= 4) > 20); x.fillText(s, 540, y); };
  const both = [info.mother_ml || info.mother_en, info.father_ml || info.father_en].filter(Boolean).join(' & ');
  line('MOM TO BEE!', 135, 130, 800); line(both ? `${both}, 7th Month Ceremony` : '7th Month Ceremony', 215, 52, 600);
  line(info.qr_line || QR_LINE, 1396, 66, 800);
  return c;
}
function remover(text, path) { // the second tap within four seconds deletes
  const b = el('button', { className: 'plain del', type: 'button', textContent: text }); let sure = false;
  b.onclick = async () => { if (!sure) { sure = true; b.textContent = 'ഉറപ്പാണോ? മായ്ക്കാം'; setTimeout(() => { sure = false; b.textContent = text; }, 4000); return; } try { await api(path, 'DELETE'); draw(); } catch { b.textContent = 'ആയില്ല'; } };
  return b;
}
async function draw() {
  let d; try { d = await api(); } catch (e) { m.replaceChildren(el('h1', { textContent: 'തുറക്കാനായില്ല' }), el('p', { textContent: e.message === '403' ? 'വീട്ടുകാർക്കുള്ള സ്വകാര്യ ലിങ്ക് മുഴുവനായി തുറക്കുക.' : 'ഇന്റർനെറ്റ് നോക്കി പേജ് വീണ്ടും തുറക്കുക.' })); return; }
  const inp = (k, label, ph = '') => el('label', {}, label, el('input', { name: k, value: d.info[k] || '', placeholder: ph, maxLength: { note: 300, place: 120, date: 60, qr_line: 60 }[k] || 40 }));
  const msg = el('p', { role: 'status' }), form = el('form', {}, el('div', { className: 'two' }, inp('mother_ml', 'അമ്മയുടെ പേര്'), inp('father_ml', 'അച്ഛന്റെ പേര്'), inp('mother_en', 'അമ്മ (English)'), inp('father_en', 'അച്ഛൻ (English)')), inp('date', 'തീയതിയും സമയവും'), inp('place', 'സ്ഥലം'), inp('note', 'മറ്റെന്തെങ്കിലും'), inp('qr_line', 'QR-ന്റെ താഴത്തെ വരി', QR_LINE), el('div', { className: 'row' }, el('button', { className: 'go', textContent: 'സേവ് ചെയ്യാം' })), msg);
  form.onsubmit = async e => { e.preventDefault(); try { d.info = await api('', 'PUT', Object.fromEntries(new FormData(form))); msg.textContent = 'സേവ് ചെയ്തു.'; sheet.replaceWith(sheet = await poster(d.info)); } catch { msg.textContent = 'സേവ് ആയില്ല. വീണ്ടും അമർത്തൂ.'; } };
  const top = Math.max(1, d.boy, d.girl), jars = el('div', { className: 'jars' }, ...['boy', 'girl'].map(g => { const i = el('i'); i.style.height = d[g] / top * 84 + '%'; return el('div', { className: g[0] + ' mid' }, el('div', { className: 'jar' }, i, el('b', { textContent: d[g] })), NAME[g]); }));
  const wall = el('ul', { className: 'wall' }, ...['boy', 'girl'].flatMap(g => d[g + 'Names'].map(n => el('li', { className: g[0], textContent: n.n > 1 ? `${n.name} ×${n.n}` : n.name })))); wall.style.justifyContent = 'start';
  const list = d.list.map(r => {
    const edit = el('button', { className: 'plain', type: 'button', textContent: 'തിരുത്തുക' });
    const art = el('article', {}, el('b', { textContent: r.guest }), el('span', {}, edit, remover('മായ്ക്കുക', '/' + r.id)), el('p', { textContent: [`ഊഹം: ${NAME[r.guess]}`, r.boy && `ആൺകുഞ്ഞിന്: ${r.boy}`, r.girl && `പെൺകുഞ്ഞിന്: ${r.girl}`].filter(Boolean).join(', ') }), ...(r.wish ? [el('p', { textContent: `“${r.wish}”` })] : []));
    edit.onclick = () => {
      const f = (k, label, n = 40) => el('label', {}, label, el('input', { name: k, value: r[k], maxLength: n }));
      const sel = el('select', { name: 'guess' }, ...['boy', 'girl'].map(g => el('option', { value: g, textContent: NAME[g], selected: r.guess === g }))), err = el('p', { className: 'err', role: 'alert' });
      const cancel = el('button', { className: 'plain', type: 'button', textContent: 'വേണ്ട', onclick: () => ef.replaceWith(art) });
      const ef = el('form', { className: 'edit' }, f('guest', 'അതിഥിയുടെ പേര്'), el('label', {}, 'ഊഹം', sel), f('boy', 'ആൺകുഞ്ഞിന്റെ പേര്'), f('girl', 'പെൺകുഞ്ഞിന്റെ പേര്'), f('wish', 'ആശംസ', 300), err, el('div', { className: 'row' }, cancel, el('button', { className: 'go', textContent: 'സേവ് ചെയ്യാം' })));
      ef.onsubmit = async e => { e.preventDefault(); const b = Object.fromEntries(new FormData(ef)); if (!b.guest.trim()) { err.textContent = 'അതിഥിയുടെ പേര് എഴുതൂ.'; return; } try { await api('/' + r.id, 'PUT', b); draw(); } catch { err.textContent = 'സേവ് ആയില്ല. വീണ്ടും അമർത്തൂ.'; } };
      art.replaceWith(ef);
    };
    return art;
  });
  const csv = el('button', { className: 'plain', type: 'button', textContent: 'എല്ലാം Excel-നായി ഡൗൺലോഡ്' });
  csv.onclick = () => { const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`; save('guests.csv', new Blob(['\ufeff' + [['പേര്', 'ഊഹം', 'ആൺപേര്', 'പെൺപേര്', 'ആശംസ', 'സമയം'], ...d.list.map(r => [r.guest, NAME[r.guess], r.boy, r.girl, r.wish, new Date(r.at).toLocaleString('en-IN')])].map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); };
  let sheet = await poster(d.info);
  const dl = el('button', { className: 'go', type: 'button', textContent: 'QR ഡൗൺലോഡ്' }); dl.onclick = () => sheet.toBlob(b => save('honeybee-qr.png', b));
  m.replaceChildren(el('h1', { textContent: `${d.list.length} അതിഥികൾ ഊഹിച്ചു` }), jars, wall,
    el('section', {}, el('h2', { textContent: 'പേരുകളും വിവരങ്ങളും' }), form), el('section', { className: 'mid' }, el('h2', { textContent: 'QR പോസ്റ്റർ' }), sheet, dl),
    el('section', {}, el('h2', { textContent: 'ഉത്തരങ്ങൾ' }), ...(list.length ? [csv, ...list, remover('എല്ലാ ഉത്തരങ്ങളും മായ്ക്കുക', '/all')] : [el('p', { textContent: 'ഇതുവരെ ആരും ഉത്തരം അയച്ചിട്ടില്ല. QR പോസ്റ്റർ വാതിൽക്കൽ വെക്കൂ.' })])));
}
draw();
