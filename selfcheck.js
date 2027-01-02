// บทตรวจระบบห้อง: สองเครื่อง การ์ดระดับง่าย สติกเกอร์ หลุดแล้วกลับได้  ใช้ร่วมกันโดย selftest.js (Render) และหน้า /selftest (Cloudflare)
'use strict';
const { LEVEL } = require('./public/engine.js');

// connect(hear, fail) ต่อสายแล้วคืน { send(ข้อความ), end() }  ส่งได้ทันทีหลังต่อเสร็จ
function client(connect, id, first) {
  const c = { st: null, err: '', cid: typeof id === 'string' && id.length > 9 ? id : 'selftest' + id + Math.random().toString(36).slice(2).padEnd(14, '0').slice(0, 14) }; let link = null;
  c.send = m => link?.send(JSON.stringify(m)); c.end = () => { link?.end(); link = null; };
  connect(raw => { const m = JSON.parse(raw); if (m.t === 's') c.st = m; if (m.t === 'err') c.err = m.code; if (m.t === 'say') c.said = m; }, e => { c.err = e; }).then(l => { link = l; c.send({ t: 'hi', cid: c.cid }); c.send(first); }, e => { c.err = e.message; });
  return c;
}
const until = async (what, f, ...clients) => {
  for (let i = 0; i < 100; i++) { const v = f(); if (v) return v; const bad = clients.find(c => c.err); if (bad) throw new Error(what + ': ' + bad.err); await new Promise(r => setTimeout(r, 100)); }
  throw new Error(what + ': รอนานเกินไป');
};

module.exports = async function check(connect) {
  const t0 = Date.now();
  const tv = client(connect, 'a', { t: 'create', tv: true });
  let me;
  try {
    const code = (await until('สร้างห้อง', () => tv.st, tv)).code;
    me = client(connect, 'b', { t: 'join', code, name: 'ตรวจระบบ' });
    await until('เข้าห้องจากเครื่องที่สอง', () => me.st && tv.st.n === 1, me, tv);
    me.send({ t: 'rdy', v: true }); await until('กดพร้อมเล่น', () => tv.st.lobby.P[0].r === 1, me, tv);
    for (let i = 0; i < 4; i++) tv.send({ t: 'bot' });
    await until('เพิ่มบอท', () => tv.st.n === 5, tv);
    // ระดับง่ายต้องมีการ์ดในมือ และสติกเกอร์ต้องไปถึงเครื่องอื่น
    tv.send({ t: 'opt', o: { ...tv.st.lobby.o, ...LEVEL[0], len: 5 } }); await until('ตั้งระดับง่าย', () => tv.st.lobby.o.classic, tv);
    tv.send({ t: 'start' });
    await until('รับบทบาทลับ', () => me.st.pv && me.st.pv.role && tv.st.p, me, tv);
    if (tv.st.pv) throw new Error('จอกลางต้องไม่เห็นข้อมูลลับ');
    if (!me.st.pv.hand || me.st.pv.hand.length !== 3) throw new Error('ระดับง่ายต้องได้การ์ดเริ่มเกม 3 ใบ');
    me.send({ t: 'say', i: 9 }); await until('ส่งสติกเกอร์', () => tv.said && tv.said.i === 9 && tv.said.seat === 0, me, tv);
    // หลุดแล้วต่อใหม่ ต้องได้ที่นั่งและบทบาทเดิม
    const { role } = me.st.pv, cid = me.cid; me.end();
    await until('เห็นว่าหลุด', () => tv.st.off.length === 1, tv);
    me = client(connect, cid, { t: 'join', code });
    await until('กลับเข้าเกม', () => me.st && me.st.pv && !tv.st.off.length, me, tv);
    if (me.st.pv.role !== role) throw new Error('กลับมาแล้วบทบาทไม่ตรง');
    tv.send({ t: 'again' });
    await until('จบรอบ', () => tv.st.lobby, tv);
    return Date.now() - t0;
  } finally { for (const c of [me, tv]) if (c) { c.send({ t: 'leave' }); setTimeout(() => c.end(), 300); } }
};
