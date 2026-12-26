// เอฟเฟกต์ธาตุแบบภาพพิมพ์อุกิโยเอะ: แถบน้ำ ไฟ ลม หมอก วาดด้วยหมึก แล้วพันรอบตัวละคร
import { T, G, PI, sin, cos, lerp, clamp, ease, metal, tor, mesh, group, bake } from './toon.js';

const INK = '#14121d', W = 1024, H = 256, TAU = PI * 2;
const cv = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
const css = c => typeof c === 'string' ? c : '#' + (c >>> 0).toString(16).padStart(6, '0');
const mixc = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const P2 = d => new Path2D(d);
let seed = 1; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };

// ---------- แถบลาย (ต่อเนื่องแนวนอน) ----------
const STRIP = {
  water(x, [c, lt, dk]) {
    const top = X => 84 + 16 * sin(X / W * TAU * 2) + 8 * sin(X / W * TAU * 5), bot = X => 226 + 12 * sin(X / W * TAU * 3 + 1);
    const line = f => { x.beginPath(); for (let X = -10; X <= W + 10; X += 8) x.lineTo(X, f(X)); }, band = (a, b, col) => { x.beginPath(); for (let X = -10; X <= W + 10; X += 8) x.lineTo(X, a(X)); for (let X = W + 10; X >= -10; X -= 8) x.lineTo(X, b(X)); x.closePath(); x.fillStyle = col; x.fill(); };
    const at = f => X => lerp(top(X), bot(X), f) + 5 * sin(X / W * TAU * 4 + f * 7);
    band(top, bot, dk); [[.08, .26, c], [.32, .42, '#ffffff'], [.46, .62, lt], [.68, .74, '#ffffff'], [.78, .92, c]].forEach(([a, b, col]) => band(at(a), at(b), col));
    x.strokeStyle = INK; x.lineWidth = 3.4; [.28, .44, .64, .76].forEach(f => { line(at(f)); x.stroke(); }); x.lineWidth = 8; line(bot); x.stroke();
    // ฟองคลื่นหยักเป็นกรงเล็บ
    const B = []; for (let i = 0; i < 26; i++) { const X = i * W / 26, r = 17 + 9 * Math.abs(sin(i * 2.3)); B.push([X, top(X) - 4, r], [X + 12, top(X) - 20 - r * .5, r * .6]); if (i % 3 === 0) B.push([X - 6, top(X) - 44, 7 + i % 4]); }
    for (const o of [-W, 0, W]) B.forEach(([X, Y, r]) => { x.fillStyle = INK; x.beginPath(); x.arc(X + o, Y, r + 5, 0, 7); x.fill(); }); for (const o of [-W, 0, W]) B.forEach(([X, Y, r]) => { x.fillStyle = '#fff'; x.beginPath(); x.arc(X + o, Y, r, 0, 7); x.fill(); });
    x.lineWidth = 2.6; x.strokeStyle = c; for (const o of [-W, 0, W]) B.forEach(([X, Y, r], i) => { if (r > 16) { x.beginPath(); x.arc(X + o, Y + 2, r * .55, 2.6, 5.6); x.stroke(); } });
  },
  flame(x, [c, lt, dk]) {
    const L = (n, h0, w, col, out, ph) => { const D = []; for (let i = 0; i < n; i++) { const X = (i + ph) * W / n, h = h0 * (.62 + .38 * Math.abs(sin(i * 1.9 + ph * 5))), l = w * (.6 + .5 * Math.abs(cos(i * 2.7))); for (const o of [-W, 0, W]) D.push(`M${X + o - w} ${H - 26}C${X + o - w * 1.1} ${H - 26 - h * .5} ${X + o - w * .1} ${H - 26 - h * .5} ${X + o - l * .3} ${H - 26 - h}C${X + o + w * .9} ${H - 26 - h * .72} ${X + o + w * 1.3} ${H - 26 - h * .3} ${X + o + w} ${H - 26}z`); } D.push(`M-30 ${H - 44}H${W + 30}V${H + 40}H-30z`); const p = P2(D.join('')); if (out) { x.strokeStyle = INK; x.lineWidth = 13; x.lineJoin = 'round'; x.stroke(p); } x.fillStyle = col; x.fill(p); };
    L(11, 214, 52, dk, 1, 0); L(11, 176, 44, c, 0, .12); L(11, 122, 34, lt, 0, .2); L(11, 72, 24, '#fffbe6', 0, .25);
  },
  wind(x, [c, lt, dk]) {
    const s = (X, Y, l, w, col, cu) => { for (const o of [-W, 0, W]) { const p = P2(`M${X + o} ${Y}C${X + o + l * .3} ${Y - 26} ${X + o + l * .6} ${Y + 22} ${X + o + l} ${Y - 6}${cu ? `C${X + o + l + 46} ${Y - 26} ${X + o + l + 50} ${Y - 74} ${X + o + l + 6} ${Y - 72}C${X + o + l - 26} ${Y - 68} ${X + o + l - 16} ${Y - 34} ${X + o + l + 10} ${Y - 42}` : ''}`); x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = w + 7; x.stroke(p); x.strokeStyle = col; x.lineWidth = w; x.stroke(p); if (w > 11) { x.strokeStyle = '#fff'; x.lineWidth = w * .28; x.stroke(p); } } };
    s(20, 200, 420, 20, c, 0); s(520, 214, 380, 17, dk, 0); s(180, 160, 460, 16, lt, 1); s(720, 150, 330, 15, c, 1); s(60, 112, 250, 9, dk, 1); s(420, 96, 300, 10, lt, 0); s(860, 98, 180, 8, c, 0); s(560, 58, 190, 6, lt, 0);
  },
  mist(x, [c, lt, dk]) {
    const row = (Y, n, r, col, ph) => { const B = []; for (let i = 0; i < n; i++) { const X = (i + ph) * W / n, R = r * (.7 + .5 * Math.abs(sin(i * 2.1 + ph * 9))); B.push([X, Y - R * .35, R], [X + W / n / 2, Y, R * .7]); } for (const o of [-W, 0, W]) B.forEach(([X, y, R]) => { x.fillStyle = INK; x.beginPath(); x.arc(X + o, y, R + 5, 0, 7); x.fill(); }); for (const o of [-W, 0, W]) B.forEach(([X, y, R]) => { x.fillStyle = col; x.beginPath(); x.arc(X + o, y, R, 0, 7); x.fill(); }); x.strokeStyle = INK; x.lineWidth = 3; for (const o of [-W, 0, W]) B.forEach(([X, y, R], i) => { if (i % 2 === 0 && R > 24) { x.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * 8.4 + 2.4, q = R * .66 * (1 - k / 30); x.lineTo(X + o + cos(a) * q, y + sin(a) * q); } x.stroke(); } }); };
    row(112, 9, 46, dk, .3); row(156, 8, 50, c, 0); row(202, 10, 38, lt, .5);
  },
  light(x, [c, lt, dk]) {
    const b = (Y, a, w, col, f, ph) => { x.beginPath(); for (let X = -10; X <= W + 10; X += 8) x.lineTo(X, Y + a * sin(X / W * TAU * f + ph)); x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = w + 7; x.stroke(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); if (w > 16) { x.strokeStyle = '#fff'; x.lineWidth = w * .4; x.stroke(); } };
    b(150, 40, 40, c, 2, 0); b(130, 52, 22, lt, 2, 2.4); b(170, 46, 13, dk, 3, 1); b(120, 66, 7, c, 3, 4);
  },
  thorn(x, [c, lt, dk]) {
    const f = X => 140 + 44 * sin(X / W * TAU * 3), g = X => 140 - 44 * sin(X / W * TAU * 3 + .7);
    [[g, 13, dk], [f, 18, dk]].forEach(([q, w, col]) => { [[w + 8, INK], [w, col]].forEach(([l, k]) => { x.strokeStyle = k; x.lineWidth = l; x.beginPath(); for (let X = -10; X <= W + 10; X += 8) x.lineTo(X, q(X)); x.stroke(); }); for (let i = 0; i < 22; i++) { const X = i * W / 22, y = q(X), s = i % 2 ? 1 : -1; const p = P2(`M${X - 9} ${y + s * 5}L${X + 6} ${y + s * 40}L${X + 11} ${y + s * 4}z`); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(p); x.fillStyle = col; x.fill(p); } });
    for (let i = 0; i < 6; i++) { const X = (i + .5) * W / 6, y = f(X); [[40, INK], [35, c], [25, mixc(c, INK, .3)], [18, c], [9, lt]].forEach(([r, k], j) => { x.fillStyle = k; x.beginPath(); for (let a = 0; a < TAU; a += .1) x.lineTo(X + cos(a + j) * r * (1 + .09 * sin(a * 5 + j)), y + sin(a + j) * r * (1 + .09 * sin(a * 5 + j))); x.fill(); }); }
  },
};
function strip(type, cols, own) { const k = cv(W, H); STRIP[type](k.getContext('2d'), cols.map(css)); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; const m = new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .06, side: T.DoubleSide, depthWrite: false, fog: false }); own.push(t, m); return m; }

// แถบพันตามเส้นทาง at(u) → [จุดกลาง, ทิศกว้าง, ความกว้าง]
function band(at, n, rep) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const u = i / n, [c, d, w] = at(u), k = w * Math.min(1, sin(PI * clamp(u * 1.02)) ** .55 * 1.05); for (const s of [-.5, .5]) { pos.push(c[0] + d[0] * k * s, c[1] + d[1] * k * s, c[2] + d[2] * k * s); uv.push(u * rep, s + .5); } if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

// ---------- ชิ้นลอย ----------
const BIT = {
  sakura(x, c) { for (const [w, k] of [[9, INK], [0, c]]) { const p = P2('M64 116C22 92 18 44 46 16L64 34L82 16C110 44 106 92 64 116z'); if (w) { x.lineWidth = w; x.strokeStyle = k; x.lineJoin = 'round'; x.stroke(p); } else { x.fillStyle = k; x.fill(p); } } x.strokeStyle = '#fff9'; x.lineWidth = 5; x.stroke(P2('M64 102V56')); },
  leaf(x, c) { const p = P2('M64 118C26 92 24 44 64 10C104 44 102 92 64 118z'); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(p); x.fillStyle = c; x.fill(p); x.lineWidth = 4; x.stroke(P2('M64 118V34M64 88L44 70M64 88L84 70M64 64L48 50M64 64L80 50')); },
  star(x, c) { const p = P2('M64 6Q70 58 122 64Q70 70 64 122Q58 70 6 64Q58 58 64 6z'); x.lineWidth = 8; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(p); x.fillStyle = c; x.fill(p); x.fillStyle = '#fff'; x.fill(P2('M64 38Q67 61 90 64Q67 67 64 90Q61 67 38 64Q61 61 64 38z')); },
  spark(x, c) { const p = P2('M64 4L78 64L64 124L50 64z'); x.lineWidth = 8; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(p); x.fillStyle = c; x.fill(p); x.fillStyle = '#fff'; x.fill(P2('M64 30L70 64L64 98L58 64z')); },
  ember(x, c) { const p = P2('M64 118C26 108 26 66 48 48C44 30 58 18 70 8C68 34 100 48 100 80C100 104 86 116 64 118z'); x.lineWidth = 9; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(p); x.fillStyle = c; x.fill(p); x.fillStyle = '#fff3b0'; x.fill(P2('M64 108C46 100 48 78 60 68C62 56 68 50 72 46C74 62 86 72 84 88C82 102 76 108 64 108z')); },
  feather(x, c) { const p = P2('M66 122C30 96 28 40 70 6C100 42 98 92 66 122z'); x.lineWidth = 7; x.strokeStyle = '#6b5a8c'; x.stroke(p); x.fillStyle = c; x.fill(p); x.lineWidth = 4; x.stroke(P2('M62 126C66 90 68 50 70 20M66 84L46 68M67 84L88 70M68 60L50 44M68 60L86 48')); },
  butterfly(x, c) { const w = P2('M64 62C52 18 14 12 10 34C8 54 30 66 64 66C98 66 120 54 118 34C114 12 76 18 64 62zM64 66C42 66 24 82 30 102C38 118 60 104 64 72C68 104 90 118 98 102C104 82 86 66 64 66z'); x.lineWidth = 8; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(w); x.fillStyle = c; x.fill(w); x.fillStyle = '#fff8'; x.fill(P2('M44 42a9 9 0 1 0 -18 0a9 9 0 1 0 18 0zM102 42a9 9 0 1 0 -18 0a9 9 0 1 0 18 0z')); x.lineWidth = 7; x.stroke(P2('M64 44V96')); },
  talisman(x, c) { const p = P2('M38 6H90V122H38z'); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(p); x.fillStyle = '#fbf3d9'; x.fill(p); x.strokeStyle = c; x.lineWidth = 6; x.lineCap = 'round'; x.stroke(P2('M48 20H80M64 20V54M50 38H78M50 54L78 72M78 54L50 72M64 72V108M50 88Q64 100 78 88')); },
  drop(x, c) { const p = P2('M64 8C80 46 100 64 100 86C100 108 84 120 64 120C44 120 28 108 28 86C28 64 48 46 64 8z'); x.lineWidth = 9; x.strokeStyle = INK; x.stroke(p); x.fillStyle = c; x.fill(p); x.fillStyle = '#fff'; x.fill(P2('M48 74C40 92 50 106 60 108C52 98 50 88 48 74z')); },
  lotus(x, c) { [[-58, .8], [58, .8], [-30, 1], [30, 1], [0, 1.12]].forEach(([r, s]) => { x.save(); x.translate(64, 104); x.rotate(r * PI / 180); x.scale(s, s); const p = P2('M0 0C-22 -20 -20 -56 0 -80C20 -56 22 -20 0 0z'); x.lineWidth = 7; x.strokeStyle = INK; x.stroke(p); x.fillStyle = r ? c : '#fff'; x.fill(p); x.restore(); }); },
  rock(x, c) { const p = P2('M20 84L40 26L82 18L112 60L92 110L44 114z'); x.lineWidth = 9; x.strokeStyle = INK; x.lineJoin = 'round'; x.stroke(p); x.fillStyle = c; x.fill(p); x.fillStyle = '#0003'; x.fill(P2('M112 60L92 110L44 114L70 70z')); },
};
const MOVE = { sakura: 'fall', leaf: 'fall', feather: 'fall', talisman: 'orbit', butterfly: 'flit', star: 'twinkle', spark: 'rise', ember: 'rise', drop: 'rise', lotus: 'bob', rock: 'rise' };
function bits(type, col, n, own, sp = 1) {
  const k = cv(128, 128); BIT[type](k.getContext('2d'), css(col)); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, side: T.DoubleSide, fog: false }), g = new T.PlaneGeometry(1, 1), I = new T.InstancedMesh(g, m, n), o = new T.Object3D(); own.push(t, m, g); I.frustumCulled = false;
  const mv = MOVE[type], S0 = { talisman: .26, butterfly: .24, lotus: .34, feather: .24, sakura: .15, leaf: .17, star: .16, rock: .17, drop: .12, spark: .13, ember: .14 }[type];
  const P = Array.from({ length: n }, (_, i) => ({ a: i / n * TAU + rnd(0, .8), r: rnd(1.05, 1.95) * sp, y: rnd(.6, 4.1), v: rnd(.5, 1), s: S0 * rnd(.7, 1.25), w: rnd(0, 6.28), f: rnd() < .22 }));
  I.userData.tick = (t, w) => { P.forEach((p, i) => {
    let { a, r, y, s } = p, rx = 0, ry = 0, rz = p.w;
    if (mv === 'fall') { y = 4.3 - ((t * p.v * .55 + p.y) % 4); a += sin(t * .7 + p.w) * .35 + t * .08; rx = t * p.v * 1.4 + p.w; ry = t * p.v; rz = p.w + t * .6; }
    if (mv === 'rise') { const u = (t * p.v * .5 + p.y / 4) % 1; y = .5 + u * 3.8; a += sin(t + p.w) * .16; s *= sin(PI * u) ** .5; rz = sin(t * 2 + p.w) * .3; if (type === 'rock') rz = t * p.v + p.w; }
    if (mv === 'twinkle') { a += t * .14; y += sin(t * .8 + p.w) * .12; s *= .35 + Math.abs(sin(t * 1.7 * p.v + p.w)); rz = 0; }
    if (mv === 'orbit') { a += t * .35; y = 1.5 + (i % 3) * .75 + sin(t + p.w) * .1; r = 1.45 * sp; rz = sin(t + p.w) * .16; ry = sin(t * .7 + p.w) * .5; }
    if (mv === 'flit') { a += sin(t * .5 + p.w) * .5 + t * .1; y += sin(t * 1.3 * p.v + p.w) * .3; rz = sin(t + p.w) * .4; ry = Math.abs(sin(t * 7 + p.w)) * 1.15; }
    if (mv === 'bob') { y = 1 + (i % 4) * .7 + sin(t * .9 + p.w) * .08; a += sin(t * .3) * .15; rz = sin(t * .7 + p.w) * .1; }
    r *= 1 + w * .12; const z = p.f ? .9 : -1.1 - Math.abs(sin(a)) * .5, X = cos(a) * r; o.position.set(p.f ? (X < 0 ? Math.min(X, -.85) : Math.max(X, .95)) : X, p.f ? Math.min(y, 1.9) : y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); I.setMatrixAt(i, o.matrix);
  }); I.instanceMatrix.needsUpdate = true; };
  return I;
}

// ---------- ชิ้นใหญ่ด้านหลัง ----------
const plane = (k, own, w, h, o = {}) => { const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .04, depthWrite: false, side: T.DoubleSide, fog: false, ...o }), g = new T.PlaneGeometry(w, h); own.push(t, m, g); return new T.Mesh(g, m); };
const BACK = {
  bolt([c, lt], own) { // สายฟ้ากะพริบ
    const g = group(), L = [0, 1, 2, 3].map(j => { const k = cv(256, 640), x = k.getContext('2d'), pts = [[128, 8]]; for (let i = 1; i < 9; i++) pts.push([128 + rnd(-72, 72) * (i % 2 ? 1 : .7), 8 + i * 74]); const br = pts[3 + j % 3]; const d = 'M' + pts.map(p => p.join(' ')).join('L'), b = `M${br.join(' ')}L${br[0] + 60} ${br[1] + 54}L${br[0] + 44} ${br[1] + 88}L${br[0] + 96} ${br[1] + 150}`; x.lineJoin = 'miter'; x.lineCap = 'round'; [[26, INK], [17, css(c)], [6, '#fff']].forEach(([w, q]) => { x.strokeStyle = q; x.lineWidth = w; x.stroke(P2(d)); x.lineWidth = w * .6; x.stroke(P2(b)); }); const m = plane(k, own, 1.15, 2.9); m.position.set([-1.35, 1.4, -.75, .95][j], [2.7, 2.6, 3.1, 1.6][j], [-1.2, -1.3, -1.5, .75][j]); m.rotation.z = [.3, -.35, .1, -.6][j]; m.scale.setScalar([1, .95, .8, .5][j]); g.add(m); return m; });
    g.userData.tick = (t, w) => L.forEach((m, j) => { const q = (t * (1.1 + w) + j * .37) % 1.5; m.visible = q < .12 || q > .2 && q < .5 + w * .5; m.material.opacity = q > .3 ? 1 - (q - .3) * 1.6 : 1; }); return g;
  },
  circle([c, lt], own) { // วงเวท
    const k = cv(640, 640), x = k.getContext('2d'); x.translate(320, 320); x.strokeStyle = css(c); x.lineWidth = 7; [300, 262, 170].forEach(r => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }); x.lineWidth = 5; [0, 1].forEach(j => { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * TAU / 3 + j * PI / 3 - PI / 2; x.lineTo(cos(a) * 262, sin(a) * 262); } x.stroke(); }); for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * TAU / 24); x.translate(0, -281); x.lineWidth = 4.5; x.stroke(P2(['M-6 -10V10M-6 -2L6 -10M-6 4L6 -4', 'M0 -10V10M-7 -4L7 4', 'M-6 10L0 -10L6 10M-4 2H4', 'M-6 -10H6L-6 10H6', 'M0 -10V10M-6 -6L0 0L6 -6'][i % 5])); x.restore(); }
    const m = plane(k, own, 3.1, 3.1); m.position.set(0, 2.6, -1.7); m.userData.tick = (t, w) => { m.rotation.z = t * .16; m.material.opacity = .75 + sin(t * 2) * .15; m.scale.setScalar(ease((t - .4) / 1.4) * (1 + w * .1) + .001); }; return m;
  },
  sun([c, lt, dk], own) { // แฉกเปลวตะวัน
    const k = cv(768, 768), x = k.getContext('2d'); x.translate(384, 384); for (const [q, w] of [[INK, 1], ['', 0]]) for (let i = 0; i < 18; i++) { x.save(); x.rotate(i * TAU / 18); const l = i % 2 ? 372 : 316, p = P2(`M-26 -190C-46 -250 22 -280 ${-10} ${-l}C48 -300 50 -240 26 -190z`); if (w) { x.lineWidth = 12; x.strokeStyle = INK; x.stroke(p); } else { x.fillStyle = css(i % 2 ? c : lt); x.fill(p); } x.restore(); } [[204, INK], [196, dk], [176, c], [150, INK], [143, lt], [118, '#fdfaf3']].forEach(([r, q]) => { x.fillStyle = css(q); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); });
    const m = plane(k, own, 3.9, 3.9); m.position.set(.05, 2.65, -1.9); m.userData.tick = (t, w) => { m.rotation.z = t * .14; m.scale.setScalar(ease((t - .4) / 1.3) * (1 + sin(t * 2.4) * .02 + w * .14) + .001); }; return m;
  },
  beam([c, lt], own) { // ลำแสงทอง
    const k = cv(512, 512), x = k.getContext('2d'); x.translate(256, 512); for (let i = 0; i < 9; i++) { const a = (i - 4) * .27 - PI / 2, g = x.createLinearGradient(0, 0, cos(a) * 520, sin(a) * 520); g.addColorStop(0, css(i % 2 ? lt : c) + 'cc'); g.addColorStop(1, css(c) + '00'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(a - .06) * 560, sin(a - .06) * 560); x.lineTo(cos(a + .06) * 560, sin(a + .06) * 560); x.fill(); }
    const m = plane(k, own, 4.6, 4.4); m.position.set(0, 2.6, -2); m.userData.tick = t => { m.material.opacity = (.75 + sin(t * 1.4) * .2) * ease((t - .4) / 1.2); }; return m;
  },
  moon([c, lt], own) { const k = cv(512, 512), x = k.getContext('2d'); [[250, INK], [242, lt], [242, '']].forEach(([r, q]) => { if (q) { x.fillStyle = css(q); x.beginPath(); x.arc(256, 256, r, 0, 7); x.fill(); } }); x.fillStyle = css(c); x.globalAlpha = .4; [[180, 170, 44], [330, 210, 28], [250, 330, 60], [360, 350, 22], [140, 290, 20]].forEach(([X, Y, r]) => { x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }); const m = plane(k, own, 2.5, 2.5); m.position.set(.35, 2.85, -2.1); m.userData.tick = t => m.scale.setScalar(ease((t - .4) / 1.2) + .001); return m; },
  vortex([c, lt, dk], own) { const k = cv(768, 768), x = k.getContext('2d'); x.translate(384, 384); [[0, INK, 1.12], [0, css(dk), 1], [.35, css(c), .8], [.6, INK, .55]].forEach(([o, q, z]) => { x.fillStyle = q; for (let j = 0; j < 5; j++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = j * TAU / 5 + o + u * 3.4, r = 60 + u * 316; x.lineTo(cos(a) * r, sin(a) * r); } for (let i = 40; i >= 0; i--) { const u = i / 40, a = j * TAU / 5 + o + u * 3.4 + .62 * z * sin(PI * u) ** .7, r = 60 + u * 316; x.lineTo(cos(a) * r, sin(a) * r); } x.fill(); } }); x.fillStyle = INK; x.beginPath(); x.arc(0, 0, 84, 0, 7); x.fill(); const m = plane(k, own, 3.8, 3.8); m.position.set(0, 2.6, -2); m.userData.tick = (t, w) => { m.rotation.z = -t * (.5 + w * .3); m.scale.setScalar(ease((t - .4) / 1.4) * (1 + w * .1) + .001); }; return m; },
  slash([c, lt, dk], own, n = 3) { // รอยฟันพระจันทร์เสี้ยว
    const g = group(), L = Array.from({ length: n }, (_, j) => { const k = cv(512, 512), x = k.getContext('2d'), cr = (r, w, q) => { x.fillStyle = q; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = lerp(-2.7, .5, i / 40); x.lineTo(256 + cos(a) * r, 262 + sin(a) * r); } for (let i = 40; i >= 0; i--) { const a = lerp(-2.7, .5, i / 40), R = r - w * sin(PI * i / 40) ** 1.3; x.lineTo(256 + cos(a) * R, 262 + sin(a) * R); } x.fill(); }; cr(246, 98, INK); cr(239, 80, css(dk)); cr(236, 58, css(c)); cr(230, 34, css(lt)); cr(224, 13, '#fff'); const m = plane(k, own, 3, 3); m.position.set([-.1, .25, -.2][j], [2.5, 2.2, 2.7][j], [-1.4, 1.02, -1.6][j]); m.userData.r = [.3, -2.3, 1.9][j]; m.scale.setScalar([1.12, .72, 1.3][j]); m.userData.s = m.scale.x; g.add(m); return m; });
    g.userData.tick = (t, w) => L.forEach((m, j) => { if (j === 1) { m.visible = w > .15; m.material.opacity = clamp(w * 1.4); m.rotation.z = m.userData.r - w * 1.6; m.scale.setScalar(m.userData.s * (.8 + w * .5)); } else { m.rotation.z = m.userData.r + sin(t * .5 + j) * .16 - w * .5; m.scale.setScalar(m.userData.s * ease((t - .5 - j * .1) / 1.1) * (1 + w * .1) + .001); } }); return g;
  },
  shock([c, lt, dk], own) { const g = group(), k = cv(512, 512), x = k.getContext('2d'); [[250, INK], [242, c], [222, lt], [206, INK]].forEach(([r, q]) => { x.fillStyle = css(q); x.beginPath(); for (let a = 0; a < TAU; a += .05) { const R = r * (1 + .035 * sin(a * 12)); x.lineTo(256 + cos(a) * R, 256 + sin(a) * R); } x.fill(); }); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(256, 256, 196, 0, 7); x.fill(); const L = [0, 1, 2].map(i => { const m = plane(k, own, 1, 1); m.rotation.x = -1.18; m.position.set(0, .98, 0); g.add(m); return m; }); g.userData.tick = (t, w) => L.forEach((m, i) => { const u = (t * .35 + i / 3) % 1; m.scale.setScalar(1.6 + u * 3.4); m.material.opacity = clamp((1 - u) * 1.5) * (t > .9 ? 1 : 0); }); return g; },
  chain([c], own) { const g = group(), l = metal(0x3a3a44); [[1.5, 2.45, .5, 26], [1.42, 1.02, -.16, 24]].forEach(([R, y, tilt, n], j) => { const h = group(); for (let i = 0; i < n; i++) { const a = i / n * TAU; h.add(mesh(tor(.095, .027), l, [cos(a) * R, 0, sin(a) * R * .9], [i % 2 ? PI / 2 : 0, -a + PI / 2, 0], [1.5, 1, 1])); } bake(h); const o = group(h); o.position.set(0, y, j ? 0 : -1.15); o.rotation.set(j ? 0 : -1.25, 0, tilt); o.userData.h = h; o.userData.v = j ? -.35 : .3; g.add(o); }); g.userData.tick = (t, w) => g.children.forEach(o => { o.userData.h.rotation.y = t * o.userData.v; o.scale.setScalar(1 - w * .12); }); return g; },
};
// พันรอบตัว: ด้านหน้าต่ำกว่าหน้าอก ด้านหลังสูงเหนือไหล่
const swirlAt = (R, y0, dy, w, a0, len, lean = .35) => u => { const a = a0 + u * len, c = cos(a), s = sin(a), l = Math.hypot(lean, 1); return [[s * R, y0 - c * dy, c * R * .92], [s * lean / l, 1 / l, c * lean / l], w]; };
const ringAt = (R, cy, w, a0, len, z = -1.45) => u => { const a = a0 + u * len; return [[cos(a) * R, cy + sin(a) * R, z - u * .12], [cos(a), sin(a), 0], w]; };

// v = { ring, swirl, back:[...], bits:[[ชนิด, สี, จำนวน]], col:[หลัก, อ่อน, เข้ม] }
export function vfx(v, wide) {
  const g = group(), own = [], T0 = []; seed = 7 + (v.col[0] | 0) % 9973;
  const add = m => { m.traverse?.(o => { o.renderOrder ||= 0; }); g.add(m); if (m.userData.tick) T0.push(m.userData.tick); return m; };
  const col = k => v['c' + k] || v.col;
  (v.back || []).forEach(k => add(BACK[k](col(k), own)));
  const ribbon = (type, at, n, rep, sp, order) => { const geo = band(at, n, rep), mt = strip(type, col(type), own), m = new T.Mesh(geo, mt); own.push(geo); m.renderOrder = order; m.frustumCulled = false; const N = geo.index.count; g.add(m); T0.push((t, w) => { mt.map.offset.x = -t * sp * (1 + 0) - w * .25; geo.setDrawRange(0, Math.floor(N / 6 * ease((t - .7) / 1.3)) * 6); }); return m; };
  if (v.ring) { const m = ribbon(v.ring, ringAt(1.42, 0, v.rw || .8, v.ra ?? -2.2, v.rl ?? 5.1), 90, 2, .1, -2); m.position.y = 2.5; T0.push((t, w) => { m.rotation.z = sin(t * .4) * .12 - w * .3; m.scale.setScalar(1 + w * .1 + sin(t * 1.6) * .012); }); }
  if (v.swirl) { const m = ribbon(v.swirl, swirlAt(1.24, 1.62, .66, v.sw || .5, -2.5, 5.2), 90, 2, .16, 3); T0.push((t, w) => { m.rotation.y = sin(t * .45) * .22 + w * .5; m.position.y = sin(t * 1.1) * .03; m.scale.setScalar(1 + w * .08); }); }
  (v.bits || []).forEach(([k, c, n]) => add(bits(k, c, Math.round(n * (wide ? 1.5 : 1)), own, wide ? 1.7 : 1)));
  g.userData.tick = (t, w = 0) => T0.forEach(f => f(t, w));
  g.userData.free = () => own.forEach(o => o.dispose());
  return g;
}
