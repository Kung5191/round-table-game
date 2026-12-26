// กติกาเกมทั้งหมดอยู่ที่ไฟล์นี้ไฟล์เดียว ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (ห้องหลายคน) และเบราว์เซอร์ (โหมดซ้อมกับบอท)
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MIN = 5, MAX = 15;

  // ================= ตารางสมดุล แก้ตรงนี้ได้ =================
  // 5–10 คน: จำนวนตามเกมต้นฉบับ  |  11–15 คน: ส่วนขยายของเรา
  const EVIL = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 5, 14: 5, 15: 5 };
  const SIZE = {
    5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
    11: [3, 4, 5, 5, 6], 12: [4, 5, 5, 6, 6], 13: [4, 5, 5, 6, 6], 14: [4, 5, 5, 6, 6], 15: [4, 5, 5, 6, 7],
  };
  const failsNeeded = (n, r) => (n >= 7 && r === 3 ? 2 : 1);

  // ค่าพลัง: ตัวละครนั้นช่วยฝ่ายตัวเองกี่แต้ม เทียบกับค่าเฉลี่ยของฝ่าย (1 แต้ม = โอกาสชนะราว 1%) วัดจาก test/balance.js
  const POWER = {
    merlin: 0, percival: 2.7, knight: -1.9, guinevere: 3.5, gawain: -0.5, galahad: 3.8, lancelot: -4.1, nimue: 0.9, bedivere: -1, arthur: -3, dagonet: -1.5, ector: 3.2, kay: -2.1,
    assassin: 0, morgana: 0.3, mordred: -4.6, oberon: 6.1, minion: -0.2, agravain: 2.3, vortigern: -1.4, morgause: -2.3, accolon: 5.9, meleagant: -1.3, claudas: -0.5, annowre: -4.4,
  };
  // ผลต่างแต้ม (ดี − ร้าย) ที่ทำให้สองฝ่ายสูสี ตามจำนวนผู้เล่น
  const TARGET = { 5: 3.3, 6: -5.4, 7: 1.3, 8: 5.8, 9: -5.3, 10: 3.6, 11: 1.3, 12: 1.2, 13: 7.4, 14: -0.6, 15: -1.4 };
  const SLACK = 2;
  // บอทคุยกันไม่ได้ จึงแทนการถกบนโต๊ะด้วย "เสียงลือ" ร่วมของวงหลังจบแต่ละภารกิจ ซึ่งชี้ถูกคนด้วยโอกาสนี้
  // ปรับให้โหมดคลาสสิกได้ผลใกล้สถิติเกมที่คนเล่นจริง (ดู README)
  const CFG = { talk: 0.63, stab: 10 };
  // ============================================================

  const GOOD = ['merlin', 'percival', 'knight', 'guinevere', 'gawain', 'galahad', 'lancelot', 'nimue', 'bedivere', 'arthur', 'dagonet', 'ector', 'kay'];
  const BAD = ['assassin', 'morgana', 'mordred', 'oberon', 'minion', 'agravain', 'vortigern', 'morgause', 'accolon', 'meleagant', 'claudas', 'annowre'];
  const ALL = [...GOOD, ...BAD];
  const isGood = role => GOOD.includes(role);
  const clamp = n => Math.min(MAX, Math.max(MIN, n | 0));

  // พลังที่กดใช้เอง 1 ครั้งต่อเกม: ใช้ช่วงไหน เลือกเป้าหมายกี่คน เลือกตัวเองได้ไหม
  const ACTIVE = {
    galahad: { k: 'purge', ph: ['quest'], pick: 0 },
    lancelot: { k: 'ban', ph: ['propose'], pick: 1 },
    nimue: { k: 'look', ph: ['propose'], pick: 1 },
    bedivere: { k: 'cmp', ph: ['propose'], pick: 2 },
    arthur: { k: 'x3', ph: ['propose', 'vote'], pick: 0 },
    dagonet: { k: 'card', ph: ['propose'], pick: 1 },
    ector: { k: 'guard', ph: ['propose'], pick: 1 },
    kay: { k: 'lead', ph: ['propose'], pick: 1, self: true },
    agravain: { k: 'ban', ph: ['propose'], pick: 1 },
    vortigern: { k: 'x3', ph: ['propose', 'vote'], pick: 0 },
    morgause: { k: 'curse', ph: ['propose'], pick: 1 },
    meleagant: { k: 'lead', ph: ['propose'], pick: 1, self: true },
    claudas: { k: 'hide', ph: ['quest'], pick: 0 },
  };

  // จำนวนฝ่ายร้าย: ห้อง 11 คนขึ้นไปเพิ่มได้อีก 1 คน (o.hard)
  const evilCount = (n, o) => EVIL[clamp(n)] + (n >= 11 && o && o.hard ? 1 : 0);

  const recommend = n => ({
    classic: false, percival: true, morgana: true, mordred: n >= 8, oberon: n >= 10, lady: n >= 7, hard: false, rp: true,
  });
  // โหมดคลาสสิกเลือกตัวละครเองได้: ตัดตัวเลือกที่เกินจำนวนฝ่ายร้ายออก
  function cleanOptions(n, o) {
    const r = { classic: !!o.classic, percival: !!o.percival, lady: !!o.lady && n >= 7, hard: !!o.hard && n >= 11, rp: o.rp !== false };
    let room = evilCount(n, r) - 1;
    for (const k of ['morgana', 'mordred', 'oberon']) { r[k] = !!o[k] && room > 0; if (r[k]) room--; }
    return r;
  }

  function shuffle(a, rnd) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const sum = a => a.reduce((x, y) => x + y, 0);

  // สุ่มตัวละครไม่ซ้ำกัน แล้วรับเฉพาะชุดที่แต้มพลังสองฝ่ายสมดุล
  function deal(n, o, rnd, free) {
    const ne = evilCount(n, o), ng = n - ne, goal = TARGET[n] + (o.hard ? 6 : 0);
    let best = null, gap = Infinity;
    for (let t = 0; t < 300; t++) {
      const g = ['merlin', ...shuffle(GOOD.slice(1), rnd).slice(0, ng - 1)];
      const e = ['assassin', ...shuffle(BAD.slice(1).filter(r => r !== 'morgana' || g.includes('percival')), rnd).slice(0, ne - 1)];
      const d = Math.abs(sum(g.map(r => POWER[r])) - sum(e.map(r => POWER[r])) - goal);
      if (d < gap) { gap = d; best = [...g, ...e]; }
      if (free || gap <= SLACK) break;
    }
    return best;
  }

  function create(players, options, rnd = Math.random, forced) {
    const n = players.length;
    if (n < MIN || n > MAX) throw new Error('players');
    const o = cleanOptions(n, options || {}), ne = evilCount(n, o);
    let cast;
    if (o.classic) {
      cast = ['assassin', ...['morgana', 'mordred', 'oberon'].filter(k => o[k])];
      while (cast.length < ne) cast.push('minion');
      cast.push('merlin'); if (o.percival) cast.push('percival');
      while (cast.length < n) cast.push('knight');
    } else { o.lady = false; cast = forced || deal(n, o, rnd, options && options.free); }
    const roles = shuffle(cast, rnd), L = Math.floor(rnd() * n), persona = shuffle([...Array(MAX).keys()], rnd);
    const G = {
      q: 1, ph: 'reveal', P: players.map((p, i) => ({ n: p.n, b: p.b ? 1 : 0, z: o.rp ? persona[i] : -1 })), o, ne,
      roles, know: [], L, R: 0, V: 0, T: [], act: {}, res: [], H: [],
      lady: o.lady ? (L + n - 1) % n : -1, past: [], claims: [], look: -1, seen: {},
      used: {}, notes: {}, ban: [], curse: -1, x3: [], purge: false, hide: false, guard: -1, news: [], cards: null,
      ok: false, win: null, why: '', hit: -1, asked: null,
    };
    G.know = roles.map((r, i) => start(G, i, rnd));
    G.talk = Array.from({ length: 5 }, () => roles.reduce((m, r, j) => m | ((isGood(r) !== (rnd() < CFG.talk)) ? 1 << j : 0), 0));
    return G;
  }

  const seats = G => G.P.map((_, i) => i);
  const evilSeats = G => seats(G).filter(i => !isGood(G.roles[i]));

  // สิ่งที่แต่ละคนรู้ตั้งแต่เริ่ม: e = ฝ่ายร้าย, m = เมอร์ลินหรือมอร์กานา, g = ฝ่ายดีแน่นอน, p = หนึ่งในสองคนนี้เป็นฝ่ายร้าย, t = หนึ่งในกลุ่มนี้คือเมอร์ลิน
  function start(G, i, rnd) {
    const n = G.P.length, R = G.roles, r = R[i], others = seats(G).filter(j => j !== i), pick = a => a[Math.floor(rnd() * a.length)];
    if (r === 'merlin') {
      const l = others.filter(j => !isGood(R[j]) && R[j] !== 'mordred');
      if (!G.o.classic && R.includes('annowre')) l.push(pick(others.filter(j => isGood(R[j]) && R[j] !== 'knight')));
      return l.sort((a, b) => a - b).map(j => [j, 'e']);
    }
    if (r === 'percival') return others.filter(j => ['merlin', 'morgana'].includes(R[j])).map(j => [j, 'm']);
    if (!isGood(r) && r !== 'oberon') {
      const l = others.filter(j => !isGood(R[j]) && R[j] !== 'oberon').map(j => [j, 'e']);
      if (r === 'accolon' && !G.o.classic) l.push(...shuffle([R.indexOf('merlin'), ...shuffle(others.filter(j => isGood(R[j]) && R[j] !== 'merlin'), rnd).slice(0, Math.min(4, n - G.ne - 1) - 1)], rnd).map(j => [j, 't']));
      return l;
    }
    if (r === 'guinevere') return [[pick(others.filter(j => isGood(R[j]))), 'g']];
    if (r === 'gawain') return shuffle([pick(others.filter(j => !isGood(R[j]))), pick(others.filter(j => isGood(R[j])))], rnd).map(j => [j, 'p']);
    return [];
  }

  const go = (G, ph) => { G.ph = ph; G.q++; G.act = {}; };

  // ใครต้องลงมือในขั้นนี้
  function actors(G) {
    switch (G.ph) {
      case 'reveal': case 'vote': return seats(G);
      case 'propose': return [G.L];
      case 'quest': return G.T;
      case 'lady': case 'ladysee': return [G.lady];
      case 'stab': return [G.roles.indexOf('assassin')];
      default: return [];
    }
  }
  const waiting = G => actors(G).filter(i => !(i in G.act));

  function nextRound(G) { G.R++; G.V = 0; G.T = []; G.ban = []; go(G, 'propose'); }
  function finish(G, side, why) { G.win = side; G.why = why; go(G, 'over'); }

  // ---------------- พลัง ----------------
  // คืน '' เมื่อใช้ได้ หรือเหตุผลที่ยังใช้ไม่ได้
  function powerState(G, seat) {
    const a = !G.o.classic && ACTIVE[G.roles[seat]];
    if (!a) return 'none';
    if (G.used[seat]) return 'used';
    if (!a.ph.includes(G.ph)) return 'later';
    if (G.ph === 'vote' && seat in G.act) return 'later';
    if (G.ph === 'quest' && (!G.T.includes(seat) || seat in G.act)) return 'later';
    if (a.k === 'card' && !targets(G, seat).length) return 'later';
    if (a.k === 'ban' && !targets(G, seat).length) return 'later';
    return '';
  }
  function targets(G, seat) {
    const a = ACTIVE[G.roles[seat]], n = G.P.length;
    let l = seats(G).filter(j => j !== seat || a.self);
    if (a.k === 'card') { const x = G.res[G.res.length - 1]; l = x ? l.filter(j => x.t.includes(j)) : []; }
    if (a.k === 'ban') l = n - G.ban.length - 1 >= SIZE[n][G.R] ? l.filter(j => !G.ban.includes(j)) : [];
    if (a.k === 'lead') l = l.filter(j => j !== G.L);
    return l;
  }
  // เวลาถูกส่องด้วยพลัง สมุนมอร์เดร็ดดูเหมือนฝ่ายดี
  const seems = (G, j) => isGood(G.roles[j]) || G.roles[j] === 'minion';

  function usePower(G, seat, v) {
    if (powerState(G, seat)) return false;
    const a = ACTIVE[G.roles[seat]], ok = targets(G, seat), t = Array.isArray(v) ? v : [];
    if (t.length !== a.pick || new Set(t).size !== t.length || !t.every(j => ok.includes(j))) return false;
    const note = x => (G.notes[seat] = G.notes[seat] || []).push({ k: a.k, t, ...x });
    G.used[seat] = 1;
    if (!isGood(G.roles[seat]) && t.some(j => G.roles[j] === 'knight')) { note({ x: 1 }); return true; } // อัศวินผู้ภักดีต้านพลังฝ่ายร้าย
    const news = j => G.news.push({ r: G.R, v: G.V, k: a.k, a: j });
    switch (a.k) {
      case 'look': note({ good: seems(G, t[0]) }); break;
      case 'cmp': note({ same: seems(G, t[0]) === seems(G, t[1]) }); break;
      case 'card': note({ good: !!G.cards[t[0]] }); break;
      case 'guard': G.guard = t[0]; note({}); break;
      case 'ban': G.ban.push(t[0]); news(t[0]); note({}); break;
      case 'curse': G.curse = t[0]; news(t[0]); note({}); break;
      case 'x3': G.x3.push(seat); note({}); break;
      case 'purge': G.purge = true; note({}); break;
      case 'hide': G.hide = true; note({}); break;
      case 'lead': G.L = t[0]; news(t[0]); note({}); go(G, 'propose'); break;
    }
    return true;
  }

  // คืน true เมื่อการกระทำถูกกติกาและสถานะเปลี่ยน
  function apply(G, seat, k, v) {
    const n = G.P.length;
    if (k === 'next') {
      if (G.ph === 'voted') {
        if (G.ok) { go(G, 'quest'); return true; }
        G.V++;
        if (G.V >= 5) { finish(G, 'evil', 'votes'); return true; }
        G.L = (G.L + 1) % n; G.T = []; go(G, 'propose'); return true;
      }
      if (G.ph === 'result') {
        G.L = (G.L + 1) % n;
        if (G.res.filter(x => !x.ok).length >= 3) finish(G, 'evil', 'quests');
        else if (G.res.filter(x => x.ok).length >= 3) go(G, 'stab');
        else if (G.lady >= 0 && G.R >= 1 && G.past.length + 1 < n) go(G, 'lady');
        else nextRound(G);
        return true;
      }
      return false;
    }
    if (!Number.isInteger(seat) || seat < 0 || seat >= n) return false;
    if (k === 'power') return usePower(G, seat, v);
    if (!waiting(G).includes(seat)) return false;
    const seatOk = t => Number.isInteger(t) && t >= 0 && t < n;

    if (G.ph === 'reveal' && k === 'ready') {
      G.act[seat] = 1;
      if (!waiting(G).length) go(G, 'propose');
      return true;
    }
    if (G.ph === 'propose' && k === 'team') {
      if (!Array.isArray(v) || !v.every(seatOk) || new Set(v).size !== v.length || v.length !== SIZE[n][G.R] || v.some(j => G.ban.includes(j))) return false;
      G.T = v.slice().sort((a, b) => a - b);
      go(G, 'vote');
      return true;
    }
    if (G.ph === 'vote' && k === 'vote') {
      G.act[seat] = v ? 1 : 0;
      if (!waiting(G).length) {
        const weight = i => (i === G.curse ? 0 : G.x3.includes(i) ? 3 : 1);
        const yes = seats(G).filter(i => G.act[i]);
        const wy = sum(yes.map(weight)), wn = sum(seats(G).filter(i => !G.act[i]).map(weight));
        G.ok = wy > wn;
        G.H.push({ r: G.R, l: G.L, t: G.T, y: yes, wy, wn, ok: G.ok, x3: G.x3.length, c: G.curse });
        G.curse = -1; G.x3 = [];
        go(G, 'voted');
      }
      return true;
    }
    if (G.ph === 'quest' && k === 'card') {
      G.act[seat] = isGood(G.roles[seat]) || v ? 1 : 0; // ฝ่ายดีเล่นได้แต่การ์ดสำเร็จ
      if (!waiting(G).length) {
        const bad = G.T.filter(i => !G.act[i]).sort((a, b) => (G.roles[a] === 'oberon') - (G.roles[b] === 'oberon'));
        const wiped = G.purge && bad.length > 0;
        if (wiped) bad.pop(); // กาลาฮัดล้างใบที่แรงที่สุด
        const s = sum(bad.map(i => (G.roles[i] === 'oberon' && !G.o.classic ? 2 : 1)));
        G.cards = { ...G.act };
        G.res.push({ f: bad.length, s, ok: s < failsNeeded(n, G.R), t: G.T, p: wiped ? 1 : 0, h: G.hide ? 1 : 0 });
        G.purge = G.hide = false;
        go(G, 'result');
      }
      return true;
    }
    if (G.ph === 'lady' && k === 'look') {
      if (!seatOk(v) || v === seat || G.past.includes(v)) return false;
      G.look = v;
      (G.seen[seat] = G.seen[seat] || []).push([v, isGood(G.roles[v]) ? 'good' : 'evil']);
      go(G, 'ladysee');
      return true;
    }
    if (G.ph === 'ladysee' && k === 'claim') {
      G.claims.push({ r: G.R, by: seat, who: G.look, say: v === 'good' || v === 'evil' ? v : '' });
      G.past.push(seat);
      G.lady = G.look; G.look = -1;
      nextRound(G);
      return true;
    }
    if (G.ph === 'stab' && k === 'stab') {
      if (!seatOk(v) || !isGood(G.roles[v])) return false;
      G.hit = v;
      if (G.roles[v] !== 'merlin') finish(G, 'good', 'missed');
      else if (G.guard === v) finish(G, 'good', 'guarded');
      else finish(G, 'evil', 'merlin');
      return true;
    }
    return false;
  }

  // ผลภารกิจที่ทุกคนเห็น (เคลาดัสปิดบังจำนวนได้)
  const pubRes = x => (x.h ? { f: -1, s: -1, ok: x.ok, t: x.t, p: 0, h: 1 } : x);
  // ข้อมูลที่ทุกคนเห็นได้
  function pub(G) {
    const end = G.ph === 'stab' || G.ph === 'over';
    return {
      q: G.q, ph: G.ph, P: G.P, o: G.o, ne: G.ne, L: G.L, R: G.R, V: G.V, T: G.T,
      D: Object.keys(G.act).map(Number), res: G.res.map(pubRes), H: G.H, ok: G.ok,
      lady: G.lady, past: G.past, claims: G.claims, look: G.look, ban: G.ban, curse: G.curse, news: G.news,
      cast: G.roles.slice().sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b)),
      ev: end ? evilSeats(G) : null, as: end ? G.roles.indexOf('assassin') : -1,
      roles: G.ph === 'over' ? G.roles : null, win: G.win, why: G.why, hit: G.hit,
    };
  }
  // ข้อมูลลับของผู้เล่นคนเดียว
  function priv(G, i) {
    const st = powerState(G, i);
    return {
      role: G.roles[i], know: G.know[i], seen: G.seen[i] || [], notes: G.notes[i] || [],
      did: i in G.act ? G.act[i] : null, pw: st, tg: st === '' ? targets(G, i) : [],
    };
  }

  // ======================= บอท =======================
  // บอทคิดจากข้อมูลที่ผู้เล่นที่นั่งนั้นรู้จริงเท่านั้น: ไล่ทุกชุดฝ่ายร้ายที่เป็นไปได้แล้วให้น้ำหนักตามผลภารกิจและการโหวต
  const POP = new Uint8Array(1 << MAX);
  for (let i = 1; i < POP.length; i++) POP[i] = POP[i >> 1] + (i & 1);
  const combos = {};
  function sets(n, k) {
    return combos[n + '-' + k] ||= Int32Array.from({ length: 1 << n }, (_, i) => i).filter(m => POP[m] === k);
  }
  const mask = a => a.reduce((m, j) => m | (1 << j), 0);
  const memo = new WeakMap();
  function beliefs(G) {
    const old = memo.get(G);
    if (old && old.q === G.q) return old.w;
    const n = G.P.length, S = sets(n, G.ne), w = new Float64Array(S.length);
    const H = G.H.map(h => [mask(h.t), mask(h.y)]), X = G.res.map(pubRes).map((x, r) => ({ ...x, m: mask(x.t), pf: r ? 0.75 : 0.5 }));
    const pw = (b, m) => Array.from({ length: m + 1 }, (_, i) => b ** i);
    const tr = CFG.talk / (1 - CFG.talk), says = G.talk.slice(1, G.R + 1);
    const yd = pw(1.28, 6), nd = pw(0.68, 6), yc = pw(0.86, 6), nc = pw(1.13, 6);
    for (let i = 0; i < S.length; i++) {
      let x = 1;
      for (const r of X) {
        const k = POP[r.m & S[i]];
        if (r.h) { if (!r.ok && !k) x = 0; else if (r.ok) x *= 0.4 ** k; continue; }
        const f = r.f + r.p;
        if (k < f) { x = 0; break; }
        x *= f === 0 ? (1 - r.pf) ** Math.min(k, 2) : f === 1 ? 0.75 : 0.5;
      }
      if (x) for (const [t, y] of H) {
        const a = POP[y & S[i]], b = G.ne - a;
        x *= t & S[i] ? yd[a] * nd[b] : yc[a] * nc[b];
      }
      if (x) for (const t of says) x *= tr ** (2 * POP[t & S[i]] - G.ne);
      w[i] = x;
    }
    memo.set(G, { q: G.q, w });
    return w;
  }
  // โอกาสที่แต่ละคนเป็นฝ่ายร้าย ในสายตาของที่นั่ง i (i = -1 คือสายตาคนนอก)
  function suspect(G, i) {
    const n = G.P.length, S = sets(n, G.ne), w = beliefs(G), p = Array(n).fill(0), f = [];
    if (i >= 0) {
      const me = 1 << i, good = isGood(G.roles[i]), cast = r => G.roles.includes(r); // รายชื่อตัวละครในเกมเป็นข้อมูลเปิดเผย
      f.push(s => (good ? !(s & me) : s & me) ? 1 : 0);
      const K = tag => mask(G.know[i].filter(x => x[1] === tag).map(x => x[0]));
      const e = K('e'), m = K('m'), g = K('g'), pr = K('p');
      if (e && G.roles[i] === 'merlin') f.push(s => { const miss = POP[e & ~s]; return miss > (cast('annowre') && !G.o.classic ? 1 : 0) ? 0 : 1; });
      else if (e) f.push(s => ((s & e) === e ? 1 : 0));
      if (m) f.push(s => (POP[s & m] === (POP[m] > 1 ? 1 : 0) ? 1 : 0));
      if (g) f.push(s => (s & g ? 0 : 1));
      if (pr) f.push(s => (POP[s & pr] === 1 ? 1 : 0));
      const doubt = cast('minion') ? 1 / G.ne : 0;
      for (const x of G.notes[i] || []) {
        const t = mask(x.t);
        if (x.k === 'look') f.push(s => (x.good ? (s & t ? doubt : 1) : s & t ? 1 : 0));
        if (x.k === 'cmp') f.push(s => ((POP[s & t] !== 1) === x.same ? 1 : doubt));
        if (x.k === 'card') f.push(s => (x.good ? (s & t ? 0.3 : 1) : s & t ? 1 : 0));
      }
      for (const [j, side] of G.seen[i] || []) f.push(s => (!!(s & (1 << j)) === (side === 'evil') ? 1 : 0));
    }
    for (const c of G.claims) if (c.say && c.by !== i) f.push(s => (!(s & (1 << c.by)) && !!(s & (1 << c.who)) !== (c.say === 'evil') ? 0.15 : 1));
    let all = 0;
    for (let k = 0; k < S.length; k++) {
      let x = w[k];
      for (let z = 0; x && z < f.length; z++) x *= f[z](S[k]);
      if (!x) continue;
      all += x;
      for (let j = 0; j < n; j++) if (S[k] >> j & 1) p[j] += x;
    }
    return all ? p.map(x => x / all) : p.map((_, j) => (j === i ? 0 : G.ne / n));
  }

  const lowest = (list, s, rnd, fuzz = 0.05) => list.map(j => [j, s[j] + rnd() * fuzz]).sort((a, b) => a[1] - b[1]).map(x => x[0]);

  function bot(G, i, rnd = Math.random) {
    const n = G.P.length, role = G.roles[i], good = isGood(role), size = SIZE[n][G.R], all = seats(G);
    const mates = good ? [] : G.know[i].filter(k => k[1] === 'e').map(k => k[0]);
    const free = all.filter(j => !G.ban.includes(j));
    if (G.ph === 'reveal') return ['ready', 1];
    if (G.ph === 'quest' && good) return ['card', 1];
    // เมอร์ลินแกล้งไม่รู้บ้าง โดยเฉพาะต้นเกม
    const act = role === 'merlin' && rnd() < (G.R === 0 ? 0.6 : 0.2);
    const s = suspect(G, act || !good ? -1 : i);
    if (good) s[i] = 0;

    switch (G.ph) {
      case 'propose': {
        const me = free.includes(i) ? [i] : [], rest = free.filter(j => j !== i);
        if (good) return ['team', [...me, ...lowest(rest, s, rnd)].slice(0, size)];
        const team = me.slice();
        const want = failsNeeded(n, G.R);
        for (const j of lowest(mates.filter(j => free.includes(j)), s, rnd)) if (team.length < want) team.push(j);
        for (const j of lowest(rest.filter(j => !mates.includes(j)), s, rnd)) if (team.length < size) team.push(j);
        for (const j of rest) if (team.length < size && !team.includes(j)) team.push(j);
        return ['team', team];
      }
      case 'vote': {
        const T = G.T;
        if (!good) {
          const k = T.filter(j => j === i || mates.includes(j)).length, enough = k >= failsNeeded(n, G.R);
          if (G.V === 4) return ['vote', enough ? 1 : 0];
          return ['vote', rnd() < (enough ? 0.8 : 0.35) ? 1 : 0];
        }
        if (G.V === 4) return ['vote', 1];
        const risk = sum(T.map(j => s[j])), best = sum(all.filter(j => j !== i && free.includes(j)).map(j => s[j]).sort((a, b) => a - b).slice(0, T.includes(i) ? size - 1 : size));
        return ['vote', risk - best < 0.16 + 0.12 * G.V + (rnd() - 0.5) * 0.25 ? 1 : 0];
      }
      case 'quest': {
        const need = failsNeeded(n, G.R), won = G.res.filter(x => x.ok).length, lost = G.res.length - won;
        const pals = G.T.filter(j => j === i || mates.includes(j)).sort((a, b) => s[a] - s[b]);
        const hit = pals.length * (1) + (pals.some(j => G.roles[j] === 'oberon') ? 1 : 0);
        const urgent = won === 2 || lost === 2;
        if (role === 'oberon') return ['card', urgent || rnd() < 0.75 ? 0 : 1];
        if (hit < need) return ['card', urgent && won === 2 ? 0 : 1];
        if (pals.length > need && pals.indexOf(i) >= need) return ['card', rnd() < 0.9 ? 1 : 0];
        return ['card', urgent || rnd() < (G.R === 0 ? 0.45 : 0.85) ? 0 : 1];
      }
      case 'lady': {
        const l = lowest(all.filter(j => j !== i && !G.past.includes(j)), s, rnd);
        return ['look', good ? l[l.length - 1] : l[0]];
      }
      case 'ladysee': {
        const truth = isGood(G.roles[G.look]) ? 'good' : 'evil';
        return ['claim', good ? truth : truth === 'evil' ? 'good' : rnd() < 0.5 ? 'evil' : 'good'];
      }
      case 'stab': {
        // หาคนที่โหวตและเลือกทีมเหมือนรู้คำตอบอยู่แล้ว (คุยกับพวกได้ จึงใช้ข้อมูลของแอคโคลอนด้วย)
        const bad = evilSeats(G), ac = G.roles.indexOf('accolon'), hint = ac >= 0 ? G.know[ac].filter(x => x[1] === 't').map(x => x[0]) : [];
        const score = all.map(j => {
          if (bad.includes(j)) return -99;
          let x = rnd() * CFG.stab + (hint.length && !hint.includes(j) ? -20 : 0);
          for (const h of G.H) {
            const dirty = h.t.some(t => bad.includes(t));
            x += (dirty === h.y.includes(j) ? -0.5 : 0.5) * (h.r === 0 ? 1.4 : 1);
            if (h.l === j) x += dirty ? -0.9 : 0.9;
          }
          return x;
        });
        return ['stab', score.indexOf(Math.max(...score))];
      }
    }
    return null;
  }

  // บอทตัดสินใจว่าจะใช้พลังตอนนี้ไหม คืนเป้าหมาย หรือ null
  function botPower(G, i, rnd) {
    if (powerState(G, i)) return null;
    const role = G.roles[i], good = isGood(role), k = ACTIVE[role].k, T = targets(G, i), n = G.P.length;
    const s = suspect(G, i), out = suspect(G, -1), won = G.res.filter(x => x.ok).length, lost = G.res.length - won;
    const late = won === 2 || lost === 2, by = lowest(T, s, rnd), top = by[by.length - 1];
    const mates = good ? [] : G.know[i].filter(x => x[1] === 'e').map(x => x[0]);
    const open = T.filter(j => s[j] > 0.02 && s[j] < 0.98);
    switch (k) {
      case 'look': return (G.R >= 1 || G.V >= 2) && open.length ? [lowest(open, s.map(x => -Math.abs(x - 0.5) * -1), rnd)[0]] : null;
      case 'cmp': return G.R >= 1 && open.length > 1 ? lowest(open, s.map(x => Math.abs(x - 0.45)), rnd).slice(0, 2) : null;
      case 'card': { const x = G.res[G.res.length - 1]; return !x.ok || G.R >= 3 ? [top] : null; }
      case 'guard': return won === 2 ? [by[Math.floor(rnd() * Math.min(3, by.length))]] : null;
      case 'x3': {
        if (G.ph !== 'vote') return null;
        const risk = sum(G.T.map(j => s[j]));
        if (good) return (late && (risk > 1.1 || risk < 0.35)) || (G.R >= 2 && risk > 1.4) ? [] : null;
        const k2 = G.T.filter(j => j === i || mates.includes(j)).length;
        return late && G.V < 4 || G.V === 4 && !k2 ? [] : null;
      }
      case 'ban': if (good) return G.R >= 1 && s[top] > 0.6 ? [top] : null;
        return G.R >= 1 && late ? [lowest(T.filter(j => !mates.includes(j)), out, rnd)[0]] : null;
      case 'curse': return late || G.R >= 2 ? [lowest(T.filter(j => !mates.includes(j)), out, rnd)[0]] : null;
      case 'lead': if (good) return late && s[G.L] > 0.3 && G.L !== i ? [i] : null;
        return late && G.L !== i && !mates.includes(G.L) ? [i] : null;
      case 'purge': return late || sum(G.T.map(j => s[j])) > 0.8 ? [] : null;
      case 'hide': return G.T.filter(j => mates.includes(j)).length >= 1 || G.R >= 1 ? [] : null;
    }
    return null;
  }

  // การกระทำถัดไปของบอทในรายการที่นั่งที่ให้มา: {i, k, v} หรือ null ถ้าต้องรอคน
  function step(G, botSeats, rnd = Math.random) {
    if (!G.asked || G.asked.q !== G.q) G.asked = { q: G.q, l: [] };
    for (const i of shuffle(botSeats, rnd)) {
      if (G.asked.l.includes(i)) continue;
      G.asked.l.push(i);
      const v = botPower(G, i, rnd);
      if (v) return { i, k: 'power', v };
    }
    const todo = waiting(G).filter(i => botSeats.includes(i));
    if (!todo.length) return null;
    const i = todo[Math.floor(rnd() * todo.length)], [k, v] = bot(G, i, rnd);
    return { i, k, v };
  }

  return { CFG, MIN, MAX, EVIL, SIZE, POWER, TARGET, ACTIVE, GOOD, BAD, ALL, failsNeeded, evilCount, isGood, recommend, cleanOptions, create, apply, waiting, targets, powerState, pub, priv, step };
});
