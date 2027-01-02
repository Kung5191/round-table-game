// ห้องรอ (พร้อมเล่น) และนาฬิกา: เริ่มนับเมื่อทุกคนเห็นหน้าการ์ด ขอเวลาเพิ่ม ไม่จับเวลา
// ตรวจแบบ Cloudflare: WRANGLER=<ที่อยู่โปรแกรม wrangler> node test/clock.test.js
const assert = require('assert'), { spawn } = require('child_process'), WebSocket = require('ws'), E = require('../public/engine.js');
const CF = process.env.WRANGLER, STATE = CF && require('fs').mkdtempSync(require('os').tmpdir() + '/oaths-'), PORT = 3998, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, m, ms = 15000) => { for (let i = 0; i < ms / 10; i++) { const v = f(); if (v) return v; await wait(10); } throw new Error('รอนานเกินไป: ' + m); };
function client(name, first, cid = Array.from({ length: 30 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('')) {
  const c = { cid, st: null, errs: [] }; c.ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  c.send = m => c.ws.readyState === 1 && c.ws.send(JSON.stringify(m)); c.act = (k, v) => c.send({ t: 'act', q: c.st.p.q, k, v });
  c.ws.on('open', () => { c.send({ t: 'hi', cid }); c.send({ name, ...first }); });
  c.ws.on('message', raw => { const m = JSON.parse(raw); if (m.t === 's') c.st = m; if (m.t === 'err') c.errs.push(m.code); });
  return c;
}
(async () => {
  const boot = () => (CF
    ? spawn(CF, ['dev', '--port', PORT, '--ip', '127.0.0.1', '--persist-to', STATE, '--var', 'BOT_MS:5'], { cwd: __dirname + '/..', stdio: ['ignore', 'ignore', 'inherit'], detached: true })
    : spawn(process.execPath, ['server.js'], { cwd: __dirname + '/..', env: { ...process.env, PORT, SNAP_KEY: 'test', BOT_MS: 5 }, stdio: ['ignore', 'ignore', 'inherit'] }));
  const srv = boot(), kill = () => { try { if (CF) process.kill(-srv.pid, 'SIGKILL'); else srv.kill('SIGTERM'); } catch { /* ปิดแล้ว */ } };
  try {
    for (let i = 0; i < 300; i++) { try { if (await (await fetch(`http://127.0.0.1:${PORT}/healthz`)).text() === 'ok') break; } catch { /* ยังไม่เปิด */ } await wait(100); }
    const P = [client('หัวห้อง', { t: 'create', lv: 3, len: 5, tm: 1, story: false })]; const code = (await until(() => P[0].st, 'สร้างห้อง')).code, H = P[0];
    for (let i = 1; i < 5; i++) { P.push(client('คน' + i, { t: 'join', code })); await until(() => H.st.lobby.P.length === i + 1, 'เข้าห้อง'); }
    assert.equal(H.st.lobby.o.tm, 1, 'เวลาที่เลือกตอนสร้างห้องอยู่ต่อเมื่อมีคนเข้า'); assert.equal(E.level(H.st.lobby.o), 3);
    // พร้อมเล่น: เห็นทั้งห้อง กดยกเลิกได้ บอทนับว่าพร้อม
    assert(H.st.lobby.P.every(x => !x.r)); P[2].send({ t: 'rdy', v: true }); await until(() => H.st.lobby.P[2].r === 1, 'พร้อม'); P[2].send({ t: 'rdy', v: false }); await until(() => !H.st.lobby.P[2].r, 'ยกเลิกพร้อม'); P[2].send({ t: 'rdy', v: true }); P[3].send({ t: 'rdy', v: true });
    await until(() => H.st.lobby.P.filter(x => x.r).length === 2, 'พร้อมสองคน'); H.send({ t: 'bot' }); await until(() => H.st.lobby.P[5]?.r === 1, 'บอทพร้อมเสมอ'); H.send({ t: 'kick', i: 5 }); await until(() => H.st.lobby.P.length === 5, 'เอาบอทออก'); assert.equal(H.st.lobby.o.tm, 1);
    P[1].send({ t: 'opt', o: { ...H.st.lobby.o, tm: 2 } }); await wait(80); assert.equal(H.st.lobby.o.tm, 1, 'คนที่ไม่ใช่หัวห้องตั้งเวลาไม่ได้');
    H.send({ t: 'opt', o: { ...H.st.lobby.o, tm: 0 } }); await until(() => H.st.lobby.o.tm === 0, 'หัวห้องเปลี่ยนเวลา');
    const begin = async () => { H.send({ t: 'start' }); await until(() => P.every(c => c.st.p?.ph === 'reveal'), 'เริ่มเกม'); P.forEach(c => c.act('ready')); await until(() => P.every(c => c.st.p.ph === 'power'), 'ช่วงพลัง'); };
    await begin();
    // ยังไม่จับเวลาจนทุกคนเห็นหน้าการ์ด
    assert.equal(H.st.hold, 1); assert.equal(H.st.left, 0); const s = E.allow({ ...H.st.p, hand: [] }) * 1000; assert(s >= 75000, 'เวลาช่วงพลังต้องพออ่าน');
    for (const c of P.slice(0, 4)) c.send({ t: 'seen', q: c.st.p.q }); await wait(120); assert.equal(H.st.hold, 1, 'ยังขาดหนึ่งคน'); H.send({ t: 'seen', q: 999 }); P[1].send({ t: 'more' }); await wait(60); assert.equal(H.st.hold, 1); assert.equal(H.st.mo, 0);
    P[4].send({ t: 'seen', q: P[4].st.p.q }); await until(() => H.st.hold === 0 && H.st.left > 0, 'เริ่มจับเวลา'); assert(Math.abs(H.st.left - s) < 1500, `เวลา ${H.st.left} ควรเป็น ${s}`);
    // ขอเวลาเพิ่ม: รวมทั้งโต๊ะ 3 ครั้ง คนที่ตอบแล้วขอไม่ได้ ไม่บอกว่าใครขอ
    P[4].act('pass'); await until(() => H.st.p.D.length === 1, 'ตอบหนึ่งคน'); P[4].send({ t: 'more' }); await wait(80); assert.equal(H.st.mo, 0, 'คนที่ตอบแล้วขอไม่ได้');
    const l0 = H.st.left; for (let i = 0; i < 5; i++) { P[i % 4].send({ t: 'more' }); await wait(40); } assert.equal(H.st.mo, 3); assert(H.st.left > l0 + 88000 && H.st.left < l0 + 92000, 'เพิ่มครั้งละ 30 วินาที'); assert(!('moreBy' in H.st));
    H.send({ t: 'rush' }); await wait(60); assert.equal(H.st.p.ph, 'power', 'กดข้ามได้เฉพาะห้องที่ไม่จับเวลา');
    P.slice(0, 4).forEach(c => c.act('pass')); await until(() => H.st.p.ph !== 'power', 'ตอบครบไปต่อทันที');
    H.send({ t: 'again' }); await until(() => H.st.lobby, 'กลับห้องรอ'); assert(H.st.lobby.P.every(x => !x.r), 'เริ่มใหม่ต้องกดพร้อมอีกครั้ง');
    // คนที่หลุดไม่ทำให้นาฬิกาค้าง
    await begin(); P.slice(0, 4).forEach(c => c.send({ t: 'seen', q: c.st.p.q })); await wait(80); assert.equal(H.st.hold, 1); P[4].ws.close(); await until(() => H.st.hold === 0 && H.st.left > 0, 'คนสุดท้ายหลุด เริ่มจับเวลาได้');
    P[4] = client('คน4', { t: 'join', code }, P[4].cid); await until(() => P[4].st?.pv, 'กลับเข้าเกม'); H.send({ t: 'again' }); await until(() => P.every(c => c.st.lobby), 'กลับห้องรอ');
    // ไม่จับเวลา: รอจนทุกคนตอบ หัวห้องกดไปต่อได้หลังตัวเองตอบ
    H.send({ t: 'opt', o: { ...H.st.lobby.o, tm: 2 } }); await until(() => H.st.lobby.o.tm === 2, 'ไม่จับเวลา'); await begin(); assert.deepEqual([H.st.hold, H.st.left], [0, 0]);
    H.send({ t: 'rush' }); await wait(80); assert.equal(H.st.p.ph, 'power', 'ต้องตอบเองก่อน'); H.act('pass'); await until(() => H.st.p.D.length === 1, 'หัวห้องตอบ'); P[1].send({ t: 'rush' }); await wait(80); assert.equal(H.st.p.ph, 'power', 'คนอื่นกดข้ามไม่ได้'); H.send({ t: 'rush' }); await until(() => H.st.p.ph === 'propose', 'หัวห้องกดไปต่อ');
    // บอกของในร้านล่วงหน้า ต้องตรงกับที่เปิดขายจริง และทั้งโต๊ะเห็นเหมือนกัน
    for (let n = 0; n < 400 && !(H.st.p.shop && H.st.p.ph === 'power') && H.st.p.ph !== 'over'; n++) {
      const p = H.st.p, q = p.q; if (p.nx) { H.nx = p.nx; P.forEach(c => assert.deepEqual(c.st.p.nx, c.st.p.q === q ? p.nx : c.st.p.nx)); }
      for (const c of P) { const me = c.st.me; if (c.st.p.q !== q) continue; if (p.ph === 'power') c.act('pass'); else if (p.ph === 'propose' && p.L === me) c.act('team', [...Array(5).keys()].filter(i => !p.ban.includes(i)).slice(0, p.z)); else if (p.ph === 'vote') c.act('vote', 1); else if (p.ph === 'quest') p.T.includes(me) ? c.act('card', 1) : c.act('keep'); else if (['voted', 'result'].includes(p.ph) && !me) c.act('next'); else if (p.ph === 'gift' && p.giver === me) c.act('gift', [(me + 1) % 5]); }
      await wait(30);
    }
    if (H.st.p.shop) assert.deepEqual(H.st.p.shop.c, H.nx.c, 'ของในร้านตรงกับที่บอกไว้'); else console.log('เกมจบก่อนร้านเปิด');
    console.log('ห้องรอและนาฬิกาผ่านทุกข้อ'); process.exitCode = 0;
  } catch (e) { console.error(e); process.exitCode = 1; } finally { kill(); setTimeout(() => process.exit(), 50); }
})();
