// เปิดเซิร์ฟเวอร์จริง แล้วให้ผู้เล่นจำลอง 15 คนเชื่อมต่อเล่นจนจบเกม
const assert = require('assert'), { spawn } = require('child_process'), WebSocket = require('ws'), E = require('../public/engine.js');
const PORT = 3999, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, m, ms = 15000) => { for (let i = 0; i < ms / 10; i++) { const v = f(); if (v) return v; await wait(10); } throw new Error('รอนานเกินไป: ' + m); };
let seen = 0;
function client(name, first, cid = Array.from({ length: 30 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('')) {
  const c = { name, cid, errs: [], says: 0, st: null };
  c.ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  c.send = m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m));
  c.ws.on('open', () => { c.send({ t: 'hi', cid }); c.send({ name, ...first }); });
  c.ws.on('message', raw => {
    const m = JSON.parse(raw);
    if (m.t === 'err') c.errs.push(m.code); if (m.t === 'say') c.says++; if (m.t === 'kicked') c.kicked = true;
    if (m.t !== 's') return;
    c.st = m; seen++;
    // ห้ามมีข้อมูลลับของคนอื่นหลุดมา
    assert(!String(raw).includes('"cid"'));
    if (m.p && !['stab', 'over'].includes(m.p.ph)) { assert.equal(m.p.roles, null); assert.equal(m.p.ev, null); const t = JSON.stringify({ ...m.p, cast: 0, o: 0 }); for (const r of E.ALL) assert(!t.includes(`"${r}"`)); if (m.me < 0) assert.equal(m.pv, null); }
    if (c.auto) play(c);
  });
  return c;
}
function play(c) {
  const { p, pv, me, off } = c.st, q = p?.q, go = (k, v) => c.send({ t: 'act', q, k, v }), n = p?.P.length, R = l => l[Math.random() * l.length | 0];
  if (!p || me < 0 || p.D.includes(me) || c.last === q + p.ph) return;
  if (pv.pw === '' && Math.random() < .5) { const a = E.ACTIVE[pv.role]; go('power', pv.tg.slice().sort(() => Math.random() - .5).slice(0, a.pick)); c.used = (c.used || 0) + 1; }
  if (p.ph === 'reveal') go('ready');
  else if (p.ph === 'propose' && p.L === me) { const free = [...Array(n).keys()].filter(i => !p.ban.includes(i)).sort(() => Math.random() - .5).slice(0, E.SIZE[n][p.R]); c.last = q + p.ph; c.send({ t: 'draft', v: free }); return setTimeout(() => { const ban = c.st.p.ban; go('team', [...free.filter(i => !ban.includes(i)), ...[...Array(n).keys()].filter(i => !free.includes(i) && !ban.includes(i))].slice(0, free.length)); }, 15); }
  else if (p.ph === 'vote') go('vote', Math.random() < .7 ? 1 : 0);
  else if (p.ph === 'quest' && p.T.includes(me)) go('card', Math.random() < .5 ? 1 : 0);
  else if (['voted', 'result'].includes(p.ph)) { if (me === Math.min(...[...Array(n).keys()].filter(i => !off.includes(i)))) go('next'); }
  else if (p.ph === 'stab' && p.as === me) go('stab', R([...Array(n).keys()].filter(i => !p.ev.includes(i))));
  else return;
  c.last = q + p.ph;
}
(async () => {
  const srv = spawn(process.execPath, ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT, BOT_MS: 5, GRACE_MS: 300 }, stdio: 'inherit' });
  try {
    await wait(500);
    const tv = client('', { t: 'create', tv: true }); const code = (await until(() => tv.st, 'สร้างห้อง')).code;
    assert.match(code, /^[A-Z]{4}$/); assert.equal(tv.st.me, -1);
    const bad = client('x', { t: 'join', code: 'ZZZZ' }); await until(() => bad.errs.includes('noroom') || bad.st, 'ห้องผิด');
    const P = []; for (let i = 0; i < 15; i++) { P.push(client('คน' + (i % 3 ? i : 'ซ้ำ'), { t: 'join', code })); await wait(15); }
    await until(() => tv.st.n === 15, 'ครบ 15 คน');
    assert.equal(new Set(tv.st.lobby.P.map(x => x.n)).size, 15, 'ชื่อต้องไม่ซ้ำ');
    const late = client('คนที่16', { t: 'join', code }); await until(() => late.errs.includes('full'), 'ห้องเต็ม');
    P[3].send({ t: 'start' }); await wait(60); assert(!P[3].st.p, 'คนที่ไม่ใช่หัวห้องเริ่มเกมไม่ได้');
    tv.send({ t: 'move', i: 5, d: -1 }); tv.send({ t: 'opt', o: { ...tv.st.lobby.o, hard: true } }); await until(() => tv.st.lobby.o.hard, 'ตัวเลือก');
    // ออกแล้วมีที่ว่าง แทนด้วยบอท แล้วนำบอทออก
    P[14].send({ t: 'leave' }); await until(() => tv.st.n === 14, 'ออกจากห้อง'); tv.send({ t: 'bot' }); await until(() => tv.st.n === 15, 'เพิ่มบอท');
    tv.send({ t: 'kick', i: 14 }); await until(() => tv.st.n === 14, 'นำออก'); P[14].send({ t: 'join', code, name: 'กลับมา' }); await until(() => tv.st.n === 15, 'กลับเข้า');
    for (let round = 0; round < 6; round++) {
      P.forEach(c => { c.auto = false; c.last = ''; });
      tv.send({ t: 'start' }); await until(() => P.every(c => c.st.p?.ph === 'reveal'), 'เริ่มเกม');
      assert.equal(new Set(P.map(c => c.st.pv.role)).size, 15, 'ทุกคนได้ตัวละครไม่ซ้ำ');
      late.send({ t: 'join', code, name: 'มาช้า' }); await until(() => late.errs.includes('started'), 'เข้ากลางเกมไม่ได้');
      if (round === 0) {
        // หลุดแล้วกลับมา ต้องได้ที่นั่งและบทบาทเดิม
        const role = P[4].st.pv.role, me = P[4].st.me; P[4].ws.close(); await until(() => tv.st.off.includes(me), 'เห็นว่าหลุด');
        tv.send({ t: 'sub', i: me }); await until(() => tv.st.sub.includes(me), 'บอทแทน');
        P[4] = client('คน4', { t: 'join', code }, P[4].cid); await until(() => P[4].st?.pv, 'กลับเข้าเกม'); assert.equal(P[4].st.pv.role, role); assert.equal(P[4].st.me, me); await until(() => !tv.st.sub.includes(me), 'เลิกแทน');
        P[2].send({ t: 'say', i: 1 }); await until(() => tv.says === 1, 'คำพูด');
      }
      P.forEach(c => { c.auto = true; play(c); });
      await until(() => tv.st.p?.ph === 'over', 'จบเกม', 25000).catch(e => { const p = tv.st.p; console.log('ค้างที่', p.ph, 'q', p.q, 'L', p.L, 'ban', p.ban, 'T', p.T, 'D', p.D, 'n', p.P.length, 'R', p.R, 'off', tv.st.off, 'sub', tv.st.sub, P.map(c => c.st.me + ':' + c.last + ':' + c.st.p.q).join(' ')); throw e; });
      assert(tv.st.p.roles.length === 15 && ['good', 'evil'].includes(tv.st.p.win)); assert(JSON.stringify(tv.st).length < 12000);
      tv.send({ t: 'again' }); await until(() => tv.st.lobby, 'กลับล็อบบี้');
    }
    assert(P.reduce((s, c) => s + (c.used || 0), 0) > 5);
    // หัวห้องหาย สิทธิ์ต้องส่งต่อ
    tv.ws.close(); await until(() => P.some(c => c.st.host), 'ส่งต่อหัวห้อง');
    console.log('เซิร์ฟเวอร์ผ่านทุกข้อ ข้อความสถานะที่ตรวจ', seen); process.exitCode = 0;
  } catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); setTimeout(() => process.exit(), 50); }
})();
