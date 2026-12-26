// วาดใบหน้าและลายเสื้อผ้าลง canvas ด้วยเส้นหมึกแบบเว็บตูน แล้วนำไปแปะบนหุ่น 3D
import { T, tune } from './toon.js';

const INK = '#2a3052';
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
export const hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
// ผสมสี: k<0 เข้มลง (เอียงไปทางม่วง) k>0 สว่างขึ้น
export const tone = (c, k) => { const a = [c >> 16 & 255, c >> 8 & 255, c & 255], b = k < 0 ? [44, 34, 78] : [255, 250, 240], t = Math.abs(k); return (a.map((v, i) => Math.round(v + (b[i] - v) * t))).reduce((s, v) => s << 8 | v, 0); };
export function texture(k) { const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

function pen(x) {
  const P = {
    x,
    f: (d, c, a = 1) => { x.globalAlpha = a; x.fillStyle = c; x.fill(new Path2D(d)); x.globalAlpha = 1; },
    l: (d, w = 1.6, c = INK, a = 1) => { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(d)); x.globalAlpha = 1; },
    // เส้นพู่กัน: หนาตรงกลาง ปลายเรียว
    k: (x0, y0, cx, cy, x1, y1, w = 2, c = INK, a = 1) => { const n = 14, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1; let dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy); const l = Math.hypot(dx, dy) || 1, h = w / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .88)), .8); A.push([px - dy / l * h, py + dx / l * h]); B.unshift([px + dy / l * h, py - dx / l * h]); } x.globalAlpha = a; x.fillStyle = c; x.beginPath(); A.concat(B).forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.globalAlpha = 1; },
    s: (d, a = .42) => { x.globalCompositeOperation = 'multiply'; P.f(d, '#6a6a9c', a); x.globalCompositeOperation = 'source-over'; },
    clip: (d, f) => { x.save(); x.clip(new Path2D(d)); f(); x.restore(); },
    flip: f => { f(1); x.save(); x.scale(-1, 1); f(-1); x.restore(); },
  };
  return P;
}

// ---------- ใบหน้า ----------
// พิกัด: กลางหัว = 0,0 หน่วย 1/100, x -55..55, y -72..72 (ลงล่างเป็นบวก)
export const FACE = [1.1, 1.44], FS = 5;
const EYE = { // [สูงบน, สูงล่าง, เอียงหาง, กว้าง, ขนาดม่านตา]
  m: [6.2, 3.4, -1.8, 10.4, 6.3], sharp: [5.6, 3, -3.4, 10.8, 6], f: [7.9, 4.4, -2.8, 10.6, 6.7], fsharp: [6.8, 3.6, -4, 11, 6.2], old: [4.9, 2.9, .4, 9.8, 5.3], round: [7.2, 4.2, -1.4, 10, 6.5], tired: [5.4, 3.5, -.4, 10.2, 6],
};
function eye(P, c, ex, s) {
  const [up, lo, tl, w, ir] = EYE[c.eye], lash = c.f ? 3 : 2.3, lc = '#232748';
  if (ex.eye === 'happy') { P.k(-w, 3, 0, -8.5, w + 1, 2.5, lash + 1.2, lc); if (c.f) { P.k(w - 1, 1, w + 2, 1, w + 4.5, -2, 1.8, lc); P.k(w - 3.5, -1, w - 1, -2, w + 1.5, -5, 1.5, lc); } else P.k(w - 1, 1, w + 1.5, 2, w + 3.5, 1.2, 1.6, lc); P.k(-w + 3, -5.5, 0, -10.5, w - 2, -5.5, 1, INK, .6); return; }
  if (ex.eye === 'shut') { P.k(-w, 1, 0, 6.5, w + 1, tl + 1.5, lash + .8, lc); if (c.f) P.k(w - 1, tl + 2, w + 2, tl + 2, w + 4.5, tl, 1.8, lc); P.k(-w + 3, -3.4, 0, -5, w - 1, -3 + tl * .5, 1, INK, .55); return; }
  const q = ex.eye === 'wide' ? 1.25 : ex.eye === 'narrow' ? .62 : 1, u = up * q, d = lo * (q > 1 ? 1.15 : q);
  const shape = `M${-w} 2.2C${-w * .7} ${-u * .9} ${-w * .25} ${-u * 1.12} ${w * .15} ${-u}Q${w * .72} ${-u * .78} ${w} ${tl}Q${w * .7} ${d * .95} ${w * .1} ${d}Q${-w * .6} ${d * .95} ${-w} 2.2z`;
  P.f(shape, c.glow ? hex(tone(c.ec, .72)) : '#fdf8f3');
  P.clip(shape, () => {
    P.f(`M${-w - 2} ${-u - 4}H${w + 2}V${-u * .36}Q0 ${-u * .82} ${-w - 2} ${-u * .1}z`, '#8f86b4', .55);
    const cx = -.3 + (ex.look || 0) * s, cy = (d - u) * .5 - .3, b = hex(c.ec), R = ir * (ex.eye === 'wide' ? .86 : 1);
    P.f(`M${cx - R * .86} ${cy}a${R * .86} ${R} 0 1 0 ${R * 1.72} 0a${R * .86} ${R} 0 1 0 ${-R * 1.72} 0z`, hex(tone(c.ec, -.62)));
    P.f(`M${cx - R * .72} ${cy + .3}a${R * .72} ${R * .84} 0 1 0 ${R * 1.44} 0a${R * .72} ${R * .84} 0 1 0 ${-R * 1.44} 0z`, b);
    P.f(`M${cx - R} ${cy - R - 1}h${R * 2}v${R * .9}q${-R} ${-R * .5} ${-R * 2} 0z`, hex(tone(c.ec, -.72)), .85);
    P.f(`M${cx - R * .5} ${cy + R * .32}q${R * .5} ${R * .55} ${R} 0q${-R * .5} ${R * .9} ${-R} 0z`, hex(tone(c.ec, .5)), .9);
    P.f(c.glow ? `M${cx} ${cy - R * .7}q${R * .28} ${R * .7} 0 ${R * 1.4}q${-R * .28} ${-R * .7} 0 ${-R * 1.4}z` : `M${cx - R * .32} ${cy}a${R * .32} ${R * .4} 0 1 0 ${R * .64} 0a${R * .32} ${R * .4} 0 1 0 ${-R * .64} 0z`, '#150b12');
    P.f(`M${cx - R * .62 * s} ${cy - R * .4}m-1.5 0a1.5 1.7 0 1 0 3 0a1.5 1.7 0 1 0 -3 0z`, '#fff'); P.f(`M${cx + R * .42 * s - .8} ${cy + R * .42}a.8 .9 0 1 0 1.600 0a.8 .9 0 1 0 -1.600 0z`, '#fff', .9);
  });
  // เปลือกตาบนหนา หางตาเฉียง
  const f = c.f ? 4.4 : 2.2;
  P.f(`M${-w - .6} 3C${-w * .76} ${-u * .96} ${-w * .28} ${-u * 1.16 - .6} ${w * .15} ${-u - lash * .55}Q${w * .8} ${-u * .92 - lash * .3} ${w + f} ${tl - (c.f ? 3 : 1)}Q${w + 1} ${tl + .3} ${w - .4} ${tl + 1.4}Q${w * .68} ${-u * .6} ${w * .15} ${-u + lash * .42}C${-w * .28} ${-u * .98 + .6} ${-w * .66} ${-u * .66} ${-w - .6} 3z`, lc);
  if (c.f) { P.k(w - 2, tl - 2.6, w + 1.5, tl - 4, w + 3.6, tl - 7.5, 1.7, lc); P.k(w - 5, -u * .7, w - 2.5, -u - 1, w - .8, -u - 4.5, 1.3, lc); }
  P.k(-w * .1, d + .5, w * .5, d + .4, w - .6, tl + 2.6, c.f ? 1.5 : 1.3, lc, .85);
  P.k(-w * .72, -u - 1.6, 0, -u * 1.15 - 4.6, w * .92, -u * .8 - 2.2 + tl * .3, 1.05, INK, .7);
  if (c.bag) P.k(-w * .7, d + 3, 0, d + 5, w * .8, d + 2.2, .9, INK, .45);
}
const BROW = { calm: [0, -2.6, 0], stern: [3.4, -2.2, -2.4], soft: [-1.6, -3, 1.4], angry: [5, -1.2, -3.8], up: [-2.4, -5, -1], worry: [-3.6, -2, 3] };
function brow(P, c, k, s) {
  const [a, m, b] = BROW[k], w = c.f ? 3.2 : c.bw || 5.6, col = hex(c.bc), y = -13.5 - (c.eye === 'f' || c.eye === 'round' ? 2.5 : 0);
  P.f(`M-10.500 ${y + a + 1.6}Q${-9.6} ${y + a - w * .5} ${-8} ${y + a - w * .55}Q1 ${y + m - w * .7} 13.500 ${y + b + 2}Q2 ${y + m + w * .36} -10.500 ${y + a + 1.6}z`, col);
  if (!c.f) { P.k(-9, y + a + 1.6, -7.4, y + a - 1, -6.8, y + a - w * .9, .9, INK, .6); P.k(-5.5, y + a * .7 + .8, -4, y + a * .6 - 2, -2.6, y + m - w * .5, .8, INK, .5); }
}
function mouth(P, c, k) {
  const lip = c.lip && hex(c.lip), Y = 37, L = '#5a2c36', red = '#a8444a';
  const under = (w = 5, y = Y + 5.4) => P.k(-w, y, 0, y + 1.6, w, y, 1.1, INK, .5);
  if (lip && !['smile', 'laugh', 'shout', 'grin'].includes(k)) { P.f(`M-8 ${Y}Q-4 ${Y - 3} -1.400 ${Y - 2.7}L0 ${Y - 2.1}L1.400 ${Y - 2.7}Q4 ${Y - 3} 8 ${Y - (k === 'smirk' ? 1.8 : .2)}Q3 ${Y + 4.8} 0 ${Y + 4.8}Q-3.500 ${Y + 4.8} -8 ${Y}z`, lip); P.f(`M-3 ${Y + 2.2}q3 1.600 5.500 -.3q-2.500 2.500 -5.500 .3z`, '#fff', .45); }
  if (k === 'soft') { P.k(-8.4, Y - 1.4, 0, Y + 2.4, 8.6, Y - 1.8, 1.7, L); under(3.4); }
  if (k === 'flat') { P.k(-8, Y + .2, 0, Y - .6, 8, Y + .2, 1.7, L); under(3.4); }
  if (k === 'frown') { P.k(-8.6, Y + 1.8, 0, Y - 2.6, 8.6, Y + 1.8, 1.9, L); under(4, Y + 5.8); }
  if (k === 'smirk') { P.k(-7.6, Y + .4, 2, Y + 2.6, 10, Y - 3.4, 1.9, L); P.k(10, Y - 5.6, 11.6, Y - 3.4, 10.6, Y - 1.2, 1, INK, .6); under(3.2); }
  if (k === 'smile') { const d = `M-10.500 ${Y - 3}Q0 ${Y - .8} 11 ${Y - 3.6}Q8 ${Y + 6.6} .5 ${Y + 7}Q-7.500 ${Y + 6.6} -10.500 ${Y - 3}z`; P.f(d, red); P.clip(d, () => { P.f(`M-14 ${Y - 6}H14V${Y + .8}Q0 ${Y + 2.4} -14 ${Y + .8}z`, '#fffaf4'); P.f(`M-8 ${Y + 8}Q0 ${Y + 1.6} 8 ${Y + 8}z`, '#e07a78'); }); P.l(d, 1.1, L); P.k(-12, Y - 3.6, 0, Y - .4, 12.4, Y - 4.4, 1.6, L); if (lip) { P.k(-8, Y + 5.2, 0, Y + 10.6, 8, Y + 5, 2.4, lip); } else under(3, Y + 9.4); }
  if (k === 'laugh') { const d = `M-12 ${Y - 4.5}Q0 ${Y - 1.6} 12.500 ${Y - 5}Q10.500 ${Y + 11} .5 ${Y + 12}Q-9.500 ${Y + 11} -12 ${Y - 4.5}z`; P.f(d, red); P.clip(d, () => { P.f(`M-15 ${Y - 8}H15V${Y + .2}Q0 ${Y + 2.4} -15 ${Y + .2}z`, '#fffaf4'); P.f(`M-9 ${Y + 13}Q0 ${Y + 3} 9.500 ${Y + 13}z`, '#e07a78'); }); P.l(d, 1.5, L); }
  if (k === 'shout') { const d = `M-8 ${Y - 4}Q0 ${Y - 6} 8 ${Y - 4}Q9.500 ${Y + 8} 0 ${Y + 9.500}Q-9.500 ${Y + 8} -8 ${Y - 4}z`; P.f(d, red); P.clip(d, () => { P.f(`M-12 ${Y - 8}H12V${Y - 1.4}Q0 ${Y - .4} -12 ${Y - 1.4}z`, '#fffaf4'); P.f(`M-7 ${Y + 10}Q0 ${Y + 2} 7 ${Y + 10}z`, '#e07a78'); }); P.l(d, 1.5, L); }
  if (k === 'grin') { const d = `M-12 ${Y - 4.4}Q0 ${Y + .6} 13 ${Y - 6}Q11 ${Y + 4.6} 1 ${Y + 5.6}Q-9 ${Y + 5} -12 ${Y - 4.4}z`; P.f(d, '#fffaf4'); P.clip(d, () => { P.k(-13, Y + .2, 0, Y + 4, 14, Y - 1, 1.1, L, .8); [-7.5, -3.6, .4, 4.4, 8.4].forEach(x => P.l(`M${x} ${Y - 6}V${Y + 7}`, .55, L, .5)); }); P.l(d, 1.6, L); P.k(-13.6, Y - 6.4, -14.4, Y - 4, -12.6, Y - 2, 1, INK, .6); P.k(14.6, Y - 8, 15.4, Y - 5.6, 13.6, Y - 3.6, 1, INK, .6); }
}
export const EX = { // สีหน้า: ตา คิ้ว ปาก
  happy: { eye: 'happy', brow: 'soft', mouth: 'smile' }, laugh: { eye: 'happy', brow: 'up', mouth: 'laugh' }, evil: { eye: 'narrow', brow: 'angry', mouth: 'grin' }, fierce: { eye: 'narrow', brow: 'angry', mouth: 'shout' }, focus: { eye: 'narrow', brow: 'stern', mouth: 'frown' }, sly: { eye: 'narrow', brow: 'up', mouth: 'smirk' }, serene: { eye: 'shut', brow: 'soft', mouth: 'soft' }, proud: { eye: 'open', brow: 'up', mouth: 'smile' }, glare: { eye: 'wide', brow: 'angry', mouth: 'smirk' },
};
export function face(c, ex) {
  const k = canvas(FACE[0] * 100 * FS, FACE[1] * 100 * FS), x = k.getContext('2d'), P = pen(x), sk = c.s, sd = hex(tone(sk, -.34)), old = c.age > 1;
  x.setTransform(FS, 0, 0, FS, k.width / 2, k.height / 2);
  // แก้มระเรื่อและเงาจมูก
  P.flip(() => { const g = x.createRadialGradient(24, 23, 0, 24, 23, 12); g.addColorStop(0, `rgba(236,104,92,${c.f || c.cheek ? .24 : .1})`); g.addColorStop(1, 'rgba(236,104,92,0)'); x.fillStyle = g; x.fillRect(8, 8, 36, 30); });
  if ((c.f || c.cheek) && ex.eye === 'happy') P.flip(() => [0, 3.4, 6.8].forEach(d => P.k(20.5 + d, 24, 19.4 + d, 25.6, 18.6 + d, 27.4, 1, '#d8605c', .8)));
  P.f(c.f ? 'M.5 20Q3.600 21.600 3 24.400Q.6 25.600 -2.400 24.600Q.8 23.400 .5 20z' : 'M.8 15Q4.800 20 4.800 24.400Q1.600 26.600 -3 25.200Q1.600 22.600 .8 15z', sd, c.f ? .5 : .6);
  P.k(-3, 24.6, -.4, 26.6, 2.6, 24.6, c.f ? 1.3 : 1.7, '#5a2a26', .9); if (!c.f) P.k(1.6, 4, 3.6, 11, 4.6, 20, .9, '#5a2a26', .5);
  if (c.beard) P.f(c.beard === 'shadow' ? 'M-36 22Q-34 52 -14 62Q0 67 14 62Q34 52 36 22Q26 36 14 33Q0 29 -14 33Q-26 36 -36 22z' : 'M0 0z', hex(c.bc), .2);
  if (old || c.lines) P.flip(() => { P.k(9.6, 27.5, 14.8, 33, 14.4, 40, 1.2, INK, .6); P.k(33.5, 9, 37, 10.4, 39.6, 9.4, .9, INK, .55); P.k(33.5, 12, 36.6, 14.4, 38.8, 14.8, .9, INK, .5); });
  if (old) { P.k(-14, -30, 0, -32.6, 14, -30, 1, INK, .45); P.k(-10, -35, 0, -37, 11, -35, .9, INK, .35); }
  if (c.gaunt) P.flip(() => { P.f('M37 14Q28 26 24 44Q36 38 40 20z', sd, .55); P.f('M10 -2Q22 -6 33 4Q34 18 20 17Q10 14 10 -2z', '#4a2540', .28); });
  if (c.shade) P.flip(() => P.f('M10.500 -3Q22 -12 36 -3Q30 -2 31 2Q20 -8 10.500 1z', hex(c.shade), .75));
  if (c.scar) { P.k(14, -20, 19, 2, 25, 24, 1.9, '#9c3f3c', .9); P.k(16.5, -8, 18.5, -8.6, 21, -10, 1, '#9c3f3c', .8); P.k(20.5, 14, 23, 13.4, 25.5, 12, 1, '#9c3f3c', .8); }
  P.flip(s => { x.save(); x.translate(c.ex || 18.6, 3.4); x.scale(1.02, 1.02); if (!(c.patch && s > 0)) { eye(P, c, ex, s); } x.translate(0, c.eye === 'old' ? 1.6 : 0); brow(P, c, ex.brow, s); x.restore(); });
  if (c.mole) P.f('M27 25.500m-1.200 0a1.200 1.200 0 1 0 2.400 0a1.200 1.200 0 1 0 -2.400 0z', INK);
  if (c.patch) { P.f('M8 -6Q22 -10 36 -2Q34 16 22 19Q10 16 8 -6z', '#2a2026'); P.l('M-46 -34L10 -5M34 -1L48 8', 2.6, '#2a2026'); P.k(12, -3, 22, -7, 32, 0, 1.4, '#7a6a70', .8); }
  if (c.tear) P.f('M25 17l2.600 5.400q-2.600 3.600 -5.200 0z', hex(c.tear));
  if (c.rune) P.f('M0 -36l3.400 6 -3.400 6 -3.400 -6z', hex(c.rune));
  if (!c.mask) { x.save(); x.translate(0, -5.4); x.scale(1.16, 1.16); mouth(P, c, ex.mouth); x.restore(); }
  return k;
}

// ---------- ลายเสื้อผ้า ----------
// พิกัด: โคนคอ = 0,0 หน่วย 1/100, x -80..80, y -20..290; ครึ่งซ้ายของภาพ = ด้านหน้า ครึ่งขวา = ด้านหลัง
export const CLOTH = [1.7, 3.1], CS = 4;
const fold = (P, l) => l.forEach(a => P.k(...a));
const belt = (P, y, h, c, b = 0xecc87a) => { P.f(`M-80 ${y}Q0 ${y + 9} 80 ${y}V${y + h}Q0 ${y + h + 9} -80 ${y + h}z`, hex(c)); P.l(`M-80 ${y}Q0 ${y + 9} 80 ${y}`, 1.8); P.l(`M-80 ${y + h}Q0 ${y + h + 9} 80 ${y + h}`, 1.8); if (b) { P.f(`M-9 ${y + 1.500}h18v${h + 6}h-18z`, hex(b)); P.l(`M-9 ${y + 1.500}h18v${h + 6}h-18z`, 1.8); P.l(`M-4 ${y + 6}h8v${h - 3}h-8z`, 1.5); } };
const skinV = (P, c, d) => { P.f(d, hex(c.s)); P.clip(d, () => { if (c.f) { P.k(-5, 22, -20, 18, -38, 24, 1.5, '#6a3430', .85); P.k(5, 22, 20, 18, 38, 24, 1.5, '#6a3430', .85); P.k(-4, 23, -2.500, 27, -1.500, 31, 1.2, '#6a3430', .7); } else { P.k(-4, 20, -18, 15, -34, 20, 1.6, '#6a3430', .8); P.k(4, 20, 18, 15, 34, 20, 1.6, '#6a3430', .8); P.k(-2, 30, 0, 42, 0, 60, 1.2, '#6a3430', .55); } P.x.globalCompositeOperation = 'destination-out'; P.f('M-90 -30H90V90H-90z', '#000', .3); P.x.globalCompositeOperation = 'source-over'; }); P.l(d, 1.8); };
const skirt = (P, y, m = 1) => fold(P, [[-8, y, -16, y + 60, -30, y + 125, 2.4], [10, y, 14, y + 50, 24, y + 125, 2.2], [-30, y, -44, y + 50, -58, y + 120, 2.2], [32, y, 46, y + 60, 60, y + 120, 2.4], [2, y + 14, 0, y + 60, -4, y + 110, 1.6]].slice(0, 5 * m));
const WEAR = {
  robe(P, c) {
    skinV(P, c, 'M-22 -20L-20 0L0 34L20 0L22 -20z');
    const inn = 'M-30 -10L0 86L30 -10L20 -4L0 34L-20 -4z'; P.f(inn, hex(c.in)); P.l(inn, 1.6); P.k(0, 36, -2, 58, 0, 84, 1.3);
    P.s('M-80 60Q-52 84 -40 130Q-48 110 -80 104z'); P.s('M80 50Q50 84 34 160Q60 110 80 100z'); P.s('M8 96Q26 74 40 40Q36 90 14 150z', .34);
    const a = 'M-44 -20L-30 -14Q-22 40 14 118L2 132Q-40 60 -44 -20z', b = 'M44 -20L30 -14Q24 40 -18 122L-6 136Q40 60 44 -20z';
    P.f(a, hex(c.t)); P.l(a, 1.8); P.f(b, hex(c.t)); P.s('M38 0Q30 60 -10 130L-6 136Q40 60 44 -20z', .28); P.l(b, 1.8); P.l('M37 -10Q30 46 -8 122', .9, INK, .55); P.l('M-37 -10Q-30 40 0 104', .9, INK, .55);
    belt(P, 158, 22, c.t2, 0); P.k(-60, 170, 0, 180, 60, 168, 1.4); P.f('M-7 160Q8 156 10 172Q8 188 -8 184Q-14 170 -7 160z', hex(c.t2)); P.l('M-7 160Q8 156 10 172Q8 188 -8 184Q-14 170 -7 160z', 1.8); const r = 'M-4 184L-16 262L-2 256L2 186zM4 184L18 254L26 246L10 182z'; P.f(r, hex(c.t2)); P.l(r, 1.7);
    fold(P, [[-52, 152, -46, 120, -60, 74, 2.4], [54, 152, 52, 118, 62, 80, 2.4], [-34, 154, -24, 128, -30, 100, 1.8], [38, 154, 32, 132, 40, 104, 1.8]]); skirt(P, 188);
  },
  tunic(P, c) {
    skinV(P, c, 'M-21 -20L-21 -2Q-14 8 0 44Q14 8 21 -2L21 -20z');
    P.l('M-26 -8Q-16 12 -2 48M26 -8Q16 12 2 48', 5.4, hex(c.t)); P.l('M-28.500 -8Q-18 13 -2 51M28.500 -8Q18 13 2 51M-22 -8Q-13 10 0 42Q13 10 22 -8', 1.4); [[14, 9], [25, 5.5], [35, 3]].forEach(([y, w]) => P.l(`M${-w} ${y}L${w} ${y + 6}M${w} ${y}L${-w} ${y + 6}`, 1.3, '#3a241c'));
    P.s('M-80 50Q-54 78 -46 150Q-60 110 -80 100z'); P.s('M80 44Q48 74 36 156Q60 110 80 96z'); P.s('M-16 156Q-28 128 -20 92Q-10 126 6 156z', .3);
    fold(P, [[-56, 40, -44, 60, -26, 66, 2], [56, 40, 44, 62, 24, 70, 2.2], [-60, 62, -50, 84, -34, 90, 1.7], [-50, 156, -44, 128, -54, 96, 2.4], [48, 156, 44, 128, 56, 90, 2.4], [-22, 156, -14, 138, -20, 112, 1.7], [22, 156, 14, 134, 20, 116, 1.7]]);
    if (c.em) { P.l('M0 72V140M-20 92H20', 11, INK); P.l('M0 72V140M-20 92H20', 7.6, hex(c.em)); }
    belt(P, 160, 17, c.t2); P.f('M4 182L-2 238L8 246L14 186z', hex(c.t2)); P.l('M4 182L-2 238L8 246L14 186z', 1.7); skirt(P, 186); P.s('M20 184Q30 230 60 290H30Q18 236 12 188z', .28);
  },
  plate(P, c) {
    const m = c.pl, hi = hex(tone(m, .6)), lo = hex(tone(m, -.32));
    P.f('M-90 -20H90V178H-90z', hex(m)); skinV(P, c, 'M-40 -24L-30 -20Q-26 14 0 22Q26 14 30 -20L40 -24z'); P.f('M80 -20V178H26Q52 120 40 60Q34 20 40 -20z', lo, .8); P.f('M-54 34Q-62 88 -44 140Q-40 88 -38 30z', hi, .95); P.f('M-32 26Q-34 70 -28 110Q-26 66 -26 24z', hi, .8); P.f('M10 60Q18 90 8 140Q4 96 2 62z', lo, .7);
    P.l('M-30 -20Q-26 14 0 22Q26 14 30 -20', 9, hex(c.t)); P.l('M-35 -20Q-30 18 0 27Q30 18 35 -20M-25 -20Q-21 9 0 17Q21 9 25 -20', 1.6);
    P.l('M0 27Q3 90 0 176', 1.7); P.l('M-80 96Q-50 118 -4 112M80 96Q50 118 4 112', 1.8); P.l('M-80 100Q-50 122 -4 116', .9, hi);
    P.l('M-70 146Q0 162 70 146M-74 170Q0 186 74 170', 1.7); [-46, -26, 26, 46].forEach(x => P.f(`M${x} 132a2.600 2.600 0 1 0 .1 0z`, INK));
    if (c.em) { P.f('M0 44L15 58Q15 82 0 96Q-15 82 -15 58z', hex(c.em)); P.l('M0 44L15 58Q15 82 0 96Q-15 82 -15 58z', 1.8); P.l('M0 52V88M-8 64H8', 2.4, hex(c.t)); }
    P.f('M-90 176Q0 192 90 176V310H-90z', hex(c.r)); if (c.t3 !== undefined) { P.f('M-24 184H24V310H-24z', hex(c.t3)); P.l('M-24 184V310M24 184V310', 1.8); }
    belt(P, 176, 14, c.t2); skirt(P, 198); P.s('M20 194Q30 240 60 300H30Q18 246 12 198z', .28);
  },
  coat(P, c) {
    skinV(P, c, 'M-20 -20L-19 0Q0 16 19 0L20 -20z');
    const inn = 'M-28 -12Q-20 6 0 14Q20 6 28 -12L24 130L6 176L-14 150L-30 40z'; P.f(inn, hex(c.in)); P.s('M8 20Q26 30 24 130L6 176Q16 90 8 20z', .3); P.l('M-24 -8Q0 20 24 -8', 1.6); fold(P, [[-14, 34, -4, 60, -10, 96, 1.6], [6, 60, 0, 90, 6, 126, 1.6]]); [44, 72, 100, 128].forEach(y => { P.f(`M0 ${y}a2.800 2.800 0 1 0 .1 0z`, hex(c.t)); P.l(`M0 ${y}a2.800 2.800 0 1 0 .1 0z`, 1); });
    P.l('M-27 -4Q-34 60 -12 160M27 -4Q34 60 8 176', 1.9);
    const a = 'M-34 -20L-48 34L-34 40L-40 50L-14 100Q-26 40 -26 -8z', b = 'M34 -20L50 34L35 40L42 50L14 104Q28 40 26 -8z'; P.s('M-52 38L-36 46L-42 56L-14 108L-14 100L-40 50z', .5); P.f(a, hex(c.r)); P.f(b, hex(c.r)); P.f(a, hex(tone(c.r, .12))); P.f(b, hex(tone(c.r, .05))); P.l(a, 1.9); P.l(b, 1.9); P.l('M-36 -10L-45 31M36 -10L46 31', .9, INK, .5);
    P.s('M-80 50Q-54 78 -46 150Q-60 110 -80 100z'); P.s('M80 44Q50 74 38 156Q60 110 80 96z');
    fold(P, [[-58, 44, -52, 66, -44, 74, 2], [58, 44, 54, 66, 46, 74, 2], [-52, 160, -46, 128, -58, 92, 2.4], [50, 160, 46, 128, 58, 92, 2.4]]); P.l('M-60 104h22v3h-22z', 1.6); [[-25, 116], [-20, 138], [24, 116], [20, 138]].forEach(([x, y]) => { P.f(`M${x} ${y}m-3.400 0a3.400 3.400 0 1 0 6.800 0a3.400 3.400 0 1 0 -6.800 0z`, hex(c.t)); P.l(`M${x} ${y}m-3.400 0a3.400 3.400 0 1 0 6.800 0a3.400 3.400 0 1 0 -6.800 0z`, 1.4); });
    P.l('M-12 160Q-20 220 -34 290M8 176Q18 230 34 290', 1.9); P.f('M-12 160L8 176L34 290H-34z', hex(tone(c.r, -.45))); fold(P, [[-40, 170, -50, 220, -64, 286, 2.2], [36, 176, 48, 226, 64, 286, 2.2]]);
  },
  gown(P, c) {
    const d = c.high ? 'M-15 -20L-18 -4Q0 8 18 -4L15 -20z' : 'M-46 -20L-52 26Q-34 50 -16 47Q-6 46 0 56Q6 46 16 47Q34 50 52 26L46 -20z';
    skinV(P, c, d); if (!c.high) { P.l('M-53 26Q-34 51 -16 48Q-6 47 0 57Q6 47 16 48Q34 51 53 26', 6.4, INK); P.l('M-53 26Q-34 51 -16 48Q-6 47 0 57Q6 47 16 48Q34 51 53 26', 3.4, hex(c.t)); } else { P.l('M-22 -14Q-20 -2 0 6Q20 -2 22 -14', 6.4, INK); P.l('M-22 -14Q-20 -2 0 6Q20 -2 22 -14', 3.4, hex(c.t)); }
    P.s('M-70 70Q-46 104 -36 160Q-52 130 -80 120z'); P.s('M70 64Q44 100 30 166Q54 130 80 116z'); P.k(-32, 84, -22, 98, -8, 94, 1.6); P.k(32, 84, 22, 98, 8, 94, 1.6);
    if (c.lace) { P.f('M-13 60L0 58L13 60L9 160H-9z', hex(c.in)); P.l('M-13 60L-9 160M13 60L9 160', 1.7); for (let y = 68; y < 152; y += 15) P.l(`M${-12.5 + (y - 60) * .035} ${y}L${11 - (y - 60) * .03} ${y + 12}M${12.5 - (y - 60) * .035} ${y}L${-11 + (y - 60) * .03} ${y + 12}`, 1.6, hex(c.t)); } else P.k(0, 62, 1.5, 100, 0, 156, 1.4);
    P.k(-30, 64, -26, 110, -20, 158, 1.5); P.k(30, 64, 26, 110, 20, 158, 1.5);
    fold(P, [[-44, 154, -38, 132, -46, 106, 2], [44, 154, 38, 132, 46, 104, 2]]);
    P.f('M-80 158Q0 192 80 158V174Q0 208 -80 174z', hex(c.t)); P.l('M-80 158Q0 192 80 158M-80 174Q0 208 80 174', 1.8); P.f('M0 172l7 9 -7 9 -7 -9z', hex(c.gem || c.in)); P.l('M0 172l7 9 -7 9 -7 -9z', 1.5); skirt(P, 194); P.s('M14 200Q24 250 56 300H20Q12 250 8 204z', .28); P.s('M-34 194Q-52 240 -80 270V300H-56Q-40 250 -28 200z', .22);
  },
  wrap(P, c) {
    P.f('M-90 -20H90V20Q0 60 -90 20z', hex(tone(c.r, .1))); P.l('M-60 10Q-10 46 30 14M-50 -4Q0 30 46 0M-64 26Q-10 62 60 22', 1.7);
    P.s('M-80 60Q-52 84 -40 160Q-52 116 -80 110z'); P.s('M80 50Q50 84 34 160Q60 110 80 100z');
    [['M-64 24L52 176', 9], ['M66 30L-48 170', 8]].forEach(([d, w]) => { P.l(d, w + 3); P.l(d, w, hex(c.t2)); }); [[-34, 63], [-8, 97], [20, 134]].forEach(([x, y]) => { P.f(`M${x - 5} ${y - 7}h10v15h-10z`, hex(c.t)); P.l(`M${x - 5} ${y - 7}h10v15h-10z`, 1.6); });
    fold(P, [[-52, 156, -46, 124, -58, 88, 2.2], [52, 156, 48, 122, 58, 86, 2.2], [-20, 156, -12, 136, -18, 116, 1.6]]); belt(P, 164, 18, c.t2, 0xa9b0b4); skirt(P, 192); P.s('M20 190Q30 236 60 296H30Q18 242 12 194z', .3);
  },
  motley(P, c) {
    P.f('M0 -20H90V310H0z', hex(c.r2)); P.l('M0 -20V310', 1.8); const q = (x, y, k) => { P.f(`M${x} ${y - 21}l13 21 -13 21 -13 -21z`, k); P.l(`M${x} ${y - 21}l13 21 -13 21 -13 -21z`, 1.5); };
    [[-46, 60], [-20, 60], [-33, 102], [-46, 144], [-20, 144]].forEach(([x, y]) => q(x, y, hex(c.r2))); [[46, 60], [20, 60], [33, 102], [46, 144], [20, 144]].forEach(([x, y]) => q(x, y, hex(c.r)));
    [40, 80, 120].forEach(y => { P.f(`M0 ${y}m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z`, hex(c.t)); P.l(`M0 ${y}m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z`, 1.6); }); P.s('M-80 50Q-54 78 -46 150Q-60 110 -80 100z'); P.s('M80 44Q50 74 38 156Q60 110 80 96z');
    belt(P, 164, 13, c.t2); skirt(P, 188); P.s('M20 184Q30 230 60 290H30Q18 236 12 188z', .28);
  },
};
export function cloth(raw) {
  const c = { ...raw }; for (const k of ['r', 'r2', 't', 't2', 't3', 'in', 'pl', 'em', 'gem']) if (c[k] !== undefined) c[k] = tune(c[k]);
  const w = CLOTH[0] * 100 * CS, h = CLOTH[1] * 100 * CS, k = canvas(w * 2, h), x = k.getContext('2d'), P = pen(x), l0 = P.l, k0 = P.k;
  P.l = (d, q, ...r) => l0(d, q > 3 ? q : q * .72, ...r); P.k = (a, b, d, e, f, g, q = 2, ...r) => k0(a, b, d, e, f, g, q * .78, ...r);
  x.fillStyle = hex(c.r); x.fillRect(0, 0, w * 2, h);
  x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.setTransform(CS, 0, 0, CS, w / 2, 20 * CS); WEAR[c.wear](P, c); x.restore();
  x.save(); x.beginPath(); x.rect(w, 0, w, h); x.clip(); x.setTransform(CS, 0, 0, CS, w * 1.5, 20 * CS); // หลัง
  if (c.wear === 'plate') { P.f('M-90 -20H90V178H-90z', hex(c.pl)); P.l('M0 -20V176M-70 100Q0 120 70 100', 1.7); }
  fold(P, [[0, 10, 3, 80, 0, 150, 1.5], [-50, 40, -30, 80, -36, 140, 2], [50, 40, 30, 80, 36, 140, 2]]); belt(P, 162, 16, c.t2 ?? c.t, 0); skirt(P, 186); x.restore();
  return k;
}

// ---------- ลายเส้นผม ----------
export function strands(c, hi) {
  const k = canvas(128, 256), x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256), b = hex(c), P = pen(x);
  g.addColorStop(0, hex(tone(c, -.26))); g.addColorStop(.2, hex(tone(c, -.06))); g.addColorStop(.3, b); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  // แถบแสงบนผม ปลายแหลมเรียบ ไม่เยอะ
  P.f('M6 82Q20 62 34 80Q46 60 62 78Q76 58 92 80Q106 64 122 82L112 104Q104 90 94 102Q82 84 66 100Q50 82 36 102Q24 88 14 104z', hex(hi ?? tone(c, .34)), .62);
  P.k(40, 20, 34, 120, 52, 236, 3.4, hex(tone(c, -.4)), .6); P.k(92, 40, 98, 130, 76, 246, 3, hex(tone(c, -.4)), .5); P.k(66, 100, 60, 170, 64, 250, 2.2, hex(tone(c, -.4)), .4);
  return k;
}
