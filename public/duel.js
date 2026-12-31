// ฉากต่อสู้ตอนเปิดการ์ดภารกิจ: ศัตรูประจำด่าน ท่าโจมตีของแต่ละอาชีพ และแถบพลังศัตรู
// กติกาไม่เปลี่ยน ฉากนี้เล่าผลการ์ดเท่านั้น: การ์ดสำเร็จ = ทีมโจมตี  การ์ดล้มเหลว = ศัตรูสวนกลับ
// ทุกคนในทีมได้โจมตีคนละครั้งเสมอ (ลำดับสุ่มจากเลขภารกิจ) ฉากจึงไม่บอกใบ้ว่าใครใส่การ์ดล้มเหลว
const Duel = (() => {
  'use strict';
  const { sin, cos, abs, min, max, floor, PI } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sm = v => { v = cl(v); return v * v * (3 - 2 * v); }, out = v => 1 - (1 - cl(v)) ** 3, mix = (a, b, t) => a + (b - a) * t;
  // [ชื่อ, บทในเรื่อง, สีพลัง, พลิ้ว, ลอย, กระพือ, ท่าโจมตี]
  const FOE = {
    light: [_t('คราเคนพายุ'), _t('พันรอบประภาคาร หวังดับไฟนำทาง'), '90,205,255', .03, .012, 0, 'bolt'],
    bridge: [_t('ยักษ์หินใต้สะพาน'), _t('หินค้ำสะพานที่เวทเก่าปลุกให้ลุกขึ้นยืน'), '255,140,50', 0, .008, 0, 'slam'],
    letter: [_t('อีกาเงา'), _t('ฉกสารลับไปจากมือคนนำสาร'), '170,110,255', .012, .05, .06, 'dive'],
    forest: [_t('หมาป่าหมอก'), _t('สัตว์ของผู้เฝ้าป่าที่คลุ้มคลั่งเพราะเวทเก่า'), '176,202,232', .012, 0, 0, 'dive'],
    tunnel: [_t('อัศวินหลับ'), _t('หลับเฝ้าอุโมงค์มาร้อยปี คืนนี้เขาตื่น'), '120,225,255', .005, .004, 0, 'slash'],
    bell: [_t('การ์กอยล์หอระฆัง'), _t('รูปปั้นบนหอที่ขยับได้ มันเกลียดเสียงระฆัง'), '255,185,80', .004, .035, .045, 'slam'],
    dragon: [_t('ภูตไฟเฝ้ารัง'), _t('ตื่นขึ้นเฝ้ากองไฟแทนมังกรที่ยังหลับ'), '255,130,30', .016, .02, 0, 'bolt'],
    gate: [_t('ขุนพลเงา'), _t('แม่ทัพของกองทัพนอกกำแพง ปีนเข้ามาก่อนใคร'), '255,60,50', .004, .004, 0, 'slash'],
    throne: [_t('ราชาจอมปลอม'), _t('เงาที่สวมมงกุฎปลอม อยากนั่งบัลลังก์แทนทุกคน'), '225,95,255', .016, .035, 0, 'bolt'],
    lake: [_t('ไฮดราน้ำดำ'), _t('ขดตัวเฝ้าดาบอยู่กลางทะเลสาบ'), '150,115,255', .02, .006, 0, 'dive'],
  };
  const MOVE = { dragon: 'fire', phoenix: 'fire', griffin: 'gale', moon: 'moon', smith: 'ham', archer: 'bow', magem: 'ball', magef: 'ice', healer: 'ray', bard: 'note', lion: 'spear', rogue: 'moon', bear: 'ham', frost: 'ice', cat: 'moon', shaman: 'ray', ronin: 'gale', captain: 'gale', scholar: 'ice', ranger: 'bow', sun: 'ray', dancer: 'fire', rose: 'moon', star: 'ray', pirate: 'gale' }, NEAR = ['fire', 'gale', 'moon', 'ham', 'spear'];
  const COL = { spear: '255,226,150', fire: '255,140,50', gale: '170,240,255', moon: '190,205,255', ham: '255,200,110', bow: '255,226,130', ball: '255,120,40', ice: '120,225,255', ray: '255,236,170', note: '255,170,215' };
  const HIT = .34, LONG = .8;
  // ลำดับเหตุการณ์จากผลการ์ด: a = ทีมโจมตี  w = ศัตรูตีแต่ถูกกันไว้  f = ศัตรูตีโดน  c = ปะทะในหมอก (ไม่มีใครรู้ผล)
  const events = (n, ng, wipe, hid) => Array.from({ length: n }, (_, i) => (hid ? 'c' : i < ng ? 'a' : i < ng + wipe ? 'w' : 'f'));
  // ใครโจมตีจังหวะไหน: ทุกคนได้ 1 ครั้ง
  function cast(n, ev, seed) {
    let s = (seed * 7919 + n * 104729 + 17) % 2147483647; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = Array.from({ length: n }, (_, i) => i); for (let i = 0; i < 9; i++) r();
    for (let i = n - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const H = ev.map((e, i) => (e === 'a' || e === 'c' ? i : -1)).filter(i => i >= 0), o = Array(n).fill(null); if (H.length) p.forEach((m, j) => { o[m] = [H[j % H.length], floor(j / H.length) * .1]; }); return o;
  }
  // ---------- ศัตรู ----------
  const rnd = i => ((i * .6180339) % 1);
  // ข้อต่อของแต่ละตัวบนภาพ (สัดส่วน 0–1): [จุดหมุน x, y, ทิศของแขนขา x, y, ยาว, กว้าง, แกว่งตอนยืนรอ, ความเร็ว, จังหวะเหลื่อม, มุมตอนโจมตี]
  // มุมบวก = ตามเข็มนาฬิกา  ตอนตั้งท่าหมุนสวนทาง แล้วเหวี่ยงไปเต็มมุมตอนโจมตี
  const JOINT = {
    light: [[.5, .5, 0, -1, .45, .24, .035, 1.3, 0, 0], [.3, .42, -.35, -1, .24, .14, .14, 1.7, 0, 0], [.7, .42, .35, -1, .24, .14, .14, 1.7, 2.1, 0], [.3, .56, -1, -.1, .24, .17, .10, 1.9, 1, 0], [.7, .56, 1, -.1, .24, .17, .10, 1.9, 3.4, 0], [.34, .8, -1, 0, .24, .15, .08, 2.2, 2, 0], [.68, .8, 1, 0, .24, .15, .08, 2.2, 4.2, 0]],
    bridge: [[.46, .2, 0, -1, .2, .12, .03, 1.4, 0, 0], [.2, .3, -.05, 1, .5, .16, .035, 1.4, .8, 0], [.8, .3, .05, 1, .5, .16, .035, 1.4, 3.6, 0]],
    letter: [[.4, .36, -1, -.5, .42, .34, .26, 4.6, 0, 0], [.57, .36, 1, -.5, .42, .34, .26, 4.6, PI, 0], [.56, .62, .7, 1, .34, .16, .12, 2.6, 1, 0], [.46, .5, -.2, -1, .2, .1, .05, 2.1, 2, 0]],
    forest: [[.42, .55, -.3, -1, .5, .3, .028, 1.5, 0, 0], [.74, .52, .6, .7, .34, .15, .14, 2.3, 1, 0], [.62, .36, .8, -.7, .34, .2, .10, 1.9, 2, 0]],
    tunnel: [[.5, .3, 0, -1, .26, .14, .025, 1.5, 0, 0], [.36, .4, -.45, 1, .4, .13, .11, 2.1, .6, 0], [.64, .4, .3, 1, .36, .1, .06, 2.1, 2.6, 0]],
    bell: [[.48, .5, 0, -1, .22, .12, .04, 1.7, 0, 0], [.34, .3, -1, -.35, .32, .36, .11, 2.2, 0, 0], [.62, .3, 1, -.35, .32, .36, .11, 2.2, PI, 0], [.74, .84, .5, -1, .36, .16, .10, 1.8, 2, 0]],
    dragon: [[.5, .26, 0, -1, .26, .2, .04, 1.8, 0, 0], [.32, .3, -.3, 1, .46, .12, .07, 1.8, .5, 0], [.69, .3, .3, 1, .46, .12, .07, 1.8, 3.4, 0], [.5, .7, 0, 1, .3, .16, .16, 2.5, 1, 0]],
    gate: [[.48, .24, 0, -1, .22, .14, .025, 1.5, 0, 0], [.36, .42, -.7, -1, .32, .2, .035, 1.5, 1, 0], [.62, .5, 1, .5, .34, .2, .13, 2.5, 0, 0]],
    throne: [[.47, .26, 0, -1, .22, .12, .035, 1.3, 0, 0], [.38, .4, -.8, .6, .28, .11, .06, 1.6, .6, 0], [.58, .4, .8, .6, .28, .11, .06, 1.6, 3.6, 0], [.48, .62, 0, 1, .36, .26, .06, 2, 1, 0]],
    lake: [[.42, .62, -1, -.45, .36, .17, .09, 1.5, 0, 0], [.5, .6, -.1, -1, .5, .12, .075, 1.3, 1.6, 0], [.6, .6, .7, -1, .4, .16, .09, 1.7, 3.1, 0]],
  };
  // แผ่น 6 ท่าต่อตัว (ยืนรอ 1, ยืนรอ 2, ตั้งท่า, โจมตี, โดนตี, ล้ม) ทุกช่องวางเท้าตรงกัน
  // [กว้าง, สูงของช่อง, เส้นพื้นจากขอบล่าง, หัวสูงสุด, ซ้ายสุด, ขวาสุด ของท่ายืนรอ] เป็นสัดส่วน 0–1  สร้างจาก tools/bosses.py
  const KF = {light: [694, 560, 0.0504, 0.039, 0.105, 0.898], bridge: [531, 560, 0.0421, 0.041, 0.015, 0.957], letter: [736, 560, 0.049, 0.027, 0.061, 0.889], forest: [716, 560, 0.0487, 0.038, 0.116, 0.873], tunnel: [626, 560, 0.048, 0.012, 0.257, 0.69], bell: [665, 560, 0.049, 0.029, 0.065, 0.896], dragon: [594, 560, 0.0484, 0.043, 0.165, 0.832], gate: [654, 560, 0.0488, 0.05, 0.093, 0.864], throne: [710, 560, 0.0477, 0.066, 0.226, 0.736], lake: [724, 560, 0.05, 0.025, 0.152, 0.851]};
  // ตาข่ายผ้าใบ: เลื่อนจุดบนภาพตามข้อต่อ แล้ววาดทีละช่องแบบบิดเอียง ภาพเดียวจึงงอได้ทั้งตัว
  const GX = 14, GY = 16;
  // [sx, sy, iw, ih] = ช่องในแผ่นภาพ  (0,0) = กลางช่องที่เส้นพื้น  up = ส่วนที่อยู่ใต้เส้นพื้น
  function warp(y, im, J, W, H, t, o, [sx, sy, iw, ih], up) {
    const V = [], A = J.map(j => j[6] * (sin(t * j[7] + j[8]) + .35 * sin(t * j[7] * 1.9 + j[8] * 2)) + j[9] * o.k + (o.hurt ? .16 * o.hurt * sin(t * 40 + j[8]) - j[9] * .5 * o.hurt : 0) + (o.die ? (j[2] || .3) * .5 * o.die : 0));
    for (let b = 0; b <= GY; b++) for (let a = 0; a <= GX; a++) {
      const u = a / GX, v = b / GY; let X = (u - .5) * W, Y = (v - 1) * H + up;
      J.forEach((j, i) => { const px = (j[0] - .5) * W, py = (j[1] - 1) * H, dx = (u - .5) * W - px, dy = (v - 1) * H - py, L = Math.hypot(j[2], j[3]), ex = j[2] / L, ey = j[3] / L, s = (dx * ex + dy * ey) / (j[4] * H), q = abs(dx * ey - dy * ex) / (j[5] * H); if (s <= 0) return; const w = sm(s) * (1 - sm((q - .75) / .7)); if (w <= 0) return; const g = A[i] * w, c = cos(g) - 1, n = sin(g); X += dx * c - dy * n; Y += dx * n + dy * c; });
      const p = 1 - v, r = max(0, 1 - Math.hypot((u - .5) * 2.2, (v - .5) * 1.8)); X += o.wave(v) + (u - .5) * W * .05 * r * o.br; Y -= H * .012 * p * o.br; V.push(X, Y);
    }
    const sw = iw / GX, sh = ih / GY, ov = 1.2 * max(1, iw / 700); for (let b = 0; b < GY; b++) for (let a = 0; a < GX; a++) { const i = (b * (GX + 1) + a) * 2, r = i + 2, d = i + (GX + 1) * 2, x0 = V[i], y0 = V[i + 1], cw = min(sw + ov, iw - a * sw), ch = min(sh + ov, ih - b * sh); y.save(); y.transform((V[r] - x0) / sw, (V[r + 1] - y0) / sw, (V[d] - x0) / sh, (V[d + 1] - y0) / sh, x0, y0); y.drawImage(im, sx + a * sw, sy + b * sh, cw, ch, 0, 0, cw, ch); y.restore(); }
  }
  function foe(x, me, K, X, Y, H, t, s = {}) {
    // H = ความสูงตัวตอนยืนรอ  W = ความกว้างตัว  DW DH = ขนาดทั้งช่องของแผ่นภาพ
    const F = K.F, im = me.img.foe, [kw, kh, gb, top, l0, r0] = KF[K.key], DH = H / (1 - gb - top), DW = DH * kw / kh, W = DW * (r0 - l0), ox = (.5 - (l0 + r0) / 2) * DW, die = s.die || 0, a = (s.a ?? 1) * (1 - sm((die - .9) / .1)); if (a <= .01) return;
    const L = s.lunge || 0, hurt = s.hurt || 0, C = F[2], br = 1 + .02 * sin(t * 2.3), fp = F[5] * sin(t * (6 + L * 6)), Y1 = Y + F[4] * H * sin(t * 1.8) + (s.dy || 0) - hurt * H * .03, X1 = X + (s.dx || 0) + hurt * 5 * sin(t * 95), z = 1 + .12 * L;
    x.save(); x.globalAlpha = .5 * a * (1 - die); x.fillStyle = '#0d0504'; x.beginPath(); x.ellipse(X1, Y + 3, W * .4, H * .055, 0, 0, 7); x.fill();
    x.globalCompositeOperation = 'lighter'; K.glow(x, s.rage ? '255,50,30' : C, X1, Y1 - H * .5, H * (.72 + .05 * sin(t * 3)), (.3 + (s.rage ? .3 : 0) + .4 * L) * a * (1 - die)); x.globalCompositeOperation = 'source-over';
    x.translate(X1, Y1); x.rotate(.018 * sin(t * 1.15) + (s.rot || 0)); x.scale(z * (1 + fp * .4), z * br * (1 - fp * .2));
    // วาดลงแผ่นพักก่อน แล้วค่อยแปะทีเดียว ขอบจึงไม่มีรอยต่อ
    const q = me.q || 1, PW = DW * 1.12, PH = DH * 1.14, cw = Math.ceil(PW * q), ch = Math.ceil(PH * q), c = me.fo || (me.fo = document.createElement('canvas')); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } const y = c.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, cw, ch); y.setTransform(q, 0, 0, q, cw / 2, (PH - DH * gb - DH * .02) * q);
    const wv = F[3] * H, [p0, p1, pm] = s.pose || [0, 0, 0], wave = v => wv * .6 * sin(t * 2.7 + v * 5.2) * (.25 + .75 * abs(v - .35)) + (die > .3 ? H * .1 * (die - .3) * sin(v * 9 + t * 7) : 0);
    const zs = im.naturalWidth / (3 * kw), sw = kw * zs, sh = kh * zs; // แผ่นภาพจริงละเอียดกว่าตาราง KF ได้
    const put = (f, al) => { if (al <= .01) return; y.globalAlpha = al; warp(y, im, f < 2 ? JOINT[K.key] : [], DW, DH, t, { k: 0, hurt: f < 2 ? hurt : 0, die: 0, br: sin(t * 2.3) * (f < 2 ? 1 : .5), wave }, [f % 3 * sw, floor(f / 3) * sh, sw, sh], DH * gb); y.globalAlpha = 1; };
    if (p0 === p1 || pm <= 0) put(p0, 1); else if (pm >= 1) put(p1, 1); else { put(p0, min(1, 2 - pm * 2)); put(p1, min(1, pm * 2)); }
    const wt = max(hurt * .42, die ? .7 * cl(1 - die * 5) : 0), ash = []; if (wt > .02) { y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = `rgba(255,245,225,${wt})`; y.fillRect(0, 0, cw, ch); }
    if (die) { y.setTransform(q, 0, 0, q, cw / 2, (PH - DH * gb - DH * .02) * q); y.globalCompositeOperation = 'source-atop'; y.fillStyle = `rgba(20,9,7,${.55 * sm(die * 1.6 - .2)})`; y.fillRect(-PW, -PH, PW * 2, PH * 2); y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000';
      for (let b = 0; b < 15; b++) for (let e = 0; e < 11; e++) { const i = b * 11 + e, px = (e / 10 - .5) * DW * 1.04 + (rnd(i * 3 + 1) - .5) * W * .1, py = -H * (1.06 - b / 14 * 1.1), u = (die * 1.62 - .62 - b / 14 * .5 - rnd(i * 7 + 2) * .3) / .2; if (u > 0) { y.beginPath(); y.arc(px, py, max(DW * .068, H * .088) * sm(u), 0, 7); y.fill(); if (i % 2 && abs(px) < W * .5 && py > -H * .72) ash.push([px, py, u, i]); } } }
    x.globalAlpha = a; x.drawImage(c, ox - PW / 2, DH * gb + DH * .02 - PH, PW, PH);
    x.restore();
    // ละอองพลังลอยขึ้นรอบตัว
    x.save(); x.globalCompositeOperation = 'lighter'; if (!die) for (let i = 0; i < 12; i++) { const p = (t * (.22 + rnd(i) * .2) + rnd(i * 3)) % 1; x.globalAlpha = .55 * sin(PI * p) * (s.a ?? 1); x.fillStyle = i % 4 ? `rgb(${C})` : '#fff'; x.beginPath(); x.arc(X1 + (rnd(i + 5) - .5) * W * .95, Y1 - H * .5 + H * (.45 - .95 * p), (2 + i % 3 * 1.4) * H / 220, 0, 7); x.fill(); }
    x.globalCompositeOperation = 'source-over'; for (const [px, py, u, i] of ash) { const p = cl(u / 3.4); if (p >= 1) continue; const g = i % 5; x.globalAlpha = (1 - p) * .95; x.fillStyle = g < 2 ? `rgb(${C})` : g < 4 ? '#5b463b' : '#ffe3ae'; x.beginPath(); x.arc(X1 + px + H * (.42 * p * (.4 + rnd(i)) + .05 * sin(p * 9 + i)), Y1 + py - H * .3 * p * (.5 + rnd(i * 5)), H * (.006 + .012 * rnd(i * 9)) * (1.2 - p), 0, 7); x.fill(); } x.restore();
  }
  // ---------- รูปวาดพลัง ----------
  // รอยฟันรูปเสี้ยว ปลายเรียวทั้งสองข้าง
  function cres(x, X, Y, R, a0, sw, c, al, th = .34, dir = 1) { if (al <= .01 || sw <= .02) return; const N = 22; x.save(); x.translate(X, Y); x.scale(dir, 1); x.rotate(a0); x.globalAlpha = al; for (const [k, f, o] of [[1.25, `rgba(${c},.32)`, .16], [.8, `rgba(${c},.95)`, .05], [.36, '#fff', 0]]) { x.fillStyle = f; x.beginPath(); for (let i = 0; i <= N; i++) { const g = (i / N - .5) * sw, r = R * (1 + o * sin(PI * i / N)); x.lineTo(r * cos(g), r * sin(g)); } for (let i = N; i >= 0; i--) { const g = (i / N - .5) * sw, r = R * (1 - th * k * sin(PI * i / N) ** .8); x.lineTo(r * cos(g), r * sin(g)); } x.fill(); } x.restore(); }
  function rays(x, X, Y, R, v, c, n = 10, s = 0) { const a = 1 - v; if (a <= 0) return; x.save(); x.translate(X, Y); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const g = i / n * 2 * PI + s, r0 = R * (.15 + .7 * out(v)), r1 = R * (.35 + .9 * out(v)) * (i % 2 ? .7 : 1); x.globalAlpha = a; x.strokeStyle = i % 2 ? `rgb(${c})` : '#fff'; x.lineWidth = max(.6, R * .06 * a); x.beginPath(); x.moveTo(cos(g) * r0, sin(g) * r0); x.lineTo(cos(g) * r1, sin(g) * r1); x.stroke(); } x.restore(); }
  function rune(x, X, Y, R, t, c, al) { if (al <= .01) return; x.save(); x.translate(X, Y); x.scale(1, .32); x.globalAlpha = al; x.strokeStyle = `rgb(${c})`; for (const [r, d, w] of [[1, 1.3, 3], [.78, -1.8, 2]]) { x.save(); x.rotate(t * d); x.lineWidth = w; x.beginPath(); x.arc(0, 0, R * r, 0, 7); x.stroke(); x.beginPath(); for (let i = 0; i <= 6; i++) { const g = i * 2 * PI * 5 / 12 * 1.2; x.lineTo(R * r * cos(g), R * r * sin(g)); } x.stroke(); for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * PI / 3); x.strokeRect(R * r * .84, -R * .05, R * .1, R * .1); x.restore(); } x.restore(); } x.restore(); }
  const shard = (x, X, Y, s, a, c) => { x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(s, 0); x.lineTo(0, s * .28); x.lineTo(-s * .55, 0); x.lineTo(0, -s * .28); x.closePath(); x.fillStyle = `rgba(${c},.85)`; x.fill(); x.beginPath(); x.moveTo(s, 0); x.lineTo(0, -s * .28); x.lineTo(-s * .2, 0); x.closePath(); x.fillStyle = '#ffffffcc'; x.fill(); x.restore(); };
  const note = (x, X, Y, s, c, k) => { x.save(); x.translate(X, Y); x.rotate(-.18); x.fillStyle = x.strokeStyle = c; x.lineWidth = s * .13; x.lineCap = 'round'; x.beginPath(); x.ellipse(0, 0, s * .27, s * .19, -.35, 0, 7); x.fill(); x.beginPath(); x.moveTo(s * .23, -s * .04); x.lineTo(s * .23, -s * .9); if (k) { x.lineTo(s * .8, -s * 1.0); x.lineTo(s * .8, -s * .16); } else x.quadraticCurveTo(s * .3, -s * .62, s * .6, -s * .5); x.stroke(); if (k) { x.beginPath(); x.ellipse(s * .57, -s * .12, s * .27, s * .19, -.35, 0, 7); x.fill(); } x.restore(); };
  // แทง: ลำแสงเรียวพุ่งตามแนวด้าม ทะลุเป้าแล้ววงลมแตกออก  a = มุมของหอก
  function pierce(x, K, c, A, B, z, v, k = 1) {
    const S = K.S * k, a = A.a || 0; if (v < -.13 || v > .42) return; if (v < 0) { const g = sm((v + .13) / .1); K.star4(x, A.x, A.y, S * .13 * g, '#fff'); K.glow(x, c, A.x, A.y, S * .22 * g, .7 * g); return; }
    const u = cl(v / .3), al = 1 - sm((u - .25) / .75), L = S * (1.0 + .55 * out(u * 2)), back = S * (.30 - .28 * out(u)), beam = (y, w, l0, l1, col, o) => { x.globalAlpha = al * o; x.fillStyle = col; x.beginPath(); x.moveTo(-l0, y); x.quadraticCurveTo(l1 * .45, y - w, l1, y); x.quadraticCurveTo(l1 * .45, y + w, -l0, y); x.fill(); };
    x.save(); x.translate(A.x, A.y); x.rotate(a); const w = S * .15 * (1 - u * .8); beam(0, w * 2.2, back, L * .82, `rgba(${c},.38)`, 1); beam(0, w, back, L * .9, `rgba(${c},.95)`, 1); beam(0, w * .42, back * .8, L, '#fff', 1); for (const [y, o, l] of [[-.16, .7, .62], [.13, .75, .7], [-.27, .45, .42], [.24, .45, .46]]) beam(y * S * (1 + u * .6), S * .018, S * (.55 - .7 * u), L * l, y > 0 ? '#fff' : `rgb(${c})`, o);
    for (let i = 0; i < 3; i++) { const q = cl(u * 1.25 - i * .12), X = L * (.34 + i * .19); if (q <= 0) continue; x.globalAlpha = al * (1 - q) * (1 - i * .18); x.strokeStyle = i % 2 ? '#fff' : `rgb(${c})`; x.lineWidth = S * .035 * (1 - q) + 1; x.beginPath(); x.ellipse(X, 0, S * .10 * out(q), S * (.42 - i * .09) * out(q), 0, 0, 7); x.stroke(); }
    for (let i = 0; i < 10; i++) { const g = (rnd(i * 3) - .5) * 1.0, R = L * (.35 + .75 * out(u) * (.4 + .6 * rnd(i))); x.globalAlpha = al; x.strokeStyle = i % 2 ? '#fff' : `rgb(${c})`; x.lineWidth = max(.8, S * .014 * (1 - u)); x.beginPath(); x.moveTo(cos(g) * R, sin(g) * R); x.lineTo(cos(g) * (R + S * .13 * (1 - u)), sin(g) * (R + S * .13 * (1 - u))); x.stroke(); } x.restore(); x.globalAlpha = 1;
    const gx = A.x + cos(a) * S * .3, gy = A.y + sin(a) * S * .3; K.glow(x, c, gx, gy, S * (.28 + .3 * out(u)), (1 - u) * .6); K.glow(x, '255,255,245', gx, gy, S * .2, (1 - u) ** 2 * .8);
  }
  // v = วินาทีเทียบกับจังหวะโดน (ติดลบ = กำลังพุ่งไป)
  function strike(x, K, m, A, B, z, v, j, t) {
    const c = COL[m], S = K.S, f = cl((v + .2) / .2), i0 = j * 1.7; x.save(); x.globalCompositeOperation = 'lighter'; if (m === 'spear') { pierce(x, K, c, A, B, z, v); if (A.twice) pierce(x, K, c, A, B, z, v - A.twice, 1.15); x.restore(); return; }
    if (['ball', 'ice', 'ray'].includes(m)) { const al = sm((v + .34) / .12) * (1 - sm((v - .1) / .25)); rune(x, A.gx, A.gy, 130 * z, t, c, al * .95); K.glow(x, c, A.x, A.y, 120 * z * (1 + .2 * sin(t * 30)), al * .8); }
    if (v < 0 && v > -.2) {
      const X = mix(A.x, B.x, f), Y = mix(A.y, B.y, f) - sin(PI * f) * S * (m === 'bow' ? .1 : .2), g = Math.atan2(B.y - A.y - cos(PI * f) * S * .4, B.x - A.x);
      if (m === 'bow') for (let k = -1; k < 2; k++) { x.save(); x.translate(X, Y + k * 11 * z * 1.6); x.rotate(g); const gr = x.createLinearGradient(-S * .55, 0, S * .1, 0); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(1, `rgba(${c},.95)`); x.fillStyle = gr; x.fillRect(-S * .55, -2.2, S * .62, 4.4); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(S * .15, 0); x.lineTo(S * .04, -5); x.lineTo(S * .04, 5); x.fill(); x.restore(); }
      if (m === 'ball') { for (let k = 0; k < 9; k++) { const q = cl(f - k * .05); K.glow(x, k < 2 ? '255,236,170' : c, mix(A.x, B.x, q), mix(A.y, B.y, q) - sin(PI * q) * S * .2, S * (.2 - k * .016), .9 - k * .09); } }
      if (m === 'ice') for (let k = 0; k < 3; k++) { const q = cl(f * 1.15 - k * .07); shard(x, mix(A.x, B.x, q) + (k - 1) * 16 * z, mix(A.y, B.y, q) - sin(PI * q) * S * .24, S * .19, g, c); }
      if (m === 'note') for (let k = 0; k < 4; k++) { const q = cl(f * 1.25 - k * .1); note(x, mix(A.x, B.x, q), mix(A.y, B.y, q) + 16 * sin(q * 9 + k * 2), S * .15, k % 2 ? '#fff' : `rgb(${c})`, k % 2); }
    }
    if (m === 'ray') { const a = sm((v + .16) / .12) * (1 - sm((v - .22) / .2)), W = S * .34 * (.8 + .2 * sin(t * 40)); if (a > 0) { const gr = x.createLinearGradient(B.x - W, 0, B.x + W, 0); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.5, `rgba(255,252,235,${.95 * a})`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(B.x - W, 0, W * 2, B.y + S * .42); for (let k = 0; k < 3; k++) { const q = ((v + 1) * 2.2 + k / 3) % 1; x.globalAlpha = a * (1 - q); x.strokeStyle = `rgb(${c})`; x.lineWidth = 3; x.beginPath(); x.ellipse(B.x, B.y + S * .42, S * (.2 + .5 * q), S * (.06 + .14 * q), 0, 0, 7); x.stroke(); } x.globalAlpha = 1; } }
    if (v >= -.05 && v < .5) {
      const u = cl((v + .05) / .5), al = 1 - sm((u - .45) / .55), D = A.dir, o = out(u * 2.6);
      if (m === 'fire' || m === 'gale' || m === 'moon') {
        cres(x, B.x - D * S * .12, B.y, S * (.44 + .16 * o), -.5 + 1.0 * o + (i0 % .7), 2.5 * o, c, al, m === 'moon' ? .62 : .4, D); if (m !== 'moon') cres(x, B.x - D * S * .05, B.y - S * .04, S * (.3 + .2 * o), .9 - 1.6 * o, 2.0 * o, c, al * .7, .3, D);
        for (let k = 0; k < 14; k++) { const g = k * 2.4 + i0, R = S * (.12 + .5 * out(u) * (.4 + rnd(k))), X = B.x + cos(g) * R, Y = B.y + sin(g) * R * .8 - (m === 'fire' ? S * .25 * u : 0); x.globalAlpha = al; if (m === 'moon') { K.star4(x, X, Y, S * .035 * (1 + k % 3 * .5), k % 2 ? '#fff' : `rgb(${c})`); } else if (m === 'fire') { x.fillStyle = k % 3 ? `rgb(${c})` : '#ffe9a0'; x.beginPath(); x.arc(X, Y, S * .02 * (1 + k % 3) * (1 - u * .6), 0, 7); x.fill(); } else { x.strokeStyle = k % 2 ? '#fff' : `rgb(${c})`; x.lineWidth = 1.8; x.beginPath(); x.arc(B.x, B.y, S * (.18 + .035 * k) * (1 + .3 * u), k + v * 9, k + v * 9 + .7); x.stroke(); } }
      } else if (m === 'ham') { const gy = B.gy; for (let k = 0; k < 2; k++) { x.globalAlpha = al; x.strokeStyle = k ? '#fff' : `rgb(${c})`; x.lineWidth = 8 * (1 - u) + 1; x.beginPath(); x.ellipse(B.x, gy, S * (.2 + .75 * out(u - k * .1)), S * (.06 + .2 * out(u - k * .1)), 0, 0, 7); x.stroke(); } x.strokeStyle = '#ffb45a'; x.lineWidth = 3; for (let k = 0; k < 7; k++) { const g = PI * (.05 + k * .15), r = S * .6 * out(u * 2); x.beginPath(); x.moveTo(B.x, gy); x.lineTo(B.x + cos(g) * r * .5 + 6 * sin(k * 5), gy + sin(g) * r * .12); x.lineTo(B.x + cos(g) * r, gy + sin(g) * r * .28); x.stroke(); } x.globalCompositeOperation = 'source-over'; for (let k = 0; k < 12; k++) { const X = B.x + (k / 11 - .5) * S * 1.1, h = S * (.2 + .35 * rnd(k)); x.globalAlpha = al; x.fillStyle = k % 2 ? '#8a6a48' : '#4e3a2a'; x.beginPath(); x.arc(X, gy - 4 * h * u * (1 - u), S * .022 * (1 + k % 3), 0, 7); x.fill(); } x.globalCompositeOperation = 'lighter'; }
      else if (m === 'ice') for (let k = 0; k < 8; k++) shard(x, B.x + cos(k * PI / 4 + i0) * S * .3 * o, B.y + sin(k * PI / 4 + i0) * S * .3 * o, S * .15 * al, k * PI / 4 + i0, c);
      else if (m === 'note') for (let k = 0; k < 4; k++) { const q = u * 1.3 - k * .13; if (q > 0 && q < 1) { x.globalAlpha = 1 - q; x.strokeStyle = k % 2 ? '#fff' : `rgb(${c})`; x.lineWidth = 6 * (1 - q) + 1; x.beginPath(); x.arc(B.x, B.y, S * .62 * q, 0, 7); x.stroke(); } }
      x.globalAlpha = 1; K.glow(x, c, B.x, B.y, S * (.3 + .4 * o), (1 - u) * .62); K.glow(x, '255,255,245', B.x, B.y, S * .24 * o, (1 - u) ** 2 * .8); rays(x, B.x, B.y, S * .5, u, c, m === 'ball' ? 16 : 10, i0);
    }
    x.restore();
  }
  // ศัตรูโจมตีทั้งทีม (ไม่เจาะจงคน)  hold = ถูกกันไว้
  function rage(x, K, g, v, hold, t) {
    const { cx, gy, H, wide, foe: B } = g, F = K.F, c = F[2], kind = F[6], S = H; if (v < -.3 || v > .6) return; x.save(); x.globalCompositeOperation = 'lighter';
    if (kind === 'bolt' && v < 0) for (let k = 0; k < 6; k++) { const f = cl((v + .28 - k * .012) / .28), X = mix(B.x, cx + (k / 5 - .5) * wide * .92, f), Y = mix(B.y, gy - H * .42, f) - sin(PI * f) * H * .35; for (let q = 0; q < 4; q++) K.glow(x, q ? c : '255,255,255', mix(X, B.x, q * .06), mix(Y, B.y, q * .06), H * (.2 - q * .03), .9 - q * .2); }
    if (kind === 'slash' || kind === 'dive') { const u = cl((v + .1) / .34), al = (1 - sm((u - .5) / .5)) * (v > -.1 ? 1 : 0); if (kind === 'slash') cres(x, cx, gy - H * 1.15, max(wide * .62, H), PI / 2 + mix(.9, -.5, out(u)), 1.7 * out(u * 1.6), c, al, .3); else for (let k = -1; k < 2; k++) cres(x, cx + k * H * .42 + (1 - u) * H * .3, gy - H * .5, H * .72, .35, 2.1 * out(u * 1.8), c, al, .16); }
    if (v >= 0) { const u = cl(v / .55), a = 1 - u;
      if (hold) { x.globalAlpha = a; const R = max(wide * .56, H * .7); x.strokeStyle = '#ffe9a8'; x.lineWidth = 7 * a + 2; x.beginPath(); x.ellipse(cx, gy + 4, R * (1 + .05 * u), H * 1.12 * (1 + .05 * u), 0, PI, 0); x.stroke(); K.glow(x, '255,230,150', cx, gy - H * 1.05, H * .8, a); rays(x, cx, gy - H * 1.05, H * .7, u, '255,226,140', 16); }
      else { for (let k = 0; k < 5; k++) { const X = cx + (k / 4 - .5) * wide * .84; K.glow(x, k % 2 ? c : '255,120,70', X, gy - H * (.3 + .1 * (k % 2)), H * (.3 + .5 * out(u)), a * .75); } x.globalAlpha = a; x.strokeStyle = `rgb(${c})`; x.lineWidth = 7 * a + 1; x.beginPath(); x.ellipse(cx, gy, wide * .62 * out(u), wide * .15 * out(u), 0, 0, 7); x.stroke(); if (kind === 'slam') { x.globalCompositeOperation = 'source-over'; for (let k = 0; k < 14; k++) { x.fillStyle = k % 2 ? '#7a6a58' : '#3f3832'; x.beginPath(); x.arc(cx + (k / 13 - .5) * wide, gy - 4 * H * (.25 + .35 * rnd(k)) * u * (1 - u), H * .035 * (1 + k % 3 * .6), 0, 7); x.fill(); } } } }
    x.restore();
  }
  // แถบพลังศัตรู
  function bar(x, me, K, X, Y, W, hp, t, al, fogged) {
    x.save(); x.globalAlpha = al; x.font = "600 17px 'Codex Serif',serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#160c09cc'; x.strokeText(K.F[0], X, Y); x.fillStyle = '#fff6e4'; x.fillText(K.F[0], X, Y);
    const y = Y + 14, h = 11, r = (X0, w, f) => { if (w < 1) return; x.fillStyle = f; x.beginPath(); x.roundRect ? x.roundRect(X0, y, w, h, 5.5) : x.rect(X0, y, w, h); x.fill(); }; r(X - W / 2 - 2, W + 4, '#160c09e0'); me.hpLag = me.hpLag === undefined || me.hpLag < hp ? hp : max(hp, me.hpLag - .012); r(X - W / 2, W * me.hpLag, '#fff1c8'); const g = x.createLinearGradient(X - W / 2, 0, X + W / 2, 0); g.addColorStop(0, '#d8382c'); g.addColorStop(1, '#ff9c4a'); r(X - W / 2, W * hp, fogged ? '#7e8f98' : g); x.globalAlpha = al * .35; x.fillStyle = '#fff'; if (hp > .03) x.fillRect(X - W / 2 + 4, y + 2, max(0, W * hp - 8), 2.4); x.restore();
  }
  // พลังที่เหลือ ณ เวลา t
  function hp(d, t) { if (d.foe.hid) return t > d.end ? (d.ok ? 0 : .7) : 1; const n = d.foe.ev.length; let v = 1; d.foe.ev.forEach((e, i) => { if (t > d.foe.at[i]) v += e === 'a' ? -.86 / n : e === 'f' ? .1 : 0; }); v = cl(v, .14, 1); if (t > d.end) v = d.ok ? 0 : max(v, .45); return v; }
  // สัตว์เทพ: แผ่นท่าละ 6 ช่อง (map/kb-<ชื่อ>.webp 3×2 สร้างด้วย tools/beast-poses.py)  [กว้าง, สูง, พื้นจากล่าง, ขอบบน ซ้าย ขวา ของท่ายืน เป็นสัดส่วนของช่อง]
  //  ร่างเทพ 0-1 ยืน 2 โฉบ 3 รวมพลัง 4 ปล่อยพลัง 5 สลาย   ลูกสัตว์ 0-1 ยืน 2 สูดลม 3 คำราม 4 กระโดดดีใจ 5 ขดตัวเรืองแสง   ไข่ 0 เต็มใบ 1-3 ร้าวขึ้นเรื่อย ๆ 4 แตก 5 เปลือกเปล่า
  const KB = { dragon: [902, 470, .0534, .14, .2, .716], phoenix: [616, 470, .0474, .074, .13, .76], fox: [597, 430, .0543, .014, .134, .859], cdragon: [487, 360, .0627, .028, .175, .729], cphoenix: [424, 360, .073, .047, .09, .703], cfox: [463, 360, .0412, .056, .097, .756], egg: [401, 400, .0285, .135, .037, .958] }, KBN = k => (k[0] === 'g' ? '' : 'c') + ['dragon', 'phoenix', 'fox'][+k[3]];
  return { KB, KBN, KF, sheet: k => `map/kf-${k}.webp`, size: k => { const [w, h, b, t, l, r] = KF[k]; return w * (r - l) / (h * (1 - b - t)); }, FOE, MOVE, NEAR, COL, HIT, LONG, events, cast, foe, strike, rage, bar, hp, img: k => `map/b-${k}.webp` };
})();
