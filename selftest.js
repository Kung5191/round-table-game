// ตรวจหลังติดตั้งบน Render: ต่อเข้าเกมผ่านที่อยู่สาธารณะเหมือนผู้เล่นจริง แล้วรายงานผลใน log
'use strict';
const { WebSocket } = require('ws'), check = require('./selfcheck.js');
const dial = url => (hear, fail) => new Promise((ok, no) => { const ws = new WebSocket(url); ws.on('open', () => ok({ send: t => ws.readyState === 1 && ws.send(t), end: () => ws.terminate() })); ws.on('message', d => hear(String(d))); ws.on('error', e => { fail(e.message); no(e); }); });

module.exports = async function selftest(base, tries = 8, gap = 15000) {
  for (let i = 1; i <= tries; i++) {
    await new Promise(r => setTimeout(r, gap));
    try { console.log(`ตรวจระบบห้องผ่าน ${base}: ผ่าน (2 เครื่อง การ์ดระดับง่าย สติกเกอร์ หลุดแล้วกลับได้, ${await check(dial(base.replace(/^http/, 'ws') + '/ws'))} ms)`); return true; } catch (e) { console.log(`ตรวจระบบห้องครั้งที่ ${i}: ยังไม่ผ่าน (${e.message})`); }
  }
  return false;
};
