// PassUK 3D: the scroll journey (#world) and the junction lesson (#lesson3d).
// Everything is modelled here in code; there are no downloaded models or textures.
(() => {
'use strict';
const T = window.THREE;
const api = window.PassUK3D = { journey: null, lesson: null };
if (!T) return;

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const seeded = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, (s ^ s >>> 14) >>> 0) / 4294967296);

/* ---------- geometry helpers ---------- */
const unit = {
  box: new T.BoxGeometry(1, 1, 1),
  cyl: new T.CylinderGeometry(.5, .5, 1, 14),
  cone: new T.ConeGeometry(.5, 1, 12),
  pyr: new T.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4),
  ball: new T.IcosahedronGeometry(.5, 1),
  dot: new T.IcosahedronGeometry(.5, 2),
  prism: (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5); })()
};
// Joins many coloured shapes into one mesh, so the whole world costs a handful of draw calls.
function batch() {
  const P = [], C = [], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Color();
  const self = {
    add(g, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
      g = g.index ? g.toNonIndexed() : g; c.set(color);
      m.compose(a.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), b.set(sx, sy, sz));
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); }
      return self;
    },
    box(color, x, y, z, w, h, d, ry) { return self.add(unit.box, color, x, y + h / 2, z, w, h, d, ry); }, // y is the base
    quad(color, p1, p2, p3, p4) { c.set(color); for (const p of [p1, p2, p3, p1, p3, p4]) { P.push(...p); C.push(c.r, c.g, c.b); } return self; },
    tri(color, ...ps) { c.set(color); for (const p of ps) { P.push(...p); C.push(c.r, c.g, c.b); } },
    mesh(mat, cast = true, receive = true) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      const o = new T.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = receive; return o;
    }
  };
  return self;
}
const matte = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
const FONT = '"Anek Bangla","Vazirmatn Variable","Noto Sans Bengali",system-ui,sans-serif';
function paint(w, h, draw) {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  t.redraw = f => { const g = k.getContext('2d'); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; f(g, w, h); t.needsUpdate = true; };
  t.redraw(draw); return t;
}
const board = (tex, w, h) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .4 }));

/* ---------- shared models ---------- */
function makeCar(paintwork = '#ffcb05', lump = false) {
  const car = new T.Group(), b = batch();
  const side = (pts, width) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ExtrudeGeometry(s, { depth: width - .16, bevelThickness: .08, bevelSize: .06, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -(width - .16) / 2).rotateY(Math.PI / 2); };
  b.add(side([[-1.9, .34], [-1.95, .8], [-1.78, 1], [.72, 1], [1.62, .86], [1.92, .66], [1.9, .34]], 1.76), paintwork, 0, 0, 0);
  b.add(side([[-1.72, .98], [-1.38, 1.46], [.12, 1.48], [.82, .98]], 1.52), '#1d2a36', 0, 0, 0);
  b.add(side([[-1.42, 1.47], [-1.3, 1.54], [.02, 1.55], [.16, 1.48]], 1.5), paintwork, 0, 0, 0);
  for (const x of [-.73, .73]) { b.box(paintwork, x, .98, .56, .1, .5, .12); b.box('#1d2a36', x * 1.38, .98, -.62, .24, .18, .14); }
  b.box('#26282b', 0, .28, 1.93, 1.7, .22, .14); b.box('#26282b', 0, .28, -1.93, 1.7, .22, .14); b.box('#26282b', 0, .2, 0, 1.5, .2, 3.4);
  for (const x of [-.66, .66]) { b.box('#fffbe6', x, .6, -1.93, .36, .17, .08); b.box('#c3141f', x, .66, 1.97, .26, .24, .06); }
  if (lump) { for (const x of [-.78, .78]) for (const q of [-1.2, 1.2]) b.add(unit.cyl, '#1b1c1e', x, .33, q, .66, .24, .66, 0, 0, Math.PI / 2); return b.mesh(matte()); }
  car.add(b.mesh(matte()));
  const w = batch().add(unit.cyl, '#1b1c1e', 0, 0, 0, .66, .24, .66, 0, 0, Math.PI / 2).add(unit.cyl, '#c9ccd0', 0, 0, 0, .36, .26, .36, 0, 0, Math.PI / 2).add(unit.box, '#1b1c1e', 0, 0, 0, .27, .3, .06);
  const wm = w.mesh(matte()); car.wheels = [];
  for (const x of [-.78, .78]) for (const z of [-1.2, 1.2]) { const o = wm.clone(); o.position.set(x, .33, z); car.add(o); car.wheels.push(o); }
  const lamp = (color, x, y, z) => { const o = new T.Mesh(unit.box, new T.MeshBasicMaterial({ color })); o.scale.set(.2, .2, .1); o.position.set(x, y, z); o.visible = false; car.add(o); return o; };
  car.ind = [lamp('#ff8a00', -.82, .62, -1.92), lamp('#ff8a00', -.82, .7, 1.98)];
  car.brake = [lamp('#ff2020', -.6, .72, 2), lamp('#ff2020', .6, .72, 2)];
  const plate = board(paint(256, 60, (g, w, h) => { g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = '800 50px ' + FONT; g.fillText('PA55 UK', w / 2, h / 2 + 5); }), .62, .145);
  plate.position.set(.0, .5, 2.02); car.add(plate);
  // Learner plate that turns into a green P plate.
  const letter = (ch, col) => board(paint(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.font = '800 118px Arial,sans-serif'; g.fillText(ch, w / 2, h / 2 + 8); }), .42, .42);
  const flip = car.flip = new T.Group(), L = letter('L', '#d4111b'), P = letter('P', '#0c8a43'); P.rotation.y = Math.PI; L.position.z = .012; P.position.z = -.012; flip.add(L, P); flip.position.set(-.42, .86, 2.08); car.add(flip);
  return car;
}
const GREENS = ['#2f6b3c', '#3b7d42', '#4b8c46', '#28603b'];
function tree(b, x, y, z, s, r) {
  const c = GREENS[r() * 4 | 0];
  b.add(unit.cyl, '#6b4a32', x, y + s * .55, z, s * .22, s * 1.1, s * .22);
  if (r() < .25) b.add(unit.cone, '#285a3c', x, y + s * 2, z, s * 1.5, s * 3, s * 1.5, r() * 3);
  else { b.add(unit.ball, c, x, y + s * 1.7, z, s * 1.9, s * 1.8, s * 1.9, r() * 3); b.add(unit.ball, c, x + s * .5, y + s * 2.3, z - s * .2, s * 1.3, s * 1.2, s * 1.3, r() * 3); }
}
function person(coat, skin, hair, trousers = '#2b3242') {
  const b = batch();
  b.box(trousers, -.11, 0, 0, .16, .72, .18).box(trousers, .11, 0, 0, .16, .72, .18).add(unit.cyl, coat, 0, 1.03, 0, .5, .72, .36).add(unit.cyl, coat, -.3, 1.02, 0, .13, .62, .14, 0, 0, -.18).add(unit.cyl, coat, .3, 1.02, 0, .13, .62, .14, 0, 0, .18)
    .add(unit.dot, skin, 0, 1.58, 0, .34, .38, .34).add(unit.dot, hair, 0, 1.66, .04, .37, .3, .37);
  return b;
}
// side: -1 is the left of the road, 1 the right. Fronts face the road.
function house(b, lit, x, z, side, wall, r, w = 5.4, shop = false) {
  const h = 6 + r() * .5, f = x - side * 3.5;
  b.box(wall, x, 0, z, 7, h, w - .06); b.add(unit.prism, '#4a4650', x, h, z, 7.7, 2.5, w);
  b.box('#8a4a38', x + side * 1, h + 1.2, z + w * .32, .9, 2.1, .8); b.box('#c77b52', x + side, h + 3.3, z + w * .32, .3, .4, .3);
  const win = (y, dz, ww, hh) => { b.box('#fbf7ea', f - side * .03, y - .1, z + dz, .12, hh + .2, ww + .2); lit.box('#ffffff', f - side * .1, y, z + dz, .08, hh, ww); b.box('#fbf7ea', f - side * .16, y, z + dz, .04, hh, .07); };
  win(3.7, -w * .24, 1.1, 1.5); win(3.7, w * .24, 1.1, 1.5);
  if (shop) { win(.7, -w * .1, 2.9, 1.7); const c = ['#14614a', '#c81525', '#0b6b3a', '#7a2d63'][r() * 4 | 0]; b.box(c, f - side * .1, 2.75, z, .22, .55, w - .4); b.add(unit.box, c, f - side * .75, 2.65, z - w * .1, 1.4, .07, 3.3, 0, 0, side * .32); b.box('#26384a', f - side * .06, 0, z + w * .36, .12, 2.3, .95); }
  else { win(1, -w * .22, 1.5, 1.5); b.box('#fbf7ea', f - side * .04, 0, z + w * .27, .12, 2.5, 1.25); b.box(['#14614a', '#c81525', '#0b6b3a', '#26384a'][r() * 4 | 0], f - side * .1, 0, z + w * .27, .12, 2.25, .98); }
}

/* ---------- a canvas that only draws while it is on screen ---------- */
function stage(canvas, onFrame, onSize) {
  let gl;
  try { gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const small = Math.min(innerWidth, innerHeight) < 600;
  let dpr = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), seen = false, raf = 0, last = 0, slow = 0, frames = 0, w = 0, h = 0;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const size = () => { const r = canvas.parentElement.getBoundingClientRect(); if (r.width === w && Math.abs(r.height - h) < 1 && gl.getPixelRatio() === dpr) return; w = r.width; h = r.height; gl.setPixelRatio(dpr); gl.setSize(w, h, false); onSize(w, h); };
  const loop = t => {
    raf = 0; if (!seen || document.hidden) { last = 0; return; }
    const raw = last ? (t - last) / 1000 : 1 / 60; last = t; onFrame(Math.min(raw, 1 / 20), t / 1000, gl);
    // Slow phone: lower the resolution first, then drop shadows. The scene itself stays complete.
    if (raw < .5) { frames++; slow += raw; } if (frames === 50) { if (slow / 50 > .03) { if (dpr > 1) { dpr = Math.max(1, dpr - .4); size(); } else gl.shadowMap.enabled && (gl.shadowMap.autoUpdate = false); } frames = slow = 0; }
    raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(canvas.parentElement);
  new ResizeObserver(size).observe(canvas.parentElement);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.remove('has3d'); });
  size(); return { gl, small, draw: () => onFrame(0, performance.now() / 1000, gl) };
}

/* ================= The journey ================= */
function journey() {
  const canvas = document.getElementById('world'), stops = [...document.querySelectorAll('.stop')]; if (!canvas) return;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .3, 420), r = seeded(77);
  scene.fog = new T.Fog('#fff', 40, 210);
  const path = new T.CatmullRomCurve3([[0, 60], [0, 30], [0, 0], [5, -36], [-3, -76], [-8, -112], [-2, -156], [6, -200], [3, -244], [0, -290], [0, -350], [0, -400]].map(([x, z]) => new T.Vector3(x, 0, z))); path.arcLengthDivisions = 600;
  const len = path.getLength(), at = [];
  for (let i = 0; i <= 600; i++) { const p = path.getPointAt(i / 600), t = path.getTangentAt(i / 600); at.push({ x: p.x, z: p.z, tx: t.x, tz: t.z }); }
  const near = z => { let a = 0, b = 600; while (b - a > 1) { const m = a + b >> 1; at[m].z > z ? a = m : b = m; } return lerp(a, b, clamp((at[a].z - z) / (at[a].z - at[b].z), 0, 1)); };
  const spot = i => { const a = at[Math.floor(clamp(i, 0, 599.99))], b = at[Math.floor(clamp(i, 0, 599.99)) + 1], f = i % 1; return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), tx: lerp(a.tx, b.tx, f), tz: lerp(a.tz, b.tz, f) }; };
  const cx = z => spot(near(z)).x, RIVER = -108;

  const b = batch(), lit = batch(), glow = batch();
  /* land: patchwork fields, hills away from the road, a river to cross */
  const land = (x, z) => { const d = Math.abs(x - cx(z)), t = smooth(-126, -138, z) * smooth(-262, -250, z); const far = smooth(9 + t * 16, 60, d); let y = far * (4 + 4.2 * Math.sin(x * .05 + z * .031) + 3 * Math.sin(z * .047 - x * .021) + d * .055) - .06; return lerp(y, -4.5, 1 - smooth(6, 12, Math.abs(z - RIVER))); };
  const FIELD = ['#6fa84f', '#86b553', '#5c9a4d', '#a4c05a', '#f0cf3c', '#7bb05a', '#93b956', '#c8b765'];
  const S = 5; for (let x = -150; x < 150; x += S) for (let z = 75; z > -430; z -= S) {
    const u = Math.floor((x + z * .28) / 27), v = Math.floor((z - x * .12) / 32), k = Math.abs(Math.sin(u * 91.7 + v * 47.3) * 9999) | 0, dr = Math.abs(x + S / 2 - cx(z - S / 2));
    const riv = Math.abs(z - S / 2 - RIVER) < 14, col = riv ? '#8a9a62' : dr < 14 ? '#74ab51' : FIELD[k % 8];
    const p = (X, Z) => [X, land(X, Z), Z]; b.quad(col, p(x, z), p(x + S, z), p(x + S, z - S), p(x, z - S));
  }
  /* road ribbon */
  const strip = (o1, o2, y, col, z1 = 75, z2 = -420, dash = 0, gap = 0, step = 2) => {
    let i = near(Math.min(z1, 59)), end = near(z2), on = true, run = 0;
    const pt = (j, o) => { const s = spot(j); return [s.x - s.tz * o, y, s.z + s.tx * o]; }, per = 600 / len;
    while (i < end) { const d = dash ? (on ? dash : gap) : step, j = Math.min(end, i + d * per); if (on) b.quad(col, pt(i, o1), pt(i, o2), pt(j, o2), pt(j, o1)); if (dash) on = !on; i = j; }
  };
  strip(-3.9, 3.9, .04, '#474a50'); strip(-.07, .07, .07, '#f7f5ee', 75, -64, 2.4, 3); strip(-.07, .07, .07, '#f7f5ee', -80, -420, 2.4, 3);
  for (const s of [-1, 1]) { const o = (a, c) => s < 0 ? [-c, -a] : [a, c]; strip(...o(3.55, 3.66), .07, '#f7f5ee', 75, -56); strip(...o(3.55, 3.66), .07, '#f7f5ee', -262, -420); strip(...o(3.9, 6.9), .16, '#cfc8b8', -56, -96); strip(...o(3.9, 7.4), .16, '#d3cbb9', -121, -262); strip(...o(3.84, 4.02), .2, '#aaa697', -56, -96); strip(...o(3.84, 4.02), .2, '#aaa697', -121, -262); }
  const beside = (z, o) => { const s = spot(near(z)); return [s.x - s.tz * o, s.z + s.tx * o]; };
  /* stone walls in the country */
  for (const s of [-1, 1]) for (const [a, c] of [[50, -52], [-268, -400]]) for (let z = a; z > c; z -= 2) { if (s < 0 && z < -8 && z > -20) continue; const [x, zz] = beside(z, s * 7.2), p = spot(near(z)); b.box(['#a9a394', '#bab3a2', '#98917f'][r() * 3 | 0], x, -.1, zz, .5, .85 + r() * .2, 2.04, Math.atan2(-p.tx, -p.tz)); }
  /* bridge and river */
  for (const s of [-1, 1]) for (let z = RIVER + 14; z > RIVER - 14; z -= 2) { const [x, zz] = beside(z, s * 4.3); b.box('#c7a977', x, -1.1, zz, .6, 2.1, 2.05); if ((z - RIVER) % 6 === 2) b.box('#b0905e', x, 1, zz, .85, .5, .85); }
  { const [x] = beside(RIVER, 0); for (const z of [RIVER - 8, RIVER, RIVER + 8]) b.box('#b0905e', x, -5, z, 9.4, 4.4, 1.7); b.box('#c7a977', x, -1, RIVER, 9, .9, 28); }
  const water = new T.Mesh(new T.PlaneGeometry(300, 22, 60, 5).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#3f8fb5', flatShading: true })); water.position.set(0, -1.9, RIVER); scene.add(water);
  const wp = water.geometry.attributes.position, wy = Float32Array.from({ length: wp.count }, () => r() * 6.28);
  { const x = cx(RIVER) + 21; b.add(unit.box, '#f7f5ee', x, -1.6, RIVER + 1, 1.7, .8, 5.2, .5); b.add(unit.box, '#c81525', x, -1.05, RIVER + 1, 1.8, .16, 5.4, .5); b.add(unit.box, '#8a5a36', x - .3, -.6, RIVER + .6, 1.1, 1, 2, .5); }

  /* zebra crossing at the theory stop */
  const ZEB = -74; { for (let o = -3.4; o < 3.6; o += 1.25) { const [x, z] = beside(ZEB, o + .3); b.box('#fbfaf4', x, .05, z, .66, .03, 3.2); }
    for (const s of [-1, 1]) { const [x, z] = beside(ZEB + 2.2 * -s, s * 4.5); for (let i = 0; i < 6; i++) b.add(unit.cyl, i % 2 ? '#f7f5ee' : '#17181a', x, .4 + i * .5, z, .14, .5, .14); } }
  const beacons = [-1, 1].map(s => { const [x, z] = beside(ZEB + 2.2 * -s, s * 4.5), o = new T.Mesh(unit.dot, new T.MeshBasicMaterial({ color: '#ffb000' })); o.scale.setScalar(.62); o.position.set(x, 3.4, z); scene.add(o); return o; });
  const post = (x, z, h) => b.add(unit.cyl, '#8d9196', x, h / 2, z, .12, h, .12);
  const sign = (tex, w, h, z, o, y) => { const [x, zz] = beside(z, o), m = board(tex, w, h); m.position.set(x, y, zz + .08); post(x, zz, y); scene.add(m); return m; };
  sign(paint(128, 128, (g, w) => { g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fillStyle = '#d4111b'; g.fill(); g.beginPath(); g.arc(64, 64, 47, 0, 7); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#111'; g.font = '800 62px ' + FONT; g.fillText('30', 64, 70); }), 1.3, 1.3, -53, -4.9, 3);
  sign(paint(128, 116, g => { const t = (k, c) => { g.beginPath(); g.moveTo(64, 2 + k * 1.9); g.lineTo(126 - k * 1.7, 113 - k); g.lineTo(2 + k * 1.7, 113 - k); g.closePath(); g.fillStyle = c; g.fill(); }; t(0, '#d4111b'); t(13, '#fff'); g.fillStyle = '#111'; g.beginPath(); g.arc(62, 48, 6, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#111'; g.beginPath(); g.moveTo(62, 56); g.lineTo(62, 76); g.lineTo(54, 96); g.moveTo(62, 76); g.lineTo(73, 96); g.moveTo(50, 68); g.lineTo(76, 66); g.stroke(); }), 1.6, 1.45, -48, 5, 2.9);
  /* direction sign that greets you */
  const dirTex = paint(720, 560, () => { }), dir = board(dirTex, 7.4, 5.75); { const [x, z] = beside(-14, -9.6); dir.position.set(x, 5.1, z); dir.rotation.y = .32; dir.castShadow = true; scene.add(dir); for (const d of [-2.2, 2.2]) b.add(unit.cyl, '#7f8388', x + d * .95, 2.6, z - .22 - d * .31, .22, 5.6, .22); b.add(unit.box, '#8d9196', x - .03, 5.1, z - .1, 7.3, 5.6, .06, .32); }
  const drawDir = names => dirTex.redraw((g, w, h) => { const rr = (x, y, a, c, k, f) => { g.beginPath(); g.roundRect(x, y, a, c, k); g.fillStyle = f; g.fill(); }; rr(0, 0, w, h, 34, '#14614a'); rr(12, 12, w - 24, h - 24, 26, '#fff'); rr(22, 22, w - 44, h - 44, 20, '#14614a'); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 26; g.beginPath(); g.arc(360, 345, 62, 0, 7); g.stroke(); g.lineWidth = 24; g.lineJoin = 'round'; g.beginPath(); g.moveTo(360, 407); g.lineTo(360, 536); g.moveTo(360, 283); g.lineTo(360, 150); g.moveTo(298, 345); g.lineTo(140, 345); g.lineTo(140, 280); g.moveTo(422, 345); g.lineTo(580, 345); g.lineTo(580, 280); g.stroke(); for (const [x, y] of [[360, 122], [140, 252], [580, 252]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y + 38); g.lineTo(x - 28, y + 38); g.fill(); }
    g.direction = document.documentElement.dir || 'ltr'; const put = (s, x, y, max) => { let f = 44; do g.font = `600 ${f--}px ${FONT}`; while (g.measureText(s).width > max && f > 20); g.fillText(s, x, y); }; put(names[1], 360, 80, 620); put(names[0], 160, 212, 270); put(names[2], 556, 212, 290); });
  drawDir(['Driving theory', 'Life in the UK', 'English B1 and B2']);

  /* clock tower and hall */
  { const x = cx(-166) - 17, z = -168, st = '#d8b36a', dk = '#b98f4a'; b.box(st, x, 0, z, 5.6, 25, 5.6); for (const i of [-2.7, -.9, .9, 2.7]) for (const s of [-1, 1]) { b.box(dk, x + i, 0, z + s * 2.85, .4, 24, .3); b.box(dk, x + s * 2.85, 0, z + i, .3, 24, .4); }
    b.box(dk, x, 25, z, 6.6, .7, 6.6); b.box(st, x, 25.7, z, 6.2, 6.2, 6.2); b.box(dk, x, 31.9, z, 6.9, .7, 6.9); b.add(unit.pyr, '#3e5552', x, 35, z, 6.4, 4.8, 6.4); b.box(st, x, 36.2, z, 2.4, 2, 2.4); b.add(unit.pyr, '#3e5552', x, 41, z, 2.6, 5.8, 2.6); b.add(unit.dot, '#f2c230', x, 44, z, .5, .5, .5);
    const face = paint(256, 256, g => { g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#26384a'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke(); g.lineWidth = 8; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke(); } g.lineCap = 'round'; g.lineWidth = 13; g.beginPath(); g.moveTo(128, 128); g.lineTo(82, 92); g.moveTo(128, 128); g.lineTo(168, 62); g.stroke(); });
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.CircleGeometry(2.45, 40), new T.MeshBasicMaterial({ map: face })), a = i * Math.PI / 2; m.position.set(x + Math.sin(a) * 3.14, 28.8, z + Math.cos(a) * 3.14); m.rotation.y = a; scene.add(m); }
    b.box(st, x - 3, 0, z - 24, 10, 9, 40); b.add(unit.prism, '#56625f', x - 3, 9, z - 24, 10.6, 4, 40.4); for (let i = 0; i < 11; i++) { const zz = z - 6 - i * 3.6; b.box(dk, x + 2.2, 0, zz, .7, 10.6, .7); b.add(unit.pyr, dk, x + 2.2, 11.4, zz, .8, 1.7, .8); if (i < 10) { lit.box('#ffffff', x + 2.04, 2, zz - 1.8, .1, 4.6, 1.3); lit.add(unit.pyr, '#ffffff', x + 2.04, 7.1, zz - 1.8, .1, 1.1, 1.3); } } }
  /* phone box, pillar box */
  { const [x, z] = beside(-141, 5.4); b.box('#c81525', x, 0, z, 1.05, 2.55, 1.05); b.box('#c81525', x, 2.55, z, 1.2, .24, 1.2); b.add(unit.dot, '#c81525', x, 2.78, z, 1, .4, 1); for (const s of [-1, 1]) { lit.box('#ffffff', x + s * .5, .45, z, .08, 1.7, .74); lit.box('#ffffff', x, .45, z + s * .5, .74, 1.7, .08); for (const y of [.8, 1.15, 1.5, 1.85]) { b.box('#c81525', x + s * .55, y, z, .04, .06, .76); b.box('#c81525', x, y, z + s * .55, .76, .06, .04); } }
    const [p, q] = beside(-146, 5.2); b.add(unit.cyl, '#c81525', p, .8, q, .62, 1.6, .62).add(unit.cyl, '#c81525', p, 1.66, q, .76, .16, .76).add(unit.cyl, '#17181a', p, .12, q, .68, .24, .68); }
  /* terraces */
  const WALL = ['#b5604a', '#f0e3c8', '#c9785a', '#e6c9a0', '#a9533f', '#f3efe2', '#d9a37c'];
  for (let z = -134, i = 0; z > -256; z -= 5.4, i++) { house(b, lit, cx(z) + 11.4, z, 1, WALL[i % 7], r, 5.4, i % 3 !== 1 && z < -186); if (z < -218) house(b, lit, cx(z) - 11.4, z, -1, WALL[(i + 3) % 7], r, 5.4, i % 2 === 0); }
  /* street lamps, benches */
  const lamps = []; for (let z = -128; z > -262; z -= 16) for (const s of [-1, 1]) { const [x, zz] = beside(z - (s > 0 ? 8 : 0), s * 4.6); if (s > 0 && zz < -184 && zz > -212) continue; b.add(unit.cyl, '#22303a', x, 2.2, zz, .13, 4.4, .13); b.add(unit.pyr, '#22303a', x, 4.98, zz, .62, .3, .62); lit.box('#ffffff', x, 4.4, zz, .36, .42, .36); lamps.push([x, zz]); }
  /* market stall and two people talking */
  { const [x, z] = beside(-222, -6); b.box('#8a5a36', x, 0, z, 1.6, .9, 3.4); for (let i = 0; i < 14; i++) b.add(unit.dot, ['#e2342b', '#f59a1b', '#7bb23c', '#f2c230'][i % 4], x + .1 + (i % 2) * .5 - .3, 1, z - 1.4 + i * .21, .34, .3, .34); for (const [i, j] of [[-.8, -1.7], [.8, -1.7], [-.8, 1.7], [.8, 1.7]]) b.box('#f7f5ee', x + i, 0, z + j, .09, 2.6, .09); for (let i = 0; i < 6; i++) b.add(unit.box, i % 2 ? '#fbfaf4' : '#c81525', x, 2.72, z - 1.75 + i * .7, 2.2, .1, .7, 0, 0, -.12); }
  const talk = [person('#c81525', '#b97a50', '#241a18'), person('#0f7a72', '#e9b996', '#7a4526')].map((p, i) => { const m = p.mesh(matte()), [x, z] = beside(-216.4 - i * 2.3, -5); m.position.set(x, .16, z); m.rotation.y = i ? Math.PI * .1 : Math.PI * .95; scene.add(m); return m; });
  const bubTex = [0, 1].map(() => paint(512, 240, () => { })), bubbles = bubTex.map((t, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, fog: false })); s.scale.set(3.1, 1.45, 1); s.center.set(i ? .24 : .76, 0); s.position.copy(talk[i].position).y += i ? 2.15 : 2.35; scene.add(s); return s; });
  const drawBub = words => bubTex.forEach((t, i) => t.redraw((g, w) => { g.fillStyle = i ? '#ffd21f' : '#fff'; g.beginPath(); g.roundRect(6, 6, w - 12, 178, 44); g.fill(); const a = i ? 120 : w - 120; g.beginPath(); g.moveTo(a - 30, 176); g.lineTo(a + 30, 176); g.lineTo(a, 234); g.fill(); g.direction = i && document.documentElement.dir || 'ltr'; g.fillStyle = '#15140f'; let f = 78; do g.font = `700 ${f--}px ${FONT}`; while (g.measureText(words[i]).width > w - 70); g.fillText(words[i], w / 2, 102); }));
  drawBub(['How are you?', 'Very well!']);
  /* arrival gantry */
  { const z = -322; for (const s of [-1, 1]) b.box('#8d9196', s * 5.6, 0, z, .4, 8.4, .4); b.box('#8d9196', 0, 8, z, 11.6, .4, .4); const m = board(paint(1024, 256, (g, w, h) => { g.fillStyle = '#14614a'; g.beginPath(); g.roundRect(0, 0, w, h, 34); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, 24); g.stroke(); g.fillStyle = '#ffd21f'; g.beginPath(); g.roundRect(270, 58, 484, 140, 16); g.fill(); g.fillStyle = '#15140f'; g.font = '800 124px ' + FONT; g.fillText('PassUK', w / 2, 138); }), 9.6, 2.4); m.position.set(0, 6.9, z + .3); scene.add(m); }
  /* trees, sheep, clouds */
  for (let i = 0; i < 420; i++) { const x = r() * 260 - 130, z = 55 - r() * 460, d = Math.abs(x - cx(z)), town = z < -122 && z > -266; if (d < (town ? 27 : 10.5) || Math.abs(z - RIVER) < 14 || (d < 17 && z < 0 && z > -26 && x < 0) || (x < cx(z) && z < 14 && z > -44 && d < 62) || (x < cx(z) && z < -20 && z > -98 && d > 24)) continue; tree(b, x, land(x, z) - .1, z, 1.1 + r() * 1.3, r); }
  for (let i = 0; i < 26; i++) { const o = (r() < .5 ? -1 : 1) * (12 + r() * 16), z = i < 15 ? 12 - r() * 55 : -275 - r() * 60, x = cx(z) + o, y = land(x, z), a = r() * 6; if (x < 0 && z < 0 && z > -24) continue; b.add(unit.ball, '#fbf8ee', x, y + .62, z, .85, .75, 1.2, a).add(unit.ball, '#2a2624', x + Math.sin(a) * .68, y + .78, z + Math.cos(a) * .68, .36, .4, .46, a); for (const s of [-.2, .2]) b.box('#2a2624', x + Math.sin(a) * s * 1.5 + s, y, z + Math.cos(a) * s * 1.5, .1, .4, .1); }
  const sky = batch(); for (let i = 0; i < 17; i++) { const x = (r() - .5) * 240, z = 0 - i * 24, y = 38 + r() * 20; for (let j = 0; j < 4; j++) sky.add(unit.ball, '#ffffff', x + j * 5 - 8, y + Math.sin(j * 2.1) * 1.4, z + r() * 3, 9 - Math.abs(j - 1.5) * 2, 5 - Math.abs(j - 1.5), 6); }
  const clouds = sky.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .92, emissive: '#fff', emissiveIntensity: .25 }), false, false); scene.add(clouds);
  scene.add(b.mesh(matte()));
  const litMat = new T.MeshBasicMaterial({ color: '#4b5f70' }), litMesh = lit.mesh(litMat, false, false); scene.add(litMesh);
  /* pools of lamp light */
  const poolTex = paint(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,110,.75)'); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const poolMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), pools = new T.InstancedMesh(new T.PlaneGeometry(8.5, 8.5).rotateX(-Math.PI / 2), poolMat, lamps.length); lamps.forEach(([x, z], i) => pools.setMatrixAt(i, new T.Matrix4().makeTranslation(x, .24, z))); pools.frustumCulled = false; scene.add(pools);

  /* moving things */
  const car = makeCar(); scene.add(car);
  const beamMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), beam = new T.Mesh(new T.PlaneGeometry(4.6, 11).rotateX(-Math.PI / 2), beamMat); beam.position.set(0, .1, -7); car.add(beam);
  const bus = (() => { const q = batch(), red = '#cf1522'; q.box(red, 0, .45, 0, 2.5, 3.95, 9.4).box('#fbf7ea', 0, 2.36, 0, 2.54, .16, 9.44).box('#a30f1a', 0, 4.4, 0, 2.3, .14, 9.1); for (const y of [1.35, 2.95]) { q.box('#22303a', 0, y, 0, 2.56, .82, 8.5); for (let i = -4; i <= 4; i++) q.box(red, 0, y, i, 2.6, .82, .12); q.box('#22303a', 0, y, 4.68, 2.1, .95, .1).box('#22303a', 0, y, -4.68, 2.1, .95, .1); } for (const x of [-1.1, 1.1]) for (const z of [-3, 3]) q.add(unit.cyl, '#17181a', x, .5, z, 1, .4, 1, 0, 0, Math.PI / 2); return q.mesh(matte()); })(); scene.add(bus);
  const busTag = board(paint(256, 64, g => { g.fillStyle = '#17181a'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#ffb000'; g.font = '700 42px ' + FONT; g.fillText('24 London', 128, 36); }), 1.7, .42); busTag.position.set(0, 2.62, 4.76); bus.add(busTag);
  const walkers = [['#14614a', '#8a5a3c', '#1a1412', -5.6, 1], ['#f08a24', '#edbf9c', '#8d5a2b', 4.2, -1], ['#7a2d63', '#c98d62', '#2b1d18', -1, 1]].map(([c, s, h, x, d]) => { const m = person(c, s, h).mesh(matte()); scene.add(m); return { m, x, d, v: 1 + r() * .35 }; });

  /* sky and light: one day passes along the road */
  const dome = new T.Mesh(new T.SphereGeometry(390, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Vector3() }, k: { value: new T.Color() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,s,k;void main(){float h=smoothstep(-.02,.55,p.y);float d=dot(normalize(p),normalize(s));vec3 c=mix(b,a,h);c=mix(c,k,smoothstep(.9945,.9955,d)*.95+pow(max(d,0.),24.)*.22);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); scene.add(dome);
  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#fff', 1.5); scene.add(sun, sun.target, hemi);
  const C = c => new T.Color(c), V = (...a) => new T.Vector3(...a);
  // Each stop: where the car waits, camera offset and aim from the car, screen shift [x,y] for wide and tall screens, and the light.
  const K = [
    { z: 4, cam: V(6, 3, 13), aim: V(-4.6, 3.1, -9), tall: V(5.4, 4, 17), taim: V(-2.4, 2.9, -9), wide: [-.21, -.2], high: [.0, -.25], top: '#7fbfdd', low: '#fde3d0', sun: '#fff1da', dir: V(-30, 26, -46), si: 2.7, hs: '#eef6fb', hg: '#8aa860', hi: 1.75, n: 0, far: 210 },
    { z: -63, cam: V(7.5, 6.4, 11), aim: V(-5, .6, -9), tall: V(8, 8.6, 15), taim: V(-4.6, .6, -9), wide: [-.21, 0], high: [0, .17], top: '#3fa9e6', low: '#d3effb', sun: '#fffdf2', dir: V(34, 60, 26), si: 3, hs: '#e8f6ff', hg: '#8fae6a', hi: 1.7, n: 0, far: 210 },
    { z: -133, cam: V(6.5, 2.6, 19), aim: V(-11.5, 11, -20), tall: V(4, 3.4, 27), taim: V(-6.5, 12.6, -20), wide: [-.17, -.05], high: [.02, .14], top: '#ef6f5a', low: '#ffd39a', sun: '#ffc07a', dir: V(46, 24, 30), si: 3, hs: '#ffdcc0', hg: '#927a68', hi: 1.35, n: .3, far: 190 },
    { z: -209, cam: V(6, 3.6, 9), aim: V(-7.4, 1.8, -9.5), tall: V(5.6, 4.2, 11), taim: V(-7.2, 1.8, -9.5), wide: [-.2, 0], high: [.02, .16], top: '#16245a', low: '#6b5a93', sun: '#a9bbff', dir: V(30, 44, 22), si: 1.15, hs: '#8fa2ea', hg: '#5b4a55', hi: 1.15, n: 1, far: 150 },
    { z: -300, cam: V(-3.6, 2.5, 9.4), aim: V(-3.7, 2.7, -9), tall: V(-3.4, 3, 11), taim: V(-1, 2.6, -9), wide: [-.15, -.02], high: [.0, .16], top: '#8cc3dc', low: '#fcd9c4', sun: '#fff0c8', dir: V(-34, 22, -50), si: 2.8, hs: '#fff3cf', hg: '#8aa860', hi: 1.7, n: 0, far: 210 }
  ].map(k => ({ ...k, i: near(k.z), top: C(k.top), low: C(k.low), sun: C(k.sun), hs: C(k.hs), hg: C(k.hg) }));

  let anchors = [], want = 0, p = 0, tall = false, asp = 1, vw = 1, vh = 1, prev = null, mx = 0, my = 0, ux = 0, uy = 0, pitch = 0;
  const measure = () => { const top = stops[0].parentElement.getBoundingClientRect().top + scrollY; anchors = stops.map((s, i) => { const y = s.offsetTop + top, spare = s.offsetHeight - innerHeight; return i ? y + spare * .5 : 0; }); };
  const read = () => { const y = scrollY; let i = 0; while (i < anchors.length - 2 && y > anchors[i + 1]) i++; want = i + clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1); if (still) want = Math.round(want); };
  const pos = V(), aim = V(), tmp = V(), A = C('#4b5f70'), B = C('#ffcf70');
  const mixC = (o, a, c, t) => o.copy(a).lerp(c, t);
  function frame(dt, t, gl) {
    p = still ? want : Math.abs(want - p) < .0004 ? want : p + (want - p) * (1 - Math.exp(-4.6 * dt));
    const i = Math.min(3, Math.floor(p)), f0 = p - i, f = f0 * f0 * (3 - 2 * f0), a = K[i], c = K[i + 1];
    const idx = lerp(a.i, c.i, f), s = spot(idx), move = prev === null ? 0 : (idx - prev) * len / 600; prev = idx;
    car.position.set(s.x + s.tz * 1.85, .05, s.z - s.tx * 1.85); car.rotation.y = Math.atan2(-s.tx, -s.tz);
    pitch = lerp(pitch, clamp(dt ? move / dt * .0016 : 0, -.03, .03), .12); car.rotation.x = pitch; for (const w of car.wheels) w.rotation.x -= move / .33;
    car.flip.rotation.y = smooth(3.55, 3.95, p) * Math.PI;
    /* camera */
    const o1 = tall ? a.tall : a.cam, o2 = tall ? c.tall : c.cam; ux += (mx - ux) * Math.min(1, dt * 3); uy += (my - uy) * Math.min(1, dt * 3);
    pos.copy(o1).lerp(o2, f); pos.y += Math.sin(f * Math.PI) * 3.4; aim.copy(tall ? a.taim : a.aim).lerp(tall ? c.taim : c.aim, f);
    cam.position.set(s.x + pos.x + ux * .9, pos.y - uy * .5, s.z + pos.z); cam.lookAt(tmp.set(s.x + aim.x, aim.y, s.z + aim.z));
    const h1 = tall ? a.high : a.wide, h2 = tall ? c.high : c.wide; cam.setViewOffset(vw, vh, lerp(h1[0], h2[0], f) * vw, lerp(h1[1], h2[1], f) * vh, vw, vh);
    /* light */
    const u = dome.material.uniforms; mixC(u.a.value, a.top, c.top, f); mixC(u.b.value, a.low, c.low, f); scene.fog.color.copy(u.b.value); scene.fog.far = lerp(a.far, c.far, f); u.k.value.copy(mixC(sun.color, a.sun, c.sun, f)); u.s.value.copy(a.dir).lerp(c.dir, f); dome.position.copy(cam.position);
    sun.intensity = lerp(a.si, c.si, f); sun.target.position.set(s.x - 2, 0, s.z - 10); sun.position.copy(u.s.value).add(sun.target.position); if (sun.position.z < s.z - 30) sun.position.z = s.z + 20;
    mixC(hemi.color, a.hs, c.hs, f); mixC(hemi.groundColor, a.hg, c.hg, f); hemi.intensity = lerp(a.hi, c.hi, f);
    const n = lerp(a.n, c.n, f); mixC(litMat.color, A, B, n); poolMat.opacity = n * n; beamMat.opacity = n * .9; clouds.material.opacity = .92 - n * .62;
    /* life */
    const time = still ? 2 : t; for (const q of beacons) q.material.color.set(time % 1.6 < .8 ? '#ffb000' : '#8a5a10');
    if (!still) { for (let k = 0; k < wp.count; k++) wp.setY(k, Math.sin(time * 1.3 + wy[k]) * .16); wp.needsUpdate = true; water.geometry.computeVertexNormals(); clouds.position.x = Math.sin(time * .03) * 10; }
    const bi = 600 - ((time * 6.5 + 210) % len) / len * 600, q = spot(bi); bus.position.set(q.x - q.tz * 1.95, .02, q.z + q.tx * 1.95); bus.rotation.y = Math.atan2(-q.tx, -q.tz); if (still) bus.position.copy(V(cx(-160) + 1.95, .02, -160));
    const clearRoad = p > 1.02 && p < 1.5 || Math.abs(bus.position.z - ZEB) < 9; for (const w of walkers) { const out = Math.abs(w.x) > 5; if (!still && !(out && clearRoad && w.x * w.d < 0)) w.x += w.d * w.v * dt * (clearRoad && !out ? 4 : 1); if (Math.abs(w.x) > 6.3) w.d = -Math.sign(w.x); const [x, z] = beside(ZEB + (w.v - 1.15) * 5, w.x), wait = out && clearRoad; w.m.position.set(x, (Math.abs(w.x) > 3.9 ? .16 : .06) + (still || wait ? 0 : Math.abs(Math.sin(time * 7 * w.v)) * .06), z); w.m.rotation.y = -w.d * Math.PI / 2; }
    talk.forEach((m, k) => m.position.y = .16 + (still ? 0 : Math.max(0, Math.sin(time * 2.4 + k * 3.1)) * .05)); bubbles.forEach((m, k) => { const on = smooth(2.45, 2.8, p) * smooth(3.75, 3.45, p); m.material.opacity = on; m.visible = on > .02; const e = 1 + (still ? 0 : Math.sin(time * 2.4 + k * 3.1) * .03); m.scale.set(3.1 * e, 1.45 * e, 1); });
    gl.render(scene, cam);
  }
  const st = stage(canvas, frame, (w, h) => { vw = w; vh = h; asp = w / h; tall = asp < .95; cam.aspect = asp; cam.fov = tall ? 50 : 42; cam.updateProjectionMatrix(); measure(); read(); });
  if (!st) return;
  sun.castShadow = true; const m = st.small ? 1024 : 2048; sun.shadow.mapSize.set(m, m); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150 }); sun.shadow.normalBias = .06; sun.shadow.bias = -.0004;
  addEventListener('scroll', read, { passive: true }); addEventListener('load', () => { measure(); read(); });
  if (matchMedia('(pointer:fine)').matches && !still) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  measure(); read(); p = want;
  api.journey = { words(names, talkWords) { drawDir(names); drawBub(talkWords); }, info: () => st.gl.info.render, at: () => p };
  return true;
}

/* ================= The junction lesson ================= */
function lesson() {
  const canvas = document.getElementById('lesson3d'); if (!canvas) return;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .1, 260), r = seeded(9), b = batch(), lit = batch(), V = (...a) => new T.Vector3(...a);
  scene.background = new T.Color('#a9dcf3'); scene.fog = new T.Fog('#c9ebf8', 50, 130);
  b.box('#79b053', 0, -.3, 0, 200, .28, 200); b.box('#4b4e54', 0, -.02, 0, 7.2, .06, 200); b.box('#4b4e54', -53, -.02, 0, 99, .06, 6);
  for (const [x, z, w, d] of [[4.9, 0, 2.6, 200], [-4.9, 54.3, 2.6, 102], [-4.9, -54.3, 2.6, 102], [-55, 4.3, 98, 2.6], [-55, -4.3, 98, 2.6]]) { b.box('#cfc8b8', x, 0, z, w, .16, d); }
  for (let z = -95; z < 95; z += 5) { if (z > -5 && z < 3) continue; b.box('#fbfaf4', 0, .045, z, .13, .02, 2.4); } for (let x = -98; x < -9; x += 5) b.box('#fbfaf4', x, .045, 0, 2.4, .02, .13);
  for (let i = 0; i < 4; i++) for (const x of [-3.75, -4.25]) b.box('#fbfaf4', x, .045, -2.6 + i * .72, .2, .02, .46);
  const WALL = ['#b5604a', '#f0e3c8', '#c9785a', '#e6c9a0', '#f3efe2'];
  for (let z = 14, i = 0; z < 62; z += 5.6, i++) house(b, lit, -13, z, -1, WALL[i % 5], r); for (let z = -14, i = 2; z > -70; z -= 5.6, i++) house(b, lit, -13, z, -1, WALL[i % 5], r); for (let z = 55, i = 1; z > -74; z -= 5.6, i++) if (i % 6) house(b, lit, 13, z, 1, WALL[i % 5], r);
  for (let i = 0; i < 120; i++) { const x = (r() < .6 ? -1 : 1) * (19 + r() * 60), z = r() * 160 - 90; if (x < 0 && Math.abs(z) < 7.5) continue; tree(b, x, 0, z, 1 + r(), r); } for (let x = -11; x > -60; x -= 7) { tree(b, x, 0, -8.4, .9 + r() * .4, r); if (x < -17) tree(b, x, 0, 8.6, .9 + r() * .4, r); }
  b.add(unit.cyl, '#8d9196', -5.6, 1.2, -4.6, .1, 2.4, .1);
  scene.add(b.mesh(matte()), lit.mesh(new T.MeshBasicMaterial({ color: '#5a7285' }), false, false));
  const sun = new T.DirectionalLight('#fffaf0', 3); scene.add(sun, sun.target, new T.HemisphereLight('#eef8ff', '#8fae6a', 1.7));
  const car = makeCar(); scene.add(car); const ped = person('#c81525', '#b97a50', '#241a18').mesh(matte()); scene.add(ped);
  /* the driver's seat (right-hand drive) */
  const cab = new T.Group(), k = batch(); k.box('#23272c', 0, .62, -.98, 1.7, .32, .62).box('#1a1d21', 0, .92, -1.02, 1.7, .05, .56).box('#ffcb05', 0, .8, -1.72, 1.5, .1, .9); for (const s of [-1, 1]) { k.add(unit.box, '#1a1d21', s * .84, 1.24, -.86, .06, .86, .09, 0, .5); k.box('#1a1d21', s * .86, .5, -.1, .06, .42, 1.6); } k.box('#1a1d21', 0, 1.62, -.62, 1.76, .06, .2); cab.add(k.mesh(matte(), false, false));
  const wheel = new T.Group(); wheel.add(new T.Mesh(new T.TorusGeometry(.18, .021, 10, 30), new T.MeshLambertMaterial({ color: '#0e0f11' })), new T.Mesh(new T.BoxGeometry(.34, .045, .02), new T.MeshLambertMaterial({ color: '#2e3338' }))); wheel.position.set(.4, .99, -.56); wheel.rotation.x = -.35; cab.add(wheel);
  const glass = (x, y, z, w, h, ry) => { const g = new T.Group(), f = new T.Mesh(unit.box, new T.MeshBasicMaterial({ color: '#15171a' })), i = new T.Mesh(unit.box, new T.MeshBasicMaterial({ color: '#9fc4d6' })); f.scale.set(w + .03, h + .03, .03); i.scale.set(w, h, .034); g.add(f, i); g.position.set(x, y, z); g.rotation.y = ry; cab.add(g); return f; };
  const mirrors = [glass(.02, 1.46, -.62, .3, .085, -.2), glass(-1.02, 1, -.82, .24, .17, .55), glass(1.0, 1, -.78, .2, .15, -.45)];
  const tell = new T.Mesh(unit.cone, new T.MeshBasicMaterial({ color: '#38e07b' })); tell.scale.set(.06, .07, .02); tell.rotation.z = Math.PI / 2; tell.position.set(.3, 1.0, -.72); cab.add(tell); car.add(cab);
  /* same route as the flat drawing, in metres */
  const pts = []; for (let y = 640; y > 262; y -= 4) pts.push([362, y]); for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; pts.push([u * u * 362 + 2 * u * t * 362 + t * t * 305, u * u * 262 + 2 * u * t * 205 + t * t * 205]); } for (let x = 301; x > -900; x -= 4) pts.push([x, 205]);
  const W = pts.map(([x, y]) => [(x - 390) * .06, (y - 180) * .06]), D = [0]; for (let i = 1; i < W.length; i++) D.push(D[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]));
  const where = d => { let i = 1; while (i < D.length - 1 && D[i] < d) i++; const f = clamp((d - D[i - 1]) / (D[i] - D[i - 1]), 0, 1); return [lerp(W[i - 1][0], W[i][0], f), lerp(W[i - 1][1], W[i][1], f)]; };
  let view = 'follow', s = { now: 0, dist: 20 }, old = 0, vw = 1, vh = 1, yaw = 0, first = true; const cp = V(), ct = V(), gp = V(), gt = V(), tmp = V();
  function frame(dt, t, gl) {
    const d = (s.dist + 120) * .06, A = where(d - 1.2), B = where(d + 1.2), M = where(d), h = Math.atan2(-(B[0] - A[0]), -(B[1] - A[1])), far = where(d + 4.5), hf = Math.atan2(-(far[0] - M[0]), -(far[1] - M[1]));
    car.position.set(M[0], .04, M[1]); car.rotation.y = h; for (const w of car.wheels) w.rotation.x -= (d - old) / .33; const steer = clamp(hf - h, -.6, .6); car.wheels[0].rotation.y = car.wheels[2].rotation.y = steer; car.wheels.forEach(w => w.rotation.order = 'YXZ'); wheel.rotation.z = steer * 3; old = d;
    const n = s.now, blink = n >= 4 && n < 24 && (n * 2.6) % 1 < .6; car.ind.forEach(o => o.visible = blink); tell.visible = blink; car.brake.forEach(o => o.visible = n >= 11 && n < 20.3);
    const look = n < 4 || n > 24; mirrors.forEach((o, i) => o.material.color.set(look && i < 2 && (n < 4 ? (n < 2 ? i === 0 : i === 1) : true) ? '#ffd21f' : '#15171a'));
    const q = clamp((n - 14) / 6, 0, 1); ped.position.set(-6.5, Math.abs(4.4 - q * 9.1) > 3 ? .16 : .05, 4.6 - q * 9.3); ped.rotation.y = 0; if (q > 0 && q < 1) ped.position.y += Math.abs(Math.sin(n * 7)) * .05;
    const inside = view === 'driver'; cab.visible = inside; car.children[0].visible = !inside; car.flip.visible = !inside;
    if (inside) { const want = n >= 15 && n < 20.3 ? .55 : n >= 20 && n < 23.5 ? .4 : 0; yaw = first ? want : lerp(yaw, want, Math.min(1, dt * 3.5)); gp.set(.4, 1.3, -.02).applyAxisAngle(tmp.set(0, 1, 0), h).add(car.position); const a = h + yaw + .1; gt.set(gp.x - Math.sin(a) * 10, gp.y - .75, gp.z - Math.cos(a) * 10); cp.copy(gp); ct.copy(gt); }
    else { if (view === 'above') { gp.set(-3, 27, 15); gt.set(-3, 0, 1.5); } else { const a = h * .55; gp.set(M[0] + Math.sin(a) * 9.5 + 3.4, 5, M[1] + Math.cos(a) * 9.5); gt.set(M[0] - Math.sin(a) * 4 - .8, .6, M[1] - Math.cos(a) * 4); } const e = first || still ? 1 : 1 - Math.exp(-4 * dt); cp.lerp(gp, e); ct.lerp(gt, e); }
    cam.fov = inside ? 66 : 46; cam.near = inside ? .05 : .3; cam.updateProjectionMatrix(); cam.position.copy(cp); cam.lookAt(ct); first = false;
    sun.position.set(M[0] + 22, 34, M[1] + 16); sun.target.position.set(M[0], 0, M[1]); gl.render(scene, cam);
  }
  const st = stage(canvas, frame, (w, h) => { vw = w; vh = h; cam.aspect = w / h; cam.updateProjectionMatrix(); }); if (!st) return;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 }); sun.shadow.normalBias = .06;
  api.lesson = { set(now, dist) { s.now = now; s.dist = dist; }, view(v) { view = v; first = true; } }; return true;
}
/* ================= Hazard clips: a drive down one street, three things that can go wrong ================= */
function hazard() {
  const canvas = document.getElementById('haz3d'); if (!canvas) return;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .2, 240), r = seeded(31), b = batch(), lit = batch();
  scene.background = new T.Color('#bcdcea'); scene.fog = new T.Fog('#d6e8ee', 45, 150);
  b.box('#79b053', 0, -.3, -120, 160, .28, 420); b.box('#4b4e54', 0, -.02, -120, 10.6, .06, 420); for (const x of [-6.8, 6.8]) b.box('#cfc8b8', x, 0, -120, 3, .16, 420);
  for (let z = 40; z > -300; z -= 5) b.box('#fbfaf4', 0, .045, z, .13, .02, 2.4);
  const WALL = ['#b5604a', '#f0e3c8', '#c9785a', '#dcc6a4', '#f3efe2', '#a9533f']; for (let z = 26, i = 0; z > -230; z -= 5.6, i++) for (const s of [-1, 1]) if ((i + (s > 0 ? 3 : 0)) % 9) house(b, lit, s * 13.4, z, s, WALL[(i + (s > 0 ? 2 : 0)) % 6], r, 5.6, i % 7 === 2); else tree(b, s * 12, 0, z, 1.7, r);
  for (let z = 15; z > -220; z -= 24) for (const s of [-1, 1]) { b.add(unit.cyl, '#5d666b', s * 5.7, 2.6, z + s * 6, .13, 5.2, .13); b.box('#5d666b', s * 5.2, 5.2, z + s * 6, 1.1, .1, .22); }
  for (let z = 4; z > -220; z -= 19) for (const s of [-1, 1]) tree(b, s * 7.6, 0, z + s * 4, .95, r);
  scene.add(b.mesh(matte()), lit.mesh(new T.MeshBasicMaterial({ color: '#5f7787' }), false, false));
  const sun = new T.DirectionalLight('#fff8ea', 2.8); scene.add(sun, sun.target, new T.HemisphereLight('#eef8ff', '#93a07c', 1.75));
  const kinds = ['#8f2f2a', '#dfe3e4', '#2f4858', '#6d7b80', '#2f6b57'].map(c => makeCar(c, true)), put = (k, x, z, ry = 0) => { const m = kinds[k].clone(); m.position.set(x, .03, z); m.rotation.y = ry; scene.add(m); return m; };
  const left = [], V9 = 9, HA = -91.5, HB = -102.5, HC = -87; for (let z = 6; z > -215; z -= 6.6 + r() * 3.4) { if (Math.abs(z - HA) < 7 || Math.abs(z - HB) < 6.5) continue; left.push(put(r() * 5 | 0, -4.3, z)); } for (let z = 9; z > -215; z -= 7 + r() * 9) put(r() * 5 | 0, 4.3, z, Math.PI);
  const van = batch().box('#e9ecec', 0, .35, .35, 1.95, 1.95, 3.9).box('#e9ecec', 0, .35, -2.1, 1.9, 1.05, 1).box('#26323a', 0, 1.4, -1.75, 1.8, .75, .5).box('#26282b', 0, .25, 0, 1.96, .2, 5.2); for (const x of [-.85, .85]) for (const z of [-1.7, 1.6]) van.add(unit.cyl, '#1b1c1e', x, .36, z, .72, .24, .72, 0, 0, Math.PI / 2);
  const hide = van.mesh(matte()); hide.position.set(-4.3, .03, HA + 4.4); scene.add(hide); const beyond = put(1, -4.3, HA - 4.6), puller = makeCar('#2f4858'); puller.flip.visible = false; scene.add(puller); const lone = put(0, -4.3, HC);
  const blink = new T.Mesh(unit.box, new T.MeshBasicMaterial({ color: '#ff9a1f' })); blink.scale.set(.24, .22, .1); blink.position.set(.72, .72, 2.02); puller.add(blink); const blink2 = blink.clone(); blink2.position.set(.9, .7, 1.1); blink2.scale.set(.06, .16, .3); puller.add(blink2);
  const child = person('#e08a2e', '#a8683f', '#1e1614', '#35507a').mesh(matte()); child.scale.setScalar(.72); scene.add(child);
  const ball = new T.Mesh(unit.dot, new T.MeshLambertMaterial({ color: '#d8322b' })); ball.scale.setScalar(.36); scene.add(ball);
  const rider = person('#c9e23a', '#c98d62', '#1b4f8f').mesh(matte()), bike = new T.Group(), rim = new T.Mesh(new T.TorusGeometry(.34, .035, 8, 24).rotateY(Math.PI / 2), new T.MeshLambertMaterial({ color: '#15181a' })); rim.position.set(0, .36, .52); const rim2 = rim.clone(); rim2.position.z = -.52; rider.position.set(0, .34, .1); rider.rotation.x = -.28; rider.scale.set(.95, .88, .95); bike.add(rim, rim2, rider, batch().box('#15181a', 0, .66, 0, .05, .05, 1).box('#15181a', 0, .98, -.44, .5, .05, .05).box('#15181a', 0, .38, -.46, .05, .62, .05).mesh(matte())); scene.add(bike);
  const oncoming = kinds[1].clone(); scene.add(oncoming); const strollers = [['#7a2d63', -7.2, -34, 1], ['#14614a', 7.1, -58, -1], ['#3b4c5c', 7.4, -122, 1], ['#a63b2b', -7.4, -140, -1]].map(([c, x, z, d]) => { const m = person(c, ['#c98d62', '#8a5a3c', '#edbf9c', '#6b4630'][Math.abs(z) % 4], '#241a18').mesh(matte()); m.position.set(x, .16, z); m.rotation.y = d > 0 ? 0 : Math.PI; scene.add(m); return { m, z, d }; });
  // window: the seconds in which a click scores; end: when the clip stops
  const CLIP = [{ w: [6.6, 9.6], end: 12, brake: [8.5, 0, 4.6] }, { w: [8.7, 11.9], end: 14, brake: [10.1, 3.6, 2.6] }, { w: [6.1, 9.1], end: 12, brake: [7.6, 4.4, 2.2] }];
  let clip = 0, t = 0, z = 0, v = V9, live = false, done = null;
  const reset = i => { clip = i; t = 0; z = 0; v = V9; left.forEach(m => m.visible = i !== 2 || m.position.z > -12); hide.visible = beyond.visible = i === 0; puller.visible = i === 1; lone.visible = i === 2; child.visible = ball.visible = i === 0; bike.visible = i === 2; };
  function frame(dt, _, gl) {
    if (live) { t += dt; const k = CLIP[clip].brake; if (t > k[0]) v = Math.max(k[1], v - k[2] * dt); z -= v * dt; if (t >= CLIP[clip].end) { live = false; const f = done; done = null; f?.(CLIP[clip].w); } }
    if (clip === 0) { const a = clamp(t - 6.6, 0, 9), c = clamp(t - 7.5, 0, 9); ball.position.set(-5.8 + a * 3.3, .2 + Math.abs(Math.sin(a * 4)) * .5 * Math.exp(-a * .7), HA); ball.visible = a > 0 && a < 4; child.position.set(-6.9 + Math.min(c * 2.5, 12.4), c > .5 && c < 4.7 ? .05 : .16, HA + .4); child.position.y += c > 0 && c < 4.9 ? Math.abs(Math.sin(c * 9)) * .1 : 0; child.rotation.y = -Math.PI / 2; child.rotation.z = 0; }
    if (clip === 1) { const a = clamp((t - 10) / 2.3, 0, 1), e = a * a * (3 - 2 * a), g = Math.max(0, t - 10); puller.position.set(lerp(-4.3, -1.75, e), .03, HB - g * g * 1.5); puller.rotation.y = -Math.sin(a * Math.PI) * .26; const on = t > 8.4 && (t * 2.7) % 1 < .55; blink.visible = blink2.visible = on; puller.brake.forEach(o => o.visible = t > 7.6 && t < 10); }
    if (clip === 2) { const a = smooth(6.4, 8, t); bike.position.set(lerp(-3.7, -1.9, a), .04, -45 - 5 * t); bike.rotation.z = -Math.sin(a * Math.PI) * .14; bike.rotation.y = -Math.sin(a * Math.PI) * .22; rider.rotation.y = t > 5.5 && t < 6.6 ? -.55 : 0; rim.rotation.x = rim2.rotation.x = -t * 14; }
    oncoming.position.set(1.8, .03, -150 + t * 10.5); oncoming.rotation.y = Math.PI; for (const s of strollers) { s.m.position.z = s.z - s.d * t * 1.2; s.m.position.y = .16 + (live ? Math.abs(Math.sin(t * 7 + s.z)) * .05 : 0); }
    cam.position.set(-1.45, 1.42 + (live ? Math.sin(t * 9) * .006 : 0), z + 1); cam.lookAt(-1.35, 1.12, z - 12); sun.position.set(18, 34, z + 6); sun.target.position.set(-2, 0, z - 16); gl.render(scene, cam);
  }
  reset(0); const st = stage(canvas, frame, (w, h) => { cam.aspect = w / h; cam.fov = w < h * 1.2 ? 66 : 56; cam.updateProjectionMatrix(); }); if (!st) return;
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 30, bottom: -30, near: 1, far: 90 }); sun.shadow.normalBias = .06;
  api.hazard = { play(i, end) { reset(i); live = true; done = end; }, time: () => t, seek(i, s) { reset(i); live = false; while (t < s) { t += .02; const k = CLIP[i].brake; if (t > k[0]) v = Math.max(k[1], v - k[2] * .02); z -= v * .02; } } }; return true;
}

if (journey()) document.documentElement.classList.add('has3d'); else return;
// The two smaller scenes are built only when the reader gets near them.
const near = (id, make, cls) => { const e = document.getElementById(id); if (!e) return; const o = new IntersectionObserver(x => { if (!x.some(i => i.isIntersecting)) return; o.disconnect(); if (make()) { document.documentElement.classList.add(cls); document.dispatchEvent(new Event('passuk3d')); } }, { rootMargin: '900px' }); o.observe(e); };
near('hazard', hazard, 'has3dh'); near('video', lesson, 'has3dl');
})();
