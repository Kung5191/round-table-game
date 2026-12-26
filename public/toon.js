// ชุดเครื่องมือวาด 3D ให้ดูเป็นลายเส้นเว็บตูน: ลงเงา 2 ระดับ เส้นขอบดำ และรวมชิ้นส่วนให้วาดเร็ว
import * as T from './three/three.min.js';
import { STYLE_BIBLE } from './anime_cast_spec.js';
export { T };
export const STYLE = STYLE_BIBLE.toon3D;
export const PI = Math.PI, sin = Math.sin, cos = Math.cos, D = PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = t => 1 - (1 - clamp(t)) ** 3, back = t => { t = clamp(t) - 1; return 1 + 2.2 * t ** 3 + 1.2 * t ** 2; };
export const INK = parseInt(STYLE.outlineColor.slice(1), 16); // เส้นหมึกดำ
export const tune = c => c; // สีตรงตามสเปก ไม่ปรับโทน

// ค่ากลางที่ทุกวัสดุใช้ร่วมกัน: เวลา สีแสงริม ความหนาเส้น ความสว่างฉาก
export const G = { uT: { value: 0 }, uRim: { value: new T.Color(0xffffff) }, uRimI: { value: STYLE.rimLightStrength }, uDim: { value: 1 }, uW: { value: .006 }, uA: { value: 1 } };
const SWAY = 'transformed.xz += vec2(sin(uT*1.9 + position.y*2.1 + position.x*1.3), cos(uT*1.6 + position.y*1.7)*.6) * aS;';

// kind: 0 ผ้า, 1 ผิว, 2 โลหะ, 3 เรืองแสง, 4 ผม
function toon(m, kind, baked) {
  m.userData.kind = kind;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, { uK: { value: kind } });
    s.vertexShader = `${baked ? 'attribute float aK; attribute float aS;' : 'uniform float uK;'} uniform float uT; varying float vK;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvK = ${baked ? 'aK' : 'uK'};\n${baked ? SWAY : ''}`);
    s.fragmentShader = 'varying float vK; uniform vec3 uRim; uniform float uRimI, uDim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 dc = max(diffuseColor.rgb, vec3(.002)), li = reflectedLight.directDiffuse / dc, V = normalize(vViewPosition);
      float km = max(li.r, max(li.g, li.b)), nv = max(dot(normal, V), 0.);
      bool sk = (vK > .5 && vK < 1.5) || diffuseColor.a < .9, mt = vK > 1.5 && vK < 2.5, gl = vK > 2.5 && vK < 3.5;
      float th = sk ? .2 : mt ? .42 : .3, k = smoothstep(th - .025, th + .025, km);
      vec3 sh = sk ? vec3(.68, .39, .36) : mt ? vec3(.27, .29, .44) : vec3(.36, .31, .50);
      vec3 lc = km > .001 ? mix(vec3(1.), li / km, .7) : vec3(1.);
      vec3 col = dc * mix(sh, lc, k);
      // ระดับที่ 3: ไฮไลต์คมบนผ้า ผิว และผม
      float he = vK < .5 ? .955 : .885, hl = smoothstep(he, he + .015, dot(normal, normalize(V * .55 + vec3(-.34, .62, .55)))) * k; if (!mt) col += (dc * .34 + .035) * hl * (sk ? .3 : vK > 3.5 ? .5 : vK < .5 ? .6 : 1.);
      if (mt) { float h = dot(normal, normalize(V + vec3(.42, .62, .35))); col += (dc * .5 + .22) * smoothstep(.9, .925, h) * k; col += dc * .32 * smoothstep(.02, .05, -normal.y - .35) * (1. - k); }
      if (gl) col = dc * 1.12;
      else { float rm = smoothstep(.60, .625, (1. - nv) * (.62 + .5 * clamp(-normal.x * .6 + normal.y * .5, -1., 1.))); col = mix(col, uRim * (.35 + .65 * dc) + dc * .2, rm * uRimI * (sk ? .55 : vK > 3.5 ? .7 : 1.)); }
      outgoingLight = col * uDim;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon' + kind + (baked ? 'b' : '');
  return m;
}
const mats = new Map(), geos = new Map();
const once = (m, k, f) => { if (!m.has(k)) m.set(k, f()); return m.get(k); };
export const mat = (c, o = {}, kind = 0) => once(mats, c + JSON.stringify(o) + kind, () => toon(new T.MeshLambertMaterial({ color: kind === 1 || kind > 3 || c === INK ? c : tune(c), ...(o.side !== undefined && { side: o.side }), ...(o.flatShading && { flatShading: true }) }), kind));
export const metal = (c, o) => mat(c, o, 2), skin = c => mat(c, {}, 1), glow = c => mat(c, {}, 3);
export const line = (c = INK) => mat(c, {}, 3.1);              // เส้นหมึก ไม่รับแสง ไม่มีขอบ
export const painted = (map, kind = 0) => toon(new T.MeshLambertMaterial({ map }), kind, true);
let flatM, inkM, inkB;
const flat = () => flatM ??= toon(new T.MeshLambertMaterial({ vertexColors: true }), 0, true);
function ink(baked) {
  const m = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G);
    s.vertexShader = `attribute vec3 aN; ${baked ? 'attribute float aS; attribute float aW;' : ''} uniform float uT, uW, uA;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${baked ? SWAY : ''}`).replace('#include <fog_vertex>', `
      vec2 oD = (projectionMatrix * vec4(normalMatrix * aN, 0.)).xy; oD.x *= uA;
      oD *= inversesqrt(max(dot(oD, oD), 1e-9)); oD.x /= uA;
      gl_Position.xy += oD * uW * ${baked ? 'aW *' : ''} min(gl_Position.w, 9.);
      #include <fog_vertex>`);
  };
  m.customProgramCacheKey = () => 'ink' + (baked ? 'b' : '');
  return m;
}
export const inkMat = baked => baked ? (inkB ??= ink(true)) : (inkM ??= ink(false));

// ---------- รูปทรงพื้นฐาน ----------
export const geo = (k, f) => once(geos, k, f);
export const ball = (r, a = 24, t0 = 0, t1 = PI) => geo(`b${r},${a},${t0},${t1}`, () => new T.SphereGeometry(r, a, Math.ceil(a * .7), 0, PI * 2, t0, t1));
export const box = (x, y, z) => geo(`x${x},${y},${z}`, () => new T.BoxGeometry(x, y, z));
export const cyl = (a, b, h, s = 20, open = false) => geo(`c${a},${b},${h},${s},${open}`, () => new T.CylinderGeometry(a, b, h, s, 1, open));
export const tor = (r, t, arc = PI * 2) => geo(`t${r},${t},${arc}`, () => new T.TorusGeometry(r, t, 10, 36, arc));
export const cap = (r, l) => geo(`p${r},${l}`, () => new T.CapsuleGeometry(r, l, 6, 14));
export const lathe = (k, pts, a0 = 0, a = PI * 2) => geo('l' + k, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 32, a0, a));
export const tube = (k, pts, r) => geo('u' + k, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 20, r, 8));
// ทิศสำหรับดันเส้นขอบ: เฉลี่ย normal ของจุดที่ซ้อนกัน เส้นจะได้ไม่ขาดตรงมุม
export function smoothN(g) {
  if (g.attributes.aN) return g;
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), keys = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; keys.push(k); const v = m.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  const a = new Float32Array(p.count * 3);
  keys.forEach((k, i) => { const v = m.get(k), l = Math.hypot(...v) || 1; a[i * 3] = v[0] / l; a[i * 3 + 1] = v[1] / l; a[i * 3 + 2] = v[2] / l; });
  g.setAttribute('aN', new T.BufferAttribute(a, 3));
  return g;
}
export function mesh(g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const x = new T.Mesh(g, typeof m === 'number' ? mat(m) : m);
  x.position.set(...p); x.rotation.set(...r); Array.isArray(s) ? x.scale.set(...s) : x.scale.setScalar(s);
  x.castShadow = x.receiveShadow = true;
  return x;
}
export const group = (...c) => { const g = new T.Group(); c.flat(3).forEach(x => x && g.add(x)); return g; };
// เส้นขอบให้ฉากที่ไม่ได้รวมชิ้น
export function outline(root) {
  const l = [];
  root.traverse(o => { const k = o.material?.userData?.kind; if (o.isMesh && !o.isInstancedMesh && k !== undefined && k < 2.5 && o.material.side !== T.DoubleSide && !o.userData.noInk) l.push(o); });
  l.forEach(o => { const x = new T.Mesh(smoothN(o.geometry), inkMat(false)); x.userData.ink = 1; o.add(x); });
  return root;
}
let softTex;
export function soft(c, size, o = 1, add = false) {
  if (!softTex) {
    const k = document.createElement('canvas'); k.width = k.height = 64;
    const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff88'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    softTex = new T.CanvasTexture(k);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: softTex, color: c, transparent: true, opacity: add ? o : o * .8, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, fog: false }));
  s.scale.setScalar(size); s.userData.own = 1;
  return s;
}

// ---------- ปั้นผิวจากวงแหวน ----------
// rings = วงของจุดที่จำนวนเท่ากัน เรียงต่อกัน; uv(i, j, p) คืนพิกัดลาย; sway(i) น้ำหนักการพลิ้ว
export function loft(rings, o = {}) {
  const M = rings.length, N = rings[0].length, pos = [], idx = [], uv = [], sw = [], ow = [];
  rings.forEach((r, i) => r.forEach((p, j) => { pos.push(...p); uv.push(...(o.uv ? o.uv(i, j, p) : [0, 0])); sw.push(o.sway ? o.sway(i, j, p) : 0); ow.push(o.ow ? o.ow[i] : 1); }));
  for (let i = 0; i < M - 1; i++) for (let j = 0; j < (o.seam ? N - 1 : N); j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, d, a, d, c); }
  if (o.caps !== false) [0, M - 1].forEach(i => { const c = pos.length / 3, r = rings[i]; pos.push(...[0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / N)); uv.push(...(o.uv ? o.uv(i, 0, r[0]) : [0, 0])); sw.push(o.sway ? o.sway(i, 0, r[0]) : 0); ow.push(o.ow ? o.ow[i] : 1); for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; i ? idx.push(a, b, c) : idx.push(b, a, c); } });
  let vol = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(sw, 1)); if (o.ow) g.setAttribute('aW', new T.Float32BufferAttribute(ow, 1)); g.setIndex(idx); g.computeVertexNormals();
  if (o.seam) { const n = g.attributes.normal; for (let i = 0; i < M; i++) { const a = i * N, b = a + N - 1, v = [0, 1, 2].map(k => n.array[a * 3 + k] + n.array[b * 3 + k]), l = Math.hypot(...v) || 1; n.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); n.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } }
  g.setAttribute('aN', g.attributes.normal);
  return g;
}
export const ring = (y, w, d, zc = 0, n = 28, xc = 0, e = 1) => Array.from({ length: n }, (_, j) => { const a = j / n * PI * 2, s = sin(a), c = cos(a); return [xc + w * Math.sign(s) * Math.abs(s) ** e, y, zc + d * Math.sign(c) * Math.abs(c) ** e]; });
// แขนขา: list = [[y, รัศมี x, รัศมี z, z กลาง, x กลาง], ...]
// แบบมีพิกัดลายรอบแขน
export const sleeve = (list, n = 20, ru = 2, rv = 1.15) => loft(list.map(([y, w, d = w, z = 0, x = 0]) => { const r = ring(y, w, d, z, n, x); return [...r, r[0].slice()]; }), { seam: 1, caps: false, uv: (i, j, q) => [j / n * ru, q[1] * rv] });
export const limb = (list, n = 18, o) => loft(list.map(([y, w, d = w, z = 0, x = 0]) => ring(y, w, d, z, n, x)), o);

// ช่อผม/ขนเฟอร์/ริบบิ้น: เส้นทางผ่านจุด pts กว้าง w หนา h ปลายเรียว
const V = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], U = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export function lock(pts, w, h, o = {}) {
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), n = o.n || 12, m = 8, O = o.center || [0, 0, 0], rings = [], ow = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPointAt(t).toArray(), d = c.getTangentAt(t).toArray();
    let out = [p[0] - O[0], (o.flat ? 0 : p[1] - O[1]), p[2] - O[2]]; const s = U(X(d, out)), nn = U(X(s, d));
    const a0 = o.leaf, taper = a0 ? (t < a0 ? .42 + .58 * Math.sin(t / a0 * PI / 2) : Math.max(0, Math.cos((t - a0) / (1 - a0) * PI / 2)) ** (o.tip ?? 1)) : t < (o.k ?? .5) ? 1 : Math.pow(Math.max(0, 1 - (t - (o.k ?? .5)) / (1 - (o.k ?? .5))), o.tip ?? .95), root = a0 ? 1 : o.root ? Math.min(1, .3 + t * 5) : Math.min(1, .72 + t * 2.4), W = Math.max(.003, w * taper * root), H = Math.max(.003, h * (.3 + .7 * taper) * Math.min(1, taper * 3.2 + (a0 && t < a0 ? 1 : 0)) * root); ow.push(clamp(W / .075, .1, .82));
    rings.push(Array.from({ length: m }, (_, j) => { const a = j / m * PI * 2; return V(V(p, s, cos(a) * W), nn, sin(a) * H); }));
  }
  return loft(rings, { uv: (i, j) => [.5 + cos(j / m * PI * 2) * .5, 1 - i / n], sway: i => (o.sway ?? .02) * (i / n) ** 2, ow });
}

// ---------- รวมชิ้นนิ่งเป็นก้อนเดียวต่อวัสดุ แล้วใส่เส้นขอบ ----------
export function bake(root) {
  root.updateWorldMatrix(true, true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert(), sets = new Map(), kill = [];
  (function walk(o) { for (const c of o.children) { if (c.userData.live || c.isSprite) continue; if (c.isMesh) { const k = c.material.map || c.material.transparent || c.material.side === T.DoubleSide ? c.material : 'flat', q = c.userData.noInk || (c.material.userData.kind > 2.5 && c.material.userData.kind < 3.5) ? 1 : 0, key = k === 'flat' ? 'flat' + q : k; if (!c.material.transparent) { (sets.get(key) || sets.set(key, { q, m: k, l: [] }).get(key)).l.push(c); kill.push(c); } } walk(c); } })(root);
  const out = [], nm = new T.Matrix3(), mx = new T.Matrix4(), v = new T.Vector3();
  for (const { q, m, l } of sets.values()) {
    let nv = 0, ni = 0; l.forEach(o => { smoothN(o.geometry); nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), A = new Float32Array(nv * 3), Cc = new Float32Array(nv * 3), Q = new Float32Array(nv * 2), K = new Float32Array(nv), S = new Float32Array(nv), W = new Float32Array(nv).fill(1), I = new Uint32Array(ni);
    let a = 0, b = 0;
    l.forEach(o => {
      const g = o.geometry, { position: p, normal: n, aN, uv, aS, aW } = g.attributes, col = o.material.color, kind = o.material.userData.kind || 0;
      mx.multiplyMatrices(inv, o.matrixWorld); if (!g.boundingBox) g.computeBoundingBox(); const bs = g.boundingBox.getSize(v), sc = [0, 4, 8].map(k => Math.hypot(mx.elements[k], mx.elements[k + 1], mx.elements[k + 2])), dw = aW ? 1 : clamp(Math.min(bs.x * sc[0], bs.y * sc[1], bs.z * sc[2]) / .15, .3, 1); nm.getNormalMatrix(mx); const flip = mx.determinant() < 0;
      for (let i = 0; i < p.count; i++) {
        const j = a + i; v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray(P, j * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, j * 3); v.fromBufferAttribute(aN, i).applyMatrix3(nm).normalize().toArray(A, j * 3);
        col.toArray(Cc, j * 3); if (uv) { Q[j * 2] = uv.getX(i); Q[j * 2 + 1] = uv.getY(i); } K[j] = kind; S[j] = aS ? aS.getX(i) : 0; W[j] = aW ? aW.getX(i) : dw;
      }
      const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i += 3) { const e = [0, 1, 2].map(k => a + (g.index ? g.index.getX(i + k) : i + k)); if (flip) e.reverse(); I.set(e, b); b += 3; }
      a += p.count;
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aN', new T.BufferAttribute(A, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); g.setAttribute('aK', new T.BufferAttribute(K, 1)); g.setAttribute('aS', new T.BufferAttribute(S, 1)); g.setAttribute('aW', new T.BufferAttribute(W, 1)); if (m === 'flat') g.setAttribute('color', new T.BufferAttribute(Cc, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    const x = new T.Mesh(g, m === 'flat' ? flat() : m); x.castShadow = !q || m !== 'flat'; x.receiveShadow = x.castShadow && m.userData?.kind !== 4; x.userData.geo = 1; x.frustumCulled = false; out.push(x);
    if (!q) { const k = new T.Mesh(g, inkMat(true)); k.frustumCulled = false; out.push(k); }
  }
  kill.forEach(o => o.removeFromParent()); out.forEach(o => root.add(o));
  return root;
}
