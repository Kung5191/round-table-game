// จำลองเกมด้วยบอททั้งโต๊ะ ตรวจกติกาทุกจำนวนผู้เล่น ทั้งโหมดสุ่มตัวละครและโหมดคลาสสิก
const assert = require('assert');
const E = require('../public/engine.js');
const base = Number(process.argv[2]) || 60; let total = 0;
const row = [], used = {}, dealt = {}, lens = { 5: 0, 10: 0 };
for (let n = E.MIN; n <= E.MAX; n++) for (const mode of ['random', 'classic']) {
  let evil = 0; const why = {}, N = n > E.SMALL ? Math.ceil(base / 3) : base; total += N;
  for (let g = 0; g < N; g++) {
    const R = () => Math.random() < .5;
    const o = { classic: mode === 'classic', percival: R(), morgana: R(), mordred: R(), oberon: R(), lady: R(), hard: g % 4 === 3, story: g % 2 === 0, len: g % 3 ? 10 : 5 };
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
    while (G.ph !== 'over') {
      assert(++steps < 3000, 'ค้าง ' + G.ph);
      const P = E.pub(G);
      if (G.ph !== 'stab') { assert(P.roles === null && P.ev === null && P.as === -1); const t = JSON.stringify({ ...P, o: 0, cast: 0 }); for (const r of E.ALL) assert(!t.includes('"' + r + '"'), 'บทบาทรั่ว'); }
      if (!E.waiting(G).length) { assert(E.apply(G, -1, 'next')); continue; }
      const w = E.waiting(G), a = E.step(G, all), out = all.find(j => !w.includes(j));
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
      if (G.ph === 'propose') { assert(!E.apply(G, a.i, 'team', [0, 0])); assert.equal(a.v.length, sizes[G.R]); assert(!a.v.some(j => G.ban.includes(j))); }
      const good = E.isGood(G.roles[a.i]), quest = G.ph === 'quest';
      assert(E.apply(G, a.i, a.k, quest && good ? 0 : a.v), a.k + JSON.stringify(a.v));
      if (quest && good) assert.equal((a.i in G.act ? G.act : G.cards)[a.i], 1, 'ฝ่ายดีส่งล้มเหลวไม่ได้');
      if (quest && G.ph === 'result') { const x = G.res.at(-1); assert.equal(x.ok, x.s < E.failsNeeded(n, G.R, len)); if (x.h) assert.equal(E.pub(G).res.at(-1).f, -1); }
    }
    const ok = G.res.filter(x => x.ok).length, bad = G.res.length - ok;
    if (G.why === 'votes') assert.equal(G.V, 5);
    if (G.why === 'quests') assert.equal(bad, L);
    if (['merlin', 'missed', 'guarded'].includes(G.why)) { assert.equal(ok, W); assert(bad < L); assert.equal(G.win === 'evil', G.roles[G.hit] === 'merlin' && G.guard !== G.hit); }
    if (G.win === 'evil') evil++;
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
console.log('กติกาผ่านทุกข้อ', total, 'เกม (10 รอบ', lens[10], '/ 5 รอบ', lens[5] + ')');
