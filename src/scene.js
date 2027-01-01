// The 3D flight: meadow -> hive door -> honeycomb tunnel -> the cradle cell.
import * as T from 'three';

const DOOR_Z = -11, END_Z = -62, START_Z = 18, STOP_Z = -51;
const HIVE_Y = 1.6;
const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .65, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0, s) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (s) o.scale.set(...s); return o; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffc21a'; x.fillRect(0, 0, 8, 128);
  x.fillStyle = '#3b1c06'; for (const y of [30, 60, 90]) x.fillRect(0, y, 8, 16);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function makeBee({ jasmine = false, asleep = false, wear = '' } = {}) {
  const g = new T.Group(), ball = new T.SphereGeometry(1, 28, 20);
  const dark = std('#3b1c06', { roughness: .4 }), yellow = std('#ffc62b');
  // The body lies along z, with the face toward +z.
  const body = mesh(ball, new T.MeshStandardMaterial({ map: stripeTexture(), roughness: .7 }), 0, 0, -.5, [.72, 1, .72]);
  body.rotation.x = Math.PI / 2; g.add(body);
  const tip = mesh(new T.ConeGeometry(.12, .4, 10), dark, 0, 0, -1.6); tip.rotation.x = -Math.PI / 2; g.add(tip);
  const head = new T.Group(); head.position.set(0, .22, .72); g.add(head);
  head.add(mesh(ball, yellow, 0, 0, 0, [.68, .64, .62]));
  for (const s of [-1, 1]) {
    if (asleep) {
      const e = mesh(new T.TorusGeometry(.11, .03, 8, 16, Math.PI), dark, s * .26, .02, .57); e.rotation.z = Math.PI; head.add(e);
    } else {
      head.add(mesh(ball, dark, s * .25, .08, .53, [.1, .15, .08]));
      head.add(mesh(ball, new T.MeshBasicMaterial({ color: '#fff' }), s * .25 + .035, .14, .6, [.035, .045, .03]));
    }
    head.add(mesh(ball, std('#ff8f6b'), s * .42, -.12, .43, [.11, .075, .05]));
    const a = mesh(new T.CylinderGeometry(.025, .025, .5, 6), dark, s * .22, .72, .1); a.rotation.z = -s * .35; head.add(a);
    head.add(mesh(ball, dark, s * .31, .97, .1, [.08, .08, .08]));
  }
  const smile = mesh(new T.TorusGeometry(.13, .025, 8, 16, Math.PI), dark, 0, -.1, .6); smile.rotation.z = Math.PI; head.add(smile);
  if (jasmine) for (let i = 0; i < 15; i++) { // a string of mullappoo in the hair
    const a = -.35 + (i / 14) * (Math.PI + .7);
    head.add(mesh(ball, std('#fffdf2', { emissive: '#fff7dc', emissiveIntensity: .25 }), Math.cos(a) * .64, Math.sin(a) * .6 + .03, -.12, [.11, .11, .11]));
  }
  const bow = (color, q, parent, x, y, z) => { // two cones and a knot
    const m = std(color, { roughness: .5 }), b = new T.Group(); b.position.set(x, y, z); b.scale.setScalar(q); parent.add(b);
    for (const s of [-1, 1]) { const c = mesh(new T.ConeGeometry(.42, .7, 20), m, s * .36, 0, 0, [1, 1, .5]); c.rotation.z = s * Math.PI / 2; b.add(c); }
    b.add(mesh(ball, std('#fff8df'), 0, 0, .05, [.17, .17, .17]));
  };
  if (wear === 'boy') {
    bow('#12808f', .62, g, 0, -.42, 1.12);
    const cap = mesh(new T.SphereGeometry(.56, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#12808f'), 0, .33, -.02); head.add(cap);
    head.add(mesh(new T.CylinderGeometry(.5, .5, .06, 24), std('#0d6673'), 0, .36, .36, [.95, 1, .75]));
  }
  if (wear === 'girl') {
    bow('#d9405f', .85, head, .36, .74, .3);
    for (const s of [-1, 1]) for (const k of [0, 1]) { const l = mesh(new T.CylinderGeometry(.014, .014, .15, 5), dark, s * (.35 + k * .03), .2 - k * .07, .5); l.rotation.z = -s * (.7 + k * .4); head.add(l); }
  }
  if (wear === 'baby') {
    const cap = mesh(new T.ConeGeometry(.5, .8, 24), std('#fff3d0'), .1, .72, -.05); cap.rotation.z = -.28; head.add(cap);
    head.add(mesh(ball, std('#ff9a1f'), .24, 1.14, -.05, [.13, .13, .13]));
    const rim = mesh(new T.TorusGeometry(.47, .09, 10, 28), std('#ff9a1f'), 0, .4, -.03); rim.rotation.x = Math.PI / 2; head.add(rim);
  }
  g.userData.head = head;
  const wings = [], wm = new T.MeshStandardMaterial({ color: '#f4fbff', transparent: true, opacity: .72, roughness: .2, side: T.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) for (const [len, z] of [[1.15, -.1], [.8, -.65]]) {
    const p = new T.Group(); p.position.set(s * .2, .62, z);
    p.add(mesh(ball, wm, s * len * .8, .1, 0, [len * .8, .03, len * .38])); g.add(p); wings.push([p, s]);
  }
  g.userData.flap = t => { for (const [p, s] of wings) p.rotation.z = asleep ? s * -.35 : s * (.35 + Math.sin(t * 46) * .5); };
  return g;
}

function palm(x, y, z, h, lean) {
  const g = new T.Group(); g.position.set(x, y, z);
  const curve = new T.QuadraticBezierCurve3(new T.Vector3(), new T.Vector3(lean * .2, h * .6, 0), new T.Vector3(lean, h, 0));
  g.add(new T.Mesh(new T.TubeGeometry(curve, 10, .28, 7), std('#a5764a')));
  const leaf = new T.BufferGeometry(), P = [], I = [], N = 9; // a drooping, tapering frond
  for (let i = 0; i <= N; i++) { const t = i / N, w = Math.sin(Math.PI * (t * .88 + .1)) * .75; const px = t * 4.6, py = 1.1 * Math.sin(t * 2.2) - t * t * 2.6; P.push(px, py - w * .45, w, px, py + .12, 0, px, py - w * .45, -w); }
  for (let i = 0; i < N; i++) { const a = i * 3; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
  leaf.setAttribute('position', new T.Float32BufferAttribute(P, 3)); leaf.setIndex(I); leaf.computeVertexNormals();
  const lm = [std('#2f8f4e', { side: T.DoubleSide }), std('#4caf56', { side: T.DoubleSide })];
  for (let i = 0; i < 10; i++) { const l = new T.Mesh(leaf, lm[i % 2]); l.position.set(lean, h, 0); l.rotation.y = i / 10 * Math.PI * 2 + .2; l.rotation.z = (i % 3) * .14 - .1; g.add(l); }
  for (let i = 0; i < 4; i++) g.add(mesh(new T.SphereGeometry(.34, 10, 8), std('#e58a1f'), lean + Math.cos(i * 1.6) * .42, h - .35, Math.sin(i * 1.6) * .42));
  return g;
}

export function hexRing(R, depth) {
  const s = new T.Shape(), h = new T.Path();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * .8, Math.sin(a) * R * .8); }
  s.closePath(); h.closePath(); s.holes.push(h);
  return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 2, curveSegments: 1 });
}

export function startScene(canvas) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // TVs and other weak screens get a lighter renderer, so the scene still draws
  const weak = /SmartTV|Tizen|Web0S|webOS|BRAVIA|AFT|Android TV|CrKey|Roku|HbbTV/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 2;
  const r = new T.WebGLRenderer({ canvas, antialias: !weak, powerPreference: weak ? 'low-power' : 'high-performance' });
  if (weak) r.setPixelRatio(1);
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 140);
  const SKY = new T.Color('#8edbe6'), AMBER = new T.Color('#9a4a02');
  scene.background = SKY.clone(); scene.fog = new T.Fog(SKY.clone(), 26, 90);
  const hemi = new T.HemisphereLight('#fff6d8', '#7fae4a', 1.9), sun = new T.DirectionalLight('#fff0c2', 2.6);
  sun.position.set(-8, 14, 12); scene.add(hemi, sun);
  const lamp = new T.PointLight('#ffe9b0', 0, 34, 1.1); scene.add(lamp);
  const face = new T.PointLight('#fffaf0', 0, 9, .9); scene.add(face); // lights the bee that is talking

  /* meadow */
  const out = new T.Group(); scene.add(out);
  const hill = new T.SphereGeometry(1, 40, 24);
  out.add(mesh(hill, std('#7cc84f'), 0, -24, -4, [60, 21, 40]), mesh(hill, std('#57b158'), -24, -13, -34, [30, 15, 16]), mesh(hill, std('#43a062'), 22, -13, -42, [34, 18, 16]));
  out.add(palm(-9, -4.6, -6, 11, 1.6), palm(10.5, -4.8, -10, 13, -2), palm(-14, -5, -20, 15, 2), palm(6.4, -4, 5, 6.5, 1.2));
  const clouds = new T.Group(); out.add(clouds);
  const cm = std('#ffffff', { emissive: '#dff6ff', emissiveIntensity: .35, roughness: 1 });
  for (const [x, y, z, s] of [[-9, 13, -22, 1.6], [10, 15, -30, 2.2], [3, 19, -36, 1.8], [-5, 9.5, 3, .7], [6.5, 10.5, 0, .8]])
    for (let i = 0; i < 5; i++) clouds.add(mesh(hill, cm, x + (i - 2) * s * .9, y + (i % 2) * s * .4, z, [s * (1 - Math.abs(i - 2) * .18), s * (.8 - Math.abs(i - 2) * .15), s * .7]));
  // marigolds (chendumalli)
  const nF = 170, pom = new T.InstancedMesh(new T.IcosahedronGeometry(.34, 1), std('#ffffff', { flatShading: true }), nF * 2), stem = new T.InstancedMesh(new T.CylinderGeometry(.04, .05, 1.2, 5), std('#2f8a3c'), nF);
  const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
  const ground = (x, z) => -24 + 21 * Math.sqrt(Math.max(0, 1 - (x / 60) ** 2 - ((z + 4) / 40) ** 2));
  for (let i = 0; i < nF; i++) {
    const side = i % 2 ? 1 : -1, z = 14 - rnd() * 24, x = side * (1.7 + rnd() ** 1.4 * 11), y = ground(x, z), s = .8 + rnd() * .8;
    M.compose(V.set(x, y + .5 * s, z), Q, S.set(s, s, s)); stem.setMatrixAt(i, M);
    C.set(['#ff9a1f', '#ffc21a', '#ff7a1a', '#ffe15a'][i % 4]);
    M.compose(V.set(x, y + 1.15 * s, z), Q, S.set(s, s * .78, s)); pom.setMatrixAt(i * 2, M); pom.setColorAt(i * 2, C);
    M.compose(V.set(x, y + 1.32 * s, z), Q, S.set(s * .66, s * .6, s * .66)); pom.setMatrixAt(i * 2 + 1, M); pom.setColorAt(i * 2 + 1, C.offsetHSL(0, 0, .06));
  }
  out.add(stem, pom);
  // the hive: coils of straw
  const hive = new T.Group(); hive.position.set(0, HIVE_Y, -16); out.add(hive);
  const straw = [std('#f7b52c'), std('#e8981a')];
  // cut a round opening through the coils so the comb can be seen through the door
  const cut = { value: 0 };
  for (const m of straw) m.onBeforeCompile = s => {
    s.uniforms.uCut = cut;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uCut;').replace('void main() {', `void main() {\nfloat dW = length(vW.xy - vec2(0., ${HIVE_Y.toFixed(2)})); if (dW < 2.1 || (vW.z < -11.8 && uCut > .5)) discard;`);
  };
  for (let i = 0; i < 13; i++) {
    const y = -4.6 + i * .86, rad = 5.1 * Math.sqrt(Math.max(.02, 1 - (Math.max(0, y + 1.4) / 7.4) ** 2));
    const c = new T.Mesh(new T.TorusGeometry(rad, .62, 12, 44), straw[i % 2]); c.rotation.x = Math.PI / 2; c.position.y = y; hive.add(c);
  }
  hive.add(mesh(new T.SphereGeometry(.7, 16, 12), straw[0], 0, 6.2, 0));
  const door = mesh(new T.CircleGeometry(2.05, 40), new T.MeshBasicMaterial({ color: AMBER, fog: false, toneMapped: false, transparent: true }), 0, 0, 5.78);
  const rim = mesh(new T.TorusGeometry(2.1, .34, 14, 44), std('#ffd257'), 0, 0, 5.74); hive.add(door, rim);
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; hive.add(mesh(new T.IcosahedronGeometry(.36, 1), std(['#ff8a1c', '#ffe05a'][i % 2], { flatShading: true }), Math.cos(a) * 2.55, Math.sin(a) * 2.55, 5.86)); }

  /* inside the hive */
  const inn = new T.Group(); inn.position.y = HIVE_Y; scene.add(inn);
  const around = 13, W = 2 * Math.PI * 5 / around, R = W / Math.sqrt(3), rows = Math.ceil((DOOR_Z - END_Z) / (1.5 * R));
  const hx = 5, hy = 7, total = around * rows + (hx * 2 + 1) * (hy * 2 + 1);
  const wax = new T.InstancedMesh(hexRing(R * .995, .55), std('#ffb52e', { roughness: .5, emissive: '#b86f00', emissiveIntensity: .28 }), total);
  const honey = new T.InstancedMesh(new T.CylinderGeometry(R * .84, R * .84, .1, 6), new T.MeshStandardMaterial({ color: '#fff', roughness: .12, emissive: '#a85a00', emissiveIntensity: .35 }), total);
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), B = new T.Matrix4(), q2 = new T.Quaternion(), turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2);
  const tones = ['#ff9d0a', '#ffb31a', '#f58300', '#ffc845', '#e06c00', '#ffdf8a']; let n = 0;
  const put = (pos, q, normal) => {
    M.compose(pos, q, S.set(1, 1, 1)); wax.setMatrixAt(n, M);
    q2.copy(q).multiply(turn);
    M.compose(V.copy(pos).addScaledVector(normal, .1 + rnd() * .3), q2, S); honey.setMatrixAt(n, M); honey.setColorAt(n, C.set(tones[Math.floor(rnd() * tones.length)])); n++;
  };
  for (let k = 0; k < rows; k++) for (let i = 0; i < around; i++) {
    const a = (i + (k % 2) * .5) / around * Math.PI * 2;
    Z.set(-Math.cos(a), -Math.sin(a), 0); X.set(-Math.sin(a), Math.cos(a), 0); Y.crossVectors(Z, X);
    B.makeBasis(X, Y, Z); Q.setFromRotationMatrix(B);
    put(new T.Vector3(Math.cos(a) * 5.2, Math.sin(a) * 5.2, DOOR_Z - .6 - k * 1.5 * R), Q.clone(), Z);
  }
  const flat = new T.Quaternion(), front = new T.Vector3(0, 0, 1), CY = 2.1;
  for (let j = -hy; j <= hy; j++) for (let i = -hx; i <= hx; i++) {
    const x = (i + (Math.abs(j) % 2) * .5) * W, y = CY + j * 1.5 * R;
    if (Math.hypot(x, y - CY) < R * 1.2) continue;
    put(new T.Vector3(x, y, END_Z), flat, front);
  }
  wax.count = honey.count = n; inn.add(wax, honey);
  // the cradle cell with the sleeping baby bee
  const cradle = new T.Group(); cradle.position.set(0, CY, END_Z + .2); inn.add(cradle);
  cradle.add(new T.Mesh(hexRing(R * 1.25, 1.1), std('#ffe08a', { emissive: '#ff9d00', emissiveIntensity: .35 })));
  const back = mesh(new T.CylinderGeometry(R * 1.15, R * 1.15, .1, 6), new T.MeshBasicMaterial({ color: '#e88a08' }), 0, 0, .1); back.rotation.x = Math.PI / 2; cradle.add(back);
  const baby = makeBee({ asleep: true }); baby.scale.setScalar(.62); baby.position.set(0, -.05, 1); baby.rotation.set(.1, .5, .12); cradle.add(baby);
  const blanket = mesh(new T.SphereGeometry(1, 28, 20), std('#fff3d0'), 0, -.78, 1.1, [.98, .5, .62]); cradle.add(blanket);

  /* bees */
  const guide = makeBee({ jasmine: true }); guide.scale.setScalar(.62); scene.add(guide);
  const swarm = Array.from({ length: 5 }, (_, i) => { const b = makeBee(); b.scale.setScalar(.24 + (i % 3) * .05); scene.add(b); return b; });
  // the bees that come and ask, one for each step
  const talkers = [null, makeBee({ wear: 'boy' }), makeBee({ wear: 'girl' }), makeBee({ wear: 'baby' })];
  for (const b of talkers) if (b) { b.visible = false; scene.add(b); }
  const hop = [0, 0, 0, 0];
  let act = 0, from = 0, fl = 1, pan = 0, talk = 0; const seat = { x: 0, y: .3, size: .3 };
  const D = new T.Vector3(), F = new T.Vector3();
  const at = (nx, ny, d, o) => { o.set(nx, ny, .5).unproject(cam).sub(cam.position).normalize(); cam.getWorldDirection(F); return o.multiplyScalar(d / o.dot(F)).add(cam.position); };
  // pollen, also used for the burst when a guest answers
  const nP = 140, pg = new T.BufferGeometry(), pp = new Float32Array(nP * 3), pv = Array.from({ length: nP }, () => [rnd() - .5, rnd() - .5, rnd() - .5]);
  for (let i = 0; i < nP; i++) { pp[i * 3] = (rnd() - .5) * 9; pp[i * 3 + 1] = (rnd() - .5) * 8; pp[i * 3 + 2] = -rnd() * 16; }
  pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; { const x = dot.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffe89a'); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  const pollen = new T.Points(pg, new T.PointsMaterial({ size: .16, map: new T.CanvasTexture(dot), transparent: true, depthWrite: false, fog: false })); pollen.frustumCulled = false; scene.add(pollen);

  // the family's screen: bees fly round the corners, and the bee of a new vote flies to the board and back
  const corners = [[-.84, .8], [.84, .8], [-.84, -.74], [.84, -.74]].map(([x, y], i) => { const b = makeBee({ jasmine: i % 2 === 0 }); b.scale.setScalar(.42); b.userData.c = [x, y]; b.visible = false; scene.add(b); return b; });
  const voters = { boy: makeBee({ wear: 'boy' }), girl: makeBee({ wear: 'girl' }) };
  for (const b of Object.values(voters)) { b.scale.setScalar(.5); b.visible = false; scene.add(b); }
  let screenOn = false, vote = null;
  let target = 0, p = 0, px = 0, py = 0, mx = 0, my = 0, burst = 0, last = 0, spin = 0;
  const wrap = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  function size() { const w = innerWidth, h = canvas.clientHeight || innerHeight; r.setPixelRatio(weak ? 1 : Math.min(devicePixelRatio || 1, 1.75)); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 66 : 52; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  if (!calm) addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = clamp(e.gamma / 28, -1, 1); my = clamp((e.beta - 45) / 32, -1, 1); });

  function draw(ms) {
    const t = calm ? 0 : ms / 1000, dt = Math.max(0, Math.min(.05, (ms - last) / 1000 || .016)); last = ms;
    p += (target - p) * (1 - Math.exp(-dt * 5)); px += (mx - px) * .05; py += (my - py) * .05;
    burst = Math.max(0, burst - dt * .8); spin = Math.max(0, spin - dt * 1.1);
    const z = START_Z + (STOP_Z - START_Z) * p, inside = z < DOOR_Z + 1.2, portrait = cam.aspect < 1;
    const y = T.MathUtils.lerp(1.5, HIVE_Y, ease(.05, .36, p)), arrive = ease(.86, 1, p);
    const sway = inside && !calm ? Math.sin(z * .16) * .7 * (1 - arrive) * ease(DOOR_Z, DOOR_Z - 8, z) : 0;
    cam.position.set(px * (inside ? 1 : 1.6) + sway, y - py * .7 + arrive * .3, z);
    const lookY = T.MathUtils.lerp(p < .3 ? 4.1 - p * 8.3 : 1.6, HIVE_Y + (portrait ? -.9 : 1.6), arrive);
    // between two questions the camera swoops back through the comb and turns to another corner
    fl = Math.min(1, fl + dt / 2.3); const swoop = Math.sin(Math.PI * ease(0, 1, fl)) * arrive, dir = act % 2 ? -1 : 1;
    pan = T.MathUtils.lerp([0, -1, 1, 0, 0][from], [0, -1, 1, 0, 0][act], ease(.1, .85, fl)) * arrive;
    cam.position.x += pan * 1.1; cam.position.z += swoop * 7;
    cam.lookAt(sway * .4 + (portrait ? 0 : arrive * 2.6 * (1 - Math.abs(pan))) + pan * 6.5, lookY + Math.abs(pan) * .8, z - 12); cam.rotateZ(sway * .06 - px * .02 + swoop * .38 * dir); cam.updateMatrixWorld();
    const near = ease(-3.5, -9, z); // how far the guest is through the door
    out.visible = !inside; cut.value = z < -3.5 ? 1 : 0; for (const o of out.children) o.visible = o === hive || z > -7.2;
    inn.visible = z < -3; door.visible = near < 1; door.material.opacity = 1 - near;
    scene.background.copy(SKY).lerp(AMBER, near); scene.fog.color.copy(scene.background);
    scene.fog.near = T.MathUtils.lerp(26, 5, near); scene.fog.far = T.MathUtils.lerp(90, 46, near);
    hemi.intensity = T.MathUtils.lerp(1.9, .85, near); hemi.groundColor.set('#7fae4a').lerp(C.set('#d98a1a'), near); sun.intensity = T.MathUtils.lerp(2.4, .3, near);
    lamp.intensity = 22 * near; lamp.position.set(px * 2, HIVE_Y + 1.5, z - 5);
    clouds.position.x = Math.sin(t * .05) * 2;

    // the guide leads the way, then settles beside the cradle
    const fly = clamp(1 - arrive), gx = Math.sin(t * .9) * .9 * fly + (portrait ? 1.15 : 1.9) * (1 - .1 * fly) * Math.cos(p * 7), gz = z - (portrait ? 7.2 : 7);
    guide.position.set(T.MathUtils.lerp(gx, portrait ? -1.55 : -2, arrive), T.MathUtils.lerp(y + (p < .3 ? -1.2 : -.9) + Math.sin(t * 1.7) * .25, HIVE_Y + 1.0 + Math.sin(t * 1.7) * .1, arrive), T.MathUtils.lerp(gz, END_Z + 3.2, arrive));
    guide.rotation.set(Math.sin(t * 1.7) * .08, T.MathUtils.lerp(Math.PI * ease(.02, .3, p) - .5 * (1 - ease(.02, .3, p)), .75, arrive) + ease(0, 1, spin) * wrap, Math.sin(t * .9) * .15); guide.userData.flap(t);
    if (act > 0 && act < 4) guide.position.x -= 5 * ease(0, .5, act === 1 || from === 4 || !from ? fl : 1); // the mother makes room
    baby.visible = act !== 3; talk = Math.max(0, talk - dt);
    face.position.copy(cam.position); face.position.y += 1.2; face.intensity = act ? 7 * arrive : 0;
    const tan = Math.tan(cam.fov * Math.PI / 360);
    talkers.forEach((b, i) => {
      if (!b) return;
      const coming = i === act, going = i === from && from !== act && fl < .5, party = act === 4 && i < 3; b.visible = arrive > .5 && (coming || going || party);
      if (!b.visible) return;
      const q = party && !going ? .5 : i === 3 ? .8 : 1, d0 = 2.7 * q / (2 * tan * seat.size); b.scale.setScalar(q); let yaw = .28, roll = 0;
      if (party && !going) { const a = t * 1.3 + i * Math.PI; at(Math.cos(a) * .62, seat.y + .1 + Math.sin(a * 2) * .1, 8 + Math.sin(a) * 1.5, D); yaw = Math.sin(a) > 0 ? -1.2 : 1.2; hop[i] = Math.max(0, hop[i] - dt * .55); const w = Math.sin(Math.PI * hop[i]); if (w > .001) { const e = at((i === 1 ? -.38 : .38), seat.y + .05, 4.6, new T.Vector3()); D.lerp(e, Math.min(1, w * 1.4)); yaw = T.MathUtils.lerp(yaw, .1, w) + ease(.25, .75, hop[i]) * wrap; } }
      else if (coming) { // in from behind the guest, one wide loop, then it settles
        const u = 1 - (1 - fl) ** 2.2, w = 1 - u, a = u * 9.4 * dir;
        at(seat.x + Math.sin(a) * w * 1.15 + dir * w * w * 1.6, seat.y + (Math.cos(a) - 1) * w * .45 + w * .3 + Math.sin(t * 2.1) * .012, d0 * (1 + 1.5 * Math.sin(Math.PI * u)) * (1 - .55 * w * w), D);
        yaw = .28 + Math.cos(a) * dir * w * 2.2; roll = -Math.sin(a) * w * .7;
      } else { const u = ease(0, .5, fl); at(seat.x - dir * u * 2.2, seat.y + u * u * 1.4, d0 * (1 + u), D); yaw = -dir * 1.4 * u + .28; roll = dir * u * .5; }
      b.position.copy(D); b.quaternion.copy(cam.quaternion); b.rotateY(yaw + (coming ? ease(0, 1, spin) * wrap : 0)); b.rotateX(.12 + Math.sin(t * 2.1) * .04); b.rotateZ(roll);
      const h = b.userData.head, k = coming && talk > 0 ? 1 : 0; h.rotation.x = k * Math.sin(t * 15) * .09; h.rotation.z = k * Math.sin(t * 7) * .1; h.scale.y = 1 + k * Math.sin(t * 22) * .035;
      b.userData.flap(t + i);
    });
    swarm.forEach((b, i) => {
      const a = t * (.5 + i * .09) + i * 1.9, rad = 2 + (i % 3) * .55;
      b.position.set(Math.cos(a) * rad, (inside ? HIVE_Y : 2.3) + Math.sin(a * 1.3) * 1.5 + (1 - arrive) * .3, z - 9 - (i % 3) * 2.2);
      b.rotation.y = -a + (Math.sin(a) > 0 ? Math.PI : 0); b.rotation.z = .1; b.userData.flap(t + i);
    });
    corners.forEach((b, i) => {
      b.visible = screenOn; if (!screenOn) return;
      const [cx, cy] = b.userData.c, a = t * (.4 + i * .08) + i * 2.1;
      at(cx + Math.cos(a) * .1, cy + Math.sin(a * 1.7) * .07, 5.8 + Math.sin(a + i) * 1.1, b.position);
      b.quaternion.copy(cam.quaternion); b.rotateY(Math.sin(a) > 0 ? .9 : -.6); b.rotateX(.08); b.userData.flap(t + i);
    });
    for (const g of ['boy', 'girl']) voters[g].visible = !!vote && vote.g === g;
    if (vote) {
      vote.u = Math.min(1, vote.u + dt / 2.6); const v = vote.u, k = Math.sin(Math.PI * v), b = voters[vote.g];
      at(vote.sx + (vote.tx - vote.sx) * k, vote.sy + (vote.ty - vote.sy) * k + Math.sin(t * 40) * .012 * k, 6.2 - 2.2 * k, b.position);
      b.quaternion.copy(cam.quaternion); b.rotateY((vote.g === 'boy' ? 1 : -1) * (.5 - k * .9)); b.rotateZ(Math.sin(v * Math.PI * 4) * .12); b.userData.flap(t);
      if (vote.u >= 1) vote = null;
    }
    baby.position.y = -.05 + Math.sin(t * 1.6) * .03; baby.scale.setScalar(.62 + Math.sin(t * 1.6) * .008);
    blanket.scale.y = .5 + Math.sin(t * 1.6) * .03;
    const a = pg.attributes.position;
    for (let i = 0; i < nP; i++) {
      const k = 1 + burst * 26; let X1 = a.array[i * 3] + pv[i][0] * dt * k, Y1 = a.array[i * 3 + 1] + pv[i][1] * dt * k + burst * dt * 1.5;
      if (Math.abs(X1) > 5) X1 = -Math.sign(X1) * 4.6 * (burst > .2 ? rnd() * .2 : 1); if (Math.abs(Y1) > 5) Y1 = -Math.sign(Y1) * 4.6 * (burst > .2 ? rnd() * .2 : 1);
      a.array[i * 3] = X1; a.array[i * 3 + 1] = Y1;
    }
    a.needsUpdate = true; pollen.material.size = .16 + burst * .16; pollen.position.set(0, HIVE_Y, z - 2);
    r.render(scene, cam);
  }
  let on = true; const loop = ms => { if (on) draw(ms); };
  r.setAnimationLoop(loop);
  document.addEventListener('visibilitychange', () => { on = !document.hidden; });
  return { set: v => { target = v; }, skip: () => { fl = 1; }, jump: v => { target = p = v; }, go: n => { if (n === act) return; from = act; act = n; fl = calm ? 1 : 0; spin = 0; burst = .55; }, seat: (x, y, size) => Object.assign(seat, { x, y, size }), say: sec => { talk = calm ? 0 : sec; }, hop: i => { hop[i] = 1; burst = .5; }, cheer: () => { burst = 1; spin = calm ? 0 : 1; }, screen: on => { screenOn = on; }, vote: (g, tx, ty) => { vote = { g, sx: g === 'boy' ? -.92 : .92, sy: -.8, tx, ty, u: 0 }; burst = Math.max(burst, .5); }, stop: () => r.setAnimationLoop(null), draw };
}
