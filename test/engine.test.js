// จำลองเกมด้วยบอททั้งโต๊ะ ตรวจกติกาทุกจำนวนผู้เล่น ทั้งโหมดสุ่มตัวละครและโหมดคลาสสิก
const assert = require('assert');
const E = require('../public/engine.js');
const base = Number(process.argv[2]) || 60; let total = 0, bids = 0, gifts = 0, laid = 0, flips = 0, evos = 0; let firsts = 0; const grits = {}, eggs = [0, 0]; const shown = {};
const row = [], used = {}, dealt = {}, lens = { 5: 0, 10: 0 };
for (let n = E.MIN; n <= E.MAX; n++) for (const mode of ['random', 'classic']) {
  let evil = 0; const why = {}, N = n > E.SMALL ? Math.ceil(base / 3) : base; total += N;
  for (let g = 0; g < N; g++) {
    const R = () => Math.random() < .5;
    const o = { classic: mode === 'classic', percival: R(), morgana: R(), mordred: R(), oberon: R(), lady: R(), hard: g % 4 === 3, story: g % 2 === 0, road: g % 5 > 0, step: g % 7 === 1, grit: g % 4 !== 2, pack: g % 4 ? 2 : (g >> 2) % 2, len: g % 3 ? 10 : 5 };
    const G = E.create(Array.from({ length: n }, (_, i) => ({ n: 'P' + i, b: 1 })), o);
    const len = G.o.len, sizes = E.sizes(n, len), [W, L] = E.WIN[len]; assert.equal(len, o.len); assert.equal(sizes.length, len); assert.equal(W + L, len + 1); lens[len]++;
    const ne = E.evilCount(n, G.o), has = r => G.roles.includes(r), seat = r => G.roles.indexOf(r);
    assert.equal(G.roles.length, n);
    assert.equal(G.roles.filter(r => !E.isGood(r)).length, ne);
    assert(has('merlin') && has('assassin'));
    if (mode === 'random') { assert.equal(G.ph, o.story ? 'story' : 'reveal'); { const u = G.roles.filter(r => r !== 'knight'); assert.equal(new Set(u).size, u.length, 'ตัวละครซ้ำ'); if (n < 19) assert.equal(new Set(G.roles).size, n, 'อัศวินซ้ำทั้งที่ยังมีตัวอื่น'); } G.roles.forEach(r => { dealt[r] = (dealt[r] || 0) + 1; }); if (has('morgana')) assert(has('percival')); }
    // สิ่งที่แต่ละบทบาทรู้ตั้งแต่ต้น
    G.roles.forEach((r, i) => {
      const know = E.priv(G, i).know, of = t => know.filter(x => x[1] === t).map(x => G.roles[x[0]]);
      assert(!know.some(x => x[0] === i));
      if (r === 'merlin') { const bad = of('e').filter(x => !E.isGood(x)), fake = of('e').filter(E.isGood); assert(!bad.includes('mordred')); assert.equal(bad.length, ne - has('mordred')); assert.equal(fake.length, mode === 'random' && has('annowre') ? 1 : 0); }
      else if (r === 'percival') assert.deepEqual(of('m').sort(), has('morgana') ? ['merlin', 'morgana'] : ['merlin']);
      else if (r === 'guinevere') assert(of('g').length === 1 && E.isGood(of('g')[0]));
      else if (r === 'gawain') { assert.equal(of('p').length, 2); assert.equal(of('p').filter(E.isGood).length, 1); }
      else if (!E.isGood(r) && r !== 'oberon') { assert(!of('e').includes('oberon')); assert.equal(of('e').length, ne - 1 - has('oberon')); if (r === 'accolon' && mode === 'random') { assert.equal(of('t').length, Math.min(4, n - ne - 1)); assert(of('t').includes('merlin')); } }
      else assert.equal(know.length, 0);
    });
    let steps = 0; const all = [...Array(n).keys()];
    assert.equal(!!G.o.step, mode === 'classic' && g % 7 === 1 && !!o.road); if (G.o.step) assert(!G.hand && G.lady === -1);
    while (G.ph !== 'over') {
      if (G.hand && G.o.pack < 2) { const ok = [...E.PACK[G.o.pack], ...E.LOOT[G.o.pack]]; assert(G.hand.flat().every(c => ok.includes(c)), 'มีการ์ดเกินระดับ ' + JSON.stringify(G.hand)); assert(!G.o.deep && !G.shop && !G.gate, 'ระดับต้นต้องไม่มีร้านค้าและสัตว์เทพ'); }
      assert(++steps < 3000, 'ค้าง ' + G.ph);
      const P = E.pub(G);
      if (G.ph !== 'stab') { assert(P.roles === null && P.ev === null && P.as === -1); const t = JSON.stringify({ ...P, o: 0, cast: 0 }); for (const r of E.ALL) assert(!t.includes('"' + r + '"'), 'บทบาทรั่ว'); }
      if (G.hand) { // การ์ดในมือและการยื่นประมูลต้องไม่รั่วไปในข้อมูลที่ทุกคนเห็น
        assert(!('hand' in P) && !('road' in P) && !('bids' in P) && !('got' in P) && !('deal' in P)); assert(P.shop === null || Object.keys(P.shop).sort().join() === 'c,sold');
        for (const h of G.hand) assert(h.filter(c => !E.GOLD.includes(c) && !E.isBeast(c)).length <= E.HAND[1] + 1);
        if (G.ph === 'quest') assert.deepEqual(P.D.slice().sort((a, b) => a - b), Object.keys(G.act).map(Number).sort((a, b) => a - b));
      }
      if (!E.waiting(G).length) { const rust = G.ph === 'result' && G.res.at(-1).rd?.nb; assert(E.apply(G, -1, 'next')); if (rust) assert.notEqual(G.ph, 'gift', 'สนิมต้องทำให้อดหีบสมบัติ'); continue; }
      const w = E.waiting(G), a = E.step(G, all), out = all.find(j => !w.includes(j));
      // โต๊ะต้องไม่เห็นร่องรอยว่ามีใครใช้พลังอะไร จนกว่าเกมจบ
      if (G.ph === 'propose' || G.ph === 'quest') {
        const p = E.pub(G); assert(!/"(hd|wy|wn|x3|curse|c)":/.test(JSON.stringify({ H: p.H, res: p.res.map(({ rd, ...x }) => x) })) && !('curse' in p) && !p.saga, 'ข้อมูลพลังหลุด');
        assert(p.news.every(x => ['hurt', 'heir', 'gust', 'gift'].includes(x.k)), 'ข่าวพลังหลุด'); assert(p.res.every((x, i) => x.p === 0 && x.ok === G.res[i].ok && (x.h || x.f <= G.res[i].f)));
        if (G.ph === 'propose') all.forEach(j => { if (['ban', 'lead'].includes(E.ACTIVE[G.roles[j]]?.k)) assert(!E.apply(G, j, 'power', [(j + 1) % n]), 'ใช้ตอนเลือกทีมแล้วโต๊ะจับได้'); });
      }
      if (a.k === 'bid' && G.gate) { const h = G.hand[a.i].slice(); assert(!E.apply(G, a.i, 'bid', { pay: [] })); assert(E.apply(G, a.i, 'bid', a.v)); assert(!E.apply(G, a.i, 'bid', a.v)); assert.deepEqual(G.hand[a.i], h); continue; }
      if (a.k === 'bid') {
        const h = G.hand[a.i].slice(), q = G.q; assert(!E.apply(G, a.i, 'bid', { g: a.v.g, pay: [0, 0] })); assert(!E.apply(G, a.i, 'bid', { g: 9, pay: a.v.pay })); assert(!E.apply(G, a.i, 'bid', { g: a.v.g, pay: [] }));
        assert(E.apply(G, a.i, 'bid', a.v)); assert(!E.apply(G, a.i, 'bid', a.v), 'ยื่นได้ครั้งเดียว'); assert.deepEqual(G.hand[a.i], h, 'ยังไม่เสียการ์ดจนกว่าร้านปิด'); assert.equal(G.q, q); bids++; continue;
      }
      if (a.k === 'gift') { const c = G.hand.map(h => h.length), n1 = G.news.length; assert(!E.apply(G, a.i, 'gift', [a.i]), 'มอบให้ตัวเองไม่ได้'); assert(!E.apply(G, (a.i + 1) % n, 'gift', a.v)); assert(E.apply(G, a.i, 'gift', a.v)); a.v.forEach(j => assert(G.hand[j].some(x => E.GOLD.includes(x)))); assert.equal(G.news.filter(x => x.k === 'gift').length >= a.v.length, true); gifts++; continue; }
      if (a.k === 'power') {
        const r = G.roles[a.i], ph = G.ph, L = G.L, news = G.news.length, ban = G.ban.slice(), last = w.length === 1;
        assert(!E.apply(G, a.i, 'power', [a.i, a.i, a.i]), 'เป้าหมายผิดต้องไม่ผ่าน');
        assert(E.apply(G, a.i, 'power', a.v), 'power ' + r); used[r] = (used[r] || 0) + 1;
        assert(!E.apply(G, a.i, 'power', a.v), 'ใช้ซ้ำไม่ได้');
        if (!E.isGood(r) && a.v.some(j => G.roles[j] === 'knight') && ph !== 'power') { assert.equal(G.L, L); assert(!G.ban.includes(a.v[0])); }
        // จังหวะพลัง: ผลที่ทุกคนเห็นต้องไม่ออกมาก่อนทุกคนตอบครบ
        if (ph === 'power' && !last) { assert.equal(G.ph, 'power'); assert.equal(G.news.length, news); assert.deepEqual(G.ban, ban); assert.equal(G.L, L); assert(E.pub(G).D.includes(a.i)); }
        if (ph === 'power' && last) assert.equal(G.ph, 'propose');
        continue;
      }
      if (out !== undefined) assert(!E.apply(G, out, a.k, a.v), 'ไม่ถึงตาแต่เล่นได้');
      if (G.ph === 'propose') { assert(!E.apply(G, a.i, 'team', [0, 0])); { // แรงฮึด: ฝ่ายที่ห่างชัยชนะกว่าได้ภารกิจง่ายขึ้น 1 คน ตรงกับที่ประกาศให้ทุกคนเห็น
          const w = G.res.filter(x => x.ok).length, l = G.res.length - w, d = G.o.grit && !G.o.step && G.R ? Math.sign((L - l) - (W - w)) : 0, z = Math.max(2, Math.min(n - 1, sizes[G.R] + d)), p = E.pub(G);
          assert.equal(a.v.length, z); assert.equal(p.z, z); assert.equal(p.gr, z - sizes[G.R]); grits[p.gr] = (grits[p.gr] || 0) + 1;
          assert(!E.apply(G, a.i, 'team', a.v.slice(1))); if (G.o.step) { firsts++; assert.equal(!!G.o.road, G.R > 0, 'เกมแรกเปิดการ์ดในภารกิจที่ 2'); assert.equal(!!G.hand, G.R > 0); }
        } assert(!a.v.some(j => G.ban.includes(j))); }
      const good = E.isGood(G.roles[a.i]), quest = G.ph === 'quest';
      assert(E.apply(G, a.i, a.k, quest && good && a.k === 'card' ? 0 : a.v), a.k + JSON.stringify(a.v));
      if (quest && good && a.k === 'card') assert.equal((a.i in G.act ? G.act : G.cards)[a.i], 1, 'ฝ่ายดีส่งล้มเหลวไม่ได้');
      if (quest && G.ph === 'result') { const x = G.res.at(-1); assert.equal(x.ok, x.fl ? !(x.s < E.failsNeeded(n, G.R, len)) : x.s < E.failsNeeded(n, G.R, len)); if ('egg' in x) { eggs[x.egg]++; assert(G.R in E.LAND); evos += x.evo; assert(E.pub(G).must.every(j => x.t.includes(j)), 'คนชนะสิทธิ์ต้องได้ไป'); } if (x.fl) flips++; if (x.rd) { const r = x.rd, on = r.c.filter((_, i) => !r.off[i]); laid += r.n; assert.equal(r.c.length, r.n, 'การ์ดกลางทางต้องเปิดทุกใบ'); if (r.hurts) assert(new Set(r.hurts).size === r.hurts.length && r.hurts.every(i => x.t.includes(i))); r.c.forEach(c => { shown[c] = (shown[c] || 0) + 1; }); assert(r.c.length <= r.n); if (r.c.some(c => c.startsWith('cub'))) r.c.forEach((c, i) => assert.equal(r.off[i], E.isBeast(c) ? 0 : 1)); else if (r.c.includes('seal')) r.c.forEach((c, i) => assert.equal(r.off[i], c === 'seal' || E.GOLD.includes(c) || E.isBeast(c) ? 0 : 1)); else if (r.c.includes('key') && !r.c.includes('rust')) assert(!on.some(c => E.KIND[c] === 'trap')); else if (r.c.includes('rust') && !r.c.includes('key')) assert(!on.some(c => E.KIND[c] === 'aid' || c === 'grail')); if (!x.f && !x.fl) assert(x.ok || r.d > 0, "ไม่มีการ์ดล้มเหลว จะล้มได้ก็เพราะหลุมพราง"); if (r.c.length === 1 && r.c[0] === "pit" && !r.off[0]) assert(r.d >= 1); if (r.hurt >= 0) assert(x.t.includes(r.hurt)); if (x.h) assert.equal(E.pub(G).res.at(-1).rd.g, -1); } if (x.h) assert.equal(E.pub(G).res.at(-1).f, -1); }
    }
    const ok = G.res.filter(x => x.ok).length, bad = G.res.length - ok;
    if (G.why === 'votes') assert.equal(G.V, 5);
    if (G.why === 'quests') assert.equal(bad, L);
    if (['merlin', 'missed', 'guarded'].includes(G.why)) { assert.equal(ok, W); assert(bad < L); assert.equal(G.win === 'evil', G.roles[G.hit] === 'merlin' && G.guard !== G.hit); }
    if (G.win === 'evil') evil++;
    if (G.saga) { assert(E.pub(G).saga); assert.equal((G.saga.w || []).length, Object.keys(G.used).length, 'เฉลยท้ายเกมต้องบอกการใช้พลังครบ'); }
    why[G.why] = (why[G.why] || 0) + 1;
  }
  row.push({ n, mode, evilWin: Math.round(evil / N * 100) + '%', ...why });
}
if (process.argv[3]) { console.table(row); console.log('ใช้พลัง', used, '\nได้รับแจก', dealt); }
assert.equal(Object.keys(dealt).length, 25, 'ทุกตัวต้องมีโอกาสถูกสุ่ม');
assert.equal(Object.keys(used).length, Object.keys(E.ACTIVE).length, 'บอทต้องใช้พลังครบทุกแบบ');
assert.equal(E.cleanOptions(7, {}).len, 10); assert.equal(E.cleanOptions(7, { len: '5' }).len, 5); assert.equal(E.cleanOptions(7, { len: 99 }).len, 10);
{ // เกมที่ค้างจากเวอร์ชันก่อน (ไม่มี len) ต้องเล่นต่อแบบ 5 รอบจนจบ
  const G = E.create(Array.from({ length: 8 }, (_, i) => ({ n: 'P' + i, b: 1 })), { len: 5 }), all = [...Array(8).keys()]; delete G.o.len;
  while (G.ph !== 'over') { const a = E.waiting(G).length ? E.step(G, all) : { i: -1, k: 'next' }; assert(E.apply(G, a.i, a.k, a.v)); }
  assert(G.res.length <= 5);
}
assert(Object.keys(E.KIND).every(k => shown[k]), 'การ์ดทุกแบบต้องเคยถูกเปิด');
{ // จังหวะคิดของบอท: ครบทุกขั้นจนจบเกม ไม่ช้าเกินไป และไม่บอกใบ้ฝ่าย
  const by = { g: [], e: [] }, longest = {}; let flips = 0;
  for (let g = 0; g < 160; g++) {
    const n = [5, 7, 10, 20][g % 4], G = E.create(Array.from({ length: n }, (_, i) => ({ n: 'P' + i, b: 1 })), { ...E.fresh(n, g % 3, 5), story: g % 2 === 0 }), all = [...Array(n).keys()], pace = E.pacer(); let now = 0, q = -1, t0 = 0, guard = 0;
    while (G.ph !== 'over' && guard++ < 9000) {
      if (G.q !== q) { q = G.q; t0 = now; } let a = null;
      if (G.ph === 'propose') { let held = []; for (;;) { const l = pace.lead(G, now, 0, () => E.step(G, all)); assert(l); if (l.act) { a = l.act; if (a.k === 'team') { assert.deepEqual([...a.v].sort(), [...held].sort(), 'ทีมที่หยิบตรงกับทีมที่เสนอ'); } break; } if (l.pick) { if (l.pick.length < held.length) flips++; held = l.pick; assert(held.every(i => !G.ban.includes(i))); } now += l.wait; } }
      else { const x = pace.next(G, all, now); if (!x) a = { i: -1, k: 'next' }; else { now += x.wait; if (['vote', 'power', 'reveal'].includes(G.ph)) by[E.isGood(G.roles[x.i]) ? 'g' : 'e'].push(now - t0); a = E.step(G, [x.i]); assert(a, G.ph); } }
      const ph = G.ph; longest[ph] = Math.max(longest[ph] || 0, now - t0); assert(E.apply(G, a.i, a.k, a.v)); if (['power', 'bid'].includes(a.k)) pace.again(a.i, now);
    }
    assert.equal(G.ph, 'over');
  }
  const avg = l => l.reduce((x, y) => x + y, 0) / l.length; assert(Math.abs(avg(by.g) - avg(by.e)) < .12, 'เวลาคิดของสองฝ่ายต้องเท่ากัน ' + avg(by.g) + ' ' + avg(by.e)); assert(flips > 20); assert(Math.max(...Object.values(longest)) < 14, JSON.stringify(longest));
  console.log('บอทคิดเฉลี่ย ดี', avg(by.g).toFixed(2), 'ร้าย', avg(by.e).toFixed(2), 'วินาที  นานสุดต่อขั้น', Object.entries(longest).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' '));
}
{ // ชื่อท่าเคลื่อนไหวใน CSS ต้องไม่ซ้ำข้ามไฟล์ ไม่งั้นไฟล์ที่โหลดทีหลังจะทับ (เคยทำให้การ์ดเฉลยผลไม่พลิก)
  const names = ['index.html', 'theme.css', 'awe.css', 'lobby.css'].flatMap(f => [...require('fs').readFileSync(__dirname + '/../public/' + f, 'utf8').matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1])), dup = names.filter((k, i) => names.indexOf(k) !== i);
  assert.deepEqual(dup, [], 'ชื่อท่าเคลื่อนไหวซ้ำ');
}
{ // ชุดจิบิมาจากเพศที่เลือก ไม่ผูกกับบทบาท
  const by = {}; for (let g = 0; g < 4000; g++) { const G = E.create(Array.from({ length: 7 }, (_, i) => ({ n: 'P' + i, b: 0, g: i % 2 ? 'm' : 'f' })), { len: 10, road: true }); G.P.forEach((p, i) => { assert(i % 2 ? p.k < E.SUITS[0] : p.k >= E.SUITS[0] && p.k < E.SUITS[0] + E.SUITS[1]); if (G.roles[i] === 'merlin') by[p.k] = (by[p.k] || 0) + 1; }); }
  const v = Object.values(by); assert(v.length === E.SUITS[0] + E.SUITS[1] && Math.min(...v) > 95, 'เมอร์ลินต้องได้ทุกชุดเท่า ๆ กัน ' + JSON.stringify(by)); console.log('เมอร์ลินได้ชุดละ', v.join(' '));
}
console.log('การ์ดกลางทาง วาง', laid, 'ประมูล', bids, 'มอบสมบัติ', gifts, 'ถ้ำว่าง/ได้ไข่', eggs.join('/'), 'วิวัฒนาการ', evos, 'พลิกผล', flips);
assert(grits[1] > 100 && grits[-1] > 100 && firsts > 50, 'แรงฮึดและเกมแรกต้องเกิดจริง'); console.log('แรงฮึด ทีมใหญ่ขึ้น', grits[1], 'ทีมเล็กลง', grits[-1], 'เลือกทีมในเกมแรก', firsts);
console.log('กติกาผ่านทุกข้อ', total, 'เกม (10 รอบ', lens[10], '/ 5 รอบ', lens[5] + ')');
