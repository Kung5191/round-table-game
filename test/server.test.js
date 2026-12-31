// เปิดเซิร์ฟเวอร์จริง แล้วให้ผู้เล่นจำลอง 30 คนเชื่อมต่อเล่นจนจบเกม
// ตรวจแบบ Cloudflare: WRANGLER=<ที่อยู่โปรแกรม wrangler> node test/server.test.js
const assert = require('assert'), { spawn } = require('child_process'), WebSocket = require('ws'), E = require('../public/engine.js');
const CF = process.env.WRANGLER, STATE = CF && require('fs').mkdtempSync(require('os').tmpdir() + '/oaths-'), PORT = 3999, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, m, ms = 15000) => { for (let i = 0; i < ms / 10; i++) { const v = f(); if (v) return v; await wait(10); } throw new Error('รอนานเกินไป: ' + m); };
let seen = 0;
function client(name, first, cid = Array.from({ length: 30 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('')) {
  const c = { name, cid, errs: [], says: 0, st: null, snap: null, claim: null };
  c.ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  c.send = m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m));
  c.ws.on('open', () => { c.send({ t: 'hi', cid }); c.send({ name, ...first }); });
  c.ws.on('message', raw => {
    const m = JSON.parse(raw);
    if (m.t === 'err') c.errs.push(m.code); if (m.t === 'say') c.says++; if (m.t === 'kicked') c.kicked = true; if (m.t === 'snap') { c.snap = m; assert(!/merlin|assassin|"roles"/.test(Buffer.from(m.d, 'base64').toString('latin1'))); } if (m.t === 'claim') c.claim = m; if (m.t === 'asked') c.asked = m.n;
    if (m.t !== 's') return;
    c.st = m; seen++;
    // ห้ามมีข้อมูลลับของคนอื่นหลุดมา
    assert(!String(raw).includes('"cid"'));
    if (m.p && !['stab', 'over'].includes(m.p.ph)) { assert.equal(m.p.roles, null); assert.equal(m.p.ev, null); assert(!('saga' in m.p), 'เฉลยห้ามหลุดก่อนจบเกม'); const t = JSON.stringify({ ...m.p, cast: 0, o: 0 }); for (const r of E.ALL) assert(!t.includes(`"${r}"`)); if (m.me < 0) assert.equal(m.pv, null); }
    if (c.auto) play(c);
  });
  return c;
}
function play(c) {
  const { p, pv, me, off } = c.st; if (!p) return; const q = p.q, go = (k, v) => c.send({ t: 'act', q, k, v }), n = p.P.length, R = l => l[Math.random() * l.length | 0];
  const key = q + p.ph + (p.ph === 'propose' ? p.ban.length : '');
  if (!p || me < 0 || p.D.includes(me) || c.last === key) return;
  if (pv.pw === '' && Math.random() < .5) { const a = E.ACTIVE[pv.role]; go('power', pv.tg.slice().sort(() => Math.random() - .5).slice(0, a.pick)); c.used = (c.used || 0) + 1; }
  if (p.ph === 'reveal' || p.ph === 'story') go('ready');
  else if (p.ph === 'power' && pv.hand?.length && !pv.bid && (p.shop && !p.shop.sold || p.gate && !p.gate.run) && c.bidQ !== q && Math.random() < .6) { // ยื่นประมูลหรือแย่งเข้ารัง แล้วค่อยตอบจังหวะพลัง
    c.bidQ = q; const pay = pv.hand.map((k, i) => i).filter(i => E.worth(pv.hand[i])).slice(0, 1 + Math.random() * 4); go('bid', { g: Math.random() * 3 | 0, pay }); c.bids = (c.bids || 0) + 1; return setTimeout(() => { if (c.st.p?.q === q) { c.last = key; go('pass'); } }, 25); }
  else if (p.ph === 'power') go('pass'); // ถ้าเพิ่งใช้พลังไป คำสั่งนี้จะถูกข้าม
  else if (p.ph === 'propose' && p.L === me) { const must = p.must || [], free = [...must, ...[...Array(n).keys()].filter(i => !p.ban.includes(i) && !must.includes(i)).sort(() => Math.random() - .5)].slice(0, p.z); c.last = key; c.send({ t: 'draft', v: free }); return setTimeout(() => { const ban = c.st.p.ban; go('team', [...free.filter(i => !ban.includes(i)), ...[...Array(n).keys()].filter(i => !free.includes(i) && !ban.includes(i))].slice(0, free.length)); }, 15); }
  else if (p.ph === 'vote') go('vote', Math.random() < .7 ? 1 : 0);
  else if (p.ph === 'quest' && p.T.includes(me)) go('card', Math.random() < .5 ? 1 : 0);
  else if (p.ph === 'quest' && pv.hand) { const i = pv.hand.findIndex(k => !k.startsWith('egg')); if (i < 0 || Math.random() < .5) go('keep'); else { go('lay', pv.hand[i].startsWith('god') ? { i, ok: 1 } : i); c.laid = (c.laid || 0) + 1; } }
  else if (p.ph === 'gift' && p.giver === me) { go('gift', [...Array(n).keys()].filter(i => i !== me).sort(() => Math.random() - .5).slice(0, E.giftCount(n))); c.gave = (c.gave || 0) + 1; }
  else if (['voted', 'result'].includes(p.ph)) { if (me === Math.min(...[...Array(n).keys()].filter(i => !off.includes(i)))) go('next'); }
  else if (p.ph === 'stab' && p.as === me) go('stab', R([...Array(n).keys()].filter(i => !p.ev.includes(i))));
  else return;
  c.last = key;
}
(async () => {
  const vars = { BOT_MS: 5, GRACE_MS: 900, STORY_MS: 4000, POWER_MS: 4000, QUEST_MS: 4000, GIFT_MS: 4000 };
  const boot = () => (CF
    ? spawn(CF, ['dev', '--port', PORT, '--ip', '127.0.0.1', '--persist-to', STATE, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])], { cwd: __dirname + '/..', stdio: ['ignore', 'ignore', 'inherit'], detached: true })
    : spawn(process.execPath, ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT, SNAP_KEY: 'test', ...vars }, stdio: ['ignore', 'ignore', 'inherit'] }));
  const kill = x => { try { if (CF) process.kill(-x.pid, 'SIGKILL'); else x.kill('SIGTERM'); } catch { /* ปิดไปแล้ว */ } };
  const up = async () => { for (let i = 0; i < 300; i++) { try { if (await (await fetch(`http://127.0.0.1:${PORT}/healthz`)).text() === 'ok') return; } catch { /* ยังไม่เปิด */ } await wait(100); } throw new Error('เซิร์ฟเวอร์ไม่เปิด'); };
  let srv = boot();
  try {
    await up();
    const tv = client('', { t: 'create', tv: true }); const code = (await until(() => tv.st, 'สร้างห้อง')).code;
    assert.match(code, /^[A-Z]{4}$/); assert.equal(tv.st.me, -1);
    const bad = client('x', { t: 'join', code: 'ZZZZ' }); await until(() => bad.errs.includes('noroom') || bad.st, 'ห้องผิด');
    const P = []; for (let i = 0; i < 30; i++) { P.push(client('คน' + (i % 3 ? i : 'ซ้ำ'), { t: 'join', code })); await wait(15); }
    await until(() => tv.st.n === 30, 'ครบ 30 คน');
    assert.equal(new Set(tv.st.lobby.P.map(x => x.n)).size, 30, 'ชื่อต้องไม่ซ้ำ');
    assert.deepEqual([E.level(tv.st.lobby.o), tv.st.lobby.o.len], [1, 5], 'ห้องใหม่เริ่มที่ระดับปานกลาง 5 รอบ');
    { // ระดับที่เลือกต้องอยู่ต่อเมื่อมีคนเข้าเพิ่ม และเริ่มจากระดับที่ส่งมาตอนสร้างห้องได้
      const h = client('เจ้าบ้าน', { t: 'create', name: 'เจ้าบ้าน', lv: 2, len: 10 }); await until(() => h.st?.lobby, 'ห้องที่สอง'); assert.deepEqual([E.level(h.st.lobby.o), h.st.lobby.o.len], [2, 10]);
      h.send({ t: 'opt', o: { ...h.st.lobby.o, ...E.LEVEL[0], len: 5 } }); await until(() => h.st.lobby.o.classic, 'เปลี่ยนเป็นง่าย'); h.send({ t: 'bot', k: 5 }); h.send({ t: 'bot', k: 5 }); await until(() => h.st.n === 11, 'บอทเข้า');
      assert.deepEqual([E.level(h.st.lobby.o), h.st.lobby.o.len, h.st.lobby.o.mordred, h.st.lobby.o.lady], [0, 5, true, true], 'ระดับอยู่ต่อ และตัวละครพิเศษตามจำนวนคน'); h.send({ t: 'leave' });
      { // เกมแรก: เปิดระบบทีละภารกิจ แล้วชวนขึ้นระดับหลังจบเกม
        const f = client('มือใหม่', { t: 'create', name: 'มือใหม่', lv: 0, len: 5, step: true, story: false }); await until(() => f.st?.lobby, 'ห้องเกมแรก'); assert(f.st.lobby.o.step && f.st.lobby.o.classic);
        f.send({ t: 'bot', k: 5 }); f.send({ t: 'bot', k: 3 }); await until(() => f.st.lobby.P.length === 9, 'เติมบอท'); assert(f.st.lobby.o.step, 'คนเข้าเพิ่มแล้วยังเป็นเกมแรก');
        const rec = []; f.ws.on('message', () => { const s = f.st; if (s?.p && s.p.ph !== 'over') rec.push([s.p.R, s.p.ph, !!s.p.o.road, !!s.pv?.hand, s.p.lady]); }); f.auto = true; f.send({ t: 'start' });
        await until(() => f.st.p?.ph === 'over', 'เกมแรกจบ', 60000); assert(rec.every(([r, ph, road, hand, lady]) => road === r > 0 && hand === r > 0 && !(ph === 'gift' && r < 2) && lady === -1), 'เปิดระบบตามลำดับ');
        f.auto = false; f.send({ t: 'again', lv: 1 }); await until(() => f.st.lobby, 'กลับห้องรอ'); assert.deepEqual([E.level(f.st.lobby.o), f.st.lobby.o.len, f.st.lobby.o.step], [1, 5, false], 'เลือกระดับถัดไปให้แล้ว');
        f.send({ t: 'opt', o: { ...f.st.lobby.o, grit: false } }); await until(() => f.st.lobby.o.grit === false, 'ปิดแรงฮึด'); f.send({ t: 'bot', k: 1 }); await until(() => f.st.lobby.P.length === 10, 'เพิ่มอีกคน'); assert(f.st.lobby.o.grit === false, 'คนเข้าเพิ่มแล้วแรงฮึดยังปิด'); f.send({ t: 'leave' });
      }
      const x = client('ลอง', { t: 'create', name: 'ลอง', lv: 99, len: 7 }); await until(() => x.st?.lobby, 'ค่าผิด'); assert.deepEqual([E.level(x.st.lobby.o), x.st.lobby.o.len], [1, 10]); x.send({ t: 'leave' });
    }
    tv.send({ t: 'opt', o: { ...tv.st.lobby.o, ...E.LEVEL[3], len: 10 } }); await until(() => E.level(tv.st.lobby.o) === 3, 'เลือกยากมาก');
    const late = client('คนที่31', { t: 'join', code }); await until(() => late.errs.includes('full'), 'ห้องเต็ม');
    P[3].send({ t: 'start' }); await wait(60); assert(!P[3].st.p, 'คนที่ไม่ใช่หัวห้องเริ่มเกมไม่ได้');
    tv.send({ t: 'move', i: 5, d: -1 }); tv.send({ t: 'opt', o: { ...tv.st.lobby.o, hard: true } }); await until(() => tv.st.lobby.o.hard, 'ตัวเลือก');
    // ออกแล้วมีที่ว่าง แทนด้วยบอท แล้วนำบอทออก
    P[29].send({ t: 'leave' }); await until(() => tv.st.n === 29, 'ออกจากห้อง'); tv.send({ t: 'bot', k: 5 }); await until(() => tv.st.n === 30, 'เพิ่มบอท');
    tv.send({ t: 'kick', i: 29 }); await until(() => tv.st.n === 29, 'นำออก'); P[29].send({ t: 'join', code, name: 'กลับมา' }); await until(() => tv.st.n === 30, 'กลับเข้า');
    for (let round = 0; round < 4; round++) {
      P.forEach(c => { c.auto = false; c.last = ''; });
      if (round === 1) { assert(tv.st.lobby.o.story, 'เรื่องราวเปิดอยู่จนกว่าหัวห้องจะปิด'); tv.send({ t: 'opt', o: { ...tv.st.lobby.o, story: false } }); await until(() => !tv.st.lobby.o.story, 'ปิดเรื่องราว'); }
      if (round === 2) assert(!tv.st.lobby.o.story, 'ปิดแล้วต้องปิดต่อในเกมถัดไป');
      if (!round) { assert.equal(tv.st.ears, 0, 'จอกลางที่ยังไม่มีเสียง'); tv.send({ t: 'ear', v: 1 }); await until(() => P[0].st.ears === 1, 'จอกลางบอกว่าเสียงดังแล้ว'); }
      { const len = round % 2 ? 5 : 10; P[4].send({ t: 'opt', o: { ...tv.st.lobby.o, len: 5, classic: true } }); tv.send({ t: 'opt', o: { ...tv.st.lobby.o, len } }); await until(() => tv.st.lobby.o.len === len, 'เลือกจำนวนรอบ'); assert(!tv.st.lobby.o.classic, 'คนที่ไม่ใช่หัวห้องตั้งค่าไม่ได้'); }
      tv.send({ t: 'start' }); await until(() => P.every(c => c.st.p?.ph === (round ? 'reveal' : 'story')), 'เริ่มเกม');
      if (!round) { P[3].send({ t: 'skipstory' }); await wait(60); assert.equal(tv.st.p.ph, 'story', 'ข้ามทั้งห้องได้เฉพาะหัวห้อง'); assert(tv.st.left > 0); tv.send({ t: 'skipstory' }); await until(() => P.every(c => c.st.p.ph === 'reveal'), 'ข้ามเรื่องราว'); }
      { const r = P.map(c => c.st.pv.role).filter(x => x !== 'knight'); assert.equal(new Set(r).size, r.length, 'ทุกคนได้ตัวละครไม่ซ้ำ'); }
      late.errs.length = 0; late.send({ t: 'join', code, name: 'มาช้า' }); await until(() => late.errs.includes('started'), 'เข้ากลางเกมไม่ได้');
      if (round === 0) {
        // หลุดแล้วกลับมา ต้องได้ที่นั่งและบทบาทเดิม
        const role = P[4].st.pv.role, me = P[4].st.me; P[4].ws.close(); await until(() => tv.st.off.includes(me), 'เห็นว่าหลุด');
        tv.send({ t: 'sub', i: me }); await until(() => tv.st.sub.includes(me), 'บอทแทน');
        P[4] = client('คน4', { t: 'join', code }, P[4].cid); await until(() => P[4].st?.pv, 'กลับเข้าเกม'); assert.equal(P[4].st.pv.role, role); assert.equal(P[4].st.me, me); await until(() => !tv.st.sub.includes(me), 'เลิกแทน');
        // เครื่องใหม่ (ไม่มีรหัสเครื่องเดิม) ขอกลับเข้าที่นั่ง ต้องให้หัวห้องยืนยัน และเจ้าของที่ยังอยู่ถูกแย่งไม่ได้
        const r7 = P[7].st.pv.role, s7 = P[7].st.me; P[7].ws.close(); await until(() => tv.st.off.includes(s7), 'หลุดอีกคน');
        const nu = client('ใครไม่รู้', { t: 'join', code }); await until(() => nu.claim, 'ให้เลือกว่าเป็นใคร'); assert.deepEqual(nu.claim.P.map(x => x.i), [s7]); assert(!JSON.stringify(nu.claim).includes(r7));
        nu.send({ t: 'claim', code, i: P[9].st.me }); await until(() => nu.errs.includes('claim'), 'แย่งที่นั่งคนที่อยู่ไม่ได้');
        nu.send({ t: 'claim', code, i: s7 }); await until(() => tv.st.asks.length === 1 && nu.asked, 'หัวห้องเห็นคำขอ'); assert.equal(P[9].st.asks.length, 0); P[9].send({ t: 'grant', id: tv.st.asks[0].id, ok: 1 }); await wait(60); assert(!nu.st, 'คนอื่นอนุญาตแทนไม่ได้');
        tv.send({ t: 'grant', id: tv.st.asks[0].id, ok: 0 }); await until(() => nu.errs.includes('denied'), 'ปฏิเสธ'); await until(() => !tv.st.asks.length, 'คำขอเดิมหายไป');
        nu.send({ t: 'claim', code, i: s7 }); await until(() => tv.st.asks.length === 1, 'ขออีกครั้ง'); tv.send({ t: 'grant', id: tv.st.asks[0].id, ok: 1 }); await until(() => nu.st?.pv, 'ได้ที่นั่งคืน'); assert.equal(nu.st.pv.role, r7); assert.equal(nu.st.me, s7); P[7] = nu;
        // หลุดนานเกินกำหนด บอทเล่นแทนเอง แล้วคืนให้เมื่อกลับมา
        const s8 = P[8].st.me, r8 = P[8].st.pv.role; P[8].ws.close(); await until(() => tv.st.cov.some(x => x[0] === s8), 'นับถอยหลัง'); await until(() => tv.st.sub.includes(s8), 'บอทแทนเอง', 4000);
        P[8] = client('คน8', { t: 'join', code }, P[8].cid); await until(() => P[8].st?.pv, 'กลับมาหลังบอทแทน'); assert.equal(P[8].st.pv.role, r8); await until(() => !tv.st.sub.includes(s8), 'เลิกแทนเอง');
        // เซิร์ฟเวอร์รีสตาร์ตกลางเกม: กู้ห้องจากสำเนาเข้ารหัสที่ผู้เล่นถือ
        const was = P.map(c => c.st.pv.role), me0 = P.map(c => c.st.me), q0 = tv.st.p.q; let T2;
        if (CF) { // ปิดแบบไม่บอกล่วงหน้า แล้วเปิดใหม่: ห้องต้องกลับมาจากที่เก็บถาวร ผู้เล่นแค่ต่อใหม่ด้วยรหัสเดิม
          await wait(4800); kill(srv); await until(() => [tv, ...P].every(c => c.ws.readyState === 3), 'สายหลุดทุกเครื่อง'); srv = boot(); await up();
          T2 = client('', { t: 'join', code, tv: true }, tv.cid); await until(() => T2.st?.p, 'ห้องกลับมาเอง');
        } else {
          kill(srv); await until(() => [tv, ...P].every(c => c.snap && c.ws.readyState === 3), 'ทุกเครื่องได้สำเนาก่อนปิด'); await wait(2600); srv = boot(); await up();
        const lone = client('', { t: 'restore', d: P[0].snap.d }); await until(() => lone.errs.includes('noroom'), 'คนนอกใช้สำเนาไม่ได้');
        const bad2 = client('', { t: 'restore', d: P[0].snap.d.slice(0, -8) + 'AAAAAAA=' }, P[0].cid); await until(() => bad2.errs.includes('noroom'), 'สำเนาที่ถูกแก้ใช้ไม่ได้'); bad2.ws.close();
        T2 = client('', { t: 'restore', d: tv.snap.d }, tv.cid); await until(() => T2.st?.p, 'กู้ห้อง');
        }
        assert.equal(T2.st.code, code); assert.equal(T2.st.me, -1); assert.equal(T2.st.pv, null); assert(T2.st.host); assert.equal(T2.st.p.q, q0); tv.ws = T2.ws; Object.defineProperty(tv, 'st', { get: () => T2.st }); Object.defineProperty(tv, 'says', { get: () => T2.says });
        for (let i = 0; i < P.length; i++) { const c = client('', { t: 'join', code }, P[i].cid); P[i] = c; } await until(() => P.every(c => c.st?.pv), 'ทุกคนกลับหลังรีสตาร์ต'); assert.deepEqual(P.map(c => c.st.pv.role), was); assert.deepEqual(P.map(c => c.st.me), me0); await until(() => !T2.st.off.length, 'ครบทุกที่นั่ง');
        late.ws.close(); const L2 = client('มาช้า', { t: 'join', code }); await until(() => L2.errs.includes('started'), 'คนนอกยังเข้าไม่ได้'); Object.assign(late, { ws: L2.ws, errs: L2.errs });
        P[2].send({ t: 'say', i: 1 }); await until(() => tv.says === 1, 'คำพูด');
      }
      P.forEach(c => { c.auto = true; play(c); });
      await until(() => tv.st.p?.ph === 'over', 'จบเกม', 60000).catch(e => { const p = tv.st.p; console.log('ค้างที่', p.ph, 'q', p.q, 'L', p.L, 'ban', p.ban, 'T', p.T, 'D', p.D, 'n', p.P.length, 'R', p.R, 'off', tv.st.off, 'sub', tv.st.sub, P.map(c => c.st.me + ':' + c.last + ':' + c.st.p.q).join(' ')); throw e; });
      assert(tv.st.p.o.len === (round % 2 ? 5 : 10) && tv.st.p.res.length <= tv.st.p.o.len, 'จำนวนรอบตรงกับที่เลือก'); assert(tv.st.p.roles.length === 30 && ['good', 'evil'].includes(tv.st.p.win)); assert.equal(tv.st.p.saga.m.length, tv.st.p.res.length, 'เฉลยครบทุกภารกิจ'); assert(JSON.stringify(tv.st).length < 24000, 'สถานะใหญ่เกิน ' + JSON.stringify(tv.st).length);
      tv.send({ t: 'again' }); await until(() => tv.st.lobby, 'กลับล็อบบี้');
    }
    assert(P.reduce((s, c) => s + (c.used || 0), 0) > 5);
    for (const k of ['bids', 'laid', 'gave']) assert(P.reduce((s, c) => s + (c[k] || 0), 0) > (k === 'gave' ? 0 : 3), 'ต้องได้ใช้ระบบการ์ดครบ: ' + k); // มอบสมบัติมีเฉพาะภารกิจที่สำเร็จ ผู้เล่นสุ่มจึงได้มอบน้อย
    // หัวห้องหาย สิทธิ์ต้องส่งต่อ
    tv.ws.close(); await until(() => P.some(c => c.st.host), 'ส่งต่อหัวห้อง');
    console.log('เซิร์ฟเวอร์ผ่านทุกข้อ ข้อความสถานะที่ตรวจ', seen); process.exitCode = 0;
  } catch (e) { console.error(e); process.exitCode = 1; } finally { kill(srv); setTimeout(() => process.exit(), 50); }
})();
