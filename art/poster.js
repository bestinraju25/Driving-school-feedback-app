// Renders the QR poster's picture (src/poster.jpg). Text and QR are added on the family page.
import * as T from 'three';
import { makeBee, hexRing } from '../src/scene.js';
const W = 2100, H = 2800, r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.14;
const s = new T.Scene(); s.background = new T.Color('#e88a08');
const cam = new T.OrthographicCamera(-10.5, 10.5, 14, -14, .1, 80); cam.position.z = 40;
s.add(new T.HemisphereLight('#fffaf0', '#f0a040', 2.1));
const sun = new T.DirectionalLight('#fff3d6', 2.3); sun.position.set(-9, 13, 22); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 1, far: 60 }); s.add(sun);
const std = (color, o) => new T.MeshStandardMaterial({ color, roughness: .5, ...o });
const add = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; s.add(o); return o; };
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// comb wall
const R = 1.55, w = R * Math.sqrt(3), ring = hexRing(R * .99, .6), cell = new T.CylinderGeometry(R * .86, R * .86, .2, 6).rotateX(Math.PI / 2), wax = std('#ffc244');
const tones = ['#ffab14', '#ffb92e', '#f99a08', '#ffc94f', '#f58c00'].map(c => std(c, { roughness: .16 }));
for (let j = -7; j <= 7; j++) for (let i = -5; i <= 5; i++) { const x = (i + (Math.abs(j) % 2) * .5) * w, y = j * 1.5 * R; add(ring, wax, x, y, 0); add(cell, tones[Math.floor(rnd() * 5)], x, y, .1 + rnd() * .2); }
const ext = (sh, d, b) => new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 10, curveSegments: 24 });
// honey pouring from the top edge, the title's ground
const h = new T.Shape(); h.moveTo(-13, 16); h.lineTo(-13, 7.4);
let x = -11.4; for (const [d, len] of [[1.7, 4.4], [2, 1.9], [1.5, .5], [2.1, .9], [1.5, .15], [1.7, .7], [2.1, 1.1], [1.5, .3], [1.9, 1.7], [1.5, .6], [1.8, 2.6], [1.7, 4.2], [2, 2.4]]) {
  const y = 8.6, rr = d / 2 - .22; h.lineTo(x, y); h.lineTo(x, y - len); h.absarc(x + rr, y - len, rr, Math.PI, 2 * Math.PI, false); h.lineTo(x + 2 * rr, y); h.absarc(x + 2 * rr + .22, y, .22, Math.PI, 0, true); x += d;
}
 h.lineTo(13, 16);
add(ext(h, .5, .3), std('#ffcf3f', { roughness: .13 }), 0, 0, 1.5);
// the panel for the code
const hex = q => { const p = new T.Shape(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); return p; };
add(ext(hex(9.5), .5, .28), std('#ffd978', { roughness: .35 }), 0, -1.5, .9);
add(ext(hex(8.85), .3, .1), new T.MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }), 0, -1.5, 1.55);
// the plank under it
const pl = new T.Shape(); [[-9.1, 0], [-8.3, 1.15], [8.3, 1.15], [9.1, 0], [8.3, -1.15], [-8.3, -1.15]].forEach(([a, b], i) => pl[i ? 'lineTo' : 'moveTo'](a, b)); pl.closePath();
add(ext(pl, .4, .14), std('#4a2509', { roughness: .45 }), 0, -12.35, 2.4);
// marigolds
const petal = new T.SphereGeometry(1, 10, 8), mats = ['#ff8a14', '#ffb81c', '#ff7410', '#ffd036'].map(c => std(c, { roughness: .8 }));
const flower = (fx, fy, q, c, z = 2.6) => { for (let l = 0; l < 5; l++) { const n = 15 - l * 3, rad = q * (1 - l * .21); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + l * .5, m = add(petal, mats[(c + (l % 2) * 0) % 4], fx + Math.cos(a) * rad * .78, fy + Math.sin(a) * rad * .78, z + l * q * .2); m.scale.set(q * .3, q * .2, q * .17); m.rotation.z = a; } } };
const leafM = std('#3f9b4a', { roughness: .6 });
const leaf = (lx, ly, a, q) => { const m = add(petal, leafM, lx, ly, 2.2); m.scale.set(q, q * .34, .14); m.rotation.z = a; };
for (const k of [-1, 1]) { leaf(k * 9.8, -7.6, k * 1.9, 1.7); leaf(k * 6.5, -10.2, k * .5, 1.6); leaf(k * 7.6, -8.2, k * -.7 + (k < 0 ? Math.PI : 0), 1.5); flower(k * 9.3, -9.4, 1.55, k < 0 ? 0 : 1); flower(k * 7.2, -10.1, 1.1, k < 0 ? 1 : 2, 3); flower(k * 9.9, -7.3, .85, 3); }
// bees
const bee = (o, bx, by, q, ry, rx = .12, rz = 0) => { const b = makeBee(o); b.position.set(bx, by, 4.6); b.scale.setScalar(q); b.rotation.set(rx, ry, rz); b.userData.flap(o.t ?? .012); b.traverse(m => { if (m.isMesh) m.castShadow = !m.material.transparent; }); s.add(b); };
bee({ jasmine: true }, -7.75, 5.1, 1.5, .62, .15, .1);
bee({ t: .05 }, 8.05, 5.0, 1.02, -.7, .15, -.12);
bee({ t: .02 }, -8.6, -4.9, .66, .8, .1, .2);
bee({ t: .06 }, 8.7, -4.4, .78, -.55, .1, -.15);
bee({}, 8.8, 12.6, .55, -.8, .1, -.1); bee({ t: .04 }, -9.0, 12.5, .5, .8, .1, .15);
r.render(s, cam); window.__png = r.domElement.toDataURL('image/jpeg', .9);
