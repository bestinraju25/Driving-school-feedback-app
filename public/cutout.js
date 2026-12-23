// Cuts a person out of a photo, in the owner's own browser. Also finds the person inside a
// screenshot or a wide photo, so the owner does not have to crop first.
let engine;
function loadEngine() {
  engine ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'cutout/selfie_segmentation.js';
    s.onerror = no;
    s.onload = () => {
      const e = new SelfieSegmentation({ locateFile: f => new URL('cutout/' + f, document.baseURI).href });
      e.setOptions({ modelSelection: 0 });
      ok(e);
    };
    document.head.append(s);
  }).catch(e => { engine = undefined; throw e; });
  return engine;
}
async function personMask(canvas) {
  const e = await loadEngine();
  return new Promise((ok, no) => {
    setTimeout(() => no(new Error('timeout')), 45000);
    e.onResults(r => ok(draw(r.segmentationMask, canvas.width, canvas.height).getContext('2d').getImageData(0, 0, canvas.width, canvas.height)));
    e.send({ image: canvas }).catch(no);
  });
}
// The box around the person, ignoring stray specks: a row or column counts from 2% filled.
function personBox({ data, width: w, height: h }) {
  const cols = new Uint32Array(w), rows = new Uint32Array(h);
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (data[i] > 128) { cols[x]++; rows[y]++; }
  const span = (a, min) => [a.findIndex(n => n > min), a.findLastIndex(n => n > min) + 1];
  const [x0, x1] = span(cols, h * .02), [y0, y1] = span(rows, w * .02);
  if (x0 < 0 || y0 < 0 || (x1 - x0) * (y1 - y0) < w * h * .015) throw new Error('nobody');
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
async function cutOut(img) {
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const whole = draw(img, Math.round(img.width * k), Math.round(img.height * k));
  // First find the person, then look again close up for a clean edge.
  const a = personBox(await personMask(whole)), pad = Math.max(a.w, a.h) * .12;
  const x = Math.max(0, a.x - pad), y = Math.max(0, a.y - pad), w = Math.min(whole.width, a.x + a.w + pad) - x, h = Math.min(whole.height, a.y + a.h + pad, y + a.w * 1.5 + pad) - y;
  const z = Math.min(2, 900 / Math.max(w, h)), close = draw(whole, Math.round(w * z), Math.round(h * z), x, y, w, h);
  const mask = await personMask(close), b = personBox(mask);
  const cx = close.getContext('2d'), px = cx.getImageData(0, 0, close.width, close.height);
  for (let i = 3; i < px.data.length; i += 4) px.data[i] = Math.max(0, Math.min(255, (mask.data[i] - 90) * 1.9));
  cx.putImageData(px, 0, 0);
  const bh = Math.min(b.h, b.w * 1.3), f = Math.min(1, 520 / Math.max(b.w, bh));
  return draw(close, Math.round(b.w * f), Math.round(bh * f), b.x, b.y, b.w, bh).toDataURL('image/webp', .88);
}
