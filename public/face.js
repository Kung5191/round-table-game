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
  m: { w: 10.4, up: 6.9, lo: 4.7, tl: -1.2, rx: 5.7, ry: 7.4, iy: -.9 }, sharp: { w: 11, up: 6.1, lo: 3.9, tl: -3.2, rx: 5.5, ry: 6.9, iy: -.9 }, round: { w: 10.2, up: 7.9, lo: 5.2, tl: -.9, rx: 6.2, ry: 8, iy: -1 },
  tired: { w: 10.4, up: 6, lo: 4.4, tl: -.4, rx: 5.6, ry: 7, iy: -.6 }, old: { w: 9.6, up: 5.2, lo: 3.4, tl: .4, rx: 5, ry: 6.2, iy: -.6 },
  f: { w: 11, up: 9.8, lo: 6.5, tl: -2.2, rx: 6.9, ry: 9.2, iy: -1.3 }, fsharp: { w: 11.6, up: 8.3, lo: 5.2, tl: -4.2, rx: 6.5, ry: 8.2, iy: -1.1 },
};
const LASH = '#22264a';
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
    P.f(c.glow && c.eye === 'fsharp' ? `M${cx} ${cy - ry * .62}q${rx * .3} ${ry * .62} 0 ${ry * 1.24}q${-rx * .3} ${-ry * .62} 0 ${-ry * 1.24}z` : el(cx, cy, rx * .4, ry * .42), '#1c1a34');
    P.f(`M${cx - rx * .62} ${cy + ry * .34}Q${cx} ${cy + ry * .84} ${cx + rx * .62} ${cy + ry * .34}Q${cx} ${cy + ry * 1.24} ${cx - rx * .62} ${cy + ry * .34}z`, hex(tone(c.ec, .72)), .75);
    P.f(`M${-w - 2} ${-up - 6}H${w + 3}V${tl - .6}C${w * .7} ${-up * .4 + tl * .3} ${w * .4} ${-up * .66} 0 ${-up * .66}C${-w * .5} ${-up * .66} ${-w * .8} ${-up * .1} ${-w - 2} 2z`, '#6a5f92', .3);
    P.f(el(cx - rx * .38 * s, cy - ry * .36, rx * .3, ry * .27), '#fff'); P.f(el(cx + rx * .4 * s, cy + ry * .34, rx * .15, ry * .13), '#fff', .95);
  });
  const lw = f ? 2.7 : 2.1, wg = f ? 3.6 : 1.6, wu = f ? 2.6 : .7;
  P.f(`M${-w - .4} 3.100${top(lw * .62, .4)} ${w + wg} ${tl - wu}Q${w + .9} ${tl + .3} ${w - .3} ${tl + 1.3}C${w * .8} ${-up * .42 + tl * .32 + lw * .2} ${w * .44} ${-up + lw * .5} 0 ${-up + lw * .42}C${-w * .44} ${-up + lw * .34} ${-w * .78} ${-up * .42 + .3} ${-w - .4} 3.100z`, LASH);
  if (f) { P.k(w - 1.2, tl - 1.8, w + 2, tl - 3.6, w + 4, tl - 7, 1.3, LASH); P.k(w - 4.4, -up * .72 + tl * .2, w - 2, -up * .9 + tl * .2, w + .2, -up - 2.4 + tl * .2, 1.1, LASH); }
  P.m(-w * .15, lo + .15, w * .5, lo + .1, w - .5, tl + 2, .95, LASH, .75);
  P.m(-w * .76, -up * .82 - 2.4, -w * .02, -up * 1.1 - (f ? 5 : 3.8), w * .98, -up * .62 + tl * .5 - 2, 1, hex(skinShade(c.s, 1.5)));
  if (c.bag) P.m(-w * .7, lo + 2.6, 0, lo + 4.6, w * .8, lo + 1.8, .8, sh);
}
const BROW = { calm: [.4, -1.5, 1.1], stern: [2, -1.4, -.8], soft: [-.3, -2.1, 1.7], angry: [3.8, -.6, -2.4], up: [-1.2, -3.8, -1], worry: [-3, -2, 2.4] };
function brow(P, c, k) {
  const [a, m, b] = BROW[k], t = c.f ? 2 : c.bw || 4, y = c.f ? -17.4 : -14.2, u = t / 2;
  P.f(`M-10.600 ${y + a - u * .55}C-6.500 ${y + a * .6 + m * .3 - u * 1.05} -.5 ${y + m - u} 4 ${y + m - u}C8.500 ${y + m - u * .9} 12 ${y + b - .8} 15 ${y + b + 1.4}C11.500 ${y + b + .5} 8 ${y + m + u * .95} 4 ${y + m + u}C-.5 ${y + m + u * 1.05} -6 ${y + a * .6 + m * .3 + u * .95} -10.200 ${y + a + u * .75}Q-11.300 ${y + a + u * .1} -10.600 ${y + a - u * .55}z`, hex(c.bc), .94);
}
function mouth(P, c, k) {
  const lip = c.lip && hex(c.lip), Y = 0, L = c.f ? '#8c3f45' : '#7a4438', red = '#a8444a', sh = hex(skinShade(c.s, 1.1));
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
  const m = !c.f, NY = m ? 25.4 : 24, MY = m ? 38.6 : 36, EY = m ? -1 : 1.2, sh = hex(skinShade(sk)), sd2 = hex(skinShade(sk, 1.7));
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
  if (c.scar) { P.m(13, -21, 18, -2, 24, 19, 1.5, '#b4604f', .9); }
  P.flip(s => { x.save(); x.translate(c.ex || (m ? 18.8 : 18.6), EY); if (!(c.patch && s > 0)) eye(P, c, ex, s); brow(P, c, ex.brow); x.restore(); });
  if (c.mole) P.f('M24 24m-.9 0a.9 .9 0 1 0 1.800 0a.9 .9 0 1 0 -1.800 0z', '#5a3a3a');
  if (c.patch) { P.f('M8 -6Q22 -10 36 -2Q34 16 22 19Q10 16 8 -6z', '#2a2026'); P.l('M-46 -34L10 -5M34 -1L48 8', 2.6, '#2a2026'); P.k(12, -3, 22, -7, 32, 0, 1.4, '#7a6a70', .8); }
  if (c.tear) P.f('M25 17l2.600 5.400q-2.600 3.600 -5.200 0z', hex(c.tear));
  if (c.rune) P.f('M0 -36l3.400 6 -3.400 6 -3.400 -6z', hex(c.rune));
  if (!c.mask) { x.save(); x.translate(0, MY); x.scale(m ? 1.04 : 1, m ? 1.04 : 1); mouth(P, c, ex.mouth); x.restore(); }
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
    const m = c.pl, x = P.x, g = x.createLinearGradient(-62, 40, 62, 70); g.addColorStop(0, hex(tone(m, .3))); g.addColorStop(.42, hex(m)); g.addColorStop(1, hex(tone(m, -.26))); x.fillStyle = g; x.fillRect(-90, -20, 180, 200);
    skinV(P, c, 'M-34 -24L-24 -20Q-20 10 0 17Q20 10 24 -20L34 -24z');
    P.f('M-47 44Q-50 72 -36 92Q-20 104 -7 97Q-27 86 -32 66Q-35 50 -31 38z', hex(tone(m, .72)), .8); P.f('M-41 112Q-37 134 -38 152Q-30 134 -31 114z', hex(tone(m, .6)), .6); P.f('M44 40Q52 70 38 96Q22 108 4 105Q34 92 38 40z', hex(tone(m, -.4)), .35);
    P.l('M-24 -20Q-20 10 0 17Q20 10 24 -20', 7, hex(c.t)); P.l('M-28 -20Q-24 14 0 21Q24 14 28 -20M-20 -20Q-16 6 0 13Q16 6 20 -20', 1.3);
    P.l('M0 21V103', 1.2); P.l('M-60 84Q-38 112 -1 105M60 84Q38 112 1 105', 1.6); P.l('M-58 81Q-37 108 -2 102', .8, hex(tone(m, .8)), .8); P.l('M-52 128Q0 143 52 128M-48 151Q0 166 48 151', 1.4); P.l('M-60 22Q-46 40 -50 74M60 22Q46 40 50 74', 1.2, INK, .7);
    if (c.em) { P.f('M0 42L12 53Q12 72 0 83Q-12 72 -12 53z', hex(c.em)); P.l('M0 42L12 53Q12 72 0 83Q-12 72 -12 53z', 1.5); P.l('M0 49V76M-6 58H6', 1.8, hex(c.t)); }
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
    P.s('M-70 70Q-46 104 -36 160Q-52 130 -80 120z'); P.s('M70 64Q44 100 30 166Q54 130 80 116z'); P.s('M-38 74Q-26 96 -4 88Q-18 106 -34 98z', .2); P.s('M38 74Q28 96 6 88Q20 106 34 98z', .28);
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
