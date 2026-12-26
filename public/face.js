// วาดใบหน้าและลายเสื้อผ้าลง canvas ด้วยเส้นหมึกแบบเว็บตูน แล้วนำไปแปะบนหุ่น 3D
import { T, tune } from './toon.js';
import { tile } from './pattern.js';

const INK = '#14121d';
const canvas = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };
export const hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
// ผสมสี: k<0 เข้มลง (เอียงไปทางม่วง) k>0 สว่างขึ้น
export const tone = (c, k) => { const a = [c >> 16 & 255, c >> 8 & 255, c & 255], b = k < 0 ? [18, 12, 34] : [255, 250, 240], t = Math.abs(k); return (a.map((v, i) => Math.round(v + (b[i] - v) * t))).reduce((s, v) => s << 8 | v, 0); };
export function texture(k) { const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

function pen(x) {
  const P = {
    x,
    f: (d, c, a = 1) => { x.globalAlpha = a; x.fillStyle = c; x.fill(new Path2D(d)); x.globalAlpha = 1; },
    l: (d, w = 1.6, c = INK, a = 1) => { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(d)); x.globalAlpha = 1; },
    // เส้นพู่กัน: หนาตรงกลาง ปลายเรียว
    k: (x0, y0, cx, cy, x1, y1, w = 2, c = INK, a = 1) => { const n = 14, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1; let dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy); const l = Math.hypot(dx, dy) || 1, h = w / 2 * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t * .88)), .8); A.push([px - dy / l * h, py + dx / l * h]); B.unshift([px + dy / l * h, py - dx / l * h]); } x.globalAlpha = a; x.fillStyle = c; x.beginPath(); A.concat(B).forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.globalAlpha = 1; },
    // เส้นสมมาตร เรียวสองปลายเท่ากัน
    m: (x0, y0, cx, cy, x1, y1, w = 1.4, c = INK, a = 1) => { const n = 16, A = [], B = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, px = u * u * x0 + 2 * u * t * cx + t * t * x1, py = u * u * y0 + 2 * u * t * cy + t * t * y1, dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), l = Math.hypot(dx, dy) || 1, h = w / 2 * Math.max(.12, Math.sin(Math.PI * t)) ** .6; A.push([px - dy / l * h, py + dx / l * h]); B.unshift([px + dy / l * h, py - dx / l * h]); } x.globalAlpha = a; x.fillStyle = c; x.beginPath(); A.concat(B).forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill(); x.globalAlpha = 1; },
    s: (d, a = .42) => { x.globalCompositeOperation = 'multiply'; P.f(d, '#6a6a9c', a); x.globalCompositeOperation = 'source-over'; },
    clip: (d, f) => { x.save(); x.clip(new Path2D(d)); f(); x.restore(); },
    flip: f => { f(1); x.save(); x.scale(-1, 1); f(-1); x.restore(); },
  };
  return P;
}

// ---------- ใบหน้า ----------
// พิกัด: กลางหัว = 0,0 หน่วย 1/100, x -55..55, y -72..72 (ลงล่างเป็นบวก)
export const FACE = [1.1, 1.44], FS = 5;
// เงาผิวโทนอุ่น k = 1 เงาปกติ
export const skinShade = (c, k = 1) => [[16, .84], [8, .66], [0, .6]].reduce((v, [b, m]) => v | Math.round((c >> b & 255) * (1 - (1 - m) * k)) << b, 0);
// w ครึ่งกว้าง, up/lo ความสูงเปลือกตาบน/ล่าง, tl ระดับหางตา, rx/ry ม่านตา, iy กลางม่านตา
const EYE = {
  m: { w: 11, up: 7, lo: 4.8, tl: -2.6, rx: 6.1, ry: 7.7, iy: -.8 }, sharp: { w: 11.8, up: 6.2, lo: 4, tl: -4.4, rx: 5.9, ry: 7.2, iy: -.8 }, round: { w: 10.8, up: 8.2, lo: 5.4, tl: -2, rx: 6.7, ry: 8.5, iy: -.9 },
  tired: { w: 11, up: 5.9, lo: 4.2, tl: -2, rx: 5.8, ry: 7, iy: -.6 }, old: { w: 10.6, up: 5.2, lo: 3.4, tl: -2, rx: 5.2, ry: 6.3, iy: -.6 }, slit: { w: 12, up: 5, lo: 3.1, tl: -4.8, rx: 5.5, ry: 6.5, iy: -.7 },
  f: { w: 11.4, up: 9.8, lo: 6.3, tl: -3.2, rx: 7.2, ry: 9.4, iy: -1.2 }, fsharp: { w: 12.2, up: 8.2, lo: 5, tl: -5.2, rx: 6.8, ry: 8.4, iy: -1 },
};
const LASH = '#14121d';
function eye(P, c, ex, s) {
  const x = P.x, e = EYE[c.eye], { w, tl } = e, f = c.f, sh = hex(skinShade(c.s, 1.15));
  if (ex.eye === 'happy') { // ตายิ้มโค้งขึ้น
    P.f(`M${-w} 3.200C${-w * .7} ${-3.500} ${-w * .3} -6.200 .5 -6.200C${w * .55} -6.200 ${w * .85} -2.500 ${w + (f ? 3.2 : 1.6)} ${f ? .4 : 2}C${w * .8} .2 ${w * .5} -2.800 .5 ${f ? -2.9 : -3.4}C${-w * .35} ${f ? -2.9 : -3.4} ${-w * .7} -.6 ${-w} 3.200z`, LASH);
    if (f) { P.k(w - 1.5, -.4, w + 1.6, -1.2, w + 3.8, -4.2, 1.2, LASH); P.k(w - 4.2, -3, w - 2, -4.6, w - .2, -7.6, 1.1, LASH); }
    P.m(-w * .68, -5.6, .5, -11, w * .86, -4.6, .9, sh); return;
  }
  if (ex.eye === 'shut') { P.f(`M${-w} .6C${-w * .5} 5.800 ${w * .4} 6.200 ${w + (f ? 2.8 : 1.4)} ${tl + 1.6}C${w * .5} ${3.6} ${-w * .4} ${3.2} ${-w} .6z`, LASH); if (f) { P.k(w - 2.5, 3, w, 3.6, w + 2.6, 3.4, 1.2, LASH); P.k(w - 6, 4.2, w - 4, 5.6, w - 2, 6.4, 1.1, LASH); } P.m(-w * .7, -2.6, .5, -4.4, w * .9, -2.4 + tl * .5, .9, sh); return; }
  const q = ex.eye === 'wide' ? 1.14 : ex.eye === 'narrow' ? .7 : 1, up = e.up * q, lo = e.lo * (q > 1 ? 1.1 : q < 1 ? .85 : 1);
  const top = (o, d = 0) => `C${-w * .82 - d} ${-up * .5 - o * .7} ${-w * .46} ${-up - o} 0 ${-up - o}C${w * .46} ${-up - o} ${w * .84} ${-up * .52 + tl * .32 - o * .9}`;
  const shape = `M${-w} 2.600${top(0)} ${w} ${tl}C${w * .88} ${lo * .7} ${w * .5} ${lo} ${w * .08} ${lo}C${-w * .42} ${lo} ${-w * .8} ${lo * .8} ${-w} 2.600z`;
  P.f(shape, c.glow ? hex(tone(c.ec, .78)) : '#fffaf5');
  P.clip(shape, () => {
    const cx = -.2 + (ex.look || 0) * s, cy = e.iy + (e.up - up) * .35, rx = e.rx * (ex.eye === 'wide' ? .92 : 1), ry = e.ry * (ex.eye === 'wide' ? .94 : 1), el = (X, Y, a, b2) => `M${X - a} ${Y}a${a} ${b2} 0 1 0 ${a * 2} 0a${a} ${b2} 0 1 0 ${-a * 2} 0z`;
    P.f(el(cx, cy, rx, ry), hex(tone(c.ec, -.58)));
    const g = x.createLinearGradient(0, cy - ry, 0, cy + ry); g.addColorStop(0, hex(tone(c.ec, -.5))); g.addColorStop(.42, hex(tone(c.ec, -.08))); g.addColorStop(1, hex(tone(c.ec, .5)));
    x.fillStyle = g; x.fill(new Path2D(el(cx, cy, rx - .8, ry - .8)));
    P.f(c.glow && (c.slit) ? `M${cx} ${cy - ry * .62}q${rx * .3} ${ry * .62} 0 ${ry * 1.24}q${-rx * .3} ${-ry * .62} 0 ${-ry * 1.24}z` : el(cx, cy, rx * .4, ry * .42), '#1c1a34');
    P.f(`M${cx - rx * .62} ${cy + ry * .34}Q${cx} ${cy + ry * .84} ${cx + rx * .62} ${cy + ry * .34}Q${cx} ${cy + ry * 1.24} ${cx - rx * .62} ${cy + ry * .34}z`, hex(tone(c.ec, .72)), .75);
    P.f(`M${-w - 2} ${-up - 6}H${w + 3}V${tl - .6}C${w * .7} ${-up * .4 + tl * .3} ${w * .4} ${-up * .66} 0 ${-up * .66}C${-w * .5} ${-up * .66} ${-w * .8} ${-up * .1} ${-w - 2} 2z`, '#6a5f92', .3);
    P.f(el(cx - rx * .38 * s, cy - ry * .36, rx * .34, ry * .3), '#fff'); P.f(el(cx + rx * .4 * s, cy + ry * .34, rx * .2, ry * .17), '#fff');
  });
  const lw = f ? 3.3 : 2.9, wg = f ? 4 : 2.6, wu = f ? 3 : 1.6;
  P.f(`M${-w - .4} 3.100${top(lw * .62, .4)} ${w + wg} ${tl - wu}Q${w + .9} ${tl + .3} ${w - .3} ${tl + 1.3}C${w * .8} ${-up * .42 + tl * .32 + lw * .2} ${w * .44} ${-up + lw * .5} 0 ${-up + lw * .42}C${-w * .44} ${-up + lw * .34} ${-w * .78} ${-up * .42 + .3} ${-w - .4} 3.100z`, LASH);
  if (f) { P.k(w - 1.2, tl - 1.8, w + 2, tl - 3.6, w + 4, tl - 7, 1.3, LASH); P.k(w - 4.4, -up * .72 + tl * .2, w - 2, -up * .9 + tl * .2, w + .2, -up - 2.4 + tl * .2, 1.1, LASH); }
  P.m(-w * .3, lo + .2, w * .5, lo + .3, w + .2, tl + 1.8, 1.5, LASH);
  P.m(-w * .76, -up * .82 - 2.6, -w * .02, -up * 1.1 - (f ? 5.4 : 4.4), w * .98, -up * .62 + tl * .5 - 2.4, 1.05, INK, .75);
  if (c.bag) P.m(-w * .7, lo + 2.6, 0, lo + 4.6, w * .8, lo + 1.8, .8, sh);
}
const BROW = { calm: [1, -1.6, .2], stern: [3, -1.2, -1.8], soft: [-.3, -2.1, 1.7], angry: [3.8, -.6, -2.4], up: [-1.2, -3.8, -1], worry: [-3, -2, 2.4] };
function brow(P, c, k) {
  const [a, m, b] = BROW[k], t = c.f ? 2.4 : c.bw || 4.8, y = c.f ? -17.2 : -13.8, u = t / 2;
  P.f(`M-10.600 ${y + a - u * .55}C-6.500 ${y + a * .6 + m * .3 - u * 1.05} -.5 ${y + m - u} 4 ${y + m - u}C8.500 ${y + m - u * .9} 12 ${y + b - .8} 15 ${y + b + 1.4}C11.500 ${y + b + .5} 8 ${y + m + u * .95} 4 ${y + m + u}C-.5 ${y + m + u * 1.05} -6 ${y + a * .6 + m * .3 + u * .95} -10.200 ${y + a + u * .75}Q-11.300 ${y + a + u * .1} -10.600 ${y + a - u * .55}z`, hex(c.bc), .94);
}
function mouth(P, c, k) {
  const lip = c.lip && hex(c.lip), Y = 0, L = c.f ? '#5c1f2a' : '#3a1a1c', red = '#a8444a', sh = hex(skinShade(c.s, 1.1));
  const under = (w = 5, y = Y + 5.4) => P.m(-w, y, 0, y + 1.5, w, y, 1, sh, .9);
  const W = c.f ? 6.9 : 8.2, up = { soft: -1.3, flat: .1, frown: 1.4, smirk: -.4 }[k];
  if (up !== undefined) {
    const r = k === 'smirk' ? -2.6 : up;
    if (lip) { P.f(`M${-W + .4} ${Y + up}Q-4 ${Y - 2.5} -1.400 ${Y - 2.9}Q0 ${Y - 2.1} 1.400 ${Y - 2.9}Q4 ${Y - 2.5} ${W - .4} ${Y + r}Q3.500 ${Y + 1.7} 0 ${Y + .6}Q-3.500 ${Y + 1.7} ${-W + .4} ${Y + up}z`, lip, .78); P.f(`M${-W + 1.2} ${Y + up * .5 + .4}Q0 ${Y + 1.8} ${W - 1.2} ${Y + r * .5 + .4}Q3.800 ${Y + 4.900} 0 ${Y + 4.900}Q-3.800 ${Y + 4.900} ${-W + 1.2} ${Y + up * .5 + .4}z`, lip, .72); P.f(`M-2.600 ${Y + 2.700}q2.600 1.300 5.200 0q-2.600 2 -5.200 0z`, '#fff', .5); }
    P.l(`M${-W} ${Y + up}C${-W * .55} ${Y + 1.1} -2 ${Y + 1.1} 0 ${Y + .75}C2 ${Y + 1.1} ${W * .55} ${Y + (r < -2 ? .4 : 1.1)} ${W} ${Y + r}`, 1, L); P.m(-3.4, Y + 1, 0, Y + .7, 3.4, Y + 1, 1.2, L);
    P.m(-W - .5, Y + up - 1, -W - .1, Y + up, -W + .4, Y + up + .7, .9, L, .7); P.m(W + .5, Y + r - 1, W + .1, Y + r, W - .4, Y + r + .7, .9, L, .7);
    if (!lip) under(3.3, Y + 5.4);
  }
  if (k === 'smile') { const d = `M-10.500 ${Y - 3}Q0 ${Y - .8} 11 ${Y - 3.6}Q8 ${Y + 6.6} .5 ${Y + 7}Q-7.500 ${Y + 6.6} -10.500 ${Y - 3}z`; P.f(d, red); P.clip(d, () => { P.f(`M-14 ${Y - 6}H14V${Y + .8}Q0 ${Y + 2.4} -14 ${Y + .8}z`, '#fffaf4'); P.f(`M-8 ${Y + 8}Q0 ${Y + 1.6} 8 ${Y + 8}z`, '#e07a78'); }); P.l(d, 1.1, L); P.k(-12, Y - 3.6, 0, Y - .4, 12.4, Y - 4.4, 1.6, L); if (lip) { P.k(-8, Y + 5.2, 0, Y + 10.6, 8, Y + 5, 2.4, lip); } else under(3, Y + 9); }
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
  const m = !c.f, ES = m ? c.age > 1 ? 1.04 : 1.14 : 1.08, NY = m ? 24.4 : 23.6, MY = m ? 37 : 35.2, EY = m ? -1 : 1.2, sh = hex(skinShade(sk)), sd2 = hex(skinShade(sk, 1.7));
  P.flip(() => { x.save(); x.translate(m ? 23 : 23.5, m ? 17 : 17.5); x.scale(1, .62); const g = x.createRadialGradient(0, 0, 0, 0, 0, 11.5), al = m ? c.cheek ? .22 : .09 : .24; g.addColorStop(0, `rgba(238,112,98,${al})`); g.addColorStop(.55, `rgba(238,112,98,${al * .6})`); g.addColorStop(1, 'rgba(238,112,98,0)'); x.fillStyle = g; x.fillRect(-14, -14, 28, 28); x.restore(); });
  if (c.f || c.cheek) P.flip(() => [0, 3, 6].forEach(d => P.m(20.8 + d, 15.2, 19.9 + d, 16.6, 19.2 + d, 18.2, .8, '#e2746a', ex.eye === 'happy' ? .85 : .5)));
  // จมูก: เงาปลายจมูกเล็ก ๆ กับรูจมูก สันจมูกจาง ๆ
  if (m) { P.f(`M2.400 ${NY - 7.5}Q5.700 ${NY - 2.4} 4.700 ${NY - .3}Q2 ${NY + 1.1} -.4 ${NY + .3}Q3 ${NY - 2} 2.400 ${NY - 7.5}z`, sh, .8); P.m(-3.6, NY - .2, -2.6, NY + 1, -1.2, NY + .7, 1, sd2); P.m(1.2, NY + .7, 2.8, NY + 1, 4, NY - .4, 1.1, sd2); P.m(3.4, -6, 2, 1, 2.8, 7, .9, sh, .6); }
  else { P.f(`M1 ${NY - 4}Q3 ${NY - 1.4} 2.300 ${NY - .4}Q.8 ${NY + .5} -.8 ${NY}Q1.400 ${NY - 1.4} 1 ${NY - 4}z`, sh, .8); P.m(-1.9, NY - .1, 0, NY + 1, 1.9, NY - .1, .95, sd2); }
  if (c.beard) { const g = x.createLinearGradient(0, 26, 0, 40); g.addColorStop(0, hex(c.bc) + '00'); g.addColorStop(1, hex(c.bc) + '2e'); x.fillStyle = g; x.fill(new Path2D('M-40 24Q-34 56 -14 67Q0 71 14 67Q34 56 40 24Q26 36 13 34Q0 30 -13 34Q-26 36 -40 24z')); }
  if (old || c.lines) P.flip(() => { P.m(8.6, 27.5, 13.4, 32, 13, 39, 1, sh); P.m(31.5, 5, 34.6, 6.2, 37, 5.4, .8, sh); P.m(31.5, 8, 34.2, 10, 36.2, 10.4, .8, sh); });
  if (old) { P.m(-13, -30, 0, -32.4, 13, -30, .9, sh); P.m(-9, -35, 0, -36.8, 10, -35, .8, sh); }
  if (c.gaunt) P.flip(() => { P.f('M35 12Q28 26 22 46Q33 40 38 18z', sh, .7); });
  if (c.shade) P.flip(() => P.f('M8.500 -4Q19 -16 32.500 -6Q30 -3 30 -1Q20 -11 8.500 -1z', hex(c.shade), .5));
  if (c.scar) { P.m(12, -23, 18, -2, 25, 22, 2.6, '#8c3a35'); P.m(12.6, -21, 18.4, -2, 25, 20, 1, '#e9a08e'); if (c.scar > 1) { P.m(-34, 20, -26, 26, -15, 27, 2.4, '#8c3a35'); P.m(-28, 19, -27, 25, -25, 31, 1.6, '#8c3a35'); } }
  P.flip(s => { x.save(); x.translate(c.ex || (m ? 18.6 : 18.6), EY); x.scale(ES, ES); if (!(c.patch && s > 0)) eye(P, c, ex, s); brow(P, c, ex.brow); x.restore(); });
  if (c.mole) P.f('M24 24m-.9 0a.9 .9 0 1 0 1.800 0a.9 .9 0 1 0 -1.800 0z', '#5a3a3a');
  if (c.patch) { P.f('M8 -6Q22 -10 36 -2Q34 16 22 19Q10 16 8 -6z', '#2a2026'); P.l('M-46 -34L10 -5M34 -1L48 8', 2.6, '#2a2026'); P.k(12, -3, 22, -7, 32, 0, 1.4, '#7a6a70', .8); }
  if (c.tear) P.f('M25 17l2.600 5.400q-2.600 3.600 -5.200 0z', hex(c.tear));
  if (c.rune) P.f('M0 -36l3.400 6 -3.400 6 -3.400 -6z', hex(c.rune));
  if (c.dark) { x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, -30, 0, 44); g.addColorStop(0, 'rgba(16,12,22,.96)'); g.addColorStop(.62, 'rgba(16,12,22,.82)'); g.addColorStop(1, 'rgba(16,12,22,0)'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = g; x.fillRect(-56, -72, 112, 130); x.globalCompositeOperation = 'source-over'; }
  if (!c.mask) { x.save(); x.translate(0, MY); x.scale(m ? 1.04 : 1, m ? 1.04 : 1); mouth(P, c, ex.mouth); x.restore(); }
  return k;
}

// ---------- ลายเสื้อผ้า ----------
// พิกัด: โคนคอ = 0,0 หน่วย 1/100, x -80..80, y -20..290; ครึ่งซ้ายของภาพ = ด้านหน้า ครึ่งขวา = ด้านหลัง
export const CLOTH = [1.7, 3.1], CS = 4;
const fold = (P, l) => l.forEach(a => P.k(...a));
const edge = (P, d, w, c) => { P.l(d, w + 3.2, INK); P.l(d, w, hex(c)); };
const skinV = (P, c, d) => { P.f(d, hex(c.s)); P.clip(d, () => { const k = '#6a2f2c'; if (c.f) { P.m(-5, 22, -20, 18, -38, 24, 1.6, k, .9); P.m(5, 22, 20, 18, 38, 24, 1.6, k, .9); P.m(-4, 23, -2.5, 27, -1.5, 31, 1.2, k, .8); } else { P.m(-4, 20, -18, 15, -34, 20, 1.8, k, .9); P.m(4, 20, 18, 15, 34, 20, 1.8, k, .9); } P.x.globalCompositeOperation = 'destination-out'; P.f('M-90 -30H90V90H-90z', '#000', .3); P.x.globalCompositeOperation = 'source-over'; }); P.l(d, 2); };
const skirt = (P, y) => { fold(P, [[-8, y, -16, y + 60, -30, y + 125, 3], [10, y, 14, y + 50, 24, y + 125, 2.8], [-30, y, -44, y + 50, -58, y + 120, 2.8], [32, y, 46, y + 60, 60, y + 120, 3]]); P.s(`M16 ${y}Q26 ${y + 50} 60 ${y + 130}H30Q14 ${y + 60} 8 ${y}z`, .5); P.s(`M-34 ${y}Q-50 ${y + 50} -80 ${y + 110}V${y + 130}H-56Q-42 ${y + 60} -26 ${y}z`, .4); };
// ผ้าคาดเอวกับเชือกถัก
const obi = (P, y, h, c, cord, knot = 1) => { const d = `M-85 ${y}Q0 ${y + 10} 85 ${y}V${y + h}Q0 ${y + h + 10} -85 ${y + h}z`; P.f(d, hex(c)); P.s(`M20 ${y + 6}L85 ${y}V${y + h}L26 ${y + h + 8}z`, .45); P.l(d, 2.6); if (cord !== undefined) { edge(P, `M-85 ${y + h * .5}Q0 ${y + h * .5 + 10} 85 ${y + h * .5}`, 4.6, cord); if (knot) { const Y = y + h * .5 + 5; ['M0 0C-20 -14 -26 10 -4 4M0 0C20 -14 26 10 4 4M-2 4L-9 42M3 4L11 38'].forEach(q => { P.x.save(); P.x.translate(-6, Y); edge(P, q, 4, cord); P.x.restore(); }); P.f(`M-11 ${Y - 5}h10v11h-10z`, hex(cord)); P.l(`M-11 ${Y - 5}h10v11h-10z`, 1.8); } } };
// ตราหน้าอก
const CREST = {
  lion(P, a) { let d = ''; for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + Math.PI / 12; d += `${i ? 'L' : 'M'}${Math.sin(t) * 19} ${-Math.cos(t) * 19}L${Math.sin(u) * 13.5} ${-Math.cos(u) * 13.5}`; } P.l(d + 'z', 4, INK); P.f(d + 'z', hex(a)); P.f('M-9 -8Q0 -13 9 -8L8 4L3 11H-3L-8 4z', hex(tone(a, .45))); P.l('M-9 -8Q0 -13 9 -8L8 4L3 11H-3L-8 4zM-6 -3L-2 -1M6 -3L2 -1M0 -2V5M-3 5H3L0 8z', 1.5); },
  cross(P, a) { const d = 'M-5 -26H5L4 -5L20 -7V7L4 5L6 30H-6L-4 5L-20 7V-7L-4 -5z'; P.l(d, 4, INK); P.f(d, hex(a)); },
  sun(P, a) { for (let i = 0; i < 10; i++) { P.x.save(); P.x.rotate(i * Math.PI / 5); P.l('M-4 -12Q-1 -20 -3 -25Q6 -20 4 -12z', 3, INK); P.f('M-4 -12Q-1 -20 -3 -25Q6 -20 4 -12z', hex(a)); P.x.restore(); } const o = 'M-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0z'; P.l(o, 3, INK); P.f(o, hex(a)); P.l('M-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0z', 2); },
  crown(P, a) { const d = 'M-15 9L-18 -11L-8 -2L0 -16L8 -2L18 -11L15 9z'; P.l(d, 4, INK); P.f(d, hex(a)); P.l('M-14 4H14', 1.6); P.l('M-15 14H15', 4, hex(a)); },
  dragon(P, a) { const d = 'M-14 14C-22 -4 -6 -20 6 -14C14 -10 8 0 0 0C-8 0 -8 10 2 14C12 18 20 8 16 0L22 4L20 -10L10 -20L-2 -22C-22 -20 -28 6 -14 14z'; P.l(d, 4, INK); P.f(d, hex(a)); P.f('M8 -16l3 2 -3 2z', INK); },
};
const crest = (P, k, y, c, s = 1) => { P.x.save(); P.x.translate(0, y); P.x.scale(s, s); CREST[k](P, c); P.x.restore(); };
const steel = (P, c, y0 = -20, y1 = 200) => { const x = P.x, m = c.pl, g = x.createLinearGradient(-62, 40, 62, 60); g.addColorStop(0, hex(tone(m, .34))); g.addColorStop(.4, hex(m)); g.addColorStop(1, hex(tone(m, -.34))); x.fillStyle = g; x.fillRect(-90, y0, 180, y1 - y0); };
const breast = (P, c) => { // แผ่นอก: ไฮไลต์คม เส้นหมึกหนา
  const m = c.pl; steel(P, c); if (c.scale) { P.p('M-90 20H90V200H-90z', 'scale', .3); P.s('M34 -20H90V200H20Q56 120 34 -20z', .5); }
  P.f('M-50 42Q-54 74 -38 95Q-24 104 -12 100Q-32 86 -36 64Q-38 48 -33 36z', hex(tone(m, .85)), c.scale ? .25 : .9); P.f('M-43 116Q-38 138 -39 154Q-31 136 -32 118z', hex(tone(m, .8)), c.scale ? .2 : .75); P.f('M42 38Q54 72 38 100Q20 110 4 106Q36 92 36 40z', hex(tone(m, -.55)), .5);
  P.l('M0 20V104', 1.8); P.l('M-62 84Q-38 114 -1 106M62 84Q38 114 1 106', 2.6); P.l('M-54 130Q0 146 54 130M-50 153Q0 168 50 153', 2.2); P.l('M-62 20Q-45 42 -52 76M62 20Q45 42 52 76', 2); if (c.trim !== 0) { P.l('M-60 90Q-38 119 -1 111M60 90Q38 119 1 111', 3.4, hex(c.t)); P.l('M-60 94Q-38 123 -1 115M60 94Q38 123 1 115', 1.4); }
};
const gorget = (P, c) => { skinV(P, c, 'M-34 -24L-24 -20Q-20 10 0 17Q20 10 24 -20L34 -24z'); edge(P, 'M-24 -20Q-20 10 0 17Q20 10 24 -20', 6.4, c.t); };
// สาบเสื้อไขว้: ชั้นใน → ชั้นนอก
const cross = (P, cols, w = 8) => cols.forEach((k, i) => { const o = (cols.length - 1 - i) * w * .9; [[-1, 'M'], [1, 'M']].forEach(([q]) => { const d = `M${q * (30 + o * .0 - i * 0)} ${-22 + 0}Q${q * (24 - o * .35)} ${34 - o} ${-q * 4} ${92 - o * 1.7}`; edge(P, d, w, k); }); });
// ฮาโอริเปิดหน้า: ผืนผ้าลายสองข้างพร้อมแถบสาบ
const haori = (P, c) => { const L = 'M-90 -22L-30 -22Q-24 40 -40 120Q-46 180 -42 300H-90z', R = 'M90 -22L30 -22Q24 40 40 120Q46 180 42 300H90z'; P.p(L, 'pat', c.ps || .42); P.p(R, 'pat', c.ps || .42); P.s('M58 40Q50 100 62 180L58 300H90V20z', .55); P.s('M-90 60Q-66 90 -58 170Q-74 130 -90 124z', .5); P.s('M-60 180Q-56 240 -66 300H-50Q-46 240 -48 180z', .35); edge(P, 'M-30 -22Q-24 40 -40 120Q-46 180 -42 300', 9, c.bd ?? c.t); edge(P, 'M30 -22Q24 40 40 120Q46 180 42 300', 9, c.bd ?? c.t); fold(P, [[-78, 60, -62, 100, -66, 160, 2.8], [76, 56, 60, 100, 66, 160, 2.8], [-60, 170, -66, 220, -62, 290, 2.4], [60, 170, 68, 220, 64, 290, 2.4]]); };

const WEAR = {
  plate(P, c) { // เกราะเต็ม
    breast(P, c); gorget(P, c);
    if (c.strap !== undefined) { edge(P, 'M-46 8L38 150', 9, c.strap); edge(P, 'M48 8L-30 120', 7, c.strap); [[-12, 66], [18, 116]].forEach(([X, Y]) => { P.f(`M${X - 7} ${Y - 8}h14v16h-14z`, hex(c.t)); P.l(`M${X - 7} ${Y - 8}h14v16h-14zM${X - 3} ${Y - 4}h6v8h-6z`, 1.8); }); }
    if (c.em) crest(P, c.em, 64, c.emc ?? c.t, 1.05);
    P.f('M-90 176Q0 192 90 176V310H-90z', hex(c.r)); if (c.pat) P.p('M-90 176Q0 192 90 176V310H-90z', 'pat', .4); skirt(P, 196); if (c.t3 !== undefined) { const d = 'M-22 184H22L28 310H-28z'; P.f(d, hex(c.t3)); edge(P, 'M-22 184L-28 310M22 184L28 310', 4, c.t); } obi(P, 172, 18, c.ob ?? c.t2, c.t);
  },
  surcoat(P, c) { // เสื้อคลุมทับเกราะ
    breast(P, { ...c, trim: 0 }); gorget(P, c); const d = 'M-36 0Q-24 25 0 30Q24 25 36 0L50 14Q42 80 48 176L74 310H-74L-48 176Q-42 80 -50 14z'; P.f(d, hex(c.r)); if (c.pat) P.p(d, 'pat', c.ps || .4);
    P.clip(d, () => { P.s('M50 0H16Q38 90 22 176L40 310H80z', .5); P.f('M-44 30Q-40 80 -40 130Q-34 90 -34 34z', '#fff', .28); skirt(P, 184); fold(P, [[-44, 166, -34, 138, -44, 104, 2.8], [42, 166, 32, 134, 42, 100, 2.8], [-18, 168, -12, 150, -18, 128, 2]]); }); edge(P, d, 4.4, c.t);
    if (c.em) crest(P, c.em, c.em === 'cross' ? 92 : 84, c.emc ?? c.t, c.em === 'cross' ? 1.75 : 1.25); obi(P, 158, 17, c.ob ?? c.t2, c.t);
  },
  haori(P, c) { // ฮาโอริทับชุดใน
    if (c.inner === 'plate') { breast(P, c); gorget(P, c); if (c.em) crest(P, c.em, 62, c.emc ?? c.t); P.f('M-90 176Q0 192 90 176V310H-90z', hex(c.in)); skirt(P, 190); }
    else if (c.inner === 'mail') { P.f('M-90 -20H90V310H-90z', '#8d95a3'); for (let y = 6; y < 176; y += 9) for (let q = -56 + (y % 2) * 5; q < 60; q += 10) P.l(`M${q} ${y}a5 4.500 0 1 1 9 0`, 1.5); P.s('M10 0H60V180H20z', .4); skinV(P, c, 'M-24 -24L-18 -20Q-14 6 0 12Q14 6 18 -20L24 -24z'); edge(P, 'M-18 -20Q-14 6 0 12Q14 6 18 -20', 6, c.t); P.f('M-90 176H90V310H-90z', hex(c.in)); skirt(P, 188); }
    else { P.f('M-90 -20H90V310H-90z', hex(c.in)); skinV(P, c, 'M-24 -24L-20 -10L0 32L20 -10L24 -24z'); cross(P, c.lay || [c.t, c.in, c.t2]); P.s('M0 70L44 -10V176H8z', .4); skirt(P, 186); }
    obi(P, 146, 30, c.ob ?? c.t2, c.cord ?? c.t); haori(P, c);
  },
  kimono(P, c) { // ชุดกิโมโนผสมกาวน์
    P.p('M-90 -30H90V310H-90z', 'pat', c.ps || .42); P.s('M34 -20H90V310H40Q18 160 34 -20z', .45); P.s('M-90 80Q-56 104 -46 150Q-60 130 -90 128z', .45); fold(P, [[-56, 60, -44, 86, -42, 120, 2.6], [56, 56, 44, 86, 40, 120, 2.6]]);
    skinV(P, c, 'M-34 -24L-34 -6Q-22 24 0 52Q22 24 34 -6L34 -24z'); const w = 8, K = c.lay || [c.in, c.t]; K.forEach((k, i) => { const o = i * w * .95; edge(P, `M34 -24Q32 24 ${-6 - o * .2} ${66 + o * 1.5}L-20 ${112 + o * .4}`, w, k); edge(P, `M-34 -24Q-32 24 ${8 + o * .2} ${72 + o * 1.500}L18 ${112 + o * .4}`, w, k); });
    skirt(P, 180); obi(P, 112, 58, c.ob ?? c.t2, c.cord ?? c.t); P.l('M-85 122Q0 132 85 122M-85 158Q0 168 85 158', 2.4, hex(c.t)); if (c.gem !== undefined) { P.f('M-6 140l9 11 -9 11 -9 -11z', hex(c.gem)); P.l('M-6 140l9 11 -9 11 -9 -11z', 2.2); }
  },
  stealth(P, c) { // ชุดพรางนักฆ่า
    P.f('M-90 -20H90V310H-90z', hex(c.r)); P.f('M-90 -20H90V26Q0 64 -90 26z', hex(tone(c.r, .16))); P.l('M-90 26Q0 64 90 26M-60 6Q0 42 60 6M-50 -10Q0 24 50 -10', 2.4); P.p('M-60 58Q0 88 60 58L48 146H-48z', 'pat', .3); P.l('M-60 58Q0 88 60 58L48 146H-48z', 2.6); P.s('M10 76L60 58L48 146H20z', .55);
    edge(P, 'M62 30L-50 158', 7, c.t2); edge(P, 'M-62 26L54 150', 15, c.ob); P.m(-40, 48, 4, 92, 40, 134, 2, INK, .6); skirt(P, 188); obi(P, 140, 34, c.ob, c.cord); const t = 'M-40 172Q-52 230 -40 300L-22 296Q-32 230 -24 174zM-26 174Q-20 220 -4 268L8 258Q-10 220 -14 174z'; P.f(t, hex(c.ob)); P.l(t, 2.4);
  },
};
export function cloth(raw) {
  const c = { ...raw }, tiles = { pat: c.pat && tile(c.pat), scale: tile(['scale', c.scale ? c.scale[0] : 0, c.scale ? c.scale[1] : 0, c.scale ? c.scale[2] : 0]) };
  const w = CLOTH[0] * 100 * CS, h = CLOTH[1] * 100 * CS, k = canvas(w * 2, h), x = k.getContext('2d'), P = pen(x);
  P.p = (d, key, sc = .5) => { if (!tiles[key]) return P.f(d, hex(c.r)); const q = x.createPattern(tiles[key], 'repeat'); q.setTransform(new DOMMatrix().scale(sc)); x.fillStyle = q; x.fill(new Path2D(d)); };
  x.fillStyle = hex(c.r); x.fillRect(0, 0, w * 2, h);
  x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.setTransform(CS, 0, 0, CS, w / 2, 20 * CS); WEAR[c.wear](P, c); x.restore();
  x.save(); x.beginPath(); x.rect(w, 0, w, h); x.clip(); x.setTransform(CS, 0, 0, CS, w * 1.5, 20 * CS); // หลัง
  if (c.wear === 'plate' || c.wear === 'surcoat') { steel(P, c); P.l('M0 -20V176M-70 100Q0 120 70 100', 2.2); } else if (tiles.pat) P.p('M-90 -30H90V310H-90z', 'pat', c.ps || .42);
  fold(P, [[0, 10, 3, 80, 0, 150, 2], [-50, 40, -30, 80, -36, 140, 2.6], [50, 40, 30, 80, 36, 140, 2.6]]); obi(P, 150, 24, c.ob ?? c.t2 ?? c.t, undefined, 0); skirt(P, 180); x.restore();
  return k;
}

// ---------- ลายเส้นผม ----------
export function strands(c, hi, tip) {
  const k = canvas(128, 256), x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256), b = hex(c), P = pen(x);
  g.addColorStop(0, hex(tone(c, -.4))); g.addColorStop(.2, hex(tone(c, -.1))); g.addColorStop(.32, b); g.addColorStop(.55, b); g.addColorStop(.9, hex(tip ?? c)); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  // แถบแสงขอบคม + เงาระดับสาม
  P.f('M4 84L20 62L32 86L46 58L60 84L76 60L92 88L108 62L124 86L112 112L98 98L84 120L68 100L54 122L38 100L24 114z', hex(hi ?? tone(c, .5)), .95);
  P.f('M0 0H22Q14 120 26 256H0z', hex(tone(c, -.5)), .55); P.k(66, 110, 60, 180, 66, 252, 4, hex(tone(tip ?? c, -.5)), .8); P.k(98, 40, 102, 150, 88, 250, 3.4, hex(tone(tip ?? c, -.5)), .7);
  return k;
}
