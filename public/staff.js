// Shared by the owner page and the portal: ratings in words and colours, passwords, forms.
const one = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toString();
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
// One scale everywhere: a colour and a word for every rating.
const level = v => !v ? ['none', 'No rating'] : v >= 8.5 ? ['good', 'Excellent'] : v >= 7 ? ['good', 'Good'] : v >= 5 ? ['mid', 'Average'] : ['low', 'Poor'];
const score = v => `<span class="score ${level(v)[0]}">${one(v)}</span>`;
// Slow on purpose: it makes guessing passwords expensive. Only the result leaves the phone.
async function stretch(password) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('alfa-feedback-owner'), iterations: 300000 }, k, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
// Runs a form's work once at a time and shows any error.
function onSubmit(form, work) {
  form.onsubmit = async e => {
    e.preventDefault();
    const b = form.querySelector('.go');
    b.disabled = true;
    try { await work(new FormData(form)); }
    catch (err) { if (err.status === 401 && data) return start(); toast(err.message); }
    finally { b.disabled = false; }
  };
}

