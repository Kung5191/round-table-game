// แอนิเมชัน Sprite Sheet .webp โปร่งใสของจิบิฮีโร่ทั้ง 25 ตัว (Mobile-Lite 352x220)
// รองรับ iOS Safari, iPadOS, Android และ Desktop โดยไม่ต้องใช้ WebGL2 หรือ <video> alpha
const HeroAnim = (() => {
  'use strict';
  const FW = 352, FH = 220, AX = 0.5, AY = 0.9153;
  // ความสูงตัวละครจริงในเฟรม 352x220 อยู่ที่ ~79% ของความสูงเซลล์ จึงขยายให้ตรงกับ TALL = 520 ของ Trek
  const DRAW_H = 656, DRAW_W = DRAW_H * (FW / FH);
  const STD = {
    idle:    { frames: 18, cols: 6, fps: 12, loop: true },
    walk:    { frames: 24, cols: 6, fps: 12, loop: true },
    attack:  { frames: 30, cols: 6, fps: 12, loop: false },
    victory: { frames: 24, cols: 6, fps: 12, loop: true },
  };
  const DRAGON = {
    idle:    { frames: 24, cols: 6, fps: 12, loop: true },
    walk:    { frames: 24, cols: 6, fps: 12, loop: true },
    sprint:  { frames: 24, cols: 6, fps: 12, loop: true },
    attack:  { frames: 32, cols: 8, fps: 12, loop: false },
    flinch:  { frames: 24, cols: 6, fps: 12, loop: false },
    victory: { frames: 36, cols: 6, fps: 12, loop: true },
  };
  const KITS = new Set([
    'dragon', 'griffin', 'bard', 'smith', 'magem', 'lion', 'rogue', 'bear', 'ronin',
    'captain', 'scholar', 'ranger', 'sun', 'phoenix', 'moon', 'archer', 'healer',
    'magef', 'frost', 'cat', 'shaman', 'dancer', 'rose', 'star', 'pirate',
  ]);
  const { min } = Math, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const specOf = (kit, st) => {
    if (!KITS.has(kit)) return null;
    const tbl = kit === 'dragon' ? DRAGON : STD;
    return tbl[st] || null;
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
    const base = typeof Trek !== 'undefined' && Trek.src ? Trek.src(`anim/${kit}_${st}_sheet_lite.webp`) : `anim/${kit}_${st}_sheet_lite.webp`;
    img.src = base;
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
  const HV = '?22'; // เปลี่ยนเลขทุกครั้งที่สร้างชีตใหม่ ชีตกับ hd.json ต้องเป็นรุ่นเดียวกัน
  const hd = new Map(), MAX_HD = 16, SHARP = 1.4, dense = () => (globalThis.devicePixelRatio || 1) >= 2, at = f => (typeof Trek !== 'undefined' && Trek.src ? Trek.src(f) : f);
  let HD = null, ask = null;
  const table = () => ask ||= fetch(at('anim/hd.json') + HV).then(r => (r.ok ? r.json() : {})).then(j => { HD = j; }).catch(() => { HD = {}; });
  // คืนชีตที่พร้อมใช้  'wait' = กำลังโหลด  null = ไม่มีหรือที่เก็บเต็ม ให้ใช้ชีตเดิม
  function sharp(name) {
    if (!HD) { table(); return 'wait'; } if (!HD[name]) return null;
    const now = performance.now(); let e = hd.get(name); if (e) { e.used = now; return e.ok ? e : e.bad ? null : 'wait'; }
    if (hd.size >= MAX_HD) { let k = null, t = Infinity; for (const [n, v] of hd) if (v.used < t) { t = v.used; k = n; } if (now - t < 1500) return null; hd.get(k).img.src = ''; hd.delete(k); }
    const img = new Image(); e = { img, ok: false, bad: false, used: now }; hd.set(name, e); img.src = at(`anim/hd/${name}.webp`) + HV;
    (img.decode ? img.decode() : new Promise((y, n) => { img.onload = y; img.onerror = n; })).then(() => { e.ok = true; }, () => { e.bad = hd.get(name) === e; });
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

  function warm(kit, states) {
    if (!KITS.has(kit)) return; if (dense() && !HD) { table().then(() => warm(kit, states)); load(kit, 'idle'); return; }
    const list = states || (kit === 'dragon' ? ['idle', 'walk', 'sprint', 'attack', 'flinch', 'victory'] : ['idle', 'walk', 'attack', 'victory']);
    for (const st of list) if (!dense() || st === 'idle' || sharp(`${kit}_${st}`) === null) load(kit, st);
    if (dense()) sharp(`${kit}_idle`);
  }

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
      const f = typeof args[2] === 'number' ? args[2] : 2.2;
      return { st: 'walk', prog: null, speed: cl(f / 2.2, 0.75, 1.75), lean: 0 };
    }
    if (name === 'sprint') {
      if (specOf(kit, 'sprint')) return { st: 'sprint', prog: null, speed: 1.15, lean: 0 };
      return { st: 'walk', prog: null, speed: 1.65, lean: 0.12 };
    }
    if (name === 'leap') {
      if (specOf(kit, 'sprint')) return { st: 'sprint', prog: null, speed: 1.2, lean: 0 };
      return { st: 'walk', prog: null, speed: 1.4, lean: 0.08 };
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

    const spec = specOf(kit, st);
    let fi;
    if (p.prog !== null && st === p.st) {
      fi = Math.min(spec.frames - 1, Math.floor(p.prog * spec.frames));
    } else {
      const raw = Math.floor((t * spec.fps * p.speed) + seed * 3.7);
      fi = spec.loop ? ((raw % spec.frames) + spec.frames) % spec.frames : Math.min(spec.frames - 1, Math.max(0, raw));
    }

    const col = fi % spec.cols;
    const row = Math.floor(fi / spec.cols);
    const lift = P.lift || 0;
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
    x.scale(s * dir * sx, s * sy);
    x.translate(0, -lift);
    if (rot) {
      x.translate(0, -DRAW_H * 0.35);
      x.rotate(rot);
      x.translate(0, DRAW_H * 0.35);
    }
    x.imageSmoothingQuality = 'high';
    if (type === 'hd') {
      const [K, L] = HD[`${kit}_${st}`], F = L[fi] || L[0], u = DRAW_W / FW;
      if (F[2]) { const c = muddy(entry.img, F, K, st, lv, seed), dx = -DRAW_W * AX + F[4] * u, dy = -DRAW_H * AY + F[5] * u, dw = F[2] / K * u, dh = F[3] / K * u; if (c) x.drawImage(c, 0, 0, F[2], F[3], dx, dy, dw, dh); else x.drawImage(entry.img, F[0], F[1], F[2], F[3], dx, dy, dw, dh); }
      x.restore(); return true;
    }
    const own = cell(entry, st, kit, col * FW, row * FH, lv, seed);
    if (own) x.drawImage(own, -DRAW_W * AX, -DRAW_H * AY, DRAW_W, DRAW_H); else x.drawImage(entry.img, col * FW, row * FH, FW, FH, -DRAW_W * AX, -DRAW_H * AY, DRAW_W, DRAW_H);
    x.restore();
    return true;
  }

  return { warm, ready, draw, pick, KITS };
})();
