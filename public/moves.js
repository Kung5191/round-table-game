// ท่าของจิบิแบบผิวเดียว: จังหวะ ขา ลำตัว หัว และผ้าคลุมมาจาก Trek.POSE ทั้งหมด ไฟล์นี้คุมเฉพาะแขน ข้อมือ และการจับอาวุธ
// วิธีใช้: Moves.fit(R, P, n) แปลงท่าจาก Trek.POSE เป็นท่าของ Rig   P.kind = [[ชื่อท่า, ค่าที่ใช้สร้างท่า, น้ำหนัก]…]   n = ครั้งที่โจมตี (หอกสลับท่า)
// อาวุธขึ้นกับชุดที่สวม ซึ่งเซิร์ฟเวอร์สุ่มจากเพศที่เลือกโดยไม่ดูบทบาท ห้ามให้ท่าใดขึ้นกับบทบาทลับ
const Moves = (() => {
  'use strict';
  const { sin, max, PI } = Math, { cl, sm, mix, BASE } = Rig, TAU = PI * 2, HIT = .34, LONG = .8;
  const EASE = { l: v => v, s: sm, o: v => 1 - (1 - v) ** 3, i: v => v ** 2.6, b: v => { v -= 1; return 1 + 2.4 * v ** 3 + 1.4 * v * v; } };
  // ตารางจังหวะ: [เวลา, {ค่า}, แบบเร่ง] ค่าที่ไม่ได้เขียนคงของเดิม
  function track(K) {
    const T = {}; for (const n of new Set(K.flatMap(k => Object.keys(k[1])))) { const a = T[n] = []; K.forEach(([t, o, e], i) => { if (!(n in o)) return; const p = a[a.length - 1]; if (p && i && K[i - 1][0] > p[0] && typeof p[1] === 'number') a.push([K[i - 1][0], p[1], EASE.l]); a.push([t, o[n], EASE[e || 's']]); }); }
    return (u, P) => { for (const n in T) { const a = T[n]; let i = 0; while (i < a.length - 1 && u >= a[i + 1][0]) i++; const A = a[i], B = a[i + 1]; P[n] = u <= A[0] || !B || typeof A[1] !== 'number' ? A[1] : mix(A[1], B[1], B[2](cl((u - A[0]) / (B[0] - A[0])))); } return P; };
  }
  // ท่าถือประจำอาวุธ: a = ต้นแขน  e = ศอก  w = ทิศอาวุธ  pl = ค้ำพื้น  fs = ศอกงอเข้าหาคนดู  hd = หัวอาวุธลงพื้น  sl = ด้ามพลิกในมือได้
  const HOLD = {
    maul: { a: -.20, e: -1.02, w: 0, pl: 1, fs: .42, hd: 1, sl: .9 }, staff: { a: -.20, e: -1.02, w: 3.08, pl: 1, fs: .42 }, bow: { a: -.20, e: -1.04, w: 3.16, fs: .42 }, torch: { a: -.30, e: -1.12, w: 2.98, fs: .36 },
    low: { a: -.42, e: .40, w: 1.22 }, rapier: { a: -.42, e: .48, w: 1.35 }, book: { a: -.22, e: .32, w: 3.1 }, lute: { a: .3, e: 1.2, w: 1.2 }, none: { a: -.06, e: .32, w: 1.2 },
  };
  const rest = R => HOLD[R.hold] || HOLD.none, armed = R => !['none', 'lute', 'book'].includes(R.hold), butt = R => (R.k === 'bear' ? -210 : -197);
  // ท่าของตัว ขา หัว ผ้าคลุม จาก Trek.POSE   แขนดิบใช้กับท่ามือเปล่า
  const from = (Q, j, o) => ({ ...BASE, j, qN: Q.hip[0], qF: Q.hip[1], kN: Q.knee[0], kF: Q.knee[1], ln: Q.lean || 0, pr: Q.lean || 0, hr: Q.head.r || 0, hx: Q.head.x || 0, hy: Q.head.y || 0, face: Q.head.k || 'h0', mt: Q.mt ?? Q.cape.t ?? 0, y: Q.lift || 0, rot: Q.rot || 0, sx: Q.sx || 1, sy: Q.sy || 1, wide: Q.wide || 1, br: Q.br || 0, sw: Q.skirt || 0, ca: Q.cape.a || 0, cf: Q.cape.flow || 0, cw: Q.cape.wave ?? 1, gear: Q.gear ?? 1, aN: Q.arm[0], eN: Q.elb[0], aF: Q.arm[1], eF: Q.elb[1], ...o });
  const grip = (R, P, a = 0, e = 0) => { if (R.hold === 'none') return P; const h = rest(R); return Object.assign(P, { aN: h.a + a, eN: h.e + e, wa: h.w, pl: h.pl || 0, fs: h.fs || 0, hd: h.hd || 0, sl: h.sl || 0 }); };
  // ยืนพัก: ค้อนกับขวานเอาหัวลงพื้น มือจับใกล้ปลายด้าม   ไม้เท้ากับหอกค้ำพื้น มืออยู่ที่ตัวด้าม
  const plant = (R, P, a, e) => { grip(R, P, a, e); if (R.hold === 'maul') Object.assign(P, { ik: 1, ix: -118, iy: butt(R), wa: -.14 }); if (R.hold === 'staff') Object.assign(P, { ik: 1, ix: -116, iy: R.grip ? -cl((R.p.prop[3] - R.grip) * R.G.k, 140, 168) : -158, wa: 3.1 }); return P; };
  // ชูอาวุธ: เหยียดแขนเฉียงออกข้าง อาวุธจึงตั้งตรงข้างหัว
  const lofty = (R, P) => { if (armed(R)) { P.eN += .74; P.aN += .12; P.wa += .10; if (R.hold === 'maul') P.sl = .9; } if (R.hold === 'book') P.flo = 1; return P; };
  // หนีบอาวุธไว้ข้างเอวตอนวิ่งและกระโดด  s = จังหวะแกว่ง
  function tuck(R, P, s = 0) {
    if (R.hold === 'maul') return Object.assign(P, { aN: -.55 - .16 * s, eN: .46, wa: -1.48 + .07 * s, pl: 0, fs: .04, hd: 1, sl: .9 });
    if (R.hold === 'staff') return Object.assign(P, R.behind ? { pl: .35, wa: 3.62 + .05 * s, aN: -.34 - .1 * s, eN: -.95, fs: .5 } : { pl: 0, wa: 1.98 + .05 * s, aN: -.62 - .16 * s, eN: .86 + .08 * s, fs: .12, sl: .9 });
    return P;
  }
  // ---------- โจมตี: โดนเป้าที่ .34 วิ จบที่ .8 วิ ----------
  // หอก: แทงสองมือ → แทงรัวสองที → ฟาด   หอกน้ำแข็งแทงแล้วพลังพุ่งออกจากปลาย
  const COMBO = { lion: ['stab', 'jab', 'slash'], frost: ['stab', 'jab'] };
  const style = (R, mv, n = 0) => { const c = COMBO[R.k]; return c ? c[n % c.length] : R.hold === 'bow' ? 'bow' : R.k === 'ranger' ? 'shot' : R.hold === 'lute' ? 'strum' : R.hold === 'maul' ? 'maul' : ['fire', 'gale', 'moon', 'spear', 'ham'].includes(mv) ? 'slash' : 'cast'; };
  const own = { aF: .14, eF: .3 };
  const PLAN = {
    stab: h => [[0, { ...h, ...own, sl: 0, up: 0, uf: 0, two: 0, sup: 84, tl: 0, tx: 0, bt: 0 }], [.02, { up: 1 }, 'l'], [.05, { sl: .9 }, 's'], [.06, { uf: 1 }, 'l'],
      [.12, { aN: -.62, eN: .55, wa: 2.1, pl: 0, fs: .1, two: .8, bt: .7, aF: .9, eF: .4 }, 's'], [.22, { aN: -1.12, eN: .82, wa: 1.66, fs: 0, sl: .8, two: 1, bt: 1, sup: 104, tl: -.10, tx: -14 }, 's'], [.275, { aN: -1.2, eN: .86, tx: -18, tl: -.12 }, 's'],
      [.34, { aN: .98, eN: -.02, wa: 1.70, sup: 80, tl: .04, tx: 26 }, 'i'], [.45, { aN: 1.02, eN: -.04, tx: 30 }, 'o'], [.56, { aN: .55, eN: .3, tx: 14 }, 's'], [.62, { two: 0 }, 's'], [.66, { uf: 0 }, 'l'], [.77, { ...h, ...own, bt: 0, tl: 0, tx: 0 }, 's'], [.79, { up: 0 }, 'l']],
    jab: h => [[0, { ...h, ...own, sl: 0, up: 0, uf: 0, two: 0, sup: 84, tl: 0, tx: 0, bt: 0 }], [.02, { up: 1 }, 'l'], [.05, { sl: .9 }, 's'], [.06, { uf: 1 }, 'l'],
      [.12, { aN: -.62, eN: .55, wa: 2.1, pl: 0, fs: .1, two: .8, bt: .7, aF: .9, eF: .4 }, 's'], [.22, { aN: -1.05, eN: .8, wa: 1.72, fs: 0, sl: .8, two: 1, bt: 1, sup: 104, tl: -.08, tx: -12 }, 's'], [.28, { aN: -1.12, eN: .84, tx: -15 }, 's'],
      [.34, { aN: .82, eN: .05, wa: 1.78, sup: 82, tl: 0, tx: 20 }, 'i'], [.375, { aN: .86 }, 'o'], [.45, { aN: -.72, eN: .8, wa: 1.66, sup: 102, tx: -6, tl: -.04 }, 's'], [.465, { aN: -.76 }, 's'],
      [.52, { aN: 1.0, eN: -.04, wa: 1.64, sup: 78, tx: 34, tl: .06 }, 'i'], [.59, { aN: 1.02, tx: 36 }, 'o'], [.66, { two: 0, aN: .45, eN: .3 }, 's'], [.68, { uf: 0 }, 'l'], [.77, { ...h, ...own, bt: 0, tl: 0, tx: 0 }, 's'], [.79, { up: 0 }, 'l']],
    // ค้อนและขวาน: อีกมือเข้ามาจับ เงื้อพาดไหล่ เหวี่ยงข้ามหัว ทุบลงพื้นข้างหน้า   rs = อยู่ในท่าพักแค่ไหน
    maul: () => [[0, { ...own, aN: -.2, eN: 1.2, ik: 1, sl: .9, ix: -118, iy: -197, rs: 1, wa: 6.14, sup: -46, pl: 1, hd: 1, fs: .42, up: 0, uf: 0, two: 0, tl: 0, tx: 0 }], [.04, { uf: 1 }, 'l'], [.05, { hd: .9 }, 'l'], [.12, { rs: 0, ix: -84, iy: -186, wa: 5.0, pl: 0, hd: 0, fs: .32, two: 1 }, 's'],
      [.20, { ix: -84, iy: -238, wa: 4.02, fs: .34, tl: -.05 }, 's'], [.27, { ix: -88, iy: -244, wa: 4.14, tl: -.08, tx: -6 }, 's'], [.275, { up: 1 }, 'l'], [.31, { ix: -20, iy: -262, wa: 2.9, fs: .2, tl: 0 }, 'i'],
      [.345, { ix: 58, iy: -186, wa: 1.42, fs: .1, tl: .06, tx: 16 }, 'l'], [.40, { ix: 62, iy: -138, wa: 1.02 }, 'o'], [.55, { ix: 60, iy: -136, wa: 1.02, tl: .04, tx: 14 }, 's'], [.58, { two: 1 }, 'l'], [.63, { up: 0 }, 'l'], [.66, { two: 0 }, 's'], [.67, { uf: 0 }, 'l'], [.77, { ...own, rs: 1, ix: -118, iy: -197, wa: -.14, pl: 1, hd: 1, fs: .42, tl: 0, tx: 0 }, 's']],
    // ฟัน: ยกไปหลังไหล่ แล้วเหวี่ยงผ่านเป้า   คาตานะฟันลงสองมือ
    slash: (h, R) => { const up = h.wa > 2 ? 0 : TAU, two = R.k === 'lion' || R.k === 'ronin' ? 1 : 0; return [[0, { ...h, ...own, aN: h.aN + TAU, wa: h.wa + up, bl: 0, up: 0, two: 0, uf: 0, sup: R.k === 'ronin' ? -34 : 62, sl: 0 }], [.02, { up: 1 }, 'l'], [.08, { aN: 4.7, eN: .3, wa: up ? 6.1 : 4.0, pl: 0, fs: 0, sl: .45, bl: .8 }, 's'],
      [.20, { aN: 3.15, eN: .85, wa: 4.95, bl: 1, aF: 1.0, eF: .5 }, 's'], [.25, { aN: 3.2, eN: 1.0, wa: 5.15 }, 's'], [.26, { uf: two }, 'l'], [.345, { aN: 1.2, eN: .05, wa: 1.48, aF: two ? .9 : -.4, eF: two ? .3 : .6, two }, 'i'], [.36, { sl: .3 }, 'l'], [.43, { aN: .85, eN: .1, wa: 1.12, sl: 0 }, 'o'], [.54, { aN: .8 }, 's'], [.62, { two: 0 }, 's'], [.64, { uf: 0 }, 'l'], [.77, { ...h, ...own, bl: 0 }, 's'], [.79, { up: 0 }, 'l']]; },
    // ร่ายเวท: ชูอาวุธรวมพลัง แล้วแบมืออีกข้างผลักพลังออกไป
    cast: (h, R) => { const bk = R.hold === 'book' ? 1 : 0; return [[0, { ...h, ...own, flo: 0, up: 0, uf: 0, hF: 'back', vF: .12 }], [.02, { up: 1 }, 'l'], [.08, { hF: 'fist' }, 'l'], [.17, { aN: -1.75, eN: -.8, wa: 3.05, pl: 0, fs: .1, aF: 1.3, eF: .8, flo: bk }, 's'], [.18, { uf: 1 }, 'l'], [.22, { aN: -1.85 }, 's'], [.235, { hF: 'open' }, 'l'],
      [.29, { aN: -1.3, eN: -1.0, wa: 2.72, aF: 1.72, eF: 0, vF: .34 }, 'i'], [.52, { aN: -1.25, aF: 1.62 }, 's'], [.68, { hF: 'back' }, 'l'], [.76, { ...h, aF: .2, eF: .35, flo: 0, vF: .12 }, 's'], [.78, { up: 0, uf: 0 }, 'l']]; },
    // ธนู: ส่งคันธนูไปมือหน้า อีกมือดึงสายมาถึงแก้ม แล้วปล่อย
    bow: h => [[0, { ...h, ...own, bh: 0, dr: 0, ar: 0, ik: 0, up: 0, uf: 0 }], [.032, { aF: .9, eF: .5, aN: .1, eN: .3, wa: 3.1, up: 1, uf: 1 }, 's'], [.096, { bh: 1, aF: 1.62, eF: .02, ik: 1 }, 's'], [.128, { ar: 1 }, 's'], [.223, { dr: 1, aF: 1.55 }, 's'], [.236, { dr: 1.03 }, 'l'], [.242, { dr: 0, ar: 0, ik: .8 }, 'l'], [.266, { ik: 0, aN: -1.0, eN: .9, aF: 1.72 }, 'o'],
      [.34, { aN: -.8, eN: 1.1, aF: 1.5 }, 'b'], [.52, { aF: 1.42, aN: -.6 }, 's'], [.60, { aN: h.aN, eN: h.eN, wa: h.wa }, 's'], [.645, { aF: .8, eF: .5, bh: .5 }, 's'], [.70, { bh: 0, uf: 0 }, 's'], [.8, { ...h, ...own, up: 0 }, 's']],
    // หน้าไม้: ประทับสองมือ เล็ง ยิง แรงถีบดันปลายขึ้น
    shot: h => [[0, { ...h, ...own, ar: 0, thin: 0, gs: 0, ik: 0, ix: 16, iy: -166, two: 0, up: 0, uf: 0, sup: 92 }], [.057, { wa: 2.4, aN: -.3, eN: .3, pl: .6 }, 's'], [.062, { up: 1, uf: 1 }, 'l'], [.124, { ik: 1, ix: 16, iy: -166, wa: 1.70, pl: 0, gs: 1, two: 1, thin: 1, ar: 1, aN: -.6, eN: 1.8 }, 's'], [.206, { ix: 12, iy: -168, wa: 1.60 }, 's'], [.234, { ar: 1 }, 'l'], [.237, { ar: 0 }, 'l'],
      [.258, { ix: -6, iy: -176, wa: 1.88 }, 'o'], [.353, { ix: 12, iy: -167, wa: 1.61 }, 'b'], [.51, { ix: 14 }, 's'], [.642, { two: 0, thin: .3, gs: 0, ik: 0, aN: -.3, eN: -.2, wa: 2.4, pl: .8 }, 's'], [.668, { uf: 0, up: 0 }, 'l'], [.787, { ...h, ...own, thin: 0 }, 's']],
  };
  const made = new Map(), plan = (R, s) => { const id = R.k + s; if (!made.has(id)) { const g = rest(R); made.set(id, track(PLAN[s]({ aN: g.a, eN: g.e, wa: g.w, pl: g.pl || 0, fs: g.fs || 0 }, R))); } return made.get(id); };
  // u = วินาทีตั้งแต่เริ่มออกตัว   ลำตัวใช้ท่าของวิธีโจมตีนั้น   ถ้าฉากพากระโดดเข้าหาเป้า (Q.hop) ความสูงมาจากฉาก
  function strike(R, Q, [t, j, u, c], n) {
    const s = style(R, Duel.MOVE[R.k], n), B = s === 'strum' ? Trek.POSE.strum(t, j, u) : s === 'cast' ? Trek.POSE.chant(t, j, u) : s === 'bow' || s === 'shot' ? Trek.POSE.shoot(t, j, u) : Trek.POSE.slash(t, j, u, c), P = from(B, j, { hN: 'fist', hF: 'fist', y: Q.hop ? Q.lift || 0 : B.lift || 0 });
    if (s === 'strum') { const k = sm(u / .1) * (1 - sm((u - .62) / .16)), q = sin(u * 32), on = k > .15 ? 1 : 0; return Object.assign(grip(R, P), own, { fs: .5 * k, ik: k, ix: 5 * q, iy: 20 * q, two: k, uf: on, up: on, lr: .3 * k }); }
    plan(R, s)(u, P); P.ln += P.tl || 0; P.px += P.tx || 0; if (s === 'maul') { P.ix += 95 * sin(P.ln); P.iy += P.rs * (butt(R) + 197); } return P;
  }
  // ---------- แขนของแต่ละท่า ----------
  // แขนไกลปล่อยข้างตัว / ใช้ตามท่าเดิม
  const hang = (P, t, j) => Object.assign(P, { aF: .13 + .05 * sin((t * 2.1 + j * 1.9) * .7), eF: .3 + .05 * sin(t * 2.1 + j * 1.9) });
  const stand = (hF, hN = hF, far) => (R, P, [t, j]) => { const b = sin(t * 2.1 + j * 1.9); if (!far) hang(P, t, j); if (hF) { P.hF = hF; if (R.hold === 'none') P.hN = hN; } return plant(R, P, .02 * b, .03 * b); };
  // เดิน: แขนสวนกับขา อาวุธแกว่งเบา ๆ
  const stride = (R, P, o, A, k) => { const s = sin(o), z = v => max(0, v) ** 1.15; P.aF = .7 * A * 1.25 * s + .02; P.eF = .42 + .38 * z(s); if (R.hold === 'none') return P; grip(R, P, -.95 * A * 1.25 * s * k, .25 * A * z(-s)); if (R.hold === 'staff') { P.pl = .72; P.wa += .1 + .05 * sin(2 * o); } if (R.hold === 'maul') Object.assign(P, { aN: -.30 - .16 * s, eN: .34 + .06 * z(-s), wa: -1.30 + .05 * sin(2 * o), pl: 0, fs: .04 }); return P; };
  // ท่าแสดงอารมณ์: เก็บอาวุธ ใช้สองมือเปล่า   [มือใกล้, มือไกล]
  const act = (hN, hF) => (R, P) => Object.assign(P, { up: 1, uf: 1, hN, hF, away: 1 });
  const ARM = {
    idle: stand(), bit0: stand(), bit2: stand(), doze: stand(), sad: stand(), bit3: stand('fist', 'fist', 1), tense: stand('fist', 'fist', 1), awe: stand('back', 'back', 1), give: stand('open', 'open', 1),
    bit4: (R, P, a) => { stand('fist', 'fist', 1)(R, P, a); P.uf = 1; if (R.hold === 'none') P.up = 1; return P; }, // บิดขี้เกียจ
    walk: (R, P, [t, j, f = 2.2, A = .62]) => { P.vx = 396 * f / 2.2; return stride(R, P, (t * f + j * .37) * TAU, A, .28); },
    sprint: (R, P, [t, j]) => { const o = (t * 3.5 + j * .37) * TAU; Object.assign(P, { hN: 'fist', hF: 'fist', vx: 600 }); return tuck(R, stride(R, P, o, .92, .26), sin(o)); },
    leap: (R, P) => { Object.assign(P, { hN: 'fist', hF: 'fist' }); return R.hold === 'none' ? P : tuck(R, grip(R, P)); },
    flinch: (R, P) => { P.hF = 'open'; return R.hold === 'none' ? P : tuck(R, grip(R, P)); },
    cheer: (R, P) => { Object.assign(P, { up: 1, uf: 1, hN: 'fist', hF: 'fist' }); P.wa = 3.14; return lofty(R, P); },
    dance: (R, P, [t], Q) => { Object.assign(P, { up: 1, uf: 1, hN: 'open', hF: 'open', vF: .12 + .2 * sin(t * 7.5 - .6), wa: 3.14 + .2 * sin(t * 7.5), aF: P.aF + .06, eF: P.eF - .42 }); if (Q.bare) return P; P.gear = 1; return lofty(R, P); },
    bit1: (R, P, [t, j]) => { const w = sin(t * 9), v = -.22 * sin(t * 9 - .8); hang(P, t, j); if (!armed(R) && R.hold !== 'book') return Object.assign(P, { up: 1, hN: 'open', vN: v }); plant(R, P); return Object.assign(P, { aF: 2.05 + .2 * w, eF: .5 - .25 * w, uf: 1, hF: 'open', vF: v }); }, // โบกมือ
    fall: (R, P, [, , u]) => { const h = sin(PI * cl(u / .42)), d = sm((u - .3) / .25), g = rest(R), a = sm(u / .1); if (u < .42) P.hN = P.hF = 'open'; P.aF = mix(1.5 * h + .14, .35, d); P.eF = mix(.3, .5, d); if (R.hold === 'none') { P.aN = mix(1.6 * h, -.75, d); return P; } if (R.hold === 'lute') return Object.assign(P, { aN: g.a, eN: g.e }); return Object.assign(P, { aN: mix(mix(g.a, .9, a), -.72, d), eN: mix(mix(g.e, .2, a), .12, d), wa: mix(mix(g.w, 2.5, a), 4.6, d), fs: (g.fs || 0) * (1 - a), hd: (g.hd || 0) * (1 - sm(u / .08)), sl: g.sl || 0 }); },
    swear: act('back', 'open'), cross: act('back', 'back'), plead: act('back', 'back'), think: act('fist', 'back'), laugh: act('back', 'back'), hear: act('open', 'fist'), praise: act('open', 'open'), deny: act('open', 'open'), calm: act('fist', 'open'), idea: act('fist', 'point'), point: act('fist', 'point'),
    salute: act('back', 'open'), bow: act('back', 'open'), shrug: act('open', 'open'), stomp: act('fist', 'fist'), weep: act('fist', 'fist'), bashful: act('back', 'back'),
  };
  ARM.joy = ARM.cheer; const HITS = new Set(['slash', 'shoot', 'chant', 'strum']), KEEP = ['wa', 'pl', 'hd', 'sl', 'ix', 'iy'];
  function fit(R, Q, n = 0) {
    const L = Q.kind || [['idle', [Q.cape.t, 0], 1]], one = ([k, a]) => (HITS.has(k) ? strike(R, Q, a, n) : (ARM[k] || ARM.idle)(R, from(Q, a[1]), a, Q)), [a, b] = L; let P = one(a), id = a[0];
    // กำลังเปลี่ยนจากท่าหนึ่งไปอีกท่า: ผสมเฉพาะแขน ลำตัวผสมมาแล้วจาก Trek
    if (b) { const X = one(b), w = b[2]; for (const [A, B] of [[P, X], [X, P]]) if (!B.away && (A.away || !A.ik && B.ik)) for (const k of KEEP) A[k] = B[k]; P.gear = X.gear = b[0] === 'dance' && !Q.bare ? 1 : Q.gear ?? 1; for (const k in X) P[k] = typeof X[k] === 'number' && typeof P[k] === 'number' ? mix(P[k], X[k], w) : w > .5 ? X[k] : P[k] ?? X[k]; id += b[0]; }
    P.id = id + (HITS.has(a[0]) ? n : ''); P.dur = HITS.has(a[0]) ? .06 : a[0] === 'fall' || a[0] === 'flinch' ? .05 : a[0] === 'leap' ? .08 : .16; return P;
  }
  return { fit, style, HIT, LONG };
})();
