// ฉาก 3D: หุ่นมินิเจอร์ 25 ตัว และไดโอรามาภารกิจ 5 ฉาก ปั้นจากรูปทรงพื้นฐานทั้งหมด ไม่มีไฟล์โมเดลภายนอก
import * as T from './three/three.min.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => 1 - (1 - clamp(t)) ** 3, back = t => { t = clamp(t) - 1; return 1 + 2.2 * t ** 3 + 1.2 * t ** 2; };

// ---------- วัสดุและรูปทรง (ใช้ซ้ำ) ----------
const mats = new Map(), geos = new Map();
function mat(c, o = {}) {
  const k = c + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: 0.62, metalness: 0, ...o }));
  return mats.get(k);
}
const metal = c => mat(c, { roughness: 0.28, metalness: 0.75 });
const glow = (c, i = 1.4) => mat(c, { emissive: c, emissiveIntensity: i });
function geo(k, f) { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); }
const ball = (r, a = 24, t0 = 0, t1 = PI) => geo(`b${r},${a},${t0},${t1}`, () => new T.SphereGeometry(r, a, Math.ceil(a * .7), 0, PI * 2, t0, t1));
const box = (x, y, z) => geo(`x${x},${y},${z}`, () => new T.BoxGeometry(x, y, z));
const cyl = (a, b, h, s = 20, open = false) => geo(`c${a},${b},${h},${s},${open}`, () => new T.CylinderGeometry(a, b, h, s, 1, open));
const tor = (r, t, arc = PI * 2) => geo(`t${r},${t},${arc}`, () => new T.TorusGeometry(r, t, 10, 36, arc));
const cap = (r, l) => geo(`p${r},${l}`, () => new T.CapsuleGeometry(r, l, 6, 14));
const lathe = (k, pts, a0 = 0, a = PI * 2) => geo('l' + k, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 32, a0, a));
const tube = (k, pts, r) => geo('u' + k, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 20, r, 8));
function mesh(g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const x = new T.Mesh(g, typeof m === 'number' ? mat(m) : m);
  x.position.set(...p); x.rotation.set(...r); Array.isArray(s) ? x.scale.set(...s) : x.scale.setScalar(s);
  x.castShadow = x.receiveShadow = true;
  return x;
}
const group = (...c) => { const g = new T.Group(); c.flat().forEach(x => x && g.add(x)); return g; };
let softTex;
function soft(c, size, o = 1, add = true) {
  if (!softTex) {
    const k = document.createElement('canvas'); k.width = k.height = 64;
    const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff88'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    softTex = new T.CanvasTexture(k);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, fog: false }));
  s.scale.setScalar(size); s.userData.own = 1;
  return s;
}

// ---------- ชิ้นส่วนหัว ----------
const HAIR = {
  short: c => [mesh(ball(.5, 28, 0, PI * .55), c, [0, .03, -.03], [-.5, 0, 0]), mesh(ball(.2), c, [-.2, .36, .3], [0, 0, .5], [1.2, .6, .7]), mesh(ball(.2), c, [.16, .38, .3], [0, 0, -.4], [1.3, .6, .7])],
  long: c => [...HAIR.short(c), mesh(ball(.5), c, [0, -.34, -.2], [0, 0, 0], [1, 1.25, .62]), mesh(cap(.12, .55), c, [-.43, -.25, .06], [0, 0, -.08]), mesh(cap(.12, .55), c, [.43, -.25, .06], [0, 0, .08])],
  back: c => [mesh(ball(.49, 28, 0, PI * .55), c, [0, .02, -.04], [-.75, 0, 0])],
};
const BEARD = {
  long: c => [mesh(ball(.36), c, [0, -.24, .17], [0, 0, 0], [1.05, .8, .8]), mesh(cyl(.3, .02, .85, 18), c, [0, -.72, .24], [-.12, 0, 0], [1, 1, .6]), ...BEARD.stache(c)],
  full: c => [mesh(ball(.38), c, [0, -.23, .13], [0, 0, 0], [1.08, .82, .86]), mesh(cyl(.2, .04, .26, 16), c, [0, -.5, .24], [-.2, 0, 0], [1, 1, .7]), ...BEARD.stache(c)],
  goat: c => [mesh(cyl(.09, .01, .26, 12), c, [0, -.45, .34], [-.25, 0, 0])],
  stache: c => [mesh(cap(.05, .13), c, [-.1, -.13, .46], [0, 0, 1.2]), mesh(cap(.05, .13), c, [.1, -.13, .46], [0, 0, -1.2])],
};
const spikes = (n, r, h, w, m, y = 0, tilt = .12) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + PI / 2; return mesh(cyl(.005, w, h, 5), m, [cos(a) * r, y, sin(a) * r], [sin(a) * tilt, 0, -cos(a) * tilt]); });
const HAT = {
  wizard: c => [mesh(cyl(.78, .8, .06, 36), c, [0, .27, 0], [-.08, 0, 0]), mesh(cyl(.3, .5, .5, 28), c, [0, .52, -.02], [-.1, 0, 0]), mesh(cyl(.13, .3, .45, 24), c, [.03, .95, -.09], [-.22, 0, -.12]), mesh(cyl(.01, .13, .4, 20), c, [.15, 1.3, -.17], [-.2, 0, -.6]), mesh(tor(.46, .035), metal(0xffcf5c), [0, .34, -.01], [PI / 2 - .1, 0, 0]), mesh(geo('oct', () => new T.OctahedronGeometry(.1)), glow(0xffe3b8, .8), [0, .58, .42], [0, 0, 0], [1, 1.2, .4])],
  coif: c => [mesh(ball(.54, 32, 0, PI * .62), metal(c), [0, .02, -.08], [-.62, 0, 0]), mesh(tor(.43, .07), metal(c), [0, -.02, .17], [0, 0, 0], [1, 1.12, 1]), mesh(cyl(.36, .5, .3, 24), metal(c), [0, -.46, -.03])],
  helm: (c, p) => [mesh(cyl(.5, .5, .62, 32), metal(c), [0, -.05, 0]), mesh(ball(.5, 32, 0, PI / 2), metal(c), [0, .26, 0]), mesh(box(.74, .09, .1), 0x10181b, [0, .03, .46]), mesh(box(.07, .5, .1), 0x10181b, [0, -.14, .47]), ...[0, 1, 2, 3, 4].map(i => mesh(ball(.13), p, [0, .8 - i * i * .035, .08 - i * .17], [0, 0, 0], [.7, 1, 1])), mesh(ball(.035), glow(0xffffff, 1), [-.17, .03, .5]), mesh(ball(.035), glow(0xffffff, 1), [.17, .03, .5])],
  crown: (c, j) => [mesh(cyl(.44, .4, .17, 28, true), mat(c, { roughness: .28, metalness: .75, side: T.DoubleSide }), [0, .42, 0]), ...spikes(7, .43, .3, .09, metal(c), .6), ...spikes(7, .45, 0.001, .01, metal(c), .76), mesh(ball(.06), glow(j, .7), [0, .44, .43])],
  iron: (c, j) => [mesh(ball(.52, 28, 0, PI * .44), metal(c), [0, .05, -.03], [-.16, 0, 0]), ...spikes(7, .4, .62, .11, metal(c), .52, .3), mesh(box(.08, .3, .05), metal(c), [0, .14, .5]), mesh(ball(.06), glow(j, 1.3), [0, .3, .5])],
  broken: (c, j) => [mesh(cyl(.45, .41, .17, 28, true), mat(c, { roughness: .4, metalness: .7, side: T.DoubleSide }), [0, .42, 0], [.06, 0, -.1]), ...[.44, .2, .5, .12, .36, .48, .25].map((h, i) => { const a = i / 7 * PI * 2 + PI / 2; return mesh(cyl(.005, .1, h, 4), metal(c), [cos(a) * .43, .5 + h / 2 - cos(a) * .04, sin(a) * .43]); }), mesh(ball(.07), glow(j, 1.5), [0, .44, .43])],
  tiara: (c, j) => [mesh(tor(.46, .03), metal(c), [0, .24, -.02], [PI / 2 - .32, 0, 0]), mesh(geo('oct2', () => new T.OctahedronGeometry(.09)), glow(j, 1.2), [0, .37, .45], [0, 0, 0], [.8, 1.4, .5])],
  queen: (c, j) => [mesh(tor(.36, .04), metal(c), [0, .37, 0], [PI / 2, 0, 0]), ...spikes(9, .36, .26, .05, metal(c), .5, .05), mesh(ball(.05), glow(j, .8), [0, .4, .38])],
  halo: () => [mesh(tor(.42, .035), glow(0xffe08a, 1.6), [0, .78, 0], [PI / 2, 0, 0])],
  hood: c => [mesh(ball(.58, 32, 0, PI * .66), mat(c, { side: T.DoubleSide }), [0, .02, -.1], [-.7, 0, 0]), mesh(tor(.44, .085), c, [0, .02, .15], [0, 0, 0], [1, 1.15, 1]), mesh(cyl(.02, .26, .42, 16), c, [0, .5, -.36], [-1.15, 0, 0]), mesh(cyl(.4, .56, .32, 24), c, [0, -.5, -.05])],
  jester: (c, d) => [mesh(ball(.51, 24, 0, PI * .5), c, [0, .06, -.02], [-.2, 0, .1]), mesh(tube('j1', [[-.1, .4, 0], [-.5, .75, 0], [-.85, .45, .08]], .13), c), mesh(tube('j2', [[.1, .4, 0], [.5, .75, 0], [.85, .45, .08]], .13), d), mesh(tube('j3', [[0, .4, 0], [0, .85, -.2], [0, .6, -.65]], .13), 0xf7d774), mesh(ball(.09), metal(0xffcf5c), [-.86, .38, .1]), mesh(ball(.09), metal(0xffcf5c), [.86, .38, .1]), mesh(cyl(.52, .52, .1, 24, true), mat(0xffcf5c, { side: T.DoubleSide }), [0, .17, 0], [-.12, 0, 0])],
  antlers: c => [1, -1].flatMap(s => [mesh(tube('a' + s, [[s * .22, .4, 0], [s * .5, .7, -.02], [s * .5, 1.2, .02]], .05), c), mesh(tube('a2' + s, [[s * .45, .65, 0], [s * .8, .8, 0], [s * .88, 1.05, .04]], .04), c), mesh(tube('a3' + s, [[s * .52, .88, 0], [s * .34, 1.05, .04], [s * .3, 1.22, .06]], .035), c)]).concat(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * PI * 2; return mesh(ball(.13), i % 2 ? 0x5c8a35 : 0x7fae45, [cos(a) * .44, .28 + sin(a * 3) * .03, sin(a) * .44], [a, a, 0], [1, .45, .7]); })),
  kettle: c => [mesh(ball(.46, 28, 0, PI / 2), metal(c), [0, .16, 0]), mesh(cyl(.5, .76, .1, 32), metal(c), [0, .15, 0])],
  feather: (c, d) => [mesh(cyl(.8, .84, .05, 32), c, [0, .27, 0], [-.1, 0, .12]), mesh(ball(.46, 24, 0, PI / 2), c, [0, .28, -.02], [0, 0, .12], [1, .85, 1]), mesh(tube('f', [[.35, .4, .1], [.65, .85, 0], [.5, 1.2, -.35]], .07), d, [0, 0, 0], [0, 0, 0], [1, 1, 1])],
  thorns: c => [mesh(tor(.45, .045), c, [0, .3, 0], [PI / 2 - .1, 0, 0]), ...spikes(10, .46, .34, .035, mat(c), .45, .55)],
  band: c => [mesh(tor(.475, .04), metal(c), [0, .2, -.02], [PI / 2 - .2, 0, 0])],
  helmet: (c, j) => [mesh(ball(.52, 28, 0, PI * .44), metal(c), [0, .07, -.03], [-.14, 0, 0]), mesh(cyl(.5, .5, .1, 28, true), mat(j, { metalness: .7, roughness: .3, side: T.DoubleSide }), [0, .22, .02])],
};

// ---------- ของในมือ (จุดจับอยู่ที่ 0,0,0) ----------
const blade = (l, w, c, g) => [mesh(cyl(.012, w, l, 4), metal(c), [0, .14 + l / 2, 0], [0, PI / 4, 0], [1, 1, .35]), mesh(box(w * 5.200, .06, .09), metal(g), [0, .12, 0]), mesh(cyl(.035, .035, .26, 10), 0x4c2c1b, [0, -.02, 0]), mesh(ball(.06), metal(g), [0, -.17, 0])];
const flame = (c, d) => { const a = mesh(cyl(.005, .13, .42, 10), glow(c, 1.6), [0, .2, 0]), b = mesh(cyl(.005, .07, .24, 10), glow(d, 2), [0, .12, .03]); const g = group(a, b, soft(c, 1.1, .5)); g.userData.tick = t => { g.scale.set(1 + sin(t * 13) * .1, 1 + sin(t * 17 + 1) * .16, 1); g.rotation.z = sin(t * 9) * .1; }; return g; };
const PROP = {
  staff: () => { const o = soft(0x9be7f5, 1.4, .8); const g = group(mesh(cyl(.045, .06, 2.3, 10), 0x6b4527, [0, .2, 0]), mesh(ball(.17), glow(0x9be7f5, 1.6), [0, 1.42, 0]), ...[0, 1, 2].map(i => mesh(tube('st', [[.05, 1.2, 0], [.24, 1.35, 0], [.16, 1.62, 0]], .03), 0x6b4527, [0, 0, 0], [0, i * 2.1, 0])), o); o.position.y = 1.42; g.userData.tick = t => { o.scale.setScalar(1.3 + sin(t * 3) * .3); }; return g; },
  grail: () => { const s = soft(0xffd76a, 1.5, .7), g = group(mesh(lathe('gr', [[0, 0], [.17, 0], [.15, .04], [.04, .08], [.04, .24], [.14, .3], [.2, .42], [.21, .56], [.18, .55], [.1, .34], [0, .33]]), mat(0xf2b632, { metalness: .8, roughness: .22, side: T.DoubleSide })), s); s.position.y = .5; g.userData.tick = t => { s.scale.setScalar(1.4 + sin(t * 2.5) * .35); }; return g; },
  flag: () => { const p = new T.PlaneGeometry(.95, .6, 12, 4), f = mesh(p, mat(0xf2f5ec, { side: T.DoubleSide }), [.5, 1.35, 0]), b = p.attributes.position.array.slice(); const g = group(mesh(cyl(.035, .035, 2.4, 10), 0x6b4527, [0, .5, 0]), mesh(ball(.07), metal(0xffcf5c), [0, 1.74, 0]), f, mesh(box(.1, .42, .02), 0x3b7fc4, [.5, 1.35, .03])); f.userData.own = 1; const cross = g.children[3]; cross.castShadow = false; g.userData.tick = t => { const a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, sin(t * 5 - b[i * 3] * 6) * .06 * (b[i * 3] + .5)); a.needsUpdate = true; cross.position.z = .03 + sin(t * 5) * .03; }; return g; },
  sword: () => group(blade(1.25, .085, 0xeaf2f4, 0xffcf5c)), gold: () => group(blade(1.35, .095, 0xfff3cf, 0xffcf5c), soft(0xffe08a, .9, .35)),
  black: () => group(blade(1.55, .12, 0x59636c, 0xb5332a), soft(0xd8412f, 1.1, .4)), dagger: () => group(blade(.62, .075, 0xf2f8fa, 0xc79b45)),
  axe: () => group(mesh(cyl(.04, .045, 1.7, 10), 0x5a371f, [0, .3, 0]), ...[1, -1].map(s => mesh(cyl(.36, .36, .06, 24, false), metal(0xd8e3e6), [s * .2, .95, 0], [PI / 2, 0, 0], [.7, 1, 1])), mesh(ball(.09), metal(0xffcf5c), [0, 1.18, 0])),
  scales: () => { const beam = group(mesh(cyl(.025, .025, 1.1, 8), metal(0xe9b44c), [0, 0, 0], [0, 0, PI / 2])), pans = [-1, 1].map(s => { const p = group(mesh(cyl(.006, .006, .4, 4), 0x5a371f, [-.1, -.2, 0], [0, 0, -.25]), mesh(cyl(.006, .006, .4, 4), 0x5a371f, [.1, -.2, 0], [0, 0, .25]), mesh(ball(.2, 20, PI / 2, PI / 2), mat(0xe9b44c, { metalness: .7, roughness: .3, side: T.DoubleSide }), [0, -.38, 0], [0, 0, 0], [1, .5, 1])); p.position.x = s * .52; beam.add(p); return p; }); beam.position.y = .95; const g = group(mesh(cyl(.035, .05, 1.1, 10), metal(0xe9b44c), [0, .42, 0]), beam); g.userData.tick = t => { beam.rotation.z = sin(t * 1.4) * .22; pans.forEach(p => { p.rotation.z = -beam.rotation.z; }); }; return g; },
  keys: () => { const k = [-.35, 0, .35].map((r, i) => { const x = group(mesh(cyl(.03, .03, .5, 8), metal(0xffcf5c), [0, -.36, 0]), mesh(box(.14, .05, .03), metal(0xffcf5c), [.06, -.55, 0]), mesh(box(.1, .05, .03), metal(0xffcf5c), [.05, -.44, 0]), mesh(tor(.08, .025), metal(0xffcf5c), [0, -.08, 0])); x.rotation.z = r; x.position.z = i * .03; return x; }); const g = group(mesh(tor(.17, .03), metal(0xc79b45), [0, 0, 0]), k); g.userData.tick = t => k.forEach((x, i) => { x.rotation.z = (i - 1) * .35 + sin(t * 4 + i) * .1; }); return g; },
  shield: (c = 0x2458a0, d = 0xf2f5ec) => { const s = geo('shd', () => { const h = new T.Shape(); h.moveTo(-.42, .5); h.lineTo(.42, .5); h.lineTo(.42, .02); h.quadraticCurveTo(.38, -.42, 0, -.66); h.quadraticCurveTo(-.38, -.42, -.42, .02); return new T.ExtrudeGeometry(h, { depth: .07, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }); }); return group(mesh(s, metal(0xd5dfe2), [0, 0, 0], [0, 0, 0], [1.08, 1.08, .8]), mesh(s, c, [0, 0, .04], [0, 0, 0], [.95, .95, .9]), mesh(box(.13, .8, .04), d, [0, -.04, .16]), mesh(box(.6, .13, .04), d, [0, .12, .16])); },
  scroll: () => group(mesh(cyl(.07, .07, .62, 14), 0xe6d3a8, [0, .42, 0], [0, 0, PI / 2]), mesh(box(.54, .62, .015), 0xf6ead2, [0, .1, .04]), ...[.24, .12, 0, -.12].map((y, i) => mesh(box(i === 1 ? .3 : .4, .025, .01), i === 1 ? 0xd8412f : 0x7a5138, [0, y, .055])), mesh(tor(.13, .014), 0xd8412f, [.1, .12, .06]), mesh(cyl(.06, .06, .62, 14), 0xe6d3a8, [0, -.22, 0], [0, 0, PI / 2])),
  torch: () => { const f = flame(0xff9a3c, 0xffe08a); f.position.y = .72; f.scale.setScalar(1.2); const g = group(mesh(cyl(.07, .045, .95, 10), 0x5a371f, [0, .25, 0]), mesh(cyl(.1, .08, .16, 12), 0x33221a, [0, .7, 0]), f); g.userData.kids = [f]; return g; },
  curse: () => { const f = flame(0xa04be0, 0xe9c6ff); f.position.y = .15; f.scale.setScalar(1.5); const g = group(f); g.userData.kids = [f]; return g; },
  orb: (c = 0x9bf06a) => { const s = soft(c, 1.3, .8), g = group(mesh(ball(.2), glow(c, 1.1), [0, .28, 0]), s); s.position.y = .28; g.userData.tick = t => { g.children[0].position.y = s.position.y = .3 + sin(t * 2.2) * .06; s.scale.setScalar(1.2 + sin(t * 3.3) * .25); }; return g; },
  mask: () => group(mesh(cyl(.025, .025, .8, 8), 0xd9c9f0, [0, .2, 0]), mesh(ball(.26, 24, 0, PI / 2), mat(0xf8fbfb, { side: T.DoubleSide }), [0, .78, 0], [PI / 2, 0, 0], [.9, .6, 1.2]), mesh(ball(.05), 0x10181b, [-.09, .84, .14], [0, 0, 0], [1.2, .6, .5]), mesh(ball(.05), 0x10181b, [.09, .84, .14], [0, 0, 0], [1.2, .6, .5]), mesh(tor(.09, .018, PI), 0xb3203e, [0, .74, .14], [0, 0, PI])),
  mirror: () => group(mesh(cyl(.03, .04, .5, 10), metal(0xf0c25a), [0, .1, 0]), mesh(tor(.27, .045), metal(0xf0c25a), [0, .62, 0]), mesh(cyl(.26, .26, .03, 28), mat(0xd9f3ff, { metalness: .9, roughness: .08 }), [0, .62, 0], [PI / 2, 0, 0]), soft(0xe58fd8, .8, .3)),
  scepter: () => group(mesh(cyl(.035, .045, 1.5, 10), metal(0x8f979e), [0, .25, 0]), mesh(ball(.15), glow(0x9be04c, 1.1), [0, 1.1, 0]), ...[0, 1, 2, 3].map(i => mesh(tube('sc', [[.03, .95, 0], [.2, 1.08, 0], [.03, 1.32, 0]], .025), metal(0x8f979e), [0, 0, 0], [0, i * PI / 2, 0]))),
  crownp: () => { const g = group(HAT.crown(0xffcf5c, 0xd8412f)); g.children.forEach(c => { c.position.y -= .3; }); g.scale.setScalar(.6); const o = group(g); o.userData.tick = t => { g.rotation.y = t * 1.6; g.position.y = .12 + sin(t * 2) * .04; }; return o; },
  rose: () => group(mesh(cyl(.02, .02, .7, 6), 0x3f7a3a, [0, .15, 0], [0, 0, .08]), mesh(ball(.13), 0xd8415f, [-.03, .56, 0], [0, 0, 0], [1, .9, 1]), ...[0, 1, 2, 3, 4].map(i => mesh(ball(.1), 0xe85f7c, [-.03 + cos(i * 1.257) * .1, .53, sin(i * 1.257) * .1], [0, 0, 0], [1, .8, 1])), mesh(ball(.08), 0x4f9a48, [.07, .25, 0], [0, 0, .6], [1.6, .4, .8])),
};

// ---------- ตัวละคร ----------
// s ผิว, r ชุด, t แถบ, h ผม [แบบ, สี], b เครา [แบบ, สี], hat [แบบ, สี...], cloak สีผ้าคลุม, p ของ, l ของมือซ้าย, e ตา, m อารมณ์ (1 ใจดี, -1 ร้าย), g ท่า, fx เอฟเฟกต์, bg พื้นหลัง
const C = {
  merlin: { s: 0xf0cfa8, r: 0x2d4f9e, t: 0xffcf5c, h: ['long', 0xf4f6f2], b: ['long', 0xf4f6f2], hat: ['wizard', 0x23407f], cloak: 0x1d3470, p: 'staff', m: 1, g: 'raise', fx: ['orbit', 0xffe3b8], bg: ['#16305f', '#7fb0d8'] },
  percival: { s: 0xeec39a, r: 0xf2f5ec, t: 0x2c7f86, h: ['short', 0xd9a441], hat: ['coif', 0xa9bcc4], cloak: 0x2c7f86, p: 'grail', m: 1, g: 'raise', fx: ['rays', 0xffe7ae], bg: ['#1f6269', '#f4dba4'] },
  knight: { s: 0xe0b48c, r: 0x2458a0, t: 0xf2f5ec, hat: ['helm', 0xb9c9cf, 0xff9d5c], cloak: 0xff9d5c, p: 'flag', l: 'shield', em: 0xf2f5ec, m: 1, g: 'cheer', fx: ['petals', 0xffffff], bg: ['#2b67a8', '#cfe5dc'] },
  guinevere: { s: 0xf6dcc6, r: 0xf2f5ec, t: 0xffcf5c, h: ['long', 0xc9843c], hat: ['queen', 0xffcf5c, 0xe58fa8], cloak: 0x7a5aa0, p: 'rose', m: 1, lip: 0xb3506a, g: 'bow', fx: ['petals', 0xf3a7bd], bg: ['#5f4488', '#f3cdb8'] },
  gawain: { s: 0xe9b88c, r: 0x1f6a4f, t: 0xffcf5c, h: ['short', 0xb5502a], b: ['full', 0xb5502a], hat: ['band', 0xffcf5c], cloak: 0xe9a43c, p: 'axe', em: 0xffcf5c, m: 1, g: 'raise', fx: ['rays', 0xfff0b8], bg: ['#c96f28', '#ffe7ae'] },
  galahad: { s: 0xf0d0b0, r: 0xf8fbfb, t: 0xd8412f, h: ['short', 0xf3e2a8], hat: ['halo'], wings: 1, p: 'sword', l: 'shieldw', em: 0xd8412f, m: 1, g: 'cheer', fx: ['petals', 0xffffff], bg: ['#4a93a4', '#eef7f7'] },
  lancelot: { s: 0xe8bf98, r: 0xc3d0d6, rm: 1, t: 0x2458a0, h: ['short', 0x2c2220], cloak: 0x2458a0, p: 'sword', m: .3, g: 'slash', fx: ['embers', 0xcfe4ff], bg: ['#24396e', '#a9c8e8'] },
  nimue: { s: 0xcfe9e2, r: 0xd9f5f2, t: 0x2aa39a, h: ['long', 0x2aa39a], hat: ['tiara', 0xf8fbfb, 0x9be7f5], p: 'orbw', m: 1, lip: 0x2c6f78, g: 'twirl', fx: ['bubbles', 0xe6fbfa], bg: ['#0a4c58', '#a8e4df'] },
  bedivere: { s: 0xd9a57c, r: 0x6d5a3c, t: 0xc3a24a, h: ['short', 0x8b8f8a], b: ['full', 0xa9ada6], cloak: 0x5a6b3a, p: 'scales', onearm: 1, m: .4, g: 'bow', fx: ['petals', 0xc9d08a], bg: ['#47552d', '#e4e0b4'] },
  arthur: { s: 0xeabf95, r: 0xa3182c, t: 0xffcf5c, h: ['short', 0x8a5a2c], b: ['full', 0x8a5a2c], hat: ['crown', 0xffcf5c, 0xd8412f], cloak: 0x7c1022, fur: 1, p: 'gold', m: .6, g: 'raise', fx: ['embers', 0xffe08a], bg: ['#6d1524', '#f0b85a'] },
  dagonet: { s: 0xf2cfae, r: 0xd8412f, r2: 0xf7d774, t: 0xf8fbfb, hat: ['jester', 0x7a4ea0, 0xd8412f], p: 'none', m: 1, cheek: 1, g: 'juggle', fx: ['confetti', 0xffffff], bg: ['#2c7462', '#f7d774'] },
  ector: { s: 0xdca983, r: 0x5d6d72, t: 0xe8e4d8, h: ['back', 0xe8e4d8], b: ['full', 0xe8e4d8], cloak: 0x6a4a34, p: 'shield', m: .8, g: 'guard', fx: ['embers', 0xf6dcb2], bg: ['#533726', '#dcc7a0'] },
  kay: { s: 0xedc49c, r: 0x3a3f47, t: 0xf3e6c8, h: ['short', 0x5a3a22], b: ['stache', 0x5a3a22], cloak: 0x7c2f4a, p: 'keys', m: -.3, g: 'point', fx: ['petals', 0xf3b9a0], bg: ['#5f2137', '#f3b9a0'] },
  assassin: { s: 0xd9a982, r: 0x33202e, t: 0x7c2130, hat: ['hood', 0x33202e], mask: 0x7c2130, cloak: 0x24141f, p: 'dagger', l: 'dagger', e: 0xffffff, eg: 1, m: -1, g: 'stab', fx: ['mist', 0x5a2a34], bg: ['#1a0c14', '#a03a34'] },
  morgana: { s: 0xf3dccb, r: 0x6a1f5c, t: 0xf0c25a, h: ['long', 0x1c1022], hat: ['tiara', 0xf0c25a, 0xe8415a], cloak: 0x2a1030, p: 'mirror', m: -.5, lip: 0xb3203e, g: 'twirl', fx: ['petals', 0x1c1022], bg: ['#35123a', '#d98a9c'] },
  mordred: { s: 0xe3c2ab, r: 0x23282f, t: 0x8f979e, hat: ['iron', 0x3b444d, 0xff4a33], cloak: 0x7d1b1b, p: 'black', e: 0xff5a3c, eg: 1, m: -1, g: 'slash', fx: ['storm', 0xffd9c2], bg: ['#0e1115', '#b5332a'] },
  oberon: { s: 0xb7cfc6, r: 0x2c5a45, t: 0x7fae45, h: ['back', 0x3d5c2c], hat: ['antlers', 0xa07b4f], cloak: 0x1d3d30, p: 'staffw', e: 0xf6f3a0, eg: 1, m: -.4, g: 'twirl', fx: ['flies', 0xf6f3a0], bg: ['#0c272b', '#6d9a6c'] },
  minion: { s: 0xe0ad84, r: 0x7b2d26, t: 0x59666c, hat: ['kettle', 0x8b979c], b: ['stache', 0x4c2c1b], p: 'torch', m: -.5, g: 'laugh', fx: ['embers', 0xffb347], bg: ['#36130f', '#e08a55'] },
  agravain: { s: 0xdcb79a, r: 0x4b3f72, t: 0xb9a6dc, h: ['short', 0x1c1a22], b: ['goat', 0x1c1a22], cloak: 0x1d1f33, p: 'mask', m: -.7, g: 'point', fx: ['petals', 0x8f7fae], bg: ['#1d2036', '#8f7fae'] },
  vortigern: { s: 0xd3b392, r: 0x2d3a1c, t: 0x8f979e, h: ['back', 0x4a4a46], b: ['long', 0x4a4a46], hat: ['broken', 0x8f979e, 0x9be04c], cloak: 0x1a2411, p: 'scepter', e: 0x9be04c, eg: 1, m: -1, g: 'raise', fx: ['embers', 0x9be04c], bg: ['#0d130d', '#6f8f3a'] },
  morgause: { s: 0xe9d2cc, r: 0x4a2a6a, t: 0xc9c2e4, h: ['long', 0x7a2f3a], hat: ['tiara', 0xc9c2e4, 0xb06ae0], cloak: 0x2b1740, p: 'curse', m: -.6, lip: 0x6a1f5c, g: 'raise', fx: ['orbit', 0xc79bf0], bg: ['#14173a', '#7b4a8c'] },
  accolon: { s: 0xcf9f78, r: 0x3b3a2a, t: 0xa8853c, h: ['back', 0x3a2a1c], b: ['stache', 0x3a2a1c], hat: ['feather', 0x23281f, 0xd8412f], monocle: 1, cloak: 0x1b2a2a, p: 'scroll', m: -.4, g: 'point', fx: ['petals', 0xf3e6c8], bg: ['#101c1c', '#a8853c'] },
  meleagant: { s: 0xe2b48c, r: 0x5c1a16, t: 0xffcf5c, h: ['short', 0xe0c070], hat: ['band', 0xffcf5c], cloak: 0x2b1210, p: 'crownp', m: -.8, g: 'laugh', fx: ['embers', 0xff7a3c], bg: ['#260c0a', '#d99a4a'] },
  claudas: { s: 0xc9b8a6, r: 0x54646a, t: 0x38464b, hat: ['helmet', 0x6f7a7c, 0xa8843c], mask: 0x38464b, cloak: 0x2a3338, p: 'orbm', e: 0xe8f3f0, eg: 1, m: -.6, g: 'raise', fx: ['mist', 0xdfe8e4], bg: ['#1d2529', '#a7b4b0'] },
  annowre: { s: 0xd8d3b8, r: 0x3c5a3e, t: 0xb9f08a, h: ['long', 0xe8e4d8], hat: ['thorns', 0x4c2c1b], cloak: 0x1c3324, p: 'orb', e: 0x8fe05a, eg: 1, m: -.4, lip: 0x5a3a3a, g: 'twirl', fx: ['flies', 0xd8ff9a], bg: ['#142419', '#b7d3a0'] },
};
const prop = (k, side) => {
  if (!k || k === 'none') return null;
  if (k === 'shieldw') return PROP.shield(0xf8fbfb, 0xd8412f);
  if (k === 'orbw') return PROP.orb(0x7fe3f0);
  if (k === 'orbm') return PROP.orb(0xc9d6d3);
  if (k === 'staffw') { const g = group(mesh(cyl(.05, .07, 2.3, 8), 0x5a3d22, [0, .2, 0]), ...[0, 1, 2, 3, 4, 5].map(i => mesh(ball(.13), i % 2 ? 0x5c8a35 : 0x7fae45, [cos(i) * .12, 1.3 + sin(i * 2) * .12, sin(i) * .12], [i, i, 0], [1, .5, .8])), soft(0xf6f3a0, .8, .4)); g.children.at(-1).position.y = 1.35; return g; }
  return PROP[k]();
};

function figure(id) {
  const c = C[id], head = group(), body = group(), fig = group(body), ticks = [];
  const robe = c.rm ? metal(c.r) : mat(c.r);
  // ลำตัว
  body.add(mesh(lathe('body', [[0, 0], [.6, 0], [.62, .05], [.55, .4], [.44, .85], [.4, 1.06], [.3, 1.2], [.15, 1.27], [0, 1.28]]), robe));
  if (c.r2) body.add(mesh(lathe('half', [[0, 0], [.605, 0], [.626, .05], [.556, .4], [.446, .85], [.406, 1.06], [.306, 1.2], [.15, 1.275]], 0, PI), c.r2));
  body.add(mesh(tor(.61, .035), c.t, [0, .06, 0], [PI / 2, 0, 0]), mesh(tor(.455, .035), c.t, [0, .8, 0], [PI / 2, 0, 0]), mesh(tor(.2, .05), c.t, [0, 1.24, 0], [PI / 2, 0, 0]));
  if (c.em) body.add(mesh(box(.1, .42, .05), c.em, [0, .5, .545], [-.2, 0, 0]), mesh(box(.3, .1, .05), c.em, [0, .58, .53], [-.2, 0, 0]));
  if (c.cloak) body.add(mesh(lathe('cloak', [[.78, .02], [.66, .5], [.52, .95], [.4, 1.18], [.24, 1.3]], PI * .3, PI * 1.4), mat(c.cloak, { side: T.DoubleSide }), [0, 0, -.03]));
  if (c.fur) body.add(mesh(tor(.36, .11), 0xf8fbfb, [0, 1.14, 0], [PI / 2, 0, 0]), ...[0, 1, 2, 3, 4, 5].map(i => mesh(ball(.03), 0x1d1a1a, [cos(i - 1) * .44, 1.18, sin(i + .4) * .44])));
  if (c.wings) [1, -1].forEach(s => { const w = group([0, 1, 2, 3].map(i => mesh(cap(.09, .5 - i * .07), 0xffffff, [s * (.3 + i * .13), .22 - i * .13, 0], [0, 0, -s * (1.05 + i * .22)], [1, 1, .4]))); w.position.set(s * .1, 1.02, -.42); body.add(w); ticks.push(t => { w.rotation.y = s * (.25 + sin(t * 3) * .25); }); });
  // หัว
  head.position.y = 1.66; body.add(head);
  const skin = mat(c.s, { roughness: .55 });
  if (id !== 'knight') {
    head.add(mesh(ball(.46, 32), skin, [0, 0, 0], [0, 0, 0], [1, 1.04, .96]), mesh(ball(.06), skin, [0, -.05, .46]));
    [1, -1].forEach(s => head.add(mesh(ball(.09), skin, [s * .45, -.02, 0], [0, 0, 0], [.5, 1, .8])));
    const eyes = [1, -1].map(s => { const e = group(mesh(ball(.068), c.eg ? glow(c.e, .55) : 0x1d1a1a, [0, 0, 0], [0, 0, 0], c.eg ? [1, .72, .45] : [.8, 1.15, .45]), c.eg ? mesh(ball(.024), 0x140d10, [0, 0, .025]) : mesh(ball(.02), glow(0xffffff, .8), [.02, .03, .03])); e.position.set(s * .165, .04, .425); head.add(e); return e; });
    ticks.push(t => { const k = (t + 1) % 4.2; const y = k < .16 ? Math.abs(k - .08) / .08 : 1; eyes.forEach(e => { e.scale.y = Math.max(.08, y); }); });
    const bc = c.b ? c.b[1] : c.h ? c.h[1] : 0x24141f;
    [1, -1].forEach(s => head.add(mesh(cap(.024, .13), bc, [s * .17, .17 + (c.m < 0 ? .01 : .03), .435], [0, 0, PI / 2 + s * (c.m < 0 ? .42 * -c.m : -.18 * c.m)])));
    if (!c.mask) {
      const beard = c.b && c.b[0] !== 'goat' && c.b[0] !== 'stache';
      if (c.lip) head.add(mesh(ball(.07), c.lip, [0, -.2, .425], [0, 0, c.m < 0 ? .15 : 0], [1.1, .5, .4]));
      else head.add(mesh(tor(.085, .017, PI), beard ? 0x5a2f18 : 0x7a3a28, [0, -.17, beard ? .5 : .43], [0, 0, PI + (c.m < 0 ? .3 : 0)]));
    } else head.add(mesh(ball(.475, 28, PI * .53, PI * .42), c.mask, [0, .03, .015]));
    if (c.cheek) [1, -1].forEach(s => head.add(mesh(ball(.07), 0xf08a8a, [s * .27, -.12, .36], [0, 0, 0], [1, 1, .4])));
    if (c.monocle) head.add(mesh(tor(.1, .016), metal(0xffcf5c), [.17, .04, .46]));
    if (c.h) head.add(...HAIR[c.h[0]](mat(c.h[1])));
    if (c.b) head.add(...BEARD[c.b[0]](mat(c.b[1])));
  }
  if (c.hat) head.add(...HAT[c.hat[0]](c.hat[1], c.hat[2]));
  // แขน
  const arm = (s, k) => {
    const a = group(), hand = group();
    if (!(c.onearm && s < 0)) { a.add(mesh(cyl(.1, .17, .5, 16), robe, [0, -.25, 0]), mesh(tor(.155, .03), c.t, [0, -.5, 0], [PI / 2, 0, 0]), mesh(ball(.105), skin, [0, -.58, 0])); } else a.add(mesh(cyl(.1, .13, .26, 14), robe, [0, -.13, 0]));
    a.add(mesh(ball(.13), robe));
    const p = prop(k, s); if (p) { hand.add(p); if (p.userData.tick) ticks.push(p.userData.tick); (p.userData.kids || []).forEach(x => ticks.push(x.userData.tick)); }
    hand.position.y = -.58; a.add(hand); a.position.set(s * .37, 1.1, 0); a.userData.hand = hand; body.add(a);
    return a;
  };
  const R = arm(1, c.p), L = arm(-1, c.l), two = c.p === 'shield';
  let balls;
  if (c.g === 'juggle') { balls = [0xd8412f, 0xf8fbfb, 0x7a4ea0].map(x => mesh(ball(.13), x)); balls.forEach(b => body.add(b)); }

  fig.userData.tick = (t, light) => {
    ticks.forEach(f => f(t));
    const k = t % 5.2, a = clamp((k - 2.4) / 1.7), w = k > 2.4 && a < 1 ? sin(a * PI) : 0, q = k > 2.4 && a < 1 ? a : 0; // w = จังหวะท่าประจำตัว
    const br = sin(t * 2.1);
    body.scale.set(1 - br * .008, 1 + br * .014, 1 - br * .008); body.position.set(0, 0, 0); body.rotation.set(0, 0, sin(t * 1.05) * .018);
    head.rotation.set(sin(t * .8) * .04, sin(t * .6) * .16, sin(t * .9) * .04);
    let rx = two ? -1.25 : -.95, rz = two ? -.35 : .32, lx = c.l ? -.85 : -.15, lz = c.l ? -.38 : -.34, tilt = 0;
    switch (c.g) {
      case 'raise': rx = lerp(rx, -2.5, w); head.rotation.x -= w * .16; break;
      case 'cheer': rx = lerp(rx, -2.4, w); lx = lerp(lx, -1.6, w); body.position.y = Math.abs(sin(q * PI * 2)) * .22; break;
      case 'bow': body.rotation.x = w * .4; head.rotation.x += w * .2; lx = lerp(lx, -1, w); break;
      case 'twirl': body.rotation.y = ease(q) * PI * 2 * (q > 0 ? 1 : 0); lz = lerp(lz, -1.3, w); rz = lerp(rz, 1, w); body.position.y = w * .12; break;
      case 'slash': rx = lerp(rx, q < .45 ? -2.7 : -.4, w); tilt = q > .45 ? w * 1.1 : -w * .4; body.rotation.y = (q < .45 ? .5 : -.5) * w; body.position.z = w * .12; break;
      case 'stab': body.rotation.x = w * .28; body.position.z = w * .3; rx = lerp(rx, -1.5, w); lx = lerp(lx, -1.3, w); tilt = w * 1.35; body.position.y = -w * .06; break;
      case 'guard': body.position.z = w * .2; rx = lerp(rx, -1.5, w); body.position.y = -w * .08; lx = lerp(lx, -1.1, w); lz = lerp(lz, .25, w); break;
      case 'point': lx = lerp(lx, -1.55, w); lz = lerp(lz, -.1, w); head.rotation.z += w * .12; break;
      case 'laugh': body.position.y = Math.abs(sin(q * PI * 5)) * w * .1; head.rotation.x -= w * .32; rx = lerp(rx, -1.5, w); break;
      case 'juggle': rx = -1.15 + sin(t * 7) * .25; lx = -1.15 - sin(t * 7) * .25; rz = .25; lz = -.25; balls.forEach((b, i) => { const u = (t * .9 + i / 3) % 1, s = Math.floor(t * .9 + i / 3) % 2 ? 1 : -1; b.position.set(lerp(-.5, .5, u) * s, 1.05 + sin(u * PI) * 1.35, .62); b.rotation.x = t * 5; }); break;
    }
    R.rotation.set(rx, 0, rz); L.rotation.set(lx, 0, lz);
    R.userData.hand.rotation.set(-rx + tilt, 0, -rz * .6); L.userData.hand.rotation.set(-lx + (c.g === 'stab' ? tilt : 0), 0, -lz * .6);
    if (light) light.intensity = 5 + w * 16 + sin(t * 3) * .8;
  };
  return fig;
}

function pedestal() {
  return group(mesh(cyl(.95, 1.02, .16, 48), 0x8a5a2c, [0, -.08, 0]), mesh(tor(.97, .035), metal(0xffcf5c), [0, 0, 0], [PI / 2, 0, 0]), mesh(cyl(.86, .86, .02, 48), 0xdcaa6c, [0, .005, 0]), mesh(cyl(1.2, 1.3, .14, 48), 0x5a371f, [0, -.23, 0]));
}

// ---------- เอฟเฟกต์รอบตัว ----------
function effects([kind, color], spread = 1) {
  const g = group(), rnd = (a, b) => a + Math.random() * (b - a);
  if (kind === 'rays') {
    const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), w = group();
    for (let i = 0; i < 12; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(-.5, 7); s.lineTo(.5, 7); const x = new T.Mesh(new T.ShapeGeometry(s), m); x.rotation.z = i * PI / 6; x.userData.own = 1; w.add(x); }
    w.position.set(0, 1.5, -2); g.add(w); g.userData.tick = t => { w.rotation.z = t * .12; m.opacity = .17 + sin(t * 1.5) * .05; };
    return g;
  }
  if (kind === 'mist') {
    const l = Array.from({ length: 12 }, () => { const s = soft(color, rnd(1.8, 3.4), rnd(.25, .5), false); s.userData.p = [rnd(-2.4, 2.4), rnd(-.1, .7), rnd(-1.4, 1.5), rnd(.1, .35), rnd(0, 6)]; g.add(s); return s; });
    g.userData.tick = t => l.forEach(s => { const [x, y, z, v, o] = s.userData.p; s.position.set(x + sin(t * v + o) * .8, y + sin(t * v * 2 + o) * .1, z); });
    return g;
  }
  const n = kind === 'storm' ? 20 : 34;
  const G1 = { orbit: () => new T.OctahedronGeometry(.07), petals: () => new T.CircleGeometry(.09, 5), confetti: () => new T.PlaneGeometry(.11, .07), embers: () => new T.TetrahedronGeometry(.045), storm: () => new T.TetrahedronGeometry(.04), bubbles: () => new T.SphereGeometry(.08, 14, 10), flies: () => new T.SphereGeometry(.035, 8, 6) }[kind]();
  const m = kind === 'bubbles' ? new T.MeshStandardMaterial({ color, transparent: true, opacity: .45, roughness: .05 }) : kind === 'petals' ? new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .8 }) : new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const I = new T.InstancedMesh(G1, m, n), o = new T.Object3D(); I.userData.own = 1; I.frustumCulled = false;
  const P = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), r: rnd(.95, 2.3) * spread, y: rnd(0, 3.4), v: rnd(.25, .8), s: rnd(.6, 1.5), w: rnd(0, 6.28) }));
  if (kind === 'confetti') { const col = [0xd8412f, 0xf7d774, 0x7a4ea0, 0xffffff, 0x2aa39a]; P.forEach((_, i) => I.setColorAt(i, new T.Color(col[i % 5]))); }
  g.add(I);
  let flash;
  if (kind === 'storm') { flash = new T.PointLight(0xffc9b0, 0, 14); flash.position.set(-1.6, 3.4, -1.2); g.add(flash); const pts = [[0, 3.8], [.25, 3], [-.1, 2.8], [.3, 1.8], [0, 1.7], [.2, .5]]; [[-1.6, -1.6], [1.7, -1.9]].forEach(([x, z], j) => { const b = mesh(tube('bolt', pts.map(p => [p[0], p[1], 0]), .035), new T.MeshBasicMaterial({ color: 0xffe9dc }), [x, 0, z], [0, 0, j * .15]); b.castShadow = false; g.add(b); flash['b' + j] = b; }); }
  g.userData.tick = t => {
    P.forEach((p, i) => {
      let a = p.a + t * p.v * .35, y = p.y, s = p.s, r = p.r;
      if (kind === 'orbit') { a = p.a + t * p.v * .7; y = p.y + sin(t + p.w) * .15; s *= .5 + Math.abs(sin(t * 2 + p.w)) * .7; }
      if (kind === 'petals' || kind === 'confetti') { y = 3.6 - ((t * p.v * .9 + p.y) % 3.7); a = p.a + sin(t * .8 + p.w) * .3; }
      if (['embers', 'bubbles', 'storm'].includes(kind)) { y = (t * p.v * (kind === 'bubbles' ? .6 : 1) + p.y) % 3.6; a = p.a + sin(t + p.w) * .2; if (kind !== 'bubbles') s *= 1 - y / 3.8; }
      if (kind === 'flies') { y = p.y * .8 + sin(t * p.v + p.w) * .4; a = p.a + sin(t * .4 + p.w) * .7; s *= .3 + Math.abs(sin(t * 1.7 + p.w)); }
      o.position.set(cos(a) * r, y, sin(a) * r * .8 - .2); o.rotation.set(t * p.v * 2 + p.w, t * p.v * 1.5, p.w); o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); I.setMatrixAt(i, o.matrix);
    });
    I.instanceMatrix.needsUpdate = true;
    if (flash) { const k = t % 3.1, on = k < .09 || k > .17 && k < .3; flash.intensity = on ? 60 : 0; flash.b0.visible = on; flash.b1.visible = k > .17 && k < .3; }
  };
  return g;
}

// ---------- ไดโอรามาภารกิจ ----------
const mini = c => group(mesh(cyl(.05, .14, .32, 12), c, [0, .16, 0]), mesh(ball(.1), 0xeabf95, [0, .4, 0]));
const rock = (c, s, p, r = 1) => mesh(geo('dod', () => new T.DodecahedronGeometry(1, 0)), mat(c, { flatShading: true, roughness: .95 }), p, [r, r * 2, 0], s);
const tree = (x, y, z, s = 1) => { const g = group(mesh(cyl(.04, .05, .25, 6), 0x5a371f, [0, .1, 0]), mesh(cyl(.01, .24, .4, 7), mat(0x2f6b4a, { flatShading: true }), [0, .38, 0]), mesh(cyl(.01, .18, .34, 7), mat(0x3a7d57, { flatShading: true }), [0, .6, 0])); g.position.set(x, y, z); g.scale.setScalar(s); return g; };
function water(c) {
  const p = new T.PlaneGeometry(26, 26, 40, 40), b = p.attributes.position.array.slice(), w = mesh(p, new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: .3, metalness: .1 }), [0, 0, 0], [-PI / 2, 0, 0]);
  w.castShadow = false; w.userData.own = 1;
  w.userData.tick = t => { const a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; a.setZ(i, sin(x * 1.3 + t * 1.2) * .05 + cos(y * 1.7 + t) * .05 + sin((x + y) * 2.3 + t * 1.7) * .02); } a.needsUpdate = true; };
  return w;
}
const QUEST = [
  () => {
    const w = water(0x1d6a74), beam = group(), boat = group(mesh(ball(.62, 24, PI / 2, PI / 2), mat(0x7a4a28, { side: T.DoubleSide }), [0, .16, 0], [0, 0, 0], [1.25, .55, .55]), mesh(tor(.62, .04), 0xc98f4f, [0, .16, 0], [PI / 2, 0, 0], [1.25, .55, 1]));
    [0x2458a0, 0xd8412f, 0xe9b44c].forEach((c, i) => { const m = mini(c); m.position.set(-.38 + i * .36, .05, 0); boat.add(m); });
    const oar = mesh(cyl(.02, .02, 1, 6), 0xdcaa6c, [.1, .25, .3], [1.1, 0, 0]); boat.add(oar);
    const cone = new T.Mesh(new T.ConeGeometry(1.15, 7, 28, 1, true), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .26, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    cone.rotation.z = PI / 2; cone.position.x = 3.5; cone.userData.own = 1; beam.add(cone); beam.position.set(1.5, 2.72, -1.2);
    const lamp = soft(0xffe08a, 1.8, .9); lamp.position.copy(beam.position);
    const g = group(w, rock(0x4b5b52, [1.5, .5, 1.2], [1.5, 0, -1.2]), rock(0x5f8a55, [1.05, .3, .85], [1.45, .38, -1.2], .6), mesh(cyl(.3, .42, 2, 24), 0xf2f5ec, [1.5, 1.5, -1.2]), mesh(cyl(.345, .375, .4, 24), 0xd8412f, [1.5, 1.3, -1.2]), mesh(cyl(.31, .335, .35, 24), 0xd8412f, [1.5, 2.1, -1.2]), mesh(cyl(.4, .4, .07, 24), 0x24505e, [1.5, 2.52, -1.2]), mesh(cyl(.22, .22, .34, 16), glow(0xffe9b0, 1.2), [1.5, 2.72, -1.2]), mesh(cyl(.02, .38, .36, 24), 0x24505e, [1.5, 3.06, -1.2]), tree(.75, .45, -1, .8), tree(2.2, .4, -.9, .7), tree(2, .42, -1.8, .9), beam, lamp, boat);
    g.userData.tick = (t, k) => { w.userData.tick(t); beam.rotation.y = PI + sin(t * .7) * .8; cone.material.opacity = k < 0 ? .26 * (1 + k) : .26 + k * .14; lamp.material.opacity = k < 0 ? .9 * (1 + k) : .9; lamp.scale.setScalar(1.8 + Math.max(0, k) * 2.5); boat.position.set(-2 + ease(t / 9) * 1.7, k < 0 ? k * .5 : sin(t * 1.6) * .05, .7); boat.rotation.set(sin(t * 1.3) * .06, -.15, sin(t * 1.7) * .05 - (k < 0 ? k * .7 : 0)); oar.rotation.y = sin(t * 2.4) * .5; };
    return { g, sky: ['#0d3a44', '#86b9ac'], fog: 0x6da398, cam: [0, 2, 7.2], look: [0, 1.15, 0] };
  },
  () => {
    const X = i => -1.75 + i * .25, Y = x => .55 + x * x * .13, planks = Array.from({ length: 15 }, (_, i) => mesh(box(.21, .06, .95), i % 3 ? 0x9a6a3e : 0xb07c4a, [X(i), Y(X(i)), 0], [0, 0, X(i) * .22]));
    const wheel = (x, z) => { const h = group(mesh(cyl(.2, .2, .06, 18), 0x4c2c1b, [0, 0, 0], [PI / 2, 0, 0]), mesh(box(.34, .04, .08), 0xdcaa6c), mesh(box(.04, .34, .08), 0xdcaa6c)); h.position.set(x, .2, z); return h; };
    const wh = [wheel(-.3, .32), wheel(.3, .32), wheel(-.3, -.32), wheel(.3, -.32)], cover = mesh(cyl(.34, .34, .9, 20, false), 0xf6ead2, [0, .52, 0], [0, 0, PI / 2], [1, 1, .95]);
    const puller = mini(0x2458a0), guard = mini(0xd8412f), cart = group(mesh(box(.95, .24, .56), 0x7a4a28, [0, .36, 0]), cover, wh, puller, guard); puller.position.set(.85, 0, .05); guard.position.set(-.8, 0, 0);
    const birds = [0, 1, 2].map(i => { const b = group(mesh(box(.3, .02, .1), 0x3d1f14, [-.14, 0, 0]), mesh(box(.3, .02, .1), 0x3d1f14, [.14, 0, 0])); b.userData.i = i; return b; });
    const g = group(rock(0x7a4a3a, [1.6, 2.6, 1.6], [-3.1, -1.75, -.1], .3), rock(0x7a4a3a, [1.6, 2.6, 1.6], [3.1, -1.75, -.1], .5), rock(0x8f9e4a, [1.5, .3, 1.5], [-3.05, .75, -.1], .2), rock(0x8f9e4a, [1.5, .3, 1.5], [3.05, .75, -.1], .4), rock(0x9a5f45, [2.2, 1.6, 1], [-1.5, -1.8, -5], .8), rock(0xa66a4c, [2.6, 2.2, 1], [2.6, -1.4, -6], .2), tree(-3.1, .9, -.6), tree(-3.6, .9, .1, 1.2), tree(3.2, .9, -.5, 1.1), tree(2.9, .9, .6, .8), planks, [.44, -.44].flatMap(z => [mesh(tube('rp' + z, Array.from({ length: 9 }, (_, i) => { const x = -1.9 + i * .475; return [x, Y(x) + .5, z]; }), .022), 0x5a371f), mesh(cyl(.05, .05, .8, 8), 0x5a371f, [-1.92, 1.3, z]), mesh(cyl(.05, .05, .8, 8), 0x5a371f, [1.92, 1.3, z])]), cart, birds);
    g.userData.tick = (t, k) => {
      const x = lerp(-2.5, .9, ease(t / 8)) + Math.max(0, k) * 1.4; cart.position.set(x, Y(clamp(x, -1.9, 1.9)) + .03 + (k < 0 ? -5 * k * k : 0), 0); cart.rotation.z = k < 0 ? k * 1.4 : clamp(x, -1.9, 1.9) * .24;
      wh.forEach(w => { w.rotation.z = -x * 5; }); puller.position.y = Math.abs(sin(t * 5)) * .05; guard.position.y = Math.abs(sin(t * 5 + 1)) * .05;
      planks.forEach((p, i) => { const f = k < 0 ? clamp(-k * 2.2 - Math.abs(i - 8) * .12) : 0; p.position.y = Y(X(i)) - f * f * 5 + sin(t * 2.4 + i * .5) * .015; p.rotation.x = f * 3; });
      birds.forEach((b, i) => { b.position.set(((t * .5 + i * 1.7) % 9) - 4.5, 3 + i * .3 + sin(t + i) * .15, -2 - i); b.children[0].rotation.z = sin(t * 9 + i) * .5; b.children[1].rotation.z = -sin(t * 9 + i) * .5; });
    };
    return { g, sky: ['#d9835a', '#f8dfb4'], fog: 0xefc79c, cam: [0, 2.3, 7.4], look: [0, .85, 0] };
  },
  () => {
    const env = group(mesh(box(1.9, 1.25, .1), 0xf6ead2), mesh(geo('flap', () => { const s = new T.Shape(); s.moveTo(-.95, .62); s.lineTo(.95, .62); s.lineTo(0, -.18); return new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }); }), 0xe6d3a8, [0, 0, .055]), mesh(cyl(.23, .25, .09, 24), 0xb3203e, [0, -.1, .12], [PI / 2, 0, 0]), mesh(tor(.15, .025), 0xe06a80, [0, -.1, .17]));
    const wings = [1, -1].map(s => { const w = group([0, 1, 2, 3, 4].map(i => mesh(cap(.085, .75 - i * .1), 0xffffff, [s * (.42 + i * .04), .12 - i * .15, 0], [0, 0, -s * (1.2 + i * .13)], [1, 1, .35]))); w.position.set(s * .88, .1, -.02); env.add(w); return w; });
    const hills = Array.from({ length: 14 }, (_, i) => { const h = group(rock(i % 2 ? 0x2b5a52 : 0x346a5e, [1.6, .9 + (i % 3) * .3, 1.4], [0, -.4, 0], i), tree(.3, .45 + (i % 3) * .2, .4, .7)); h.position.set(0, -.3, -2.5 + (i % 4) * 1.1); return h; });
    const fire = soft(0xff7a3c, 3, 0), moon = mesh(ball(.8), glow(0xf6f1dc, .8), [2.7, 3.5, -6]), hz = soft(0xf6f1dc, 4.5, .35), g = group(env, hills, fire, moon, hz);
    hz.position.copy(moon.position);
    g.userData.tick = (t, k) => { env.position.set(0, 1.55 + sin(t * 1.8) * .16 + Math.min(0, k) * 1.3, .4); env.rotation.set(sin(t * .9) * .08, sin(t * .7) * .3, sin(t * 1.1) * .06 - Math.min(0, k) * .6); wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (sin(t * 7) * .6) * (k < 0 ? 1 + k : 1); }); hills.forEach((h, i) => { h.position.x = 9 - ((t * 1.1 + i * 1.3) % 18); }); fire.material.opacity = Math.max(0, -k) * .9; fire.position.copy(env.position); env.scale.setScalar(1 + Math.max(0, k) * .15); };
    return { g, sky: ['#0f2038', '#3f7288'], fog: 0x2f5d70, cam: [0, 1.9, 7], look: [0, 1.4, 0] };
  },
  () => {
    const st = 0x7b878c, dk = 0x656f75, port = group([-.6, -.3, 0, .3, .6].map(x => mesh(cyl(.045, .045, 1.9, 8), metal(0x6b5a45), [x, .95, 0])), [.4, .9, 1.4].map(y => mesh(box(1.5, .08, .08), metal(0x6b5a45), [0, y, 0])));
    const tower = x => group(mesh(cyl(.62, .68, 2.9, 20), st, [x, 1.45, 0]), mesh(cyl(.74, .66, .3, 20), dk, [x, 2.95, 0]), Array.from({ length: 8 }, (_, i) => mesh(box(.2, .24, .16), st, [x + cos(i * PI / 4) * .64, 3.2, sin(i * PI / 4) * .64], [0, -i * PI / 4, 0])), mesh(box(.14, .4, .1), 0x1c1420, [x, 1.9, .62]));
    const fl = [-1.02, 1.02].map(x => { const f = flame(0xff9a3c, 0xffe08a); f.position.set(x, 1.5, .85); return f; });
    const foes = Array.from({ length: 7 }, (_, i) => { const m = group(mini(i % 2 ? 0x2b1520 : 0x4a1f24), mesh(cyl(.012, .012, .9, 5), 0x3d2a1c, [.16, .4, 0]), mesh(cyl(.001, .04, .14, 5), metal(0xdfe8ea), [.16, .9, 0])); m.position.set(-1.8 + i * .6, 0, 2.3 + (i % 2) * .5); m.scale.setScalar(1.25); return m; });
    const g = group(mesh(box(16, .1, 14), mat(0x4a3a34, { roughness: 1 }), [0, -.05, 0]), tower(-1.45), tower(1.45), mesh(box(1.8, .75, .8), st, [0, 2.25, 0]), [-.6, 0, .6].map(x => mesh(box(.32, .28, .8), st, [x, 2.76, 0])), mesh(box(1.6, 2, .1), 0x120b10, [0, 1, -.3]), [-1, 1].flatMap(s => [mesh(box(4, 1.9, .6), dk, [s * 4, .95, 0]), ...[0, 1, 2, 3, 4].map(i => mesh(box(.42, .3, .6), st, [s * (2.35 + i * .8), 2.05, 0]))]), port, fl, foes, mesh(box(.6, .9, .02), 0xd8412f, [-1.45, 2.3, .66]), mesh(box(.6, .9, .02), 0xd8412f, [1.45, 2.3, .66]));
    g.userData.tick = (t, k) => { fl.forEach((f, i) => f.userData.tick(t + i)); port.position.y = k < 0 ? -k * 1.7 : k > 0 ? .5 * (1 - ease(k * 3)) : .5 + Math.max(0, sin(t * 2.2)) * .12; foes.forEach((m, i) => { m.position.y = Math.abs(sin(t * 3 + i)) * .06; m.position.z = 2.3 + (i % 2) * .5 + (k > 0 ? k * 3 : k * 1.6); m.rotation.y = k > 0 ? 0 : PI; }); };
    return { g, sky: ['#2a1320', '#c4604a'], fog: 0x7d3d36, cam: [0, 2.6, 8], look: [0, 1.35, 0] };
  },
  () => {
    const w = water(0x1f6b75), sword = group(blade(2, .13, 0xf4fafb, 0xffcf5c)), arm = group(mesh(cyl(.13, .2, .9, 16), 0xf2f5ec, [0, -.55, 0]), mesh(ball(.13), 0xeec39a, [0, -.02, 0], [0, 0, 0], [1, 1.1, 1]), ...[0, 1, 2, 3].map(i => mesh(cap(.035, .14), 0xeec39a, [0, .07 - i * .065, .1], [0, 0, PI / 2])));
    const rise = group(sword, arm), sun = mesh(ball(1.5), new T.MeshBasicMaterial({ color: 0xffe3b8, fog: false }), [0, .9, -9]), halo = soft(0xffd9ab, 8, .6); halo.position.set(0, 1, -8.8); sun.castShadow = false;
    const rings = [0, 1, 2].map(() => { const r = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); r.rotation.x = -PI / 2; r.position.y = .12; r.userData.own = 1; return r; });
    const lt = soft(0xffe9b0, 2.5, .3), minis = [0x2458a0, 0xe9b44c, 0x1f6a4f].map((c, i) => { const m = mini(c); m.position.set(-2.3 + i * .4, .42, .9 + (i % 2) * .3); m.scale.setScalar(1.2); return m; });
    const g = group(w, sun, halo, rise, rings, lt, rock(0x4b5b52, [1.2, .45, .9], [-2.1, 0, 1], .4), minis, rock(0x3f5a55, [1.6, 1.2, .8], [4.4, 0, -5], .4), rock(0x3f5a55, [2, 1.6, .8], [-4.8, 0, -6], .9));
    g.userData.tick = (t, k) => { w.userData.tick(t); rise.position.y = lerp(-2.3, .72, ease((t - .3) / 2.4)) + sin(t * 1.5) * .05 + Math.min(0, k) * 2.8; rise.rotation.y = t * .5; lt.position.set(0, rise.position.y + 1.3, 0); lt.scale.setScalar(2.5 + Math.max(0, k) * 5); lt.material.opacity = .3 + Math.max(0, k) * .6; rings.forEach((r, i) => { const u = (t * .35 + i / 3) % 1; r.scale.setScalar(.4 + u * 2.6); r.material.opacity = (1 - u) * .6; }); minis.forEach((m, i) => { m.position.y = .42 + (k > 0 ? Math.abs(sin(t * 5 + i)) * .3 : 0); }); };
    return { g, sky: ['#0f4a52', '#f3b78c'], fog: 0xb59a80, cam: [0, 1.7, 7], look: [0, 1.25, 0] };
  },
];

// ---------- ตัวเรนเดอร์ (ใช้ร่วมกันทุกฉาก) ----------
let R, cv, env, live = null;
export let ok = true;
function renderer() {
  if (R) return R;
  try {
    cv = document.createElement('canvas');
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'default' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; stop(); });
    // แสงสะท้อนรอบตัวให้โลหะดูเป็นโลหะ
    const k = document.createElement('canvas'); k.width = 128; k.height = 64;
    const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.42, '#b9cdd2'); g.addColorStop(.52, '#8a7a68'); g.addColorStop(1, '#2d2622');
    x.fillStyle = g; x.fillRect(0, 0, 128, 64); x.fillStyle = '#fff'; x.fillRect(18, 8, 22, 16); x.fillRect(80, 6, 14, 20);
    const eq = new T.CanvasTexture(k); eq.mapping = T.EquirectangularReflectionMapping; eq.colorSpace = T.SRGBColorSpace;
    const pm = new T.PMREMGenerator(R); env = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
  } catch { ok = false; R = null; }
  return R;
}
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

function build(spec) {
  const [kind, a, state, at] = spec.split(':'), S = new T.Scene(), tick = [];
  S.environment = env; S.environmentIntensity = .55;
  const hemi = new T.HemisphereLight(0xffffff, 0x4a4a4c, .8), key = new T.DirectionalLight(0xfff1dc, 2.6), fill = new T.DirectionalLight(0xffffff, .9);
  key.position.set(3, 5, 6.5); fill.position.set(-2.5, 1.5, 6); S.add(fill); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 5, bottom: -3, near: 1, far: 18 });
  S.add(hemi, key);
  let bg, cam, look, w, h, spin = group();
  S.add(spin);
  if (kind === 'q') {
    const d = QUEST[+a](); spin.add(d.g); bg = d.sky; cam = d.cam; look = d.look; w = 5.2; h = 4;
    S.fog = new T.Fog(d.fog, 7, 17);
    const T0 = at ? +at : 1e9, sign = state === 'ok' ? 1 : -1, party = state ? effects(state === 'ok' ? ['confetti', 0xffffff] : ['embers', 0xff5a3c], 1.5) : null;
    if (party) { party.visible = false; spin.add(party); }
    const c0 = new T.Color(0xfff1dc), c1 = new T.Color(state === 'ok' ? 0xffd98a : 0xff4a33);
    tick.push(t => { const k = clamp((t - T0) / 1.3) * sign; d.g.userData.tick(t, k); key.color.lerpColors(c0, c1, Math.abs(k)); key.intensity = 2.6 + (k > 0 ? k * 1.4 : k * 1.7); hemi.intensity = .8 + (k > 0 ? k * .4 : k * .6); fill.intensity = .9 + Math.min(0, k) * .7; S.environmentIntensity = .55 + Math.min(0, k) * .35; if (party) { party.visible = t > T0; if (party.visible) party.userData.tick(t - T0); } });
  } else {
    const ids = a.split(','), n = ids.length, main = C[ids[0]];
    bg = main.bg; cam = [0, 1.75, 7]; look = [0, 1.22, 0]; w = 2.7 + (n - 1) * 1.8; h = 3.7;
    const rim = new T.PointLight(new T.Color(main.bg[1]), 5, 9); rim.position.set(-1.6, 2.6, -1.8); S.add(rim);
    const rim2 = new T.DirectionalLight(new T.Color(main.bg[1]), 1.6); rim2.position.set(-4, 3, -4); S.add(rim2);
    ids.forEach((id, i) => {
      const f = figure(id), s = group(f, pedestal()), x = n === 3 ? [0, -1.95, 1.95][i] : (i - (n - 1) / 2) * 1.95; s.position.set(x, 0, n === 3 && !i ? .6 : 0); spin.add(s);
      tick.push(t => { const u = clamp((t - .1 - i * .25) / 1.1), e = back(u); s.position.y = lerp(-3.2, 0, ease(u)); f.scale.setScalar(Math.max(.01, e)); f.rotation.y = (1 - ease(u)) * PI * 3; f.userData.tick(t + i * 1.7, i ? null : rim); });
    });
    const fx = effects(main.fx, n > 1 ? 1.5 : 1); S.add(fx); tick.push(fx.userData.tick);
    const halo = soft(new T.Color(main.bg[1]).getHex(), 7, .5); halo.position.set(0, 1.5, -2.4); S.add(halo);
  }
  return { S, spin, tick, bg, cam, look, w, h, kind };
}

function free(S) { S.traverse(o => { if (o.userData.own) { o.geometry?.dispose?.(); o.material?.dispose?.(); } o.shadow?.map?.dispose?.(); }); }
export function stop() { if (!live) return; cancelAnimationFrame(live.raf); live.ro?.disconnect(); free(live.S); live = null; }

// still = เวลาที่ต้องการให้หยุดภาพ (ใช้ตอนทดสอบและเมื่อผู้ใช้ปิดภาพเคลื่อนไหว)
export function mount(el, spec, still) {
  if (!renderer()) return false;
  stop();
  const b = build(spec), camera = new T.PerspectiveCamera(30, 1, .1, 60), me = live = { ...b, raf: 0 };
  el.style.background = `linear-gradient(${b.bg[0]},${b.bg[1]})`;
  el.replaceChildren(cv);
  let yaw = 0, vel = 0, down = null, t0 = performance.now();
  const size = () => {
    const w = el.clientWidth || 300, h = el.clientHeight || 300;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false);
    camera.aspect = w / h;
    const f = Math.tan(camera.fov * PI / 360), d = Math.max(b.h / 2 / f, b.w / 2 / f / camera.aspect);
    camera.userData.d = d; camera.updateProjectionMatrix();
    if (still !== undefined || calm()) draw(performance.now());
  };
  const draw = now => {
    const t = still ?? (calm() ? 3.6 : (now - t0) / 1000);
    b.tick.forEach(f => f(t));
    const sway = b.kind === 'q' ? sin(t * .25) * .16 : sin(t * .5) * .28;
    b.spin.rotation.y = yaw + sway;
    const d = camera.userData.d * (1 + .35 * (1 - ease(t / 1.6)));
    camera.position.set(0, b.look[1] + (b.cam[1] - b.look[1]) * d / 7, d); camera.lookAt(...b.look);
    R.render(b.S, camera);
  };
  const loop = now => {
    if (live !== me) return;
    if (!el.isConnected) return stop();
    if (!down) { yaw += vel; vel *= .94; }
    if (!document.hidden) draw(now);
    me.raf = requestAnimationFrame(loop);
  };
  el.style.touchAction = 'pan-y';
  el.onpointerdown = e => { down = e.clientX; vel = 0; };
  el.onpointermove = e => { if (down !== null) { vel = (e.clientX - down) * .01; yaw += vel; down = e.clientX; if (still !== undefined || calm()) draw(performance.now()); } };
  el.onpointerup = el.onpointerleave = el.onpointercancel = () => { down = null; };
  me.ro = new ResizeObserver(size); me.ro.observe(el); size();
  if (still === undefined && !calm()) me.raf = requestAnimationFrame(loop);
  return true;
}
// เตรียม shader ล่วงหน้า ให้การ์ดบทบาทเปิดได้ลื่น
export function warm() {
  if (!renderer() || live) return;
  const b = build('c:merlin'), c = new T.PerspectiveCamera(30, 1, .1, 60); c.position.set(0, 1.6, 8);
  R.setSize(32, 32, false); b.tick.forEach(f => f(2)); R.render(b.S, c); free(b.S);
}
export const roles = Object.keys(C);
