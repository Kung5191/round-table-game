// แอนิเมชัน Sprite Sheet .webp โปร่งใสของจิบิฮีโร่ทั้ง 25 ตัว (Mobile-Lite 352x220)
// รองรับ iOS Safari, iPadOS, Android และ Desktop โดยไม่ต้องใช้ WebGL2 หรือ <video> alpha
const HeroAnim = (() => {
  'use strict';
  const FW = 352, FH = 220, AX = 0.5, AY = 0.9153;
  // ความสูงตัวละครจริงในเฟรม 352x220 อยู่ที่ ~79% ของความสูงเซลล์ จึงขยายให้ตรงกับ TALL = 520 ของ Trek
  const DRAW_H = 656, DRAW_W = DRAW_H * (FW / FH);
  const STD = {
    idle:    { frames: 18, cols: 6, fps: 12, loop: true },
    attack:  { frames: 30, cols: 6, fps: 12, loop: false },
    victory: { frames: 24, cols: 6, fps: 12, loop: true },
  };
  const DRAGON = {
    idle:    { frames: 24, cols: 6, fps: 12, loop: true },
    sprint:  { frames: 21, cols: 6, fps: 24, loop: true }, // วิดีโอเดินของมังกรก้าวแค่ครึ่งรอบ จึงใช้ท่าวิ่งแทนทุกครั้งที่เดิน
    attack:  { frames: 32, cols: 8, fps: 12, loop: false },
    flinch:  { frames: 24, cols: 6, fps: 12, loop: false },
    victory: { frames: 36, cols: 6, fps: 12, loop: true },
  };
  const KITS = new Set([
    'dragon', 'griffin', 'bard', 'smith', 'magem', 'lion', 'rogue', 'bear', 'ronin',
    'captain', 'scholar', 'ranger', 'sun', 'phoenix', 'moon', 'archer', 'healer',
    'magef', 'frost', 'cat', 'shaman', 'dancer', 'rose', 'star', 'pirate',
  ]);
  // ท่าเดินและวิ่งเป็นหนึ่งรอบก้าวพอดี ครบทุกเฟรมของวิดีโอ (24 เฟรมต่อวินาที) แต่ละตัวก้าวไม่เท่ากัน  ต้องตรงกับ WALK, RUN ใน tools/heroes-video.py
  const LOOP = { archer: 30, bard: 29, bear: 22, captain: 26, cat: 25, dancer: 27, frost: 26, griffin: 29, healer: 30, lion: 28, magef: 34, magem: 28, moon: 24, phoenix: 33, pirate: 24, ranger: 31, rogue: 31, ronin: 29, rose: 29, scholar: 30, shaman: 27, smith: 28, star: 30, sun: 30 }, CYC = {}; for (const k in LOOP) CYC[k] = { frames: LOOP[k], cols: 6, fps: 24, loop: true };
  const { min } = Math, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const specOf = (kit, st) => {
    if (!KITS.has(kit)) return null;
    if (st === 'walk') return CYC[kit] || null;
    return (kit === 'dragon' ? DRAGON : STD)[st] || null;
  };

  // แคชภาพแบบ LRU เพื่อประหยัด RAM บนมือถือ/iPad
  const cache = new Map(), MAX_CACHE = 56; // 14 ตัว x 4 ท่า
  function load(kit, st) {
    if (!specOf(kit, st)) return null;
    const key = `${kit}:${st}`;
    let entry = cache.get(key);
    if (entry) {
      entry.used = performance.now();
      return entry;
    }
    const img = new Image();
    img.decoding = 'async';
    entry = { img, ok: false, bad: false, used: performance.now() };
    img.onload = () => { entry.ok = img.naturalWidth > 0; };
    img.onerror = () => { entry.bad = true; cache.delete(key); };
    img.src = at(`anim/${kit}_${st}_sheet_lite.webp`) + (GAIT.test(st) ? '?23' : '');
    if (cache.size >= MAX_CACHE) {
      let oldestKey = null, oldestTime = Infinity;
      for (const [k, v] of cache) if (v.used < oldestTime) { oldestTime = v.used; oldestKey = k; }
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(key, entry);
    return entry;
  }

  // ---------- ชุดคมชัด ----------
  // จอความหนาแน่นสูง (มือถือ iPad) ใช้ชุดนี้เป็นหลัก จอธรรมดาใช้เมื่อตัวละครถูกวาดใหญ่กว่าชีตเดิม  ระหว่างรอโหลดใช้ชีตเดิมไปก่อน
  // hd.json: "<ตัว>_<ท่า>": [เท่าของชีตเดิม, [[x, y, กว้าง, สูง, เลื่อนขวา, เลื่อนลง], ...ทีละเฟรม]]  สร้างด้วย tools/heroes-hd.py
  const GAIT = /walk|sprint/, HV = n => (GAIT.test(n) || n === 'json' ? '?23' : '?22'); // เปลี่ยนเลขทุกครั้งที่สร้างชีตใหม่ ชีตกับ hd.json ต้องเป็นรุ่นเดียวกัน
  // ถอดภาพเก็บเป็น ImageBitmap: ถ้าใช้ <img> ธรรมดา Safari ทิ้งภาพที่ถอดไว้เองแล้วถอดใหม่ตอนเปลี่ยนท่า ภาพจะสะดุด  ROOM = หน่วยความจำรวมของชีตที่ถอดแล้ว (ล้านพิกเซล)
  const hd = new Map(), ROOM = 68, SHARP = 1.4, dense = () => (globalThis.devicePixelRatio || 1) >= 2, at = f => (typeof Trek !== 'undefined' && Trek.src ? Trek.src(f) : f);
  let HD = null, ask = null;
  const table = () => ask ||= fetch(at('anim/hd.json') + HV('json')).then(r => (r.ok ? r.json() : {})).then(j => { HD = j; }).catch(() => { HD = {}; });
  const pull = async u => { if (globalThis.createImageBitmap) try { const r = await fetch(u); if (!r.ok) throw Error(u); return await createImageBitmap(await r.blob()); } catch { /* รุ่นเก่า: ใช้ <img> */ } const i = new Image(); i.src = u; await (i.decode ? i.decode() : new Promise((y, n) => { i.onload = y; i.onerror = n; })); return i; };
  const drop = n => { const e = hd.get(n); hd.delete(n); e.gone = true; e.img?.close?.(); };
  const heft = n => { let b = 0; for (const f of HD[n][1]) b += f[2] * f[3]; return b * 1.15 / 1e6; };
  // คืนชีตที่พร้อมใช้  'wait' = กำลังโหลด  null = ไม่มีหรือที่เก็บเต็ม ให้ใช้ชีตเดิม
  function sharp(name) {
    if (!HD) { table(); return 'wait'; } if (!HD[name]) return null;
    const now = performance.now(); let e = hd.get(name); if (e) { e.used = now; return e.ok ? e : e.bad ? null : 'wait'; }
    const z = heft(name); let sum = z; for (const v of hd.values()) sum += v.z;
    while (sum > ROOM) { let k = null, t = Infinity; for (const [n, v] of hd) if (v.used < t) { t = v.used; k = n; } if (!k || now - t < 1500) return null; sum -= hd.get(k).z; drop(k); }
    e = { img: null, ok: false, bad: false, used: now, z }; hd.set(name, e);
    e.wait = pull(at(`anim/hd/${name}.webp`) + HV(name)).then(i => { if (e.gone) return i.close?.(); e.img = i; e.ok = true; }, () => { e.bad = true; });
    return 'wait';
  }
  // ชีตที่ใช้วาดท่านี้ได้ตอนนี้: [ชนิด, ชีต, ท่า]
  function best(kit, st, big) {
    const f = big ? sharp(`${kit}_${st}`) : null; if (f && f !== 'wait') return ['hd', f, st];
    const l = f === 'wait' && dense() ? cache.get(`${kit}:${st}`) : load(kit, st); if (l?.ok) { l.used = performance.now(); return ['lite', l, st]; }
    if (st === 'idle') { const q = load(kit, 'idle'); return q?.ok ? ['lite', q, st] : null; }
    const h = hd.get(`${kit}_idle`); if (big && h?.ok) { h.used = performance.now(); return ['hd', h, 'idle']; }
    const q = load(kit, 'idle'); return q?.ok ? ['lite', q, 'idle'] : null;
  }

  const GO = kit => (kit === 'dragon' ? 'sprint' : 'walk');
  function warm(kit, states) {
    if (!KITS.has(kit)) return; if (dense() && !HD) { table().then(() => warm(kit, states)); load(kit, 'idle'); return; }
    for (const st of states || ['idle', GO(kit), 'attack', 'victory']) if (!dense() || st === 'idle' || sharp(`${kit}_${st}`) === null) load(kit, st);
    if (dense()) sharp(`${kit}_idle`);
  }
  // ทั้งทีมพร้อมยืนและเดินแล้วค่อยเปิดฉาก จะได้ไม่เห็นตัวละครไถลทั้งที่ขายังไม่ก้าว (รอไม่เกิน ms)
  async function hold(kits, ms = 2200, act = false) {
    const L = [...new Set(kits)].filter(k => KITS.has(k)), full = (async () => {
      if (dense()) await table(); const W = []; for (const st of act ? ['idle', 'go', 'attack', 'victory'] : ['idle', 'go', 'victory', 'attack']) for (const k of L) { const s = st === 'go' ? GO(k) : st, n = `${k}_${s}`, f = dense() ? sharp(n) : null; if (f === null) load(k, s); if (st === 'idle' || st === 'go') W.push(f === null ? seen(k, s) : hd.get(n)?.wait); } await Promise.all(W);
    })(); await Promise.race([full.catch(() => {}), new Promise(y => setTimeout(y, ms))]);
  }
  const seen = (k, st) => { const e = load(k, st); return !e || e.ok || e.bad ? null : new Promise(y => { e.img.addEventListener('load', y); e.img.addEventListener('error', y); }); };

  // แปลง POSE.kind ของ Trek เป็นท่าใน Sprite Sheet
  function pick(kit, P) {
    const klist = P?.kind;
    let name = 'idle', args = [];
    if (Array.isArray(klist) && klist.length) {
      const top = klist.length > 1 && klist[1][2] > 0.5 ? klist[1] : klist[0];
      name = top[0] || 'idle';
      args = top[1] || [];
    }
    if (name === 'slash' || name === 'shoot' || name === 'chant' || name === 'strum') {
      const dur = typeof Duel !== 'undefined' && Duel.LONG ? Duel.LONG : 0.8;
      return { st: 'attack', prog: cl((args[2] || 0) / dur), speed: 1, lean: 0 };
    }
    if (name === 'walk') {
      const f = typeof args[2] === 'number' ? args[2] : 2.2; // ยิ่งเดินทางเร็วยิ่งซอยเท้าถี่ เท้าจะได้ไม่ไถลไปกับพื้น
      return { st: GO(kit), prog: null, speed: kit === 'dragon' ? cl(f / 2.4, 0.75, 1.3) : cl(f / 1.4, 1.15, 2), lean: 0 };
    }
    if (name === 'sprint') {
      if (specOf(kit, 'sprint')) return { st: 'sprint', prog: null, speed: 1.35, lean: 0 };
      return { st: 'walk', prog: null, speed: 2.2, lean: 0.12 };
    }
    if (name === 'leap') {
      return { st: GO(kit), prog: null, speed: 0.55, lean: kit === 'dragon' ? 0 : 0.08 };
    }
    if (name === 'cheer' || name === 'joy' || name === 'dance' || name === 'praise' || name === 'laugh') {
      return { st: 'victory', prog: null, speed: 1, lean: 0 };
    }
    if (name === 'flinch' || name === 'fall') {
      if (specOf(kit, 'flinch')) return { st: 'flinch', prog: cl((args[2] || 0) / 1.4), speed: 1, lean: 0 };
      return { st: 'idle', prog: null, speed: 0.6, lean: -0.14 };
    }
    return { st: 'idle', prog: null, speed: 1, lean: 0 };
  }

  const ready = (kit, P) => KITS.has(kit) && !!best(kit, pick(kit, P).st, dense());

  // ชีตที่แสงหรือควันยาวชนขอบเฟรม: ไล่จางที่ขอบ จะได้ไม่เห็นเป็นเส้นตรง [บน, ขวา, ล่าง, ซ้าย] หน่วยพิกเซลของเฟรม
  const EDGE = { lion_victory: [34, 8, 4, 8], archer_attack: [8, 60, 4, 8], ranger_attack: [8, 46, 4, 8], star_victory: [26, 20, 22, 20], smith_victory: [8, 8, 12, 8], smith_attack: [6, 10, 10, 6], healer_attack: [10, 26, 4, 8], phoenix_attack: [8, 24, 8, 8], scholar_victory: [12, 14, 6, 14], shaman_victory: [16, 16, 6, 16], bear_attack: [8, 10, 6, 8], dragon_victory: [10, 10, 6, 10], captain_victory: [8, 10, 6, 8], frost_attack: [8, 14, 6, 8] };
  const pad = {}, tile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function fade(k) {
    if (pad[k]) return pad[k]; const c = pad[k] = tile(FW, FH), g = c.getContext('2d'), [a, b, d, e] = EDGE[k]; g.fillRect(0, 0, FW, FH); g.globalCompositeOperation = 'destination-out';
    for (const [n, x0, y0, x1, y1] of [[a, 0, 0, 0, a], [b, FW, 0, FW - b, 0], [d, 0, FH, 0, FH - d], [e, 0, 0, e, 0]]) { if (!n) continue; const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#000'); q.addColorStop(.45, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, FW, FH); }
    return c;
  }
  // ความมอมแมม 1–4 ระดับ: คราบดินบนตัวและชายผ้า คูณสีลงบนภาพจึงยังเห็นลายผ้าและเกราะ  ท่าโจมตีไม่ทา เพราะแสงพลังบังตัวอยู่และคราบจะไปลอยบนแสง
  const mud = {};
  function grime(lv, seed) {
    const id = lv + ':' + seed % 6; if (mud[id]) return mud[id]; const c = mud[id] = tile(FW, FH), g = c.getContext('2d'); let q = (seed % 6) * 97 + 31; const R = () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const blot = (u, v, r, a, col) => { g.fillStyle = `rgba(${col},${a})`; for (let i = 0; i < 9; i++) { const k = R(); g.beginPath(); g.ellipse(u + (R() - .5) * r * 2, v + (R() - .5) * r * 1.3, r * (.1 + .34 * k), r * (.08 + .24 * k), R() * 3, 0, 7); g.fill(); } };
    const f = g.createLinearGradient(0, 200 - 12 - 13 * lv, 0, 202); f.addColorStop(0, 'rgba(150,112,74,0)'); f.addColorStop(1, `rgba(118,82,52,${.42 + .13 * lv})`); g.fillStyle = f; g.fillRect(0, 120, FW, 84);
    for (let i = 0; i < 2 + lv * 4; i++) blot(142 + R() * 68, 126 + R() * 66, 5 + 1.4 * lv, .4 + .07 * lv, '118,82,52'); // ชุดและผ้าคลุม
    for (let i = 0; i < lv * 2; i++) blot(150 + R() * 52, 78 + R() * 34, 3 + .7 * lv, .4 + .06 * lv, '150,102,70'); // แก้มและผม
    return c;
  }
  let hbuf, hx; // คราบดินบนชุดคมชัด (ขอบที่ไล่จางทำไว้ในชีตแล้ว)
  function muddy(img, F, K, st, lv, seed) {
    if (!lv || st === 'attack') return null; const w = F[2], h = F[3]; if (!hbuf) { hbuf = tile(8, 8); hx = hbuf.getContext('2d'); } if (hbuf.width < w) hbuf.width = w; if (hbuf.height < h) hbuf.height = h;
    hx.setTransform(1, 0, 0, 1, 0, 0); hx.globalCompositeOperation = 'source-over'; hx.clearRect(0, 0, hbuf.width, hbuf.height); hx.drawImage(img, F[0], F[1], w, h, 0, 0, w, h);
    hx.globalCompositeOperation = 'multiply'; hx.drawImage(grime(min(4, lv), seed), F[4], F[5], w / K, h / K, 0, 0, w, h); hx.globalCompositeOperation = 'destination-in'; hx.drawImage(img, F[0], F[1], w, h, 0, 0, w, h); return hbuf;
  }
  let buf, bx;
  function cell(entry, st, kit, sx, sy, lv, seed) {
    const e = `${kit}_${st}`; if (st === 'attack') lv = 0; if (!EDGE[e] && !lv) return null; if (!buf) { buf = tile(FW, FH); bx = buf.getContext('2d'); }
    const put = () => bx.drawImage(entry.img, sx, sy, FW, FH, 0, 0, FW, FH); bx.globalCompositeOperation = 'copy'; put();
    if (lv) { bx.globalCompositeOperation = 'multiply'; bx.drawImage(grime(min(4, lv), seed), 0, 0); bx.globalCompositeOperation = 'destination-in'; put(); }
    if (EDGE[e]) { bx.globalCompositeOperation = 'destination-in'; bx.drawImage(fade(e), 0, 0); }
    return buf;
  }

  function draw(x, kit, P, X, Y, s, dir = 1, t = 0, seed = 0, lv = 0) {
    if (!KITS.has(kit)) return false;
    const p = pick(kit, P), M = x.getTransform(), src = best(kit, p.st, dense() || Math.hypot(M.a, M.b) * s * DRAW_W / FW > SHARP); if (!src) return false;
    const [type, entry, st] = src;

    const spec = specOf(kit, st), N = spec.frames, id = kit + seed; let c = clock.get(id), fi, f2 = 0, w2 = 0;
    // นาฬิกาประจำตัว: เปลี่ยนท่าแล้วเริ่มเฟรมแรกของท่านั้น และเปลี่ยนความเร็วกลางทางได้โดยเฟรมไม่กระโดด
    if (!c || t < c.t - .001 || t - c.t > 1) { if (clock.size > 80) clock.clear(); clock.set(id, c = { st: '', t, ph: 0, fx: dir }); }
    const dt = t - c.t; c.fx = dir > 0 ? Math.min(1, c.fx + dt * 13) : Math.max(-1, c.fx - dt * 13); // หันกลับแบบพลิกตัวเร็ว ๆ ไม่สลับข้างทันที
    const turn = Math.abs(c.fx) < .16 ? .16 * dir : c.fx;
    if (c.st !== st) { c.st = st; c.ph = GAIT.test(st) ? (seed * .37 % 1) * N : st === 'idle' ? seed * 3.7 : 0; }
    c.ph += dt * spec.fps * p.speed * (st === 'idle' ? .92 + seed % 5 * .04 : 1); c.t = t;
    if (p.prog !== null && st === p.st) fi = Math.min(N - 1, Math.floor(p.prog * N));
    else if (GAIT.test(st)) fi = Math.floor(c.ph) % N;
    else if (st === 'idle') { const q = N - 1, u = c.ph % (2 * q), v = u < q ? u : 2 * q - u; fi = Math.min(q, Math.floor(v)); w2 = v - fi; f2 = Math.min(q, fi + 1); } // ยืน: ไปแล้วย้อนกลับ ไม่มีรอยต่อ และผสมสองเฟรมให้ลื่น
    else { const q = N - 1, m = 12, u = c.ph; fi = spec.loop && u > q ? q - m + Math.abs((u - q) % (2 * m) - m) : Math.min(q, u); fi = Math.max(0, Math.min(q, Math.floor(fi))); } // ฉลอง: เล่นตั้งแต่ต้นหนึ่งรอบ แล้วไปกลับอยู่ช่วงท้าย

    const lift = Math.max(0, (P.lift || 0) - (P.bob || 0)); // ท่าเดินในภาพมีจังหวะเด้งของตัวเองแล้ว
    const sx = P.sx || 1, sy = P.sy || 1;
    const rot = (P.rot || 0) + p.lean;

    x.save();
    x.translate(X, Y);
    // เงาใต้เท้าให้ตรงกับสไตล์เกมเดิม
    if (!P.bare) {
      const k = 1 - cl(lift / 260) * 0.55;
      const prevA = x.globalAlpha;
      x.globalAlpha = prevA * 0.42 * k;
      x.fillStyle = '#02070d';
      x.beginPath();
      x.ellipse(0, 2 * s, 96 * s * k * (P.wide || 1), 24 * s * k, 0, 0, Math.PI * 2);
      x.fill();
      x.globalAlpha = prevA;
    }
    x.scale(s * turn * sx, s * sy);
    x.translate(0, -lift);
    if (rot) {
      x.translate(0, -DRAW_H * 0.35);
      x.rotate(rot);
      x.translate(0, DRAW_H * 0.35);
    }
    x.imageSmoothingQuality = 'high';
    const put = f => {
      if (type === 'hd') {
        const [K, L] = HD[`${kit}_${st}`], F = L[f] || L[0], u = DRAW_W / FW; if (!F[2]) return;
        const c = muddy(entry.img, F, K, st, lv, seed), dx = -DRAW_W * AX + F[4] * u, dy = -DRAW_H * AY + F[5] * u, dw = F[2] / K * u, dh = F[3] / K * u;
        if (c) x.drawImage(c, 0, 0, F[2], F[3], dx, dy, dw, dh); else x.drawImage(entry.img, F[0], F[1], F[2], F[3], dx, dy, dw, dh); return;
      }
      const sx = f % spec.cols * FW, sy = Math.floor(f / spec.cols) * FH, own = cell(entry, st, kit, sx, sy, lv, seed);
      if (own) x.drawImage(own, -DRAW_W * AX, -DRAW_H * AY, DRAW_W, DRAW_H); else x.drawImage(entry.img, sx, sy, FW, FH, -DRAW_W * AX, -DRAW_H * AY, DRAW_W, DRAW_H);
    };
    put(fi); if (w2 > .04) { const a = x.globalAlpha; x.globalAlpha = a * w2; put(f2); x.globalAlpha = a; }
    x.restore();
    return true;
  }
  const clock = new Map();

  return { warm, hold, ready, draw, pick, KITS, get held() { return [...hd].map(([n, e]) => [n, e.ok, +e.z.toFixed(1)]); } };
})();
