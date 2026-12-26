// ฉาก 3D: ตัวละครและไดโอรามาภารกิจ 5 ฉาก ลายเส้นแบบเว็บตูน ไม่มีไฟล์โมเดลภายนอก
import { T, G, PI, sin, cos, lerp, clamp, ease, back, mat, metal, glow, geo, ball, box, cyl, tor, cap, tube, mesh, group, soft, outline, tune } from './toon.js';
import { C, figure, flame, roles } from './cast3d.js';
export { roles };

// ใบมีดในฉากทะเลสาบ
const blade = (l, w, c, g) => [mesh(cyl(.012, w, l, 4), metal(c), [0, .14 + l / 2, 0], [0, PI / 4, 0], [1, 1, .35]), mesh(box(w * 5.2, .06, .09), metal(g), [0, .12, 0]), mesh(cyl(.035, .035, .26, 10), 0x4c2c1b, [0, -.02, 0]), mesh(ball(.06), metal(g), [0, -.17, 0])];

// ---------- เอฟเฟกต์รอบตัว ----------
function effects([kind, color], spread = 1) {
  const g = group(), rnd = (a, b) => a + Math.random() * (b - a);
  if (kind === 'rays') {
    const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }), w = group();
    for (let i = 0; i < 12; i++) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(-.5, 7); s.lineTo(.5, 7); const x = new T.Mesh(new T.ShapeGeometry(s), m); x.rotation.z = i * PI / 6; x.userData.own = 1; w.add(x); }
    w.position.set(0, 1.5, -2); g.add(w); g.userData.tick = t => { w.rotation.z = t * .12; m.opacity = .3 + sin(t * 1.5) * .06; };
    return g;
  }
  if (kind === 'mist') {
    const l = Array.from({ length: 12 }, () => { const s = soft(color, rnd(1.8, 3.4), rnd(.25, .5), false); s.userData.p = [rnd(-2.4, 2.4), rnd(-.1, .7), rnd(-2.4, -.8), rnd(.1, .35), rnd(0, 6)]; g.add(s); return s; });
    g.userData.tick = t => l.forEach(s => { const [x, y, z, v, o] = s.userData.p; s.position.set(x + sin(t * v + o) * .8, y + sin(t * v * 2 + o) * .1, z); });
    return g;
  }
  const n = kind === 'storm' ? 20 : 34;
  const G1 = { orbit: () => new T.OctahedronGeometry(.07), petals: () => new T.CircleGeometry(.09, 5), confetti: () => new T.PlaneGeometry(.11, .07), embers: () => new T.TetrahedronGeometry(.045), storm: () => new T.TetrahedronGeometry(.04), bubbles: () => new T.SphereGeometry(.08, 14, 10), flies: () => new T.SphereGeometry(.035, 8, 6) }[kind]();
  const m = kind === 'bubbles' ? new T.MeshBasicMaterial({ color, transparent: true, opacity: .5 }) : kind === 'petals' ? new T.MeshBasicMaterial({ color, side: T.DoubleSide }) : new T.MeshBasicMaterial({ color, side: T.DoubleSide });
  const I = new T.InstancedMesh(G1, m, n), o = new T.Object3D(); I.userData.own = 1; I.frustumCulled = false;
  const P = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), r: rnd(1.3, 2.5) * spread, y: rnd(0, 3.4), v: rnd(.25, .8), s: rnd(.6, 1.5), w: rnd(0, 6.28) }));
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
      o.position.set(cos(a) * r, y, sin(a) * r * .5 - 1.35); o.rotation.set(t * p.v * 2 + p.w, t * p.v * 1.5, p.w); o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); I.setMatrixAt(i, o.matrix);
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
  const p = new T.PlaneGeometry(26, 26, 40, 40), b = p.attributes.position.array.slice(), w = mesh(p, mat(c, { flatShading: true }), [0, 0, 0], [-PI / 2, 0, 0]);
  w.castShadow = false; w.userData.noInk = 1;
  w.userData.tick = t => { const a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; a.setZ(i, sin(x * 1.3 + t * 1.2) * .05 + cos(y * 1.7 + t) * .05 + sin((x + y) * 2.3 + t * 1.7) * .02); } a.needsUpdate = true; };
  return w;
}
const QUEST = [
  () => {
    const w = water(0x4f74a8), beam = group(), boat = group(mesh(ball(.62, 24, PI / 2, PI / 2), mat(0x7a4a28, { side: T.DoubleSide }), [0, .16, 0], [0, 0, 0], [1.25, .55, .55]), mesh(tor(.62, .04), 0xc98f4f, [0, .16, 0], [PI / 2, 0, 0], [1.25, .55, 1]));
    [0x2458a0, 0xd8412f, 0xe9b44c].forEach((c, i) => { const m = mini(c); m.position.set(-.38 + i * .36, .05, 0); boat.add(m); });
    const oar = mesh(cyl(.02, .02, 1, 6), 0xdcaa6c, [.1, .25, .3], [1.1, 0, 0]); boat.add(oar);
    const cone = new T.Mesh(new T.ConeGeometry(1.15, 7, 28, 1, true), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .26, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    cone.rotation.z = PI / 2; cone.position.x = 3.5; cone.userData.own = 1; beam.add(cone); beam.position.set(1.5, 2.72, -1.2);
    const lamp = soft(0xffe08a, 1.8, .9); lamp.position.copy(beam.position);
    const g = group(w, rock(0x4b5b52, [1.5, .5, 1.2], [1.5, 0, -1.2]), rock(0x5f8a55, [1.05, .3, .85], [1.45, .38, -1.2], .6), mesh(cyl(.3, .42, 2, 24), 0xf2f5ec, [1.5, 1.5, -1.2]), mesh(cyl(.372, .4, .4, 24), 0xd8412f, [1.5, 1.3, -1.2]), mesh(cyl(.332, .356, .35, 24), 0xd8412f, [1.5, 2.05, -1.2]), mesh(cyl(.4, .4, .07, 24), 0x24505e, [1.5, 2.52, -1.2]), mesh(cyl(.22, .22, .34, 16), glow(0xffe9b0, 1.2), [1.5, 2.72, -1.2]), mesh(cyl(.02, .38, .36, 24), 0x24505e, [1.5, 3.06, -1.2]), tree(.75, .45, -1, .8), tree(2.2, .4, -.9, .7), tree(2, .42, -1.8, .9), beam, lamp, boat);
    g.userData.tick = (t, k) => { w.userData.tick(t); beam.rotation.y = PI + sin(t * .7) * .8; cone.material.opacity = k < 0 ? .26 * (1 + k) : .26 + k * .14; lamp.material.opacity = k < 0 ? .9 * (1 + k) : .9; lamp.scale.setScalar(1.8 + Math.max(0, k) * 2.5); boat.position.set(-2 + ease(t / 9) * 1.7, k < 0 ? k * .5 : sin(t * 1.6) * .05, .7); boat.rotation.set(sin(t * 1.3) * .06, -.15, sin(t * 1.7) * .05 - (k < 0 ? k * .7 : 0)); oar.rotation.y = sin(t * 2.4) * .5; };
    return { g, sky: ['#5f7fb4', '#f6dfc4'], fog: 0xc9c6c4, cam: [0, 2, 7.2], look: [0, 1.15, 0] };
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
    return { g, sky: ['#e99a86', '#fbe9c4'], fog: 0xf5cfae, cam: [0, 2.3, 7.4], look: [0, .85, 0] };
  },
  () => {
    const env = group(mesh(box(1.9, 1.25, .1), 0xf6ead2), mesh(geo('flap', () => { const s = new T.Shape(); s.moveTo(-.95, .62); s.lineTo(.95, .62); s.lineTo(0, -.18); return new T.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }); }), 0xe6d3a8, [0, 0, .055]), mesh(cyl(.23, .25, .09, 24), 0xb3203e, [0, -.1, .12], [PI / 2, 0, 0]), mesh(tor(.15, .025), 0xe06a80, [0, -.1, .17]));
    const wings = [1, -1].map(s => { const w = group([0, 1, 2, 3, 4].map(i => mesh(cap(.085, .75 - i * .1), 0xffffff, [s * (.42 + i * .04), .12 - i * .15, 0], [0, 0, -s * (1.2 + i * .13)], [1, 1, .35]))); w.position.set(s * .88, .1, -.02); env.add(w); return w; });
    const hills = Array.from({ length: 14 }, (_, i) => { const h = group(rock(i % 2 ? 0x2b5a52 : 0x346a5e, [1.6, .9 + (i % 3) * .3, 1.4], [0, -.4, 0], i), tree(.3, .45 + (i % 3) * .2, .4, .7)); h.position.set(0, -.3, -2.5 + (i % 4) * 1.1); return h; });
    const fire = soft(0xff7a3c, 3, 0), moon = mesh(ball(.8), new T.MeshBasicMaterial({ color: 0xf6f1dc, fog: false }), [2.7, 3.5, -6]), hz = soft(0xf6f1dc, 4.5, .35), g = group(env, hills, fire, moon, hz);
    hz.position.copy(moon.position);
    g.userData.tick = (t, k) => { env.position.set(0, 1.55 + sin(t * 1.8) * .16 + Math.min(0, k) * 1.3, .4); env.rotation.set(sin(t * .9) * .08, sin(t * .7) * .3, sin(t * 1.1) * .06 - Math.min(0, k) * .6); wings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (sin(t * 7) * .6) * (k < 0 ? 1 + k : 1); }); hills.forEach((h, i) => { h.position.x = 9 - ((t * 1.1 + i * 1.3) % 18); }); fire.material.opacity = Math.max(0, -k) * .9; fire.position.copy(env.position); env.scale.setScalar(1 + Math.max(0, k) * .15); };
    return { g, sky: ['#3b4a80', '#c9a9c2'], fog: 0x8d86ae, cam: [0, 1.9, 7], look: [0, 1.4, 0] };
  },
  () => {
    const st = 0x7b878c, dk = 0x656f75, port = group([-.6, -.3, 0, .3, .6].map(x => mesh(cyl(.045, .045, 1.9, 8), metal(0x6b5a45), [x, .95, 0])), [.4, .9, 1.4].map(y => mesh(box(1.5, .08, .08), metal(0x6b5a45), [0, y, 0])));
    const tower = x => group(mesh(cyl(.62, .68, 2.9, 20), st, [x, 1.45, 0]), mesh(cyl(.74, .66, .3, 20), dk, [x, 2.95, 0]), Array.from({ length: 8 }, (_, i) => mesh(box(.2, .24, .16), st, [x + cos(i * PI / 4) * .64, 3.2, sin(i * PI / 4) * .64], [0, -i * PI / 4, 0])), mesh(box(.14, .4, .1), 0x1c1420, [x, 1.9, .62]));
    const fl = [-1.02, 1.02].map(x => { const f = flame(0xff9a3c, 0xffe08a); f.position.set(x, 1.5, .85); return f; });
    const foes = Array.from({ length: 7 }, (_, i) => { const m = group(mini(i % 2 ? 0x2b1520 : 0x4a1f24), mesh(cyl(.012, .012, .9, 5), 0x3d2a1c, [.16, .4, 0]), mesh(cyl(.001, .04, .14, 5), metal(0xdfe8ea), [.16, .9, 0])); m.position.set(-1.8 + i * .6, 0, 2.3 + (i % 2) * .5); m.scale.setScalar(1.25); return m; });
    const g = group(mesh(box(16, .1, 14), mat(0x4a3a34, { roughness: 1 }), [0, -.05, 0]), tower(-1.45), tower(1.45), mesh(box(1.8, .75, .8), st, [0, 2.25, 0]), [-.6, 0, .6].map(x => mesh(box(.32, .28, .8), st, [x, 2.76, 0])), mesh(box(1.6, 2, .1), 0x120b10, [0, 1, -.3]), [-1, 1].flatMap(s => [mesh(box(4, 1.9, .6), dk, [s * 4, .95, 0]), ...[0, 1, 2, 3, 4].map(i => mesh(box(.42, .3, .6), st, [s * (2.35 + i * .8), 2.05, 0]))]), port, fl, foes, mesh(box(.6, .9, .02), 0xd8412f, [-1.45, 2.3, .66]), mesh(box(.6, .9, .02), 0xd8412f, [1.45, 2.3, .66]));
    g.userData.tick = (t, k) => { fl.forEach((f, i) => f.userData.tick(t + i)); port.position.y = k < 0 ? -k * 1.7 : k > 0 ? .5 * (1 - ease(k * 3)) : .5 + Math.max(0, sin(t * 2.2)) * .12; foes.forEach((m, i) => { m.position.y = Math.abs(sin(t * 3 + i)) * .06; m.position.z = 2.3 + (i % 2) * .5 + (k > 0 ? k * 3 : k * 1.6); m.rotation.y = k > 0 ? 0 : PI; }); };
    return { g, sky: ['#5a4a7c', '#f0a48c'], fog: 0xb98294, cam: [0, 2.6, 8], look: [0, 1.35, 0] };
  },
  () => {
    const w = water(0x5a7fb0), sword = group(blade(2, .13, 0xf4fafb, 0xffcf5c)), arm = group(mesh(cyl(.13, .2, .9, 16), 0xf2f5ec, [0, -.55, 0]), mesh(ball(.13), 0xeec39a, [0, -.02, 0], [0, 0, 0], [1, 1.1, 1]), ...[0, 1, 2, 3].map(i => mesh(cap(.035, .14), 0xeec39a, [0, .07 - i * .065, .1], [0, 0, PI / 2])));
    const rise = group(sword, arm), sun = mesh(ball(1.5), new T.MeshBasicMaterial({ color: 0xffe3b8, fog: false }), [0, .9, -9]), halo = soft(0xffd9ab, 8, .6); halo.position.set(0, 1, -8.8); sun.castShadow = false;
    const rings = [0, 1, 2].map(() => { const r = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); r.rotation.x = -PI / 2; r.position.y = .12; r.userData.own = 1; return r; });
    const lt = soft(0xffe9b0, 2.5, .3), minis = [0x2458a0, 0xe9b44c, 0x1f6a4f].map((c, i) => { const m = mini(c); m.position.set(-2.3 + i * .4, .42, .9 + (i % 2) * .3); m.scale.setScalar(1.2); return m; });
    const g = group(w, sun, halo, rise, rings, lt, rock(0x4b5b52, [1.2, .45, .9], [-2.1, 0, 1], .4), minis, rock(0x3f5a55, [1.6, 1.2, .8], [4.4, 0, -5], .4), rock(0x3f5a55, [2, 1.6, .8], [-4.8, 0, -6], .9));
    g.userData.tick = (t, k) => { w.userData.tick(t); rise.position.y = lerp(-2.3, .72, ease((t - .3) / 2.4)) + sin(t * 1.5) * .05 + Math.min(0, k) * 2.8; rise.rotation.y = t * .5; lt.position.set(0, rise.position.y + 1.3, 0); lt.scale.setScalar(2.5 + Math.max(0, k) * 5); lt.material.opacity = .3 + Math.max(0, k) * .6; rings.forEach((r, i) => { const u = (t * .35 + i / 3) % 1; r.scale.setScalar(.4 + u * 2.6); r.material.opacity = (1 - u) * .6; }); minis.forEach((m, i) => { m.position.y = .42 + (k > 0 ? Math.abs(sin(t * 5 + i)) * .3 : 0); }); };
    return { g, sky: ['#5674ae', '#f8c8a8'], fog: 0xd8b8b0, cam: [0, 1.7, 7], look: [0, 1.25, 0] };
  },
];

// ---------- ตัวเรนเดอร์ (ใช้ร่วมกันทุกฉาก) ----------
let R, cv, live = null;
export let ok = true;
function renderer() {
  if (R) return R;
  try {
    cv = document.createElement('canvas');
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'default' });
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; stop(); });
  } catch { ok = false; R = null; }
  return R;
}
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// วงกลมครึ่งล่างเป็นเส้นริ้ว
let sunG;
function sunGeo() {
  if (sunG) return sunG;
  const l = [], arc = (y0, y1) => { const s = new T.Shape(), n = 40, P = []; for (let i = 0; i <= n; i++) { const y = sin(lerp(Math.asin(y0), Math.asin(y1), i / n)); P.push([Math.sqrt(Math.max(0, 1 - y * y)), y]); } P.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); P.reverse().forEach(([x, y]) => s.lineTo(-x, y)); return s; };
  l.push(arc(-.12, 1)); [[-.3, -.16], [-.48, -.36], [-.66, -.57], [-.83, -.77]].forEach(([a, b]) => l.push(arc(a, b)));
  return sunG = new T.ShapeGeometry(l);
}

function build(spec) {
  const [kind, a, state, at] = spec.split(':'), S = new T.Scene(), tick = [], key = new T.DirectionalLight(0xffffff, PI);
  G.uDim.value = 1; key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  let bg, cam, look, w, h, px = 1.35, spin = group(), pull = () => 0;
  S.add(spin, key, key.target);
  if (kind === 'q') {
    const d = QUEST[+a](); spin.add(outline(d.g)); bg = d.sky; cam = d.cam; look = d.look; w = 5.2; h = 4; px = 1.05;
    key.position.set(3, 5, 6.5); key.shadow.bias = -.0006; key.shadow.normalBias = .03; Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 5, bottom: -3, near: 1, far: 18 });
    G.uRim.value.set(bg[1]); G.uRimI.value = .35; S.fog = new T.Fog(d.fog, 7, 17);
    const T0 = at ? +at : 1e9, sign = state === 'ok' ? 1 : -1, party = state ? effects(state === 'ok' ? ['confetti', 0xffffff] : ['embers', 0xff5a3c], 1.5) : null;
    if (party) { party.visible = false; spin.add(party); }
    const c0 = new T.Color(0xffffff), c1 = new T.Color(state === 'ok' ? 0xffe9b8 : 0xff7a5c);
    tick.push(t => { const k = clamp((t - T0) / 1.3) * sign; d.g.userData.tick(t, k); key.color.lerpColors(c0, c1, Math.abs(k)); G.uDim.value = 1 + (k > 0 ? k * .06 : k * .3); if (party) { party.visible = t > T0; if (party.visible) party.userData.tick(t - T0); } });
  } else {
    // ครึ่งตัวแบบปกเว็บตูน: กล้องอยู่ระดับหน้าอกขึ้นไป
    const ids = a.split(','), n = ids.length, main = C[ids[0]];
    bg = ['#fdf7ea', '#f6e7d3']; cam = [0, 2.6, 9]; look = [0, n > 1 ? 2.2 : 2.38, 0]; w = n > 1 ? 2.6 + (n - 1) * 1.6 : 2.8; h = n > 1 ? 3.6 : 3.12;
    G.uRim.value.set(0xfff3dc);
    key.position.set(-2.6, 6.2, 7); key.target.position.set(0, 2, 0); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 2;
    const e = n > 1 ? 3.4 : 2.1; Object.assign(key.shadow.camera, { left: -e, right: e, top: n > 1 ? 3 : 2.3, bottom: -3.4, near: 2, far: 16 });
    ids.forEach((id, i) => {
      const f = figure(id), s = group(f), x = n === 3 ? [0, -1.82, 2.08][i] : (i - (n - 1) / 2) * 1.9; s.position.set(x, 0, n === 3 ? (i ? -.9 : .45) : 0); spin.add(s);
      s.userData.free = f.userData.free; if (!i) pull = () => f.userData.w || 0;
      tick.push(t => { const u = clamp((t - .1 - i * .25) / 1.1), e = back(u); s.position.y = lerp(-4.6, 0, e); f.rotation.y = (1 - ease(u)) * PI * (i % 2 ? .9 : -.9) + (n === 3 && i ? (i === 1 ? .22 : -.22) : 0); f.userData.tick(t + i * 1.7, i ? null : G.uRimI); });
    });
    // วงอาทิตย์แบบซิตีป๊อปหลังตัวละคร
    const hue = new T.Color(main.bg[0]).getHSL({}, T.SRGBColorSpace).h * 360, dc = hue < 20 || hue > 335 ? 0xf3b1a2 : hue < 70 ? 0xf7d892 : hue < 165 ? 0xc6d9b8 : hue < 200 ? 0xb4d8d6 : hue < 250 ? 0xb3c4e8 : 0xd3c0e2, sun = new T.Mesh(sunGeo(), new T.MeshBasicMaterial({ color: dc, fog: false })); sun.userData.noInk = 1; sun.position.set(n > 1 ? 0 : .3, 2.55, -3.4); sun.scale.setScalar(n > 1 ? 2.1 : 1.62); S.add(sun);
    tick.push(t => { sun.scale.setScalar((n > 1 ? 2.1 : 1.62) * (.7 + .3 * ease((t - .1) / 1.2))); });
    const fl = new T.Color(main.fx[1]).getHSL({}).l > .72 ? 0xf2b79c : tune(main.fx[1]), fx = effects([main.fx[0], fl], n > 1 ? 1.5 : 1); fx.position.y = .7; S.add(fx); tick.push(fx.userData.tick);
  }
  return { S, spin, tick, bg, cam, look, w, h, px, kind, pull };
}

function free(S) { S.traverse(o => { if (o.userData.own) { o.geometry?.dispose?.(); o.material?.dispose?.(); } if (o.userData.geo) o.geometry.dispose(); o.userData.free?.(); o.shadow?.map?.dispose?.(); }); }
export function stop() { if (!live) return; cancelAnimationFrame(live.raf); live.ro?.disconnect(); free(live.S); live = null; }

// still = เวลาที่ต้องการให้หยุดภาพ (ใช้ตอนทดสอบและเมื่อผู้ใช้ปิดภาพเคลื่อนไหว)
export function mount(el, spec, still) {
  if (!renderer()) return false;
  stop();
  const b = build(spec), camera = new T.PerspectiveCamera(b.kind === 'q' ? 30 : 24, 1, .5, 60), me = live = { ...b, raf: 0 };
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
    const sway = b.kind === 'q' ? sin(t * .25) * .16 : sin(t * .5) * .16;
    G.uT.value = t; G.uA.value = camera.aspect; G.uW.value = b.px * 2 / (el.clientHeight || 300);
    b.spin.rotation.y = yaw + sway;
    const d = camera.userData.d * (b.kind === 'q' ? 1 + .35 * (1 - ease(t / 1.6)) : (1 - .16 * (1 - ease((t - .3) / 1.6))) * (1 + .1 * b.pull()));
    camera.position.set(0, b.look[1] + (b.cam[1] - b.look[1]) * d / b.cam[2], d); camera.lookAt(...b.look);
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
export const info = () => R && { calls: R.info.render.calls, tris: R.info.render.triangles, geo: R.info.memory.geometries, tex: R.info.memory.textures };
export function warm() {
  if (!renderer() || live) return;
  const b = build('c:merlin'), c = new T.PerspectiveCamera(30, 1, .1, 60); c.position.set(0, 1.6, 8);
  R.setSize(32, 32, false); b.tick.forEach(f => f(2)); R.render(b.S, c); free(b.S);
}
