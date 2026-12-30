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
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const specOf = (kit, st) => {
    if (!KITS.has(kit)) return null;
    const tbl = kit === 'dragon' ? DRAGON : STD;
    return tbl[st] || null;
  };

  // แคชภาพแบบ LRU เพื่อประหยัด RAM บนมือถือ/iPad
  const cache = new Map(), MAX_CACHE = 80;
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

  function warm(kit, states) {
    if (!KITS.has(kit)) return;
    const list = states || (kit === 'dragon' ? ['idle', 'walk', 'sprint', 'attack', 'flinch', 'victory'] : ['idle', 'walk', 'attack', 'victory']);
    for (const st of list) load(kit, st);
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

  function ready(kit, P) {
    if (!KITS.has(kit)) return false;
    const { st } = pick(kit, P);
    const e = load(kit, st);
    if (e?.ok) return true;
    // ถ้าท่าเป้าหมายยังโหลดไม่เสร็จ ลองใช้ idle เป็นตัวสำรองก่อนถ้าโหลดไว้แล้ว
    if (st !== 'idle') {
      const fb = load(kit, 'idle');
      if (fb?.ok) return true;
    }
    return false;
  }

  function draw(x, kit, P, X, Y, s, dir = 1, t = 0, seed = 0) {
    if (!KITS.has(kit)) return false;
    const p = pick(kit, P);
    let st = p.st, entry = load(kit, st);
    if (!entry?.ok && st !== 'idle') {
      st = 'idle';
      entry = load(kit, 'idle');
    }
    if (!entry?.ok) return false;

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
    x.drawImage(entry.img, col * FW, row * FH, FW, FH, -DRAW_W * AX, -DRAW_H * AY, DRAW_W, DRAW_H);
    x.restore();
    return true;
  }

  return { warm, ready, draw, pick, KITS };
})();
