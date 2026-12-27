// แมพเดินทางและจิบิอัศวิน วาดด้วย Canvas 2D (ไม่ต้องใช้ WebGL)
// จิบิแต่งตัวตาม "ที่นั่ง" เท่านั้น: ชุดเกราะ = ที่นั่ง % 4  สีผ้าและโล่ = โล่ประจำผู้เล่น  ห้ามให้ขึ้นกับบทบาท
// ภาพชิ้นส่วนอยู่ที่ map/k-<ชุด>.webp: ครึ่งบน = ภาพจริง ครึ่งล่าง = ผ้าที่ย้อมสีได้  ตาราง KIT สร้างจาก tools/portraits/knights.py
const Trek = (() => {
  'use strict';
  const { sin, cos, abs, min, max, floor, hypot, PI } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), sm = v => { v = cl(v); return v * v * (3 - 2 * v); }, out = v => 1 - (1 - cl(v)) ** 3, mix = (a, b, t) => a + (b - a) * t, back = v => { v = cl(v) - 1; return 1 + 2.7 * v ** 3 + 1.7 * v * v; };
  // [x, y, กว้าง, สูง, จุดหมุน x, y, จุดงอ x, y, ขอบบนท่อนล่าง, ขอบล่างท่อนบน]
  const KIT = {dragon:{h:587,neck:123.0,sh:[[-82.7,90.7],[82.7,90.7]],p:{h0:[2,2,289,293,168.6,287.1],hb:[294,2,289,293,168.6,287.1],h1:[586,2,284,293,161.8,286.5],h2:[873,2,281,293,156.2,286.5],body:[2,298,237,287,125.4,145.8],arm:[242,298,87,236,44.0,44.2,48.0,107.7,100,116],leg:[332,298,110,234,41.2,8.4,44.2,68.9,34,86],leg2:[445,298,118,234,40.1,8.4,43.1,68.9,34,86],cape:[566,298,230,276,175.5,8.5]}},griffin:{h:575,neck:123.0,sh:[[-75.6,86.7],[79.6,86.7]],p:{h0:[2,2,285,290,185.4,283.0],hb:[290,2,285,290,185.4,283.0],h1:[578,2,280,288,180.3,281.3],h2:[861,2,273,287,170.2,280.8],body:[2,295,240,278,125.7,143.4],arm:[245,295,94,241,58.5,54.9,45.4,112.3,103,121],leg:[342,295,128,220,70.6,10.9,68.5,65.3,31,79],leg2:[473,295,128,220,70.6,10.3,68.5,64.7,30,79],cape:[604,295,220,260,149.0,7.4]}},phoenix:{h:623,neck:121.0,sh:[[-72.6,87.7],[68.5,87.7]],p:{h0:[2,2,284,327,160.2,274.0],hb:[289,2,284,327,160.2,274.0],h1:[576,2,279,327,154.6,274.0],h2:[858,2,277,327,154.0,274.5],body:[2,332,235,277,127.5,140.2],arm:[240,332,92,239,47.6,46.5,39.5,111.0,98,118],leg:[335,332,112,272,54.3,12.3,58.4,101.0,68,115],leg2:[450,332,114,272,54.3,12.3,58.4,101.0,68,115],cape:[567,332,237,289,170.8,20.2]}},moon:{h:589,neck:106.8,sh:[[-63.5,76.6],[64.5,76.6]],p:{h0:[2,2,284,318,184.2,266.7],hb:[289,2,284,318,184.2,266.7],h1:[576,2,274,318,173.6,266.7],h2:[853,2,273,317,173.6,266.7],body:[2,323,236,260,122.4,117.0],arm:[241,323,76,214,40.3,37.5,33.3,90.9,81,100],leg:[320,323,122,258,61.0,12.9,65.1,89.5,60,106],leg2:[445,323,122,258,61.0,13.4,65.1,90.0,61,106],cape:[570,323,226,264,159.9,13.6]}},archer:{h:682,neck:125.0,sh:[[-64.5,97.8],[68.5,97.8]],p:{h0:[2,2,288,320,189.8,266.3],hb:[293,2,288,320,189.8,266.3],h1:[584,2,269,320,173.0,266.3],h2:[856,2,268,320,174.2,266.9],body:[2,325,237,282,121.3,139.2],arm:[242,325,90,239,39.5,39.5,37.5,100.0,100,118],leg:[335,325,104,281,45.9,19.9,52.0,108.6,72,123],leg2:[442,325,108,278,45.9,16.6,52.0,105.3,69,119],cape:[553,325,255,293,191.5,28.0],prop:[811,325,83,355,22.1,150.6]}},healer:{h:992,neck:110.9,sh:[[-60.5,86.7],[60.5,86.7]],p:{h0:[2,2,302,326,194.3,267.5],hb:[307,2,302,326,194.3,267.5],h1:[612,2,285,321,178.6,266.3],h2:[2,331,292,321,186.5,268.0],body:[297,331,258,296,138.1,125.1],arm:[558,331,78,193,32.7,22.1,35.7,89.6,80,100],leg:[639,331,99,241,38.0,18.3,42.0,76.7,42,95],leg2:[741,331,100,240,38.0,17.7,42.0,76.2,42,94],cape:[844,331,251,284,178.3,21.3],prop:[2,655,123,335,61.3,182.6]}},bard:{h:911,neck:121.0,sh:[[-68.5,94.8],[68.5,94.8]],p:{h0:[2,2,332,298,192.6,294.2],hb:[337,2,332,298,192.6,294.2],h1:[672,2,308,298,167.4,295.3],h2:[2,303,308,298,170.2,294.8],body:[313,303,232,298,120.4,134.2],arm:[548,303,92,208,47.3,28.9,42.2,97.4,93,108],leg:[643,303,128,242,47.0,22.6,43.0,89.2,80,101],leg2:[774,303,127,235,47.0,22.1,43.0,88.6,80,101],cape:[904,303,261,287,190.6,22.5],prop:[2,604,119,305,61.3,184.2]}},smith:{h:930,neck:112.9,sh:[[-76.6,92.7],[72.6,92.7]],p:{h0:[2,2,301,295,187.6,290.9],hb:[306,2,301,295,187.6,290.9],h1:[610,2,299,295,184.2,290.9],h2:[2,300,295,295,182.0,290.9],body:[300,300,258,297,131.9,134.1],arm:[561,300,74,199,38.3,31.6,37.3,70.9,74,80],leg:[638,300,122,251,49.5,21.6,52.5,85.1,32,104],leg2:[763,300,126,250,49.5,21.6,52.5,85.1,32,104],cape:[892,300,262,295,191.2,19.4],prop:[2,600,166,328,78.6,220.6]}},magef:{h:845,neck:112.9,sh:[[-60.5,86.7],[55.4,86.7]],p:{h0:[2,2,330,315,191.0,268.8],hb:[335,2,330,315,191.0,268.8],h1:[668,2,330,316,190.4,268.8],h2:[2,321,326,315,187.6,268.8],body:[331,321,258,282,137.5,126.3],arm:[592,321,70,224,38.6,24.6,35.6,66.0,57,72],leg:[665,321,96,275,40.1,28.2,46.1,82.7,46,97],leg2:[764,321,97,274,40.1,27.7,46.1,82.1,46,96],cape:[864,321,242,270,171.6,16.0],prop:[2,639,133,204,123.4,134.4]}},magem:{h:869,neck:125.0,sh:[[-70.6,92.7],[70.6,92.7]],p:{h0:[2,2,324,293,180.9,291.0],hb:[329,2,324,293,180.9,291.0],h1:[656,2,321,293,178.6,292.1],h2:[2,298,324,294,179.2,292.7],body:[329,298,245,315,129.6,139.3],arm:[577,298,73,235,43.1,39.4,41.1,75.7,67,84],leg:[653,298,117,241,42.8,20.2,49.8,75.6,21,94],leg2:[773,298,123,241,42.8,20.2,49.8,75.6,21,94],cape:[899,298,254,287,184.0,17.1],prop:[2,616,134,251,66.4,188.7]}}};
  const SUIT = { m: ['dragon', 'griffin', 'bard', 'smith', 'magem'], f: ['phoenix', 'moon', 'archer', 'healer', 'magef'] }, ORDER = [...SUIT.m, ...SUIT.f], HS = 1, BS = .74, LS = { dragon: .68, griffin: .72, phoenix: .6, moon: .64, archer: .59, healer: .69, bard: .7, smith: .67, magef: .62, magem: .7 }, AS = .7, CS = .74, TALL = 520;
  // อุปกรณ์ประจำอาชีพ: a = มุมเอียง  k = ขนาด  front = คล้องไว้ด้านหน้าตัว (ลูต) ไม่มี = ถือในมือข้างใกล้
  const PROP = { archer: { a: -.3, k: .8, arm: -.86, elb: .42 }, healer: { a: -.24, k: .86, arm: -.84, elb: .5 }, smith: { a: -.5, k: .76, arm: -.8, elb: .42 }, bard: { a: .92, k: .7, front: [-26, -44], arm: .3, elb: 1.2 }, magef: { a: -.12, k: .62, arm: -.62, elb: .5 }, magem: { a: -.34, k: .8, arm: -.84, elb: .5 } };
  const cv2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pics = new Map(), pic = u => { if (!pics.has(u)) pics.set(u, new Promise((y, n) => { const i = new Image(); i.decoding = 'async'; i.onload = () => y(i); i.onerror = () => { pics.delete(u); n(Error(u)); }; i.src = src(u); })); return pics.get(u); };
// ใครใส่ชุดไหน: เซิร์ฟเวอร์สุ่มตอนเริ่มเกมจากเพศที่ผู้เล่นเลือก (P[i].k = ลำดับใน ORDER) โดยไม่ดูบทบาทเลย
  let look = []; const dress = l => { if (String(l) !== String(look)) { look = l; worn.clear(); } };
  const src = u => u; // ไฟล์รวมหน้าเดียวเปลี่ยนที่อยู่ภาพตรงนี้
  const kitOf = i => ORDER[look[i] ?? ((i * 7 + 3) % 10)] || ORDER[0];
  // ย้อมผ้าเป็นสีโล่ของผู้เล่น แล้วเก็บไว้ใช้ซ้ำ
  const worn = new Map();
  async function wear(i) {
    const id = i; if (worn.has(id)) return worn.get(id);
    const k = kitOf(i), im = await pic(`map/k-${k}.webp`), h = KIT[k].h, w = im.naturalWidth, a = cv2(w, h), t = cv2(w, h), x = a.getContext('2d'), y = t.getContext('2d');
    y.drawImage(im, 0, h, w, h, 0, 0, w, h); y.globalCompositeOperation = 'multiply'; y.fillStyle = Art.dye(i); y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-in'; y.drawImage(im, 0, h, w, h, 0, 0, w, h);
    x.drawImage(im, 0, 0, w, h, 0, 0, w, h); x.drawImage(t, 0, 0);
    const sh = await pic(Art.crest(i)).catch(() => null), o = { k, im: a, sh, K: KIT[k], ls: LS[k], prop: PROP[k] }; if (worn.size > 34) worn.delete(worn.keys().next().value); worn.set(id, o); return o;
  }

  // หัวจิบิสำหรับที่นั่งรอบโต๊ะ: แผ่นเดียว 4 หน้า (ปกติ หลับตา ยิ้มกว้าง มึน) ฝากไว้ในสไตล์ชีต หน้าเว็บจึงขยับด้วย CSS ล้วน
  let faceEl = null, faceN = 0, faceOf = '';
  function faces(n, done) {
    const id = n + ':' + look.join(); if (faceOf === id) return faceN >= n; faceOf = id; faceN = 0; faceEl?.remove(); const el = faceEl = document.createElement('style'); document.head.append(el);
    (async () => { let css = ''; for (let i = 0; i < n; i++) { const D = await wear(i), c = cv2(528, 132), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; ['h0', 'hb', 'h1', 'h2'].forEach((k, j) => { const q = D.K.p[k], z = 130 / Math.max(q[2], q[3]); x.drawImage(D.im, q[0], q[1], q[2], q[3], j * 132 + (132 - q[2] * z) / 2, 131 - q[3] * z, q[2] * z, q[3] * z); }); css += `.fz${i}{background-image:url(${c.toDataURL('image/webp', .82)})}`; if (faceEl !== el) return; }
      el.textContent = css; faceN = n; done(); })().catch(() => {}); return false;
  }
  // ---------- หุ่นจิบิ ----------
  // ท่า: hip/knee = [ขาใกล้, ขาไกล] arm/elb = [แขนใกล้, แขนโล่] หน่วยเรเดียน บวก = ไปข้างหน้า  up = ยกแขนเหนือหัว  lift = ลอยจากพื้น
  function knight(x, D, P, X, Y, s, dir = 1) {
    const { K, im, ls } = D, p = K.p, L = p.leg, T = (L[7] - L[5]) * ls, S = (L[3] - L[7] - 5) * ls;
    const foot = j => { const a = P.hip[j], b = P.knee[j] - a; return max(T * cos(a) + S * cos(b) + max(0, sin(-b)) * 0 + 34 * ls * max(0, sin(b)), T * cos(a) * .9); };
    const hy = -max(foot(0), foot(1)), lift = P.lift || 0;
    x.save(); x.translate(X, Y);
    if (!P.bare) { const k = 1 - cl(lift / 260) * .55; x.globalAlpha *= .42 * k; x.fillStyle = '#02070d'; x.beginPath(); x.ellipse(0, 2 * s, 96 * s * k * (P.wide || 1), 24 * s * k, 0, 0, 7); x.fill(); x.globalAlpha /= .42 * k; }
    x.scale(s * dir * (P.sx || 1), s * (P.sy || 1)); x.translate(0, -lift); if (P.rot) { x.translate(0, hy * .9); x.rotate(P.rot); x.translate(0, -hy * .9); }
    const cut = (q, sy, sh, dx, dy, k) => x.drawImage(im, q[0], q[1] + sy, q[2], sh, dx, dy, q[2] * k, sh * k);
    const limb = (q, px, py, a, b, k, low) => { x.save(); x.translate(px, py); x.rotate(-a); if (!low) cut(q, 0, q[9], -q[4] * k, -q[5] * k, k); x.translate((q[6] - q[4]) * k, (q[7] - q[5]) * k); x.rotate(b); cut(q, q[8], q[3] - q[8], -q[6] * k, (q[8] - q[7]) * k, k); x.restore(); };
    // ถือของ: แขนข้างใกล้แกว่งน้อยลง ของจึงไม่เหวี่ยงมั่ว
    const G = D.prop, T0 = P.cape?.t || 0, armA = G && !P.up ? mix(G.arm, P.arm[0], P.head?.k === 'h2' ? 1 : .16) + (G.front ? .13 * sin(T0 * 10) : 0) : P.arm[0], elbA = G && !P.up ? mix(G.elb, P.elb[0], .3) : P.elb[0];
    const by = hy - 14, lean = P.lean || 0, br = P.br || 0;
    // ตัวเอนรอบสะโพก ทุกอย่างเหนือเอวหมุนตาม
    const torso = f => { x.save(); x.translate(0, by); x.rotate(lean); x.scale(1 + br * .012, 1 + br * .02); f(); x.restore(); };
    const nk = -K.neck * BS;
    torso(() => { // ผ้าคลุม: ตัดเป็นแถบ แต่ละแถบช้ากว่ากันเล็กน้อย ผ้าจึงพลิ้วเป็นคลื่น
      const q = p.cape, n = 14, h = q[3] / n, c = P.cape || {}, fl = c.flow || 0, w = c.wave ?? 1, t = c.t || 0, off = v => -fl * 120 * v ** 1.35 + w * 13 * v * sin(t * 6.5 - v * 4.6), dn = v => -fl * 34 * v * v;
      x.save(); x.translate(-8, nk + 12); x.rotate((c.a || 0) + .05);
      for (let i = 0; i < n; i++) { const v = i / n, u = (i + 1) / n, H = h * CS, o = off(v), k = (off(u) - o) / H, y0 = (i * h - q[5]) * CS + dn(v), sy = (H + dn(u) - dn(v)) / H; x.save(); x.transform(1, 0, k, sy, o, y0); x.drawImage(im, q[0], q[1] + i * h, q[2], h + 1, -q[4] * CS, 0, q[2] * CS, (h + 1) * CS); x.restore(); }
      x.restore();
    });
    const [sn, sf] = K.sh;
    const armF = () => torso(() => limb(p.arm, sf[0] * BS * .82, -sf[1] * BS, P.arm[1], -P.elb[1], AS));
    const armN = low => torso(() => limb(p.arm, sn[0] * BS * .86, -sn[1] * BS, armA, -elbA, AS, low));
    const gear = () => { const q = p.prop; if (!G || !q || P.noShield) return; torso(() => { x.save(); let a = G.a; if (G.front) x.translate(G.front[0], G.front[1]); else { const u = (p.arm[7] - p.arm[5]) * AS, f = (p.arm[3] - p.arm[7]) * AS - 13; x.translate(sn[0] * BS * .86 + sin(armA) * u + sin(armA + elbA) * f, -sn[1] * BS + cos(armA) * u + cos(armA + elbA) * f); a += (P.up ? .06 : .04) * sin(T0 * 5 + 1) + (P.prop || 0); } x.rotate(a - lean); x.drawImage(im, q[0], q[1], q[2], q[3], -q[4] * G.k, -q[5] * G.k, q[2] * G.k, q[3] * G.k); x.restore(); }); };
    const sword = () => { if (!P.blade || G) return; torso(() => { const u = (p.arm[7] - p.arm[5]) * AS, f = (p.arm[3] - p.arm[7]) * AS - 10, th = armA + elbA, hx = sn[0] * BS * .86 + sin(armA) * u + sin(th) * f, hy3 = -sn[1] * BS + cos(armA) * u + cos(th) * f, L = 235 * (P.bl ?? 1); x.save(); x.translate(hx, hy3); x.rotate(-(th + .42)); x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(${P.blade},.38)`; x.beginPath(); x.moveTo(-19, 10); x.lineTo(0, L * 1.12); x.lineTo(19, 10); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgb(${P.blade})`; x.beginPath(); x.moveTo(-10, 8); x.lineTo(-7, L * .86); x.lineTo(0, L); x.lineTo(7, L * .86); x.lineTo(10, 8); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-3.4, 8); x.lineTo(0, L * .96); x.lineTo(3.4, 8); x.fill(); x.fillStyle = '#d9a24a'; x.strokeStyle = '#3a240c'; x.lineWidth = 3; x.beginPath(); x.roundRect ? x.roundRect(-30, -2, 60, 12, 5) : x.rect(-30, -2, 60, 12); x.fill(); x.stroke(); x.beginPath(); x.arc(0, -20, 8, 0, 7); x.fill(); x.stroke(); x.restore(); }); };
    if (!P.up) armF();
    limb(p.leg2, 17, hy, P.hip[1], P.knee[1], ls); limb(p.leg, -15, hy, P.hip[0], P.knee[0], ls);
    torso(() => { const q = p.body, sk = P.skirt || 0, cutY = q[5] + 12; cut(q, 0, cutY, -q[4] * BS, -q[5] * BS, BS); x.save(); x.transform(1, 0, sk, 1, 0, 0); cut(q, cutY - 1, q[3] - cutY + 1, -q[4] * BS, (cutY - 1 - q[5]) * BS, BS); x.restore(); });
    const shield = () => { if (!D.sh || P.noShield) return; torso(() => { const a = P.arm[1], e = P.elb[1], u = (p.arm[7] - p.arm[5]) * AS, f = (p.arm[3] - p.arm[7]) * AS * .62, ex = sf[0] * BS * .82 + sin(a) * u, ey = -sf[1] * BS + cos(a) * u, hx = ex + sin(a + e) * f, hy2 = ey + cos(a + e) * f; x.save(); x.translate(hx, hy2); x.rotate(P.shr || 0); x.scale(dir, 1); x.drawImage(D.sh, -50, -58, 100, 121); x.restore(); }); };
    if (!P.up) { if (G?.front) gear(); armN(); shield(); } else if (G?.front) gear();
    torso(() => { const H = P.head || {}, q = p[H.k || 'h0']; x.translate(6 + (H.x || 0), nk + 16 + (H.y || 0)); x.rotate(H.r || 0); x.drawImage(im, q[0], q[1], q[2], q[3], -q[4] * HS, -q[5] * HS, q[2] * HS, q[3] * HS); });
    if (P.up) { armF(); if (G && !G.front) gear(); sword(); armN(); shield(); } else if (G && !G.front) { gear(); armN(1); }
    x.restore(); return hy;
  }
  // blink: กะพริบตาเป็นช่วง ๆ ไม่พร้อมกัน
  const lids = (t, j) => ((t + j * 1.37) % 3.7 < .13 ? 'hb' : 'h0');
  const POSE = {
    idle: (t, j) => { const u = t * 2.1 + j * 1.9, b = sin(u); return { hip: [.1, -.12], knee: [.05, .06], arm: [-.06 + .05 * b, .3 + .05 * sin(u * .7)], elb: [.25, .95], br: b, lean: .015 * sin(u * .5), head: { k: lids(t, j), r: .035 * sin(u * .5 + 1), y: -2 * b }, cape: { t, flow: .06, wave: .55, a: 0 } }; },
    // ก้าวเดิน: ขาแกว่งสลับ เข่างอตอนยกเท้า แขนสวนกับขา ตัวเด้ง ผ้าคลุมกับชายกระโปรงตามแรง
    walk: (t, j, f = 2.2, A = .62) => { const o = (t * f + j * .37) * 2 * PI, s = sin(o), c = cos(o), z = v => max(0, v) ** 1.15; return { hip: [A * s + .06, -A * s + .06], knee: [.12 + 1.3 * A * 1.35 * z(c), .12 + 1.3 * A * 1.35 * z(-c)], arm: [-.95 * A * 1.25 * s, .42 + .16 * s], elb: [.75 + .4 * z(-s), 1.05 + .12 * c], lift: 9 * abs(c) * A * 1.6, lean: .07 + .06 * A + .025 * cos(2 * o), skirt: .10 * sin(2 * o + .8) * A * 1.4, head: { k: lids(t, j), r: -.05 + .055 * sin(2 * o + .9), y: 5 * sin(2 * o + 1.1) * A * 1.5, x: 4 }, cape: { t: t + j, flow: .42 + .5 * A + .07 * sin(2 * o), wave: 1.15, a: .06 } }; },
    leap: (t, j, u) => { const h = sin(PI * u); return { hip: [1.05 - .5 * u, -.75 + .5 * u], knee: [.5, 1.05 - .6 * u], arm: [-2.2 * h - .2, .9 + h], elb: [-.2, .8], lean: .16 - .22 * u, head: { k: 'h1', r: -.1 + .12 * u }, cape: { t, flow: .7, wave: 1.4, a: .25 * h } }; },
    // กลั้นใจลุ้นการ์ด: ย่อตัว กำหมัด สั่นนิด ๆ
    tense: (t, j, e = 1) => { const q = sin(t * 31 + j * 2) * e; return { hip: [.34, -.3], knee: [.42, .3], arm: [.5, .78], elb: [1.75, 1.35], lean: .07 + .006 * q, head: { k: lids(t, j), r: -.05 + .012 * q, y: 5, x: 1.2 * q }, cape: { t, flow: .1, wave: .5 } }; },
    cheer: (t, j) => { const c = (t * 1.55 + j * .23) % 1, h = 4 * c * (1 - c), w = sin(t * 13 + j); return { lift: 118 * h, sy: c < .09 || c > .93 ? .93 : 1.02, sx: c < .09 || c > .93 ? 1.05 : .99, up: true, hip: [.25 + .75 * h, -.2 - .55 * h], knee: [.3 + 1.1 * h, .3 + 1.2 * h], arm: [-2.5 - .14 * w, 2.3 - .1 * w], elb: [-.35, .4], shr: .12 * w, lean: .03 * w, skirt: -.1 * cos(PI * c), head: { k: 'h1', r: .07 * w, y: -4 }, cape: { t, flow: .25 + .3 * h, wave: 1.3, a: .1 - .3 * cos(PI * c) * .4 } }; },
    // โดนแรงกระแทก หงายหลังแล้วนั่งมึน u = วินาทีหลังโดน
    fall: (t, j, u) => { const a = cl(u / .42), h = sin(PI * a), d = sm((u - .3) / .25), w = sin(t * 3 + j) * d; return { lift: 120 * h, rot: -(.95 * h + .16 * d) + .04 * w, wide: 1 + .5 * d, hip: [mix(.2, 1.42, a), mix(-.2, 1.22, a)], knee: [mix(.5, .1, d), mix(.3, .2, d)], arm: [mix(2.4 * h, -.75, d), mix(1.6 * h + .3, .05, d)], elb: [.2, .5], lean: -.05 * d, shr: .3 * d, prop: -1.05 * d, head: { k: 'h2', r: mix(-.35 * h, .11 * w, d), y: 6 * d, x: 7 * w * d }, cape: { t, flow: mix(-.3, .02, d), wave: .5, a: mix(.5 * h, .14, d) } }; },
  };
  // ผสมสองท่าเข้าหากัน (w = 0–1) ใช้ให้ท่าว่างสลับกันอย่างนุ่มนวล
  const blend = (a, b, w) => { if (typeof a === 'number' || typeof b === 'number') return mix(a ?? 0, b ?? 0, w); if (Array.isArray(a)) return a.map((v, i) => blend(v, b[i], w)); if (a && typeof a === 'object') { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b || {})])) o[k] = k === 'k' ? (w > .5 ? (b || a)[k] : a[k]) : k === 'sx' || k === 'sy' || k === 'wave' ? mix(a[k] ?? 1, b?.[k] ?? 1, w) : typeof (a[k] ?? b?.[k]) === 'boolean' ? (w > .5 ? b?.[k] : a[k]) : blend(a[k] ?? (typeof b[k] === 'object' ? b[k] : 0), b?.[k] ?? (typeof a[k] === 'object' ? a[k] : 0), w); return o; } return w > .5 ? b : a; };
  const BIT = [
    (t, j) => { const P = POSE.idle(t, j); P.head.r = .13 * sin(t * 1.7); P.head.x = 9 * sin(t * 1.7); P.lean = .035 * sin(t * 1.7); return P; }, // มองซ้ายขวา
    (t, j) => { const P = POSE.idle(t, j), w = sin(t * 9); P.arm[0] = -2.35 - .2 * w; P.elb[0] = -.35 + .25 * w; P.head.k = 'h1'; P.head.r = -.06; P.lift = 4 * abs(sin(t * 4.5)); return P; }, // โบกมือ
    (t, j) => { const P = POSE.idle(t, j), u = (t * 1.25) % 1, h = 4 * u * (1 - u); P.lift = 46 * h; P.sy = u < .1 ? .94 : 1.02; P.sx = 2 - P.sy; P.head.k = 'h1'; P.knee = [.3 + .5 * h, .3 + .5 * h]; P.hip = [.25 * h + .08, -.2 * h - .08]; return P; }, // กระโดดอยู่กับที่
    (t, j) => { const P = POSE.idle(t, j), w = max(0, sin(t * 10)); P.hip[0] = .18 + .1 * w; P.knee[0] = .22 * w; P.lean = .02; P.arm = [.35, .6]; P.elb = [1.5, 1.4]; P.head.r = .05; return P; }, // เคาะเท้ารอ
    (t, j) => { const P = POSE.idle(t, j), b = sin(t * 2.4); P.sy = 1.02 + .025 * b; P.sx = .99; P.arm = [-2.7, 2.7]; P.elb = [-.2, .2]; P.up = false; P.head.k = 'hb'; P.head.y = -6; P.lean = -.05; return P; }, // บิดขี้เกียจ
  ];
  const fresh = (t, j) => { const L = 5.2, a = t / L + j * .43, n = floor(a), u = a - n, k = (n * 7 + j * 3) % 8; if (k > 4) return POSE.idle(t, j); const w = sm(min(u, .72 - u) / .1); return w <= 0 ? POSE.idle(t, j) : blend(POSE.idle(t, j), BIT[k](t, j), w); };
  Object.assign(POSE, {
    sprint: (t, j) => { const P = POSE.walk(t, j, 3.5, .92); P.lean = .24; P.head.r = -.16; P.head.k = floor(t * 1.3 + j * .7) % 3 ? 'h0' : 'h1'; P.arm[1] = .9; return P; },
    awe: (t, j) => { const b = sin(t * 3 + j); return { hip: [.16, -.2], knee: [.24, .16], arm: [.75 + .08 * b, .95], elb: [1.1, 1.0], lean: .12 + .02 * b, lift: 7 * max(0, sin(t * 6 + j * 2)), head: { k: 'h1', r: -.07 + .05 * b, y: -3 }, cape: { t, flow: .12, wave: .7 } }; },
    sad: (t, j) => { const b = sin(t * 1.6 + j); return { hip: [.08, -.1], knee: [.16, .14], arm: [.12, .2], elb: [.15, .5], lean: .14, head: { k: 'h2', r: .2 + .05 * sin(t * 2.6 + j), y: 13, x: 7 }, br: b, cape: { t, flow: .03, wave: .3 } }; },
    give: (t, j) => { const b = sin(t * 2.6); return { hip: [.2, -.24], knee: [.1, .12], arm: [1.25 + .06 * b, 1.1], elb: [.3, .5], lean: .1 + .015 * b, head: { k: lids(t, j), r: -.03 + .03 * b }, cape: { t, flow: .14, wave: .7 } }; },
    joy: (t, j) => { const P = POSE.cheer(t * .92, j); P.lift *= .5; return P; },
    // ท่าสู้ (u = วินาทีตั้งแต่เริ่มออกตัว โดนเป้าที่ .34)
    slash: (t, j, u, c) => { const a = sm(u / .2), s = sm((u - .25) / .1), r = sm((u - .5) / .28), h = sin(PI * cl(u / .5)); return { up: true, blade: c, bl: 1 - r * .2, noShield: false, hip: [mix(1.05 * h + .1, .3, r), mix(-.7 * h - .1, -.2, r)], knee: [.5 * h + .1, .9 * h + .1], arm: [mix(mix(mix(.3, 3.0, a), .7, s), .5, r), mix(.7, .4, s)], elb: [mix(mix(.6, .5, a), .05, s), 1.05], lean: mix(-.2 * a, .36, s) * (1 - r), skirt: .1 * h, prop: mix(-.7 * a, 2.0, s) * (1 - r), head: { k: s > .5 ? 'h1' : 'h0', r: mix(-.1, .08, s) * (1 - r) }, cape: { t, flow: .3 + .6 * h, wave: 1.3, a: .15 * h } }; },
    shoot: (t, j, u) => { const p = sm(u / .16), f = sm((u - .19) / .05), r = sm((u - .5) / .28); return { up: true, hip: [.32, -.36], knee: [.12, .16], arm: [mix(1.45, .8, r), mix(mix(1.35, .55, p), .1, f)], elb: [0, mix(mix(.2, 1.9, p), .7, f)], lean: mix(-.06 * p, .03, f), prop: .28, noShield: true, head: { k: f > .5 ? 'h1' : 'h0', r: -.03 }, cape: { t, flow: .16 + .3 * f, wave: .9 } }; },
    chant: (t, j, u) => { const a = sm(u / .16), f = sm((u - .2) / .08), r = sm((u - .52) / .26), k = a * (1 - r); return { up: true, lift: 46 * k + 5 * sin(t * 9) * k, hip: [.1 + .3 * k, -.12 - .3 * k], knee: [.1 + .5 * k, .2 + .7 * k], arm: [mix(mix(.4, 2.55, a), 1.5, f) * (1 - r) + .4 * r, mix(.3, 1.9, k)], elb: [.12, mix(.9, .2, k)], lean: mix(-.1 * a, .14, f) * (1 - r), prop: mix(.1, .75, f) * k, noShield: k > .3, head: { k: f > .4 ? 'h1' : a > .5 ? 'hb' : 'h0', r: -.08 * k }, cape: { t, flow: .2 + .55 * k, wave: 1.5, a: .2 * k } }; },
    strum: (t, j, u) => { const P = POSE.idle(t, j), k = sin(PI * cl(u / .8)); P.lean = -.14 * k + .05 * sin(t * 26) * k; P.lift = 34 * abs(sin(u * 9)) * k; P.arm[0] = .2 + .5 * sin(t * 30) * k; P.hip = [.2 * k, -.25 * k]; P.head = { k: 'h1', r: -.12 * k + .05 * sin(t * 12) }; P.cape = { t, flow: .3 * k, wave: 1.2 }; return P; },
    // โดนศัตรูตี: ผงะแล้วตั้งหลักใหม่
    flinch: (t, j, u) => { const k = 1 - sm((u - .12) / .4), h = sin(PI * cl(u / .34)); return { lift: 60 * h, hip: [.34 + .3 * k, -.3 - .2 * k], knee: [.42, .5], arm: [mix(.5, 1.5, k), mix(.78, 1.5, k)], elb: [1.4, 1.2], lean: -.3 * k, head: { k: k > .25 ? 'h2' : 'h0', r: -.18 * k, y: 4 }, cape: { t, flow: -.25 * k + .1, wave: .9 } }; },
  });
  // ---------- แผนที่ (หน่วย 1800 × 1800) ----------
  const W = 1800, HUB = [875, 912];
  // เส้นทางเป็นต้นไม้ แตกออกจากลานกลาง: up = มาจากทางแยกไหน  p = จุดที่เดินผ่าน  J = กระโดดข้ามช่วงถัดไป
  const ROAD = {
    f1: { p: [[870, 850], [858, 795], [866, 735], [880, 670], [882, 625]] },
    f2: { up: 'f1', p: [[845, 583], [775, 548], [700, 517], [632, 488], [588, 458], [567, 425], [574, 392], [545, 365], [505, 343], [484, 326]] },
    light: { up: 'f2', p: [[430, 313], [372, 300], [338, 283], [334, 262], [356, 246], [338, 243], [322, 254]] },
    bridge: { up: 'f2', p: [[520, 308], [588, 291], [626, 266], [650, 247], [710, 240], [790, 228], [842, 226]] },
    letter: { up: 'f1', p: [[925, 575], [1000, 536], [1070, 507], [1180, 474], [1252, 444], [1330, 405], [1374, 370], [1382, 336], [1405, 317], [1440, 305]] },
    forest: { p: [[765, 912], [650, 911], [560, 905], [505, 880], [486, 830], [484, 790]] },
    tunnel: { p: [[790, 965], [742, 984], [706, 1004], [694, 1032, 'J'], [612, 1212], [540, 1226], [470, 1216], [428, 1192]] },
    bell: { p: [[925, 864], [962, 834], [992, 815, 'J'], [1052, 774], [1104, 772]] },
    dragon: { p: [[985, 890], [1080, 882], [1180, 875], [1262, 861], [1330, 846], [1410, 826], [1490, 794], [1552, 764]] },
    gate: { p: [[876, 975], [888, 1030], [896, 1080], [890, 1140], [870, 1200], [851, 1250], [845, 1330], [843, 1420], [846, 1490], [858, 1556]] },
    throne: { p: [[990, 940], [1062, 955], [1132, 985], [1190, 1020], [1228, 1062], [1200, 1120], [1160, 1180], [1168, 1262], [1250, 1314], [1346, 1312], [1384, 1262], [1404, 1240]] },
    lake: { up: 'gate', p: [[884, 1580], [940, 1610], [1032, 1660], [1150, 1706], [1262, 1728], [1340, 1722], [1410, 1716]] },
  };
  // จุดเด่นของแต่ละที่: ตำแหน่งธง และจุดกึ่งกลางที่กล้องมอง
  const SPOT = { light: [294, 150], bridge: [835, 190], letter: [1465, 190], forest: [480, 690], tunnel: [420, 1080], bell: [1116, 560], dragon: [1620, 640], gate: [843, 1290], throne: [1420, 1100], lake: [1504, 1600] };
  // ของที่บังตัวเดินเมื่ออยู่ข้างหลัง [เส้นฐาน y, รูปขอบ]
  const FRONT = [[752, [[1056, 762], [1060, 600], [1057, 480], [1116, 378], [1176, 480], [1172, 600], [1174, 740], [1112, 760]]], [1428, [[612, 1480], [618, 1392], [684, 1352], [680, 1225], [728, 1202], [776, 1222], [776, 1262], [914, 1262], [914, 1218], [960, 1200], [1008, 1220], [1004, 1352], [1068, 1396], [1074, 1480], [1002, 1424], [878, 1404], [874, 1330], [843, 1306], [812, 1330], [810, 1404], [684, 1424]]]];
  const EYES = [[590, 590], [735, 640], [1010, 455], [1000, 1040], [770, 1105], [1240, 520], [1300, 640], [1120, 1420], [350, 560], [640, 330], [1090, 1240], [690, 700], [560, 1010], [1180, 940], [1420, 700], [1060, 1560], [620, 1560], [1280, 1500]];
  const LAMP = [[831, 850], [904, 850], [962, 866], [984, 908], [962, 944], [904, 958], [836, 960], [781, 944], [768, 910], [781, 876]];
  function route(k) {
    const parts = []; for (let q = k; q; q = ROAD[q].up) parts.unshift(...ROAD[q].p);
    const P = [[HUB[0], HUB[1]], ...parts], pts = [], jump = [], at = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    let len = 0;
    for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], J = b[2] === 'J', s0 = len; for (let j = 0; j < 14; j++) { const t = j / 14, q = J ? [mix(b[0], c[0], t), mix(b[1], c[1], t)] : [at(a[0], b[0], c[0], d[0], t), at(a[1], b[1], c[1], d[1], t)]; if (pts.length) len += hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]); pts.push([...q, len]); } if (J) jump.push([s0, len]); }
    const e = P[P.length - 1]; len += hypot(e[0] - pts[pts.length - 1][0], e[1] - pts[pts.length - 1][1]); pts.push([e[0], e[1], len]);
    // หันหน้าตามทางเดิน แต่ไม่สลับไปมาเวลาเดินขึ้นลงตรง ๆ
    let dir = P[1][0] < P[0][0] ? -1 : 1; const face = pts.map((q, i) => { const n = pts[min(pts.length - 1, i + 7)], dx = n[0] - q[0], dy = n[1] - q[1]; if (abs(dx) > abs(dy) * .45 && abs(dx) > 9) dir = dx > 0 ? 1 : -1; return dir; });
    const find = s => { s = cl(s, 0, len); let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m][2] <= s) a = m; else b = m; } const u = (s - pts[a][2]) / max(1e-6, pts[b][2] - pts[a][2]); return [mix(pts[a][0], pts[b][0], u), mix(pts[a][1], pts[b][1], u), face[a]]; };
    return { len, find, jump };
  }
  const deep = y => .84 + .34 * y / W;

  // เวลาของการเดินทาง ใช้ร่วมกันทั้งภาพ เสียง และตัวจับเวลา
  function plan(k) {
    const R = route(k), GO = 1.7, walk = cl(R.len / 205, 3.8, 6.6), v = R.len / walk, f = cl(v / 92, 1.5, 2.5), flash = GO + walk * .46, end = GO + walk;
    return { R, GO, walk, v, f, flash, end, iris: end + 1.35, total: end + 2.1, jumps: R.jump.map(([a, b]) => [GO + a / v, GO + b / v]) };
  }

  const glowPic = (() => { const m = {}; return c => { if (m[c]) return m[c]; const g = cv2(128, 128), x = g.getContext('2d'), r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `rgba(${c},1)`); r.addColorStop(.35, `rgba(${c},.42)`); r.addColorStop(1, `rgba(${c},0)`); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return m[c] = g; }; })();
  const glow = (x, c, X, Y, r, a) => { if (a <= .01) return; x.globalAlpha = min(1, a); x.drawImage(glowPic(c), X - r, Y - r, r * 2, r * 2); x.globalAlpha = 1; };
  let mist = null;
  const fog = () => { if (mist) return mist; const c = cv2(512, 256), x = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const X = 60 + r() * 392, Y = 70 + r() * 116, R = 26 + r() * 52, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(176,204,226,.13)'); g.addColorStop(1, 'rgba(176,204,226,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } return mist = c; };

  function drawMap(me, x, t) {
    const { w, h, d } = me, A = w / h, G = me.plan, go = !!G, wall = d.mode === 'map', R = me.R, S = SPOT[d.r], dest = R.find(R.len), n = d.team?.length || 0, cs = (n > 7 ? .19 : n > 4 ? .215 : .24) * (w < h ? 1 : 1.12), world = me.img.world;
    // ----- กล้อง -----
    const full = W * min(1, A), near = cl(w * 1.16, 410, 900) * (n > 6 ? 1.18 : 1);
    let cx, cy, vw, s = 0;
    if (go) {
      s = cl((t - G.GO) / G.walk) * R.len; const p = R.find(max(0, s - (n > 3 ? 70 : 30))), q = R.find(min(R.len, s + 60)), in0 = sm(t / 1.25), z1 = sm((t - G.end + .5) / 1.3);
      const fx = p[0] * .6 + q[0] * .4, fy = (p[1] * .6 + q[1] * .4) - 60; cx = mix(HUB[0], fx, sm((t - .5) / 1.4)); cy = mix(HUB[1] + 20, fy, sm((t - .5) / 1.4)); vw = mix(full * .92, near, in0); vw *= 1 + .12 * sin(PI * cl((t - G.GO) / G.walk));
      cx = mix(cx, dest[0] * .55 + S[0] * .45, z1); cy = mix(cy, dest[1] * .5 + S[1] * .5 + (A > 1.3 ? near * .8 / A * .13 : 0), z1); vw = mix(vw, near * .8, z1);
    } else if (wall) { cx = cy = W / 2; vw = full; } else { const a = sm((t - .55) / 1.35), a2 = sm((t - 2.05) / 1.1); cx = mix(HUB[0], S[0] * .7 + dest[0] * .3, a); cy = mix(HUB[1], S[1] * .6 + dest[1] * .4, a) + 30 * a; vw = mix(full, near * 1.12, a) * (1 - .32 * a2); }
    vw = min(vw, full); const vh = vw / A, k = w / vw, shake = go ? cl(1 - abs(t - G.flash - .12) * 4) * 7 : 0, X0 = cl(cx - vw / 2, 0, W - vw) + shake * sin(t * 90), Y0 = cl(cy - vh / 2, 0, W - vh) + shake * cos(t * 77), M = world.naturalWidth / W;
    x.setTransform(me.q, 0, 0, me.q, 0, 0); x.fillStyle = '#04101a'; x.fillRect(0, 0, w, h);
    x.save(); x.scale(k, k); x.translate(-X0, -Y0); x.imageSmoothingQuality = 'high';
    x.drawImage(world, max(0, X0 * M - 8), max(0, Y0 * M - 8), min(world.naturalWidth, vw * M + 16), min(world.naturalHeight, vh * M + 16), max(0, X0 * M - 8) / M, max(0, Y0 * M - 8) / M, min(world.naturalWidth, vw * M + 16) / M, min(world.naturalHeight, vh * M + 16) / M);
    // ----- ของที่มีชีวิตบนแผนที่ -----
    x.globalCompositeOperation = 'lighter';
    { const a = sin(t * .8) * .5 + .15, L = 520, X = 294, Y = 84; x.globalAlpha = .34 + .1 * sin(t * 5); const g = x.createLinearGradient(X, Y, X + L, Y); g.addColorStop(0, 'rgba(255,206,120,.85)'); g.addColorStop(1, 'rgba(255,206,120,0)'); x.fillStyle = g; x.save(); x.translate(X, Y); x.rotate(a * .35 + .06); x.translate(-X, -Y); x.beginPath(); x.moveTo(X, Y - 5); x.lineTo(X + L, Y - 62); x.lineTo(X + L, Y + 62); x.lineTo(X, Y + 5); x.fill(); x.restore(); x.globalAlpha = 1; glow(x, '255,206,120', X, Y, 70, .7); }
    LAMP.forEach(([a, b], i) => glow(x, '255,176,84', a, b, 30, .5 + .28 * sin(t * 7 + i * 2.1) * sin(t * 3.3 + i)));
    glow(x, '255,92,24', 1612, 700, 150, .42 + .2 * sin(t * 2.3)); glow(x, '255,120,30', 1580, 740, 80, .3 + .2 * sin(t * 3.1 + 1)); glow(x, '200,110,255', 1420, 1125, 170, .3 + .08 * sin(t * 1.7)); glow(x, '150,255,226', 1504, 1590, 130, .34 + .14 * sin(t * 1.9)); glow(x, '255,190,90', 1465, 180, 60, .4 + .08 * sin(t * 6)); glow(x, '255,214,130', 1130, 540, 70, .25 + .1 * sin(t * 2.7));
    for (let i = 0; i < 16; i++) { const a = i * 2.4, tw = .5 + .5 * sin(t * (1.6 + i % 3 * .5) + i * 1.9); glow(x, '110,226,255', 480 + 235 * cos(a) * (.55 + .45 * (i % 4) / 3), 790 + 75 * sin(a), 14 + 10 * tw, .55 * tw); }
    x.globalCompositeOperation = 'source-over';
    // ----- เส้นทางเรืองแสง -----
    if (d.r && !d.end) { const lit = go ? 1 : sm((t - .7) / 1.2); for (let u = 34, i = 0; u < R.len - 14; u += 27, i++) { if (go && u < s + 26) continue; if (!go && u > R.len * lit) break; const p = R.find(u), wv = .35 + .65 * max(0, sin(t * 5 - i * .55)) ** 2; x.globalAlpha = .9 * wv * (go ? sm((t - .5) / .6) : 1); x.fillStyle = '#ffe2a0'; x.beginPath(); x.ellipse(p[0], p[1], 5.2, 3.5, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }
    // ----- ธงผลภารกิจที่ผ่านมา -----
    for (const [r, ok] of d.res || []) if (r !== d.r || d.end) flag(x, SPOT[r][0], SPOT[r][1], ok, t);
    // ----- จุดหมาย -----
    if (d.r && !d.end) { const a = go ? 1 : sm((t - 1.2) / .5), b = abs(sin(t * 3.2)) * 14, Y = S[1] - 70 - b, drop = go ? 0 : (1 - back((t - 1.2) / .55)) * -260; x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; x.globalAlpha = (1 - u) * .8 * a; x.strokeStyle = '#ffd27a'; x.lineWidth = 5 * (1 - u) + 1; x.beginPath(); x.ellipse(dest[0], dest[1] + 4, 24 + 74 * u, (24 + 74 * u) * .42, 0, 0, 7); x.stroke(); } glow(x, '255,206,110', dest[0], dest[1], 90, .5 * a); x.globalCompositeOperation = 'source-over'; if (!go || t < G.end - .3) pin(x, S[0], Y + drop, a); }
    const haze = (i0, i1, al) => { x.globalAlpha = al; const F = fog(); for (let i = i0; i < i1; i++) { const sp = 16 + i * 5, X = ((i * 377 + t * sp) % 2500) - 400, Y = 130 + i * 248 + 26 * sin(t * .3 + i), Z = 480 + i % 3 * 170; x.drawImage(F, X, Y, Z, Z * .42); } x.globalAlpha = 1; };
    haze(0, 7, wall ? .5 : .75);
    // ----- ดวงตาในป่า -----
    if (go) { const L = R.find(s); for (const [i, e] of EYES.entries()) { const q = hypot(e[0] - L[0], e[1] - L[1]), a = sm((330 - q) / 120) * sm((q - 78) / 60) * (t > G.GO + .3 ? 1 : 0); if (a < .03) continue; const bl = (t + i * .7) % 2.3 < .12 ? .1 : 1, lk = cl((L[0] - e[0]) / 200, -1, 1) * 2; for (const o of [-7, 7]) { glow(x, '255,40,40', e[0] + o, e[1], 15, .75 * a); x.globalAlpha = a; x.fillStyle = '#ff5a48'; x.beginPath(); x.ellipse(e[0] + o + lk, e[1], 3.8, 3.1 * bl, o < 0 ? .35 : -.35, 0, 7); x.fill(); x.fillStyle = '#fff2c8'; x.beginPath(); x.arc(e[0] + o + lk, e[1], 1.2 * bl, 0, 7); x.fill(); } x.globalAlpha = 1; } }
    // ----- ขบวนจิบิ -----
    if (go && n) party(me, x, t, s, cs, G, R, n); else if (wall && n) muster(me, x, t, n);
    haze(1, 7, .28);
    // ----- ค้างคาว -----
    if (go) for (let i = 0; i < 6; i++) { const u = (t - G.GO - G.walk * .22 - i * .13) / 2.3; if (u < 0 || u > 1) continue; const X = X0 + vw * (1.1 - 1.3 * u), Y = Y0 + vh * (.16 + .05 * i % .2 + .1 * sin(u * 5 + i)), fl = sin(t * 19 + i * 2), z = vw * .021 * (1 + i % 3 * .3); x.fillStyle = '#070b16'; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X - z, Y - z * fl, X - z * 2, Y + z * .3 * fl); x.quadraticCurveTo(X - z, Y + z * .2, X, Y + z * .55); x.quadraticCurveTo(X + z, Y + z * .2, X + z * 2, Y + z * .3 * fl); x.quadraticCurveTo(X + z, Y - z * fl, X, Y); x.fill(); }
    x.restore();
    // ----- แสงมืดรอบขอบ โฟกัสที่ขบวน -----
    { const p = go ? R.find(s) : dest, fx = (p[0] - X0) * k, fy = (p[1] - Y0 - 40) * k, r = max(w, h), g = x.createRadialGradient(fx, fy, min(w, h) * .24, fx, fy, r * .82), v = go ? .8 * sm((t - .4) / 1.1) : wall ? .22 : .62 * sm((t - .8) / 1); g.addColorStop(0, 'rgba(2,8,18,0)'); g.addColorStop(.55, `rgba(2,8,18,${.42 * v})`); g.addColorStop(1, `rgba(2,6,14,${v})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    if (go) { const a = t - G.flash, z = a >= 0 && a < .09 || a > .16 && a < .30 ? 1 - cl((a - .16) / .14) * (a > .16 ? 1 : 0) : 0; if (z > 0) { x.fillStyle = `rgba(206,226,255,${.62 * z})`; x.fillRect(0, 0, w, h); } }
    // ----- วงม่านปิดเข้าฉาก -----
    if (go && t > G.iris) { const u = cl((t - G.iris) / .7), fx = (dest[0] - X0) * k, fy = (dest[1] - Y0 - 46 * k / k) * k, r = hypot(max(fx, w - fx), max(fy, h - fy)) * (1 - sm(u)); x.fillStyle = '#04181b'; x.beginPath(); x.rect(0, 0, w, h); x.moveTo(fx + max(0, r), fy); x.arc(fx, fy, max(0, r), 0, 2 * PI, true); x.fill('evenodd'); if (r > 4) { x.strokeStyle = '#ffd27a'; x.lineWidth = 5; x.beginPath(); x.arc(fx, fy, r, 0, 7); x.stroke(); } }
  }
  function flag(x, X, Y, ok, t) {
    x.save(); x.translate(X, Y); x.fillStyle = '#02070d66'; x.beginPath(); x.ellipse(0, 2, 20, 6, 0, 0, 7); x.fill(); x.strokeStyle = '#2a1a0c'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -92); x.stroke(); x.strokeStyle = '#d9a24a'; x.lineWidth = 3.6; x.stroke();
    const f = u => 5 * u * sin(t * 5 - u * 4); x.beginPath(); x.moveTo(0, -90); for (let u = 0; u <= 1.001; u += .2) x.lineTo(62 * u, -90 + f(u)); x.lineTo(48, -66 + f(.8)); for (let u = 1; u >= -.001; u -= .2) x.lineTo(62 * u, -42 + f(u)); x.closePath(); x.fillStyle = ok ? '#2f6fd6' : '#c23428'; x.fill(); x.strokeStyle = '#0a1c22'; x.lineWidth = 3; x.stroke();
    x.translate(25, -66 + f(.4)); x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); if (ok) { x.moveTo(-10, 0); x.lineTo(-3, 8); x.lineTo(11, -9); } else { x.moveTo(-8, -8); x.lineTo(8, 8); x.moveTo(8, -8); x.lineTo(-8, 8); } x.stroke(); x.restore();
    if (!ok) for (let i = 0; i < 4; i++) { const u = (t * .32 + i / 4) % 1; x.globalAlpha = .3 * (1 - u) * min(1, u * 5); x.fillStyle = '#1a1416'; x.beginPath(); x.arc(X + 14 * sin(u * 5 + i), Y - 20 - 110 * u, 10 + 24 * u, 0, 7); x.fill(); } x.globalAlpha = 1;
  }
  function pin(x, X, Y, a) { if (a <= 0) return; x.save(); x.globalAlpha = a; x.translate(X, Y); x.beginPath(); x.moveTo(0, 34); x.bezierCurveTo(-10, 12, -30, 6, -30, -16); x.arc(0, -16, 30, PI, 0); x.bezierCurveTo(30, 6, 10, 12, 0, 34); x.fillStyle = '#ffb27d'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#3a1c0c'; x.stroke(); x.fillStyle = '#fff6e4'; x.beginPath(); x.arc(0, -16, 17, 0, 7); x.fill(); x.fillStyle = '#c23428'; x.beginPath(); x.moveTo(0, -31); x.lineTo(5, -20); x.lineTo(5, -10); x.lineTo(-5, -10); x.lineTo(-5, -20); x.fill(); x.fillRect(-10, -11, 20, 4.5); x.fillRect(-2.5, -7, 5, 7); x.restore(); }
  // จอกลาง: คนที่ถูกเลือกกระโดดลงมายืนรอที่ลานกลางแมพ ยังไม่ออกเดินทาง
  function muster(me, x, t, n) {
    const cs = n > 9 ? .3 : n > 6 ? .34 : n > 3 ? .4 : .46, rows = n > 20 ? 3 : n > 5 ? 2 : 1, L = [];
    me.d.team.forEach((m, i) => { const a = me.kit[i]; if (!a) return; me.born ||= {}; const b = me.born[m.i] ??= t, u = cl((t - b) / .5), c = Math.ceil(n / rows), row = floor(i / c), col = i % c - (min(c, n - row * c) - 1) / 2, gap = min(150, 760 / c) * (cs / .4 + .2), X = HUB[0] + col * gap + (row % 2 && min(c, n - row * c) === c ? gap * .5 : 0), Y = HUB[1] + 70 + (row - (rows - 1) / 2) * 96;
      const go = me.d.set, P = go ? POSE.cheer(t, i) : POSE.idle(t, i); if (go) P.lift *= .5; if (u < 1) { const k = back(u); P.lift = (1 - k) * 700; P.sy = 1 - .18 * sin(PI * cl((u - .55) / .45)); P.sx = 2 - P.sy; } L.push({ X, Y, P, m, a, dir: X < HUB[0] ? 1 : -1 }); });
    L.sort((a, b) => a.Y - b.Y); x.globalCompositeOperation = 'lighter'; glow(x, '255,190,110', HUB[0], HUB[1], 330, .42 + .05 * sin(t * 6)); x.globalCompositeOperation = 'source-over';
    for (const q of L) knight(x, q.a, q.P, q.X, q.Y, cs, q.dir); if (n <= 10) for (const q of L) tag(x, q.m.n, q.X, q.Y + 26, n > 6 ? 1.5 : 1.9, me);
  }
  function party(me, x, t, s, cs, G, R, n) {
    const two = n > 4, gap = 470 * cs * (two ? .62 : .5), L = [];
    me.d.team.forEach((m, i) => {
      const row = two ? floor(i / 2) : i, side = i % 2 ? 1 : -1, si = s - row * gap, ph = (i / n) * 2 * PI - PI / 2, rx = 74 + n * 5, hx = HUB[0] + rx * cos(ph), hy = HUB[1] + 14 + (30 + n * 2.4) * sin(ph);
      const p = R.find(max(0, si)), p2 = R.find(max(0, si) + 16), pl = hypot(p2[0] - p[0], p2[1] - p[1]) || 1, up2 = n > 1 ? abs(p2[1] - p[1]) / pl : 0, wide = (two ? 24 + 20 * up2 : 27 * up2) * cs / .22, out1 = sm((si + 46) / 86), late = .12 + i * .09, dr = cl((t - late) / .42), left = R.len - si, fan = sm((t - G.end + .35) / .7), pr = n > 5 ? Math.ceil(n / 2) : n, fr2 = floor(i / pr), fc = i % pr - ((fr2 ? n - pr : pr) - 1) / 2, E = R.find(R.len), gx = E[0] + fc * 64 * cs / .22, gy = E[1] + fr2 * 34 - (n > 5 ? 8 : 0);
      let X = mix(hx, p[0] + side * wide , out1), Y = mix(hy, p[1] + (two ? side * 9 : 0), out1); X = mix(X, gx, fan); Y = mix(Y, gy, fan); let dir = out1 > .3 ? p[2] : X < HUB[0] ? 1 : -1, sc = cs * deep(Y), P, up = 0; if (dr <= 0) return;
      const jz = R.jump.find(([a, b]) => si > a && si < b), hit = t - G.flash;
      if (jz) { const u = (si - jz[0]) / (jz[1] - jz[0]); P = POSE.leap(t, i, u); up = sin(PI * u) * 330; P.lift = up; P.bare = false; }
      else if (t > G.end + .38 + i * .03) { P = POSE.cheer(t, i); P.lift *= .55; }
      else if (s > 0 && si > -40 && t < G.end + .4) P = POSE.walk(t, i, G.f, .6 + .1 * (G.f - 1.5)); else P = POSE.idle(t, i);
      if (hit > 0 && hit < .5 && !jz && s < R.len) { P.lift = (P.lift || 0) + 95 * sin(PI * hit / .5); P.head.k = 'h2'; }
      if (t < G.GO && t > 1.15 && !jz) { P = POSE.cheer(t, i); P.lift *= .7; }
      if (dr < 1) { const b = back(dr); P = POSE.idle(t, i); P.lift = (1 - b) * 900; P.sy = 1 - .18 * sin(PI * cl((dr - .55) / .45)); P.sx = 2 - P.sy; }
      L.push({ X, Y, dir, sc, P, i, m, walk: P.hip && s > 0 && si > 0 && left > 1 && !jz });
    });
    L.sort((a, b) => a.Y - b.Y); let k = 0; const fr = () => { x.save(); const M = me.img.world.naturalWidth / W, p = FRONT[k][1], xs = p.map(a => a[0]), ys = p.map(a => a[1]), a = min(...xs), b = min(...ys), c = max(...xs) - a, d = max(...ys) - b; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.clip(); x.drawImage(me.img.world, a * M, b * M, c * M, d * M, a, b, c, d); x.restore(); k++; };
    // แสงตะเกียงรอบขบวน
    if (L.length) { x.globalCompositeOperation = 'lighter'; const q = L[floor(L.length / 2)]; glow(x, '255,190,110', q.X, q.Y - 40, 190, .30 + .04 * sin(t * 9)); x.globalCompositeOperation = 'source-over'; }
    for (const q of L) { while (k < FRONT.length && FRONT[k][0] < q.Y) fr(); if (q.walk) dust(x, q, t, G.f); knight(x, me.kit[q.i], q.P, q.X, q.Y, q.sc, q.dir); }
    while (k < FRONT.length) fr();
    if (n <= 11 && t < G.end + .2) for (const q of L) if (q.Y > 0) tag(x, q.m.n, q.X, q.Y + 15 * q.sc / .2, q.sc / .22 * (n > 5 ? .8 : 1), me);
  }
  // ฝุ่นที่ส้นเท้า
  function dust(x, q, t, f) { for (let i = 0; i < 3; i++) { const u = (t * f * 2 + i / 3 + q.i * .3) % 1; x.globalAlpha = .34 * (1 - u); x.fillStyle = '#cbb793'; x.beginPath(); x.arc(q.X - q.dir * (16 + 34 * u) * q.sc / .22, q.Y - 5 * u * 3, (3 + 8 * u) * q.sc / .22, 0, 7); x.fill(); } x.globalAlpha = 1; }
  function tag(x, n, X, Y, z, me) { x.save(); x.translate(X, Y); x.scale(z, z); x.font = "400 15px 'Playpen Ui',sans-serif"; const w = min(110, x.measureText(n).width) + 14; x.fillStyle = '#04181bdd'; x.beginPath(); x.roundRect ? x.roundRect(-w / 2, -11, w, 22, 8) : x.rect(-w / 2, -11, w, 22); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 0, 1, 104); x.restore(); }

  const star4 = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .28 : r, g = i * PI / 4; x.lineTo(X + q * sin(g), Y - q * cos(g)); } x.fill(); };
  // ---------- จิบิในฉากภารกิจ ----------
  // d.team = [{i ที่นั่ง, n ชื่อ}] d.gy = เส้นพื้นเป็นสัดส่วนของความสูง  d.run = 'wait' ยืนรอ | 'act' ลุ้นการ์ดแล้วเผยผล
  function drawScene(me, x, t) {
    const { d } = me, tall = d.run === 'act' && me.w <= me.h, h = tall ? me.h * (me.h < 700 ? .64 : .72) : me.h, w = d.run === 'act' && !tall ? me.w * .54 : me.w, n = d.team.length, two = n > 6, // จอแนวนอนตอนเผยผล: ทีมอยู่ซ้าย การ์ดอยู่ขวา
      F = d.foe && me.img.foe ? { F: Duel.FOE[d.foe.k], glow, star4 } : null, per = two ? Math.ceil(n / 2) : n, as = w / h, wide = d.run === 'act' && as > .8, z = min(h * (d.big || (wide ? min(.62, .3 + .28 * as) : .42)) / TALL * (F && d.run === 'act' ? wide ? (h < 480 ? .6 : .72) : .74 : 1), w * .94 / (per * (two ? 250 : 300))), gy = h * (d.gy || (d.run === 'act' ? wide ? .82 : .75 : .84)), sp = min(w * .94 / (per + (two && n % per === 0 ? .5 : 0)), 330 * z), L = []; x.setTransform(me.q, 0, 0, me.q, 0, 0); x.clearRect(0, 0, me.w, me.h);
    const act = d.run === 'act', flips = act ? d.flips : [], end = act ? d.end : 1e9, r = t - end, last = flips.filter(f => f <= t).pop(), jolt = last === undefined ? 0 : max(0, 1 - (t - last) / .32), B0 = F && act ? battle(me, F, t, { w, h, gy, z, two, r, flips, end }) : null, sh = act && !d.ok ? cl(1 - r / .55) * (r > 0 ? 1 : 0) * 11 || (B0 ? B0.bang * 7 : jolt * 2.4) : B0 ? B0.bang * 7 : jolt * 2.4; x.save(); x.translate(sh * sin(t * 88), sh * cos(t * 73));
    if (F && !act) { const a = sm((t - .25) / .9), H = h * .74; Duel.foe(x, me, F, w * .71, gy - TALL * z * .22, H, t, { a, dy: (1 - a) * H * .25 }); } else if (B0) Duel.foe(x, me, F, B0.x, B0.y, B0.H, t, B0.s);
    d.team.forEach((m, i) => { const row = two ? floor(i / per) : 0, c = i % per, cnt = two && row ? n - per : per, X = w / 2 + (c - (cnt - 1) / 2) * sp + (two && n - per === per ? sp * (row ? .25 : -.25) : 0), Y = gy - (two && !row ? 86 * z * 1.5 : 0) + (i % 2 && !two ? 10 * z * 2 : 0), mid = (n - 1) / 2, dir = d.face || 1, T0 = (d.enter ?? 1) ? .05 + i * .12 : -9, a = cl((t - T0) / (act ? .8 : 1.25)); let P;
      const from = -sp * 1.2 - w * .1; let XX = mix(from, X, 1 - (1 - a) ** 1.6);
      if (a < 1) P = POSE.walk(t, i, 2.5, .72); else if (!act) P = fresh(t, i);
      else if (B0?.act[i]) { const q = B0.act[i], dr = X < B0.x - 4 ? 1 : X > B0.x + 4 ? -1 : 1; q.dir = dr; P = q.near ? POSE.slash(t, i, q.u, Duel.COL[q.m]) : q.m === 'bow' ? POSE.shoot(t, i, q.u) : q.m === 'note' ? POSE.strum(t, i, q.u) : POSE.chant(t, i, q.u); if (q.near) { const k = q.u < Duel.HIT ? out(q.u / (Duel.HIT * .82)) : 1 - sm((q.u - .47) / .33), TX = q.B.x - dr * B0.H * (q.m === 'ham' ? .3 : .34), TY = q.m === 'ham' ? B0.y + 6 : q.B.y + TALL * z * .46; XX = mix(X, TX, k); P.lift = max(0, (Y - mix(Y, TY, k)) / z + 110 * sin(PI * k)); if (q.m === 'ham' && q.u > .2 && q.u < .5) P.lift += 150 * (1 - sm((q.u - .2) / .14)); } }
      else if (B0?.blow >= 0 && r < 0) P = POSE.flinch(t, i, B0.blow);
      else if (r < 0) { P = POSE.tense(t, i, .4 + jolt * 2 + cl(1 + r) * 1.4); for (const f of d.fx || []) { const u = t - f.t; if (f.off || u < 0) continue; if ((f.k === 'pit' || f.k === 'blade') && u > .15 && u < .75) { P = POSE.fall(t, i, .2); P.lift = 90 * sin(PI * (u - .15) / .6); P.rot = 0; } if (f.k === 'net' && f.who === i && u > .45) P = POSE.fall(t, i, 1); if (/^god/.test(f.k) && u > .3 && r < 0) { P = POSE.awe(t, i); P.head.k = f.ok ? 'h1' : 'h2'; P.lean = -.1; } if (['bread', 'shield', 'grail', 'crown', 'key'].includes(f.k) && u > .5 && u < 1.3) { P = POSE.cheer(t, i); P.lift *= .35; } } P.lift = 26 * jolt * abs(sin(PI * jolt)); if (jolt > .5) P.head.k = 'h0'; }
      else if (d.ok) { const u = r - i % 3 * .06 - (B0 ? .3 : 0); P = u < 0 ? POSE.tense(t, i) : POSE.cheer(r, i); }
      else { const u = r - .02 - abs(i - mid) * .05; P = u < 0 ? POSE.tense(t, i, 3) : POSE.fall(t, i, u); XX += (i < mid ? -1 : i > mid ? 1 : -.4) * out(u / .5) * sp * .10; }
      L.push({ X: XX, Y, P, i, m, dir: B0?.act[i]?.dir || dir, row, hop: B0?.act[i]?.near }); });
    L.sort((a, b) => a.Y - b.Y);
    for (const q of L) { if (q.P.cape.flow > .6 && r < 0) dust(x, { X: q.X, Y: q.Y, dir: q.dir, sc: z, i: q.i }, t, 2.5); knight(x, me.kit[q.i], q.P, q.X, q.Y, z * (two && !q.row ? .94 : 1), q.dir); }
    if (act && d.fx && me.img.road) for (const f of d.fx) effect(me, x, t - f.t, f, L, { w, h, gy, z, sp, n, per, duel: B0 });
    if (B0) F.S = min(B0.H * .72, TALL * z * 1.5);
    if (B0) { const g = { cx: w / 2, gy, H: TALL * z, wide: min(w * .98, sp * per + 60 * z), foe: { x: B0.x, y: B0.y - B0.H * .55 } }; for (const [T, hold] of B0.hits) Duel.rage(x, F, g, t - T, hold, t); for (const q of L) { const a = B0.act[q.i]; if (!a) continue; const D = a.dir, yy = q.Y - (q.P.lift || 0) * z; Duel.strike(x, F, a.m, { x: q.X + D * 78 * z, y: yy - TALL * z * (a.m === 'bow' || a.m === 'note' ? .42 : .98), gx: q.X, gy: q.Y, dir: D }, a.B, z, a.v, q.i, t); }
      if (B0.god && r > -.35 && r < .5) { const G = B0.god, u = cl((r + .35) / .35), al = 1 - sm((r - .1) / .4), T1 = d.ok ? g.foe : { x: w / 2, y: gy - TALL * z * .4 }; x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 18; k++) { const v = k / 17 * u; glow(x, k % 3 ? '255,150,40' : '255,244,190', mix(G[0], T1.x, v), mix(G[1], T1.y, v) + 8 * sin(t * 30 + k), B0.H * (.1 + .2 * v), al * .9); } x.globalCompositeOperation = 'source-over'; }
      Duel.bar(x, me, F, B0.x0, B0.top, min(w * .64, 300), Duel.hp(d, t), t, sm((t - .2) / .5) * (1 - sm((r - 1.1) / .5) * (d.ok ? 1 : 0)), d.foe.hid && r < 0); }
    if (act && r > 0 && !d.ok) { for (const q of L) for (let i = 0; i < 3; i++) { const g = t * 3.4 + i * 2.09 + q.i, X = q.X + 80 * z * cos(g), Y = q.Y - (TALL * .82) * z * sm((r - .3) / .3) + 18 * z * sin(g); if (r > .45) star(x, X, Y, 15 * z * 1.2, '#ffd86a', t * 3); } boom(x, w / 2, gy - 120 * z, r, min(w, h) * .9); }
    if (act && r > 0 && d.ok) confetti(x, me.w, me.h, r);
    for (const q of L) if (!d.quiet) { const wait = !act && q.P && t > 1.4 + q.i * .12, dn = d.done?.includes(q.m.i); tag(x, q.m.n, q.X, q.Y + 26 * z + (act && r > .3 && !d.ok ? 18 : 8), cl(z * 3.4, .72, 1.25), me); if (wait) bub(x, q.X + 74 * z, q.Y - TALL * .93 * z, dn, t + q.i, cl(z * 3, .7, 1.3)); }
    x.restore();
  }
  // จังหวะการต่อสู้ ณ เวลา t: ใครกำลังโจมตี ศัตรูกำลังทำอะไร
  function battle(me, F, t, g) {
    const { d } = me, { w, h, gy, z, two, r, end } = g, ev = d.foe.ev, at = d.foe.at, n = d.team.length, im = me.img.foe, asp = im.naturalWidth / im.naturalHeight, TH = TALL * z * (two ? 1.22 : 1), top = w > h ? 18 : max(18, h * .035), god = (d.fx || []).find(f => /^god/.test(f.k) && t > f.t), sh = god ? sm((t - god.t) / .9) : 0;
    const y = gy - TH * (w > h ? .5 : .66), H = min(y - top - 34, w * (god ? mix(.86, .56, sh) : .86) / asp), X = mix(w / 2, w * .7, sh), W = H * asp; me.cast ||= Duel.cast(n, ev, d.foe.q || 0);
    const act = [], hits = []; let hurt = 0, lunge = 0, blow = -1, bang = 0; const see = T => { if (t >= T) { hurt = max(hurt, cl(1 - (t - T) / .3)); } };
    d.team.forEach((m, i) => { const mv = Duel.MOVE[me.kit[i].k] || 'fire', near = Duel.NEAR.includes(mv), B = { x: X + (((i * .618) % 1) - .5) * W * .34, y: y - H * (.4 + .24 * ((i * .37) % 1)), gy: y + 6 }, go = T => { see(T); const u = t - (T - Duel.HIT); if (u >= 0 && u < Duel.LONG) act[i] = { u, v: t - T, m: mv, near, B, dir: 1 }; }; if (me.cast[i]) go(at[me.cast[i][0]] + me.cast[i][1]); if (d.ok) go(end + i % 4 * .05); });
    const foe = (T, hold) => { const u = t - (T - .3); if (u > 0 && u < .62) lunge = max(lunge, sin(PI * u / .62)); if (t > T - .35 && t < T + .7) hits.push([T, hold]); if (t >= T) { bang = max(bang, cl(1 - (t - T) / .35) * (hold ? .4 : 1)); if (!hold && t - T < .55) blow = t - T; } };
    ev.forEach((e, i) => { if (e === 'f' || e === 'w') foe(at[i], e === 'w'); }); if (!d.ok) foe(end, false);
    const en = sm(t / .55), dive = F.F[6] === 'dive' ? .95 : F.F[6] === 'slam' ? .5 : .28, rage = (d.fx || []).some(f => !f.off && (f.k === 'pit' || f.k === 'blade') && t > f.t + .3);
    return { x: X, x0: w / 2, y, H, top, act, hits, blow, bang, god: god ? [w * .28, gy - TH * 1.25] : null, s: { a: en, dy: (1 - en) * H * .2 + lunge * TH * dive, lunge, hurt, rage: rage || (!d.ok && r > 0), die: d.ok && r > 0 ? cl(r / 1.05) : 0, rot: lunge * -.05 } };
  }
  // แย่งกันเข้าดินแดนสัตว์เทพ: team เรียงจากคนยื่นมากไปน้อย m คนแรกได้เข้า  วิ่งเบียดกัน 0–3.1 วิ แล้วกระโจน ที่เหลือชนม่านแสงล้ม
  const RUN = 3.1;
  function drawRace(me, x, t) {
    const { w, h, d } = me, n = d.team.length, z = min(h * (w > h ? .37 : .27), w * (n > 3 ? .42 : .5)) / TALL, gy = h * (w > h ? .72 : .69), C = d.col, L = [], in0 = sm((t - 1.7) / 1.1), px = mix(w * 1.35, w * (w > h ? .74 : .82), in0), shut = sm((t - RUN - .3 - d.m * .22) / .3), R = min(h * .24, w * .3) * (1 - shut) * (.96 + .04 * sin(t * 9)), py = gy - TALL * z * .52;
    x.setTransform(me.q, 0, 0, me.q, 0, 0); x.clearRect(0, 0, w, h); const jolt = cl(1 - abs(t - RUN - .75) * 4) * 6; x.save(); x.translate(jolt * sin(t * 90), jolt * cos(t * 70));
    { const g = x.createLinearGradient(0, gy - h * .1, 0, h); g.addColorStop(0, 'rgba(4,24,27,0)'); g.addColorStop(.5, 'rgba(4,24,27,.72)'); g.addColorStop(1, 'rgba(4,24,27,.96)'); x.fillStyle = g; x.fillRect(0, gy - h * .1, w, h); }
    const go = 1 - sm((t - RUN + .25) / .3); x.lineCap = 'round'; for (let i = 0; i < 20; i++) { const v = 1.5 + i % 4 * .35, u = 1 - ((t * v + i * .173) % 1), Y = gy + (i % 5 - 1.4) * 21 * z * 2.2; x.globalAlpha = .4 * go; x.strokeStyle = i % 3 ? '#cbb793' : `rgb(${C})`; x.lineWidth = 2 + i % 3; x.beginPath(); x.moveTo(u * w * 1.3 - w * .15, Y); x.lineTo(u * w * 1.3 - w * .15 + w * .12, Y); x.stroke(); } x.globalAlpha = 1;
    if (in0 > 0) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, C, px, py, R * 2.6, .75); glow(x, '255,255,240', px, py, R * 1.1, .8); for (let k = 0; k < 3; k++) { x.save(); x.translate(px, py); x.scale(.62, 1); x.rotate(t * (k % 2 ? -1.4 : 1.1) + k); x.strokeStyle = `rgba(${C},${.95 - k * .22})`; x.lineWidth = 7 - k * 2; x.setLineDash([R * (.5 + k * .2), R * .16]); x.beginPath(); x.arc(0, 0, max(1, R * (1 - k * .16)), 0, 7); x.stroke(); x.restore(); } x.restore(); if (me.img.beast && R > 6) beastAt(me, x, 0, px, py, R * 1.05, .8 + .2 * sin(t * 6)); }
    d.team.forEach((m, i) => {
      const lane = i % 3, Y = gy + (lane - 1) * 30 * z * 1.7 + (i > 2 ? 14 * z : 0), end = sm((t - 1.9) / 1.1), base = w * (w > h ? .4 : .42), wob = sin(t * 2.1 + i * 2.3) * w * .13 + sin(t * 3.7 + i * 1.3) * w * .05, rank = (n > 1 ? (n - 1) / 2 - i : 0) * min(w * .13, 170 * z); let X = base + mix(wob + ((i * .37) % 1 - .5) * w * .22, rank, end) - (1 - sm(t / .7)) * w * .6, P = POSE.sprint(t + i * .09, i), sc = z, al = 1; const push = max(0, sin(t * 5.3 + i * 2)) ** 8; P.rot = .12 * push; P.lift = (P.lift || 0) + 26 * push;
      if (i < d.m) { const u = (t - RUN - i * .22) / .55; if (u > 0) { const v = cl(u); X = mix(X, px, v); P = POSE.leap(t, i, v); P.lift = 170 * sin(PI * v * .8) + 60 * v; sc = z * mix(1, .3, v); al = 1 - sm((v - .72) / .28); } }
      else { const u = t - RUN - .45 - i * .07; if (u > 0) { P = POSE.fall(t, i, u); X -= out(u / .5) * w * .05; } }
      if (t > .7 && (i >= d.m || t < RUN)) X = cl(X, w * .13, w * .9);
      if (al > 0) L.push({ X, Y, P, sc, al, i, m, run: t < RUN });
    });
    L.sort((a, b) => a.Y - b.Y); for (const q of L) { if (q.run) dust(x, { X: q.X, Y: q.Y, dir: 1, sc: q.sc, i: q.i }, t, 3.4); x.globalAlpha = q.al; knight(x, me.kit[q.i], q.P, q.X, q.Y, q.sc, 1); x.globalAlpha = 1; }
    for (let i = 0; i < d.m; i++) { const u = (t - RUN - i * .22 - .5) / .5; if (u > 0 && u < 1) { x.globalCompositeOperation = 'lighter'; glow(x, '255,255,230', px, py, w * .5 * out(u), 1 - u); x.globalCompositeOperation = 'source-over'; } }
    for (const q of L) if (q.al > .6 && t > .8) { tag(x, `${q.m.n} ${q.m.v} ใบ`, q.X, q.Y - TALL * .98 * q.sc - (q.P.lift || 0) * q.sc - (q.i % 2) * 21, cl(z * 3.3, .8, 1.2), me); if (!q.run && t > RUN + 1) for (let k = 0; k < 3; k++) star(x, q.X + 70 * z * cos(t * 3.4 + k * 2.1), q.Y - TALL * .82 * z + 16 * z * sin(t * 3.4 + k * 2.1), 15 * z, '#ffd86a', t * 3); }
    x.restore();
  }
  // จิบิยืนรอบของสำคัญ (หีบ ไข่) act: show ผู้นำยื่นมือให้ดูหีบ | joy ได้ของ | awe ล้อมดูไข่ | wow วิวัฒนาการ | sad รังว่าง
  function drawMeet(me, x, t) {
    const { w, h, d } = me, land = w > h, team = land ? d.team.slice(0, 4) : d.team, n = team.length, z = land ? min(h * .5, w * .8 / 4.4) / TALL : min(h * (h < 640 ? .22 : .27), w * .95 / Math.max(2.1, n) * 1.5) / TALL, L = []; x.setTransform(me.q, 0, 0, me.q, 0, 0); x.clearRect(0, 0, w, h);
    team.forEach((m, i) => { let X, Y, dir; if (land) { const left = i % 2 === 0, k = floor(i / 2); X = left ? w * (.13 + .1 * k) : w * (.87 - .1 * k); Y = h * (.86 + .03 * (k % 2)); dir = left ? 1 : -1; } else { X = n < 2 ? w * .5 : w * (.5 + (i - (n - 1) / 2) * min(.3, .86 / n)); Y = h * (.935 + (n > 3 ? .018 * (i % 2) : 0)); dir = X > w * .52 ? -1 : 1; }
      const T0 = .15 + i * .1, a = cl((t - T0) / .8); let P = a < 1 ? POSE.walk(t, i, 2.8, .7) : POSE[m.a || { show: 'give', joy: 'joy', awe: 'awe', wow: 'joy', sad: 'sad' }[d.act]](t, i); if (d.act === 'joy' && !m.a && t < 1.25) P = POSE.awe(t, i); if ((d.act === 'awe' || d.act === 'wow') && t < 1.7) P = a < 1 ? P : POSE.awe(t, i); L.push({ X: X - dir * (1 - a) * w * .4, Y, dir, P, i, m }); });
    L.sort((a, b) => a.Y - b.Y); for (const q of L) knight(x, me.kit[q.i], q.P, q.X, q.Y, z, q.dir); for (const q of L) tag(x, q.m.n, q.X, q.Y + 24 * z + 6, cl(z * 3.4, .74, 1.2), me);
    if (d.act === 'wow' && t > 1.7) confetti(x, w, h, t - 1.7);
  }
  const beastAt = (me, x, i, X, Y, s, a = 1, rot = 0) => { if (a <= 0 || s <= 1 || !me.img.beast) return; const c = me.img.beast.naturalWidth / 4; x.save(); x.globalAlpha = min(1, a); x.translate(X, Y); x.rotate(rot); x.drawImage(me.img.beast, i % 4 * c, floor(i / 4) * c, c, c, -s / 2, -s / 2, s, s); x.restore(); };
  // สัตว์เทพออกโรง: ลูกสัตว์คำรามเป็นคลื่น ร่างเทพโฉบเต็มจอแล้วลอยคุมฉากจนรู้ผล
  function beastFx(me, x, u, f, L, g) {
    const { w, gy, z } = g, W2 = me.w, H = TALL * z, cx = w / 2, sp = +f.k[3], god = f.k[0] === 'g', good = f.ok !== 0, C = good ? '255,220,130' : '255,70,50';
    if (!god) { const S = min(H * .85, w * .5), Y = max(S * .55, gy - H * 1.18), pop = back(u / .4), a = 1 - sm((u - 1.25) / .3); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const v = (u - .35 - k * .16) / .75; if (v > 0 && v < 1) { x.globalAlpha = 1 - v; x.strokeStyle = '#ffe6a0'; x.lineWidth = 9 * (1 - v) + 1; x.beginPath(); x.ellipse(cx, Y, W2 * .7 * v, W2 * .5 * v, 0, 0, 7); x.stroke(); } } glow(x, '255,220,150', cx, Y, S * pop, .6 * a); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; beastAt(me, x, 1 + sp, cx, Y, S * pop * (1 + .1 * max(0, sin(u * 22)) * (u > .35 && u < 1 ? 1 : 0)), a, .07 * sin(u * 26) * (u > .35 && u < 1 ? 1 : 0)); return; }
    const du = g.duel, S = min(w * 1.02, g.h * .56), s1 = min(w * (du ? .54 : .66), g.h * .36), fly = out(u / .75), set = sm((u - 1.35) / .8), X = mix(mix(-S * .5, cx, fly), du ? w * .28 : cx, set), Y = mix(mix(gy + S * .1, max(S * .5, gy - S * .42), fly), max(s1 * .52, gy - H * .9 - s1 * .34), set) + 9 * sin(u * 2.2), s2 = mix(S * (.7 + .3 * fly), s1, set), dark = sm(u / .4) * (1 - .55 * set);
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = `rgba(3,6,14,${.62 * dark})`; x.fillRect(0, 0, W2, me.h); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const v = i / 12 * 2 * PI + u * .35; x.globalAlpha = .17 * sm((u - .5) / .4) * (1 - .4 * set); x.fillStyle = `rgb(${C})`; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + cos(v) * W2 * 1.4, Y + sin(v) * W2 * 1.4); x.lineTo(X + cos(v + .13) * W2 * 1.4, Y + sin(v + .13) * W2 * 1.4); x.fill(); } glow(x, C, X, Y, s2 * .85, .75); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    beastAt(me, x, 5 + sp, X, Y, s2 * (1 + .025 * sin(u * 5)), 1, .05 * sin(u * 2.4)); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const p = (u * (.35 + i % 4 * .09) + i * .077) % 1, v = i * 2.4; x.globalAlpha = (1 - p) * .9; x.fillStyle = i % 3 ? `rgb(${C})` : '#fff6dc'; x.beginPath(); x.arc(X + cos(v + p) * s2 * (.2 + .5 * p), Y + sin(v) * s2 * .3 + (good ? -1 : 1) * p * s2 * .4, (2.5 + i % 3 * 1.6) * z * 1.8, 0, 7); x.fill(); } const fl = cl(1 - abs(u - .72) / .16); if (fl > 0) { x.globalAlpha = fl * .8; x.fillStyle = `rgb(${good ? '255,250,225' : '255,190,170'})`; x.fillRect(0, 0, W2, me.h); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }
  // ---------- เอฟเฟกต์การ์ดกลางทาง (u = วินาทีหลังเปิดการ์ด) ----------
  const ICON = { shield: 0, bread: 1, pit: 2, fog: 3, net: 4, seal: 5, mirror: 6, wind: 7, grail: 8, lamp: 9, blade: 10, crown: 11, key: 14, rust: 15, snare: 16 };
  const emb = (me, x, k, X, Y, s, a = 1, rot = 0) => { if (a <= 0 || s <= 0) return; const i = ICON[k], c = me.img.road.naturalWidth / 4; x.save(); x.globalAlpha = min(1, a); x.translate(X, Y); x.rotate(rot); x.drawImage(me.img.road, i % 4 * c, floor(i / 4) * c, c, c, -s / 2, -s / 2, s, s); x.restore(); };
  function dome(x, u, cx, gy, z, wide, H, c) { const q = out(u / .7), rx = wide * .56 * q, ry = H * .72 * q, al = .5 + .12 * sin(u * 3); x.globalCompositeOperation = 'lighter'; const gr = x.createRadialGradient(cx, gy - ry * .35, ry * .2, cx, gy - ry * .35, max(1, rx, ry)); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.72, `rgba(${c},${.14 * al})`); gr.addColorStop(1, `rgba(${c},${.5 * al})`); x.fillStyle = gr; const by = gy + 4 * z, br = min(rx * .16, 60 * z); x.beginPath(); x.ellipse(cx, by, rx, ry * 1.42, 0, PI, 0); x.ellipse(cx, by, rx, br, 0, 0, PI); x.fill(); x.strokeStyle = `rgba(${c},${.9 * al})`; x.lineWidth = 3; x.stroke(); x.globalAlpha = .45; x.beginPath(); x.ellipse(cx, by, rx, br, 0, PI, 0); x.stroke(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  function effect(me, x, u, f, L, g) {
    if (u < 0) return; if (/^(cub|god)\d/.test(f.k)) { x.save(); beastFx(me, x, u, f, L, g); x.restore(); return; }
    const { w, gy, z, sp, per } = g, H = TALL * z, cx = w / 2, wide = min(w * .98, sp * per + 60 * z), mid = gy - H * .48, S = min(H * .62, w * .42), pop = back(u / .4), a = 1 - sm((u - 1.05) / .3), top = max(S * .52, mid - H * .62);
    if (f.off) { const k = sm(u / .5); emb(me, x, f.k, cx, top + 90 * z * k * k * 3, S * .8 * pop * (1 - .3 * k), 1 - sm((u - .5) / .4), .5 * k); return; }
    x.save();
    if (f.k === 'shield') dome(x, u, cx, gy, z, wide, H, '255,220,140'); // โดมแสงคุ้มทั้งทีม ค้างไว้จนจบ
    else if (f.k === 'grail') { dome(x, u, cx, gy, z, wide, H, '255,244,200'); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const v = i / 7 * 2 * PI + u * .3; x.globalAlpha = .3 * (1 - sm((u - 1.1) / .8)); x.fillStyle = '#ffe9a8'; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + cos(v) * me.w, top + sin(v) * me.w); x.lineTo(cx + cos(v + .16) * me.w, top + sin(v + .16) * me.w); x.fill(); } x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'lamp') { x.globalCompositeOperation = 'lighter'; const v = 1 - .5 * sm((u - 1.2) / .6); glow(x, '255,214,130', cx, gy - H * .5, wide * .8 * out(u / .6), .55 * v); for (let i = 0; i < 9; i++) { const b = i * .7 + u * .9; glow(x, '255,236,180', cx + cos(b) * wide * .46, gy - H * (.45 + .3 * sin(b * 1.7)), 16 * z * 2, .8 * v); } x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'blade') { const v = cl((u - .3) / .45), k = 1 - sm((u - 1.1) / .5); if (v > 0 && k > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = k; const X0 = cx - wide * .55, Y0 = gy - H * 1.05, X1 = mix(X0, cx + wide * .55, out(v)), Y1 = mix(Y0, gy - H * .05, out(v)); for (const [c, b] of [['rgba(255,40,30,.35)', 34], ['rgba(255,90,60,.8)', 12], ['#fff1e0', 4]]) { x.strokeStyle = c; x.lineWidth = b * z * 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(X0, Y0); x.quadraticCurveTo(cx + 40 * z, gy - H * .75, X1, Y1); x.stroke(); } x.globalCompositeOperation = 'source-over'; } }
    else if (f.k === 'key') { // ประกายปลดล็อกวิ่งรอบเท้า โซ่แตกกระจาย
      const v = cl(u / 1.1); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const b = i / 26 * 2 * PI + u * 3, R = wide * .5 * out(v); x.globalAlpha = 1 - sm((u - .9) / .5); x.fillStyle = i % 3 ? '#8fd0ff' : '#fff2c0'; x.beginPath(); x.arc(cx + cos(b) * R, gy + sin(b) * R * .16 - 60 * z * sin(PI * cl(u * 1.2 - i % 5 * .06)), (3 + i % 3 * 2) * z * 1.7, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'rust') { // หมอกสนิมไล่กินจากพื้นขึ้นมา
      const v = out(u / .8), k = 1 - .6 * sm((u - 1.2) / .6); for (let i = 0; i < 22; i++) { const b = (i * .618) % 1, X = cx + (b - .5) * wide * 1.05, Y = gy - H * v * (.05 + .6 * ((i * .37) % 1)) + 9 * z * sin(u * 4 + i); x.globalAlpha = .34 * k; x.fillStyle = i % 3 ? '#8a2a12' : '#c2491c'; x.beginPath(); x.arc(X, Y, (26 + i % 5 * 13) * z * v, 0, 7); x.fill(); } x.globalAlpha = k; for (let i = 0; i < 18; i++) { const p = (u * .7 + i * .055) % 1; x.fillStyle = '#ff7a3c'; x.beginPath(); x.arc(cx + ((i * .53) % 1 - .5) * wide, gy - H * p, 3.4 * z * 1.6, 0, 7); x.fill(); } }
    else if (f.k === 'crown') { for (let i = 0; i < 16; i++) { const v = (u * .8 + i * .0625) % 1; x.globalAlpha = (1 - v) * a; x.fillStyle = i % 2 ? '#ffe08a' : '#ffb03a'; x.beginPath(); x.arc(cx + (i / 15 - .5) * wide, top + v * H * .9, (3 + i % 3 * 2) * z * 1.6, 0, 7); x.fill(); } }
    else if (f.k === 'snare') { // เชือกทองหล่นลงคล้องรอบทีมแล้วรัดเข้า (เหมือนกันเสมอ ไม่บอกว่าจับได้หรือไม่)
      const v = cl((u - .12) / .4), s = sm((u - .55) / .3), k = 1 - sm((u - 1.25) / .35), rx = wide * mix(.62, .4, s), y = mix(gy - H * 1.5, gy - H * .32, v * v); x.globalAlpha = k * sm(u / .15); for (const [c, w2] of [['#5a3208', 11], ['#e8a93a', 7], ['#fff0b8', 2]]) { x.strokeStyle = c; x.lineWidth = w2 * max(.7, z * 3); x.setLineDash(c === '#fff0b8' ? [10, 9] : []); x.lineDashOffset = -u * 60; x.beginPath(); x.ellipse(cx, y, rx, rx * .2, 0, 0, 7); x.stroke(); } x.setLineDash([]); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const g = i / 14 * 2 * PI + u * 2.4; star4(x, cx + cos(g) * rx, y + sin(g) * rx * .2, (5 + i % 3 * 3) * (.6 + .4 * sin(u * 12 + i)), i % 2 ? '#d9a8ff' : '#fff2c0'); } x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'bread') L.forEach((q, i) => { const v = (u - .15 - i * .05) / .55, y = q.Y - H * 1.15 + H * 1.05 * (v < 1 ? v * v : 1 - .1 * abs(sin((v - 1) * 5)) * max(0, 1.6 - v)); if (v > 0) emb(me, x, 'bread', q.X + 40 * z, y - 26 * z, 120 * z, 1 - sm((u - 1.9) / .4)); });
    else if (f.k === 'pit') { // หลุมแยกใต้เท้าทีม
      const q = out((u - .1) / .5), hold = 1 - .55 * sm((u - 1.2) / .6), rx = wide * .5 * q; x.globalCompositeOperation = 'destination-over'; x.globalAlpha = hold; const gr = x.createRadialGradient(cx, gy, 0, cx, gy, max(1, rx)); gr.addColorStop(0, '#ff4a26'); gr.addColorStop(.35, '#7c1410'); gr.addColorStop(.8, '#12060a'); gr.addColorStop(1, '#12060a00'); x.fillStyle = gr; x.beginPath(); x.ellipse(cx, gy + 4 * z, rx, rx * .16 + 12 * z, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = hold;
      x.strokeStyle = '#ff7a3c'; x.lineWidth = 2.4; for (let i = 0; i < 9; i++) { const v = i / 9 * 2 * PI + .3; x.beginPath(); let X = cx + cos(v) * rx * .8, Y = gy + sin(v) * rx * .13; x.moveTo(X, Y); for (let j = 1; j < 4; j++) { X += cos(v) * rx * .13 * q + 7 * z * sin(j * 9 + i * 5); Y += sin(v) * rx * .035 * q + 5 * z * cos(j * 7 + i); x.lineTo(X, Y); } x.stroke(); }
      for (let i = 0; i < 14; i++) { const v = (u - .1) / 1.1, X = cx + (i / 13 - .5) * wide * .9; if (v < 0 || v > 1) continue; x.globalAlpha = 1 - v; x.fillStyle = i % 2 ? '#4a4048' : '#2b2329'; x.beginPath(); x.arc(X, gy - H * .42 * (4 * v * (1 - v)) * (.4 + i * .618 % 1), (4 + i % 4 * 3) * z * 1.6, 0, 7); x.fill(); }
    } else if (f.k === 'fog') { const F = fog(), q = sm(u / .9); for (let i = 0; i < 7; i++) { const Z = wide * (.7 + i % 3 * .22), X = cx - Z / 2 + (i - 3) * wide * .16 + 34 * sin(u * .7 + i * 1.7) + (1 - q) * (i % 2 ? 1 : -1) * w * .5; x.globalAlpha = q; x.drawImage(F, X, gy - H * (.86 - i % 4 * .16), Z, Z * .5); x.drawImage(F, X, gy - H * (.8 - i % 4 * .16), Z, Z * .5); } }
    else if (f.k === 'net') { const q = L.find(e => e.i === f.who); if (q) { const v = cl((u - .1) / .4), y = q.Y - H * (1.5 - .98 * v * v), k = v < 1 ? 1 : 1 + .06 * sin(u * 16) * max(0, 1.4 - u); emb(me, x, 'net', q.X, y, 400 * z * k); if (v >= 1) for (let i = 0; i < 3; i++) star(x, q.X + 90 * z * cos(u * 3 + i * 2.1), q.Y - H * .95 + 18 * z * sin(u * 3 + i * 2.1), 16 * z, '#ffd86a', u * 3); } x.restore(); return; }
    else if (f.k === 'seal') { // วงเวทกางแล้วปิดผนึก
      const q = out(u / .6), v = 1 - sm((u - 1.15) / .35), R = min(w * .46, H * .8) * q; x.globalAlpha = v; x.translate(cx, gy - H * .5); x.strokeStyle = '#ffe98a'; x.shadowColor = '#ffc23c'; x.shadowBlur = 14; x.lineWidth = 3; for (const [r, d] of [[1, .8], [.78, -1.1]]) { x.save(); x.rotate(u * d); x.beginPath(); x.arc(0, 0, R * r, 0, 7); x.stroke(); x.beginPath(); for (let i = 0; i <= 5; i++) { const b = i * 4 * PI / 5 - PI / 2; x.lineTo(R * r * cos(b), R * r * sin(b)); } x.stroke(); x.restore(); }
    } else if (f.k === 'mirror') { const v = u / .9; if (v < 1) { const X = w * (1.3 * v - .15), gr = x.createLinearGradient(X - 90, 0, X + 90, 0); gr.addColorStop(0, 'rgba(255,236,180,0)'); gr.addColorStop(.49, 'rgba(255,236,180,.75)'); gr.addColorStop(.51, 'rgba(255,90,70,.7)'); gr.addColorStop(1, 'rgba(255,90,70,0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = gr; x.fillRect(X - 90, 0, 180, gy + 60 * z); } }
    else if (f.k === 'wind') { const v = 1 - sm((u - 1.2) / .5); x.globalAlpha = v; x.strokeStyle = 'rgba(214,240,255,.75)'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const p = (u * (.9 + i % 3 * .2) + i * .13) % 1.3 - .2, Y = gy - H * (.1 + i * .11), X = w * p; x.lineWidth = 2 + i % 3; x.beginPath(); x.moveTo(X - w * .28, Y); x.quadraticCurveTo(X, Y - 26 * z * sin(i), X + w * .1, Y + 14 * z * sin(u * 6 + i)); x.stroke(); } for (let i = 0; i < 12; i++) { const p = (u * .9 + i * .083) % 1, X = w * (1.2 * p - .1), Y = gy - H * (.1 + (i * .37 % 1)) + 30 * z * sin(u * 5 + i); x.save(); x.translate(X, Y); x.rotate(u * 5 + i); x.fillStyle = i % 2 ? '#ffb03a' : '#e07a1e'; x.beginPath(); x.ellipse(0, 0, 19 * z, 7 * z, 0, 0, 7); x.fill(); x.restore(); } }
    x.restore();
    x.save(); x.globalCompositeOperation = 'lighter'; glow(x, ['pit', 'fog', 'blade', 'rust'].includes(f.k) ? '255,110,70' : '255,220,150', cx, top, S * .9 * pop, .5 * a); x.restore(); emb(me, x, f.k, cx, top, S * pop, a, .05 * sin(u * 6));
  }
  function bub(x, X, Y, dn, t, z) { x.save(); x.translate(X, Y + 2 * sin(t * 2)); x.scale(z, z); x.fillStyle = '#fff'; x.strokeStyle = '#12282b'; x.lineWidth = 2; x.beginPath(); x.moveTo(-9, 9); x.lineTo(-15, 20); x.lineTo(0, 13); x.fill(); x.beginPath(); x.ellipse(0, 0, 19, 15, 0, 0, 7); x.fill(); x.lineCap = 'round'; if (dn) { x.strokeStyle = '#2f6fd6'; x.lineWidth = 4.4; x.beginPath(); x.moveTo(-7, 0); x.lineTo(-2, 5); x.lineTo(8, -6); x.stroke(); } else { x.fillStyle = '#12282b'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(-8 + i * 8, -3 * max(0, sin(t * 5 - i * .8)), 2.6, 0, 7); x.fill(); } } x.restore(); }
  function star(x, X, Y, r, c, a) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, g = i * PI / 5; x.lineTo(q * sin(g), -q * cos(g)); } x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#5a3208'; x.stroke(); x.restore(); }
  function boom(x, X, Y, r, z) { if (r < .5) { const u = r / .5; x.globalCompositeOperation = 'lighter'; glow(x, '255,96,40', X, Y, z * (.25 + .7 * u), (1 - u) * .95); glow(x, '255,230,170', X, Y, z * (.12 + .4 * u), (1 - u) * .9); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 - u; x.strokeStyle = '#ffe2b0'; x.lineWidth = 9 * (1 - u) + 1; x.beginPath(); x.ellipse(X, Y + z * .1, z * .7 * out(u), z * .24 * out(u), 0, 0, 7); x.stroke(); x.globalAlpha = 1; } for (let i = 0; i < 20; i++) { const v = i * 2.399, u = cl(r / (1.4 + i % 4 * .3)); if (u >= 1) continue; x.globalAlpha = .5 * (1 - u); x.fillStyle = i % 3 ? '#2a2226' : '#4a3a3a'; x.beginPath(); x.arc(X + cos(v) * z * .5 * out(u) * (.4 + i % 5 * .16), Y - z * .22 * u - abs(sin(v)) * z * .16 * out(u), z * (.03 + .06 * u), 0, 7); x.fill(); } x.globalAlpha = 1; }
  function confetti(x, w, h, r) { const C = ['#ffd86a', '#ff8f78', '#7fd0ff', '#fff6e4', '#b2f2c9', '#e7a8ff']; for (let i = 0; i < 64; i++) { const v = (i * .618) % 1, s = i % 2 ? 1 : -1, u = r - (i % 7) * .035; if (u < 0) continue; const X = w / 2 + s * w * (.52 - .9 * v * (1 - Math.exp(-u * 1.7))), Y = h * (.78 - (1.05 + .5 * ((i * .37) % 1)) * (1 - Math.exp(-u * 2.1)) + .30 * u * u * .55), a = cl(3.4 - u); if (a <= 0 || Y > h) continue; x.save(); x.globalAlpha = a; x.translate(X + 9 * sin(u * 5 + i), Y); x.rotate(u * 4 + i); x.scale(1, cos(u * 9 + i)); x.fillStyle = C[i % 6]; x.fillRect(-5, -3.4, 10, 6.8); x.restore(); } x.globalAlpha = 1; }

  // ---------- ติดตั้งลงหน้าเว็บ ----------
  let live = null;
  const stop = () => { if (!live) return; cancelAnimationFrame(live.raf); live.ro?.disconnect(); live.el.tk = null; live = null; };
  // d.mode: 'go' เดินทาง  'see' เผยจุดหมาย  'in' อยู่ในฉาก
  function mount(el, d) {
    stop(); const c = cv2(1, 1), me = live = el.tk = { el, d, cv: c, img: {}, kit: [], w: 1, h: 1, q: min(devicePixelRatio || 1, 2), t0: 0, raf: 0 }; c.className = 'tkc'; c.setAttribute('aria-hidden', 'true'); el.append(c); const x = c.getContext('2d');
    if (d.mode === 'go' || d.mode === 'see' || d.mode === 'map') me.R = route(d.r); if (d.mode === 'go') { me.plan = plan(d.r); me.R = me.plan.R; }
    const size = () => { me.w = el.clientWidth || 300; me.h = el.clientHeight || 300; c.width = Math.round(me.w * me.q); c.height = Math.round(me.h * me.q); if (me.on) me.at(me.last || 0); };
    const paint = { in: drawScene, race: drawRace, meet: drawMeet }[d.mode] || drawMap, flat = !['go', 'see', 'map'].includes(d.mode);
    me.at = t => { me.last = t; paint(me, x, t); };
    // เปลี่ยนรายชื่อโดยไม่เริ่มฉากใหม่ (จอกลางตอนผู้นำกำลังเลือกทีม)
    me.swap = e => { const n = ++me.sw || (me.sw = 1); Promise.all((e.team || []).map(m => wear(m.i))).then(k => { if (live !== me || me.sw !== n) return; me.d = e; me.kit = k; const B = me.born || {}; me.born = {}; for (const m of e.team || []) if (m.i in B) me.born[m.i] = B[m.i]; if (me.on) me.at(me.last || 0); }).catch(() => {}); };
    me.ro = new ResizeObserver(size); me.ro.observe(el); size();
    me.ready = Promise.all([flat ? null : pic('map/world.webp').then(i => { me.img.world = i; }), d.fx?.length ? pic('map/road.webp').then(i => { me.img.road = i; }) : null, d.mode === 'race' || d.fx?.some(f => /^(cub|god)/.test(f.k)) ? pic('map/beast.webp').then(i => { me.img.beast = i; }) : null, d.foe ? pic(Duel.img(d.foe.k)).then(i => { me.img.foe = i; }).catch(() => {}) : null, ...(d.team || []).map((m, i) => wear(m.i).then(k => { me.kit[i] = k; }))]).then(() => {
      if (live !== me) return; me.on = true; me.t0 = performance.now(); el.classList.add('on'); let slow = 0, cnt = 0, prev = 0;
      const loop = now => { if (live !== me) return; if (!el.isConnected) return stop(); if (!document.hidden) { me.at((now - me.t0) / 1000); const g = now - prev; prev = now; if (g < 200) { slow += g > 26 ? 1 : 0; if (++cnt >= 40) { if (slow > 24 && me.q > .9) { me.q = max(.9, me.q * .78); size(); } slow = cnt = 0; } } } me.raf = requestAnimationFrame(loop); }; me.raf = requestAnimationFrame(loop);
    });
    return me;
  }
  const warm = team => { pic('map/world.webp').catch(() => {}); (team || []).forEach(i => wear(i).catch(() => {})); };
  return { mount, stop, warm, kitOf, dress, faces, pic, src, ORDER, SUIT, plan, route, wear, knight, POSE, SPOT, get now() { return live; } };
})();
