// เซิร์ฟเวอร์แบบ Cloudflare: ไฟล์หน้าเว็บส่งจาก Static Assets ระบบห้องทั้งหมดอยู่ใน Durable Object ตัวเดียว (Hub)
// ตัวเดียวเปิดทั้งวันก็ไม่เกินโควตาฟรี (128 MB × 24 ชม. = 10,800 จาก 13,000 GB-s ต่อวัน)  กติกาห้องอยู่ใน rooms.js ใช้ร่วมกับ server.js
import { DurableObject } from 'cloudflare:workers';
import hubOf from '../rooms.js';
import check from '../selfcheck.js';

const SAVE_MS = 4000, MAX_SAVES = 60000; // บันทึกห้องถี่สุดทุก 4 วินาที และหยุดก่อนถึงโควตาเขียนฟรี 100,000 ครั้งต่อวัน
const DEAD_MS = 75000; // เครื่องผู้เล่นส่งชีพจรทุก 12 วินาที (แท็บที่ซ่อนอยู่ราวนาทีละครั้ง) เงียบเกินนี้ถือว่าสายขาด

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.links = new Set(); this.timers = new Map(); this.saves = 0; this.day = 0; this.tick = null;
    const uid = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');
    this.hub = hubOf({ env, uid, store: { save: room => this.save(room), drop: code => this.drop(code) } });
    // เริ่มใหม่ (อัปเดตเวอร์ชัน หรือ Cloudflare ย้ายเครื่อง): เปิดห้องที่เก็บไว้กลับมา ผู้เล่นต่อใหม่แล้วได้ที่นั่งเดิม
    ctx.blockConcurrencyWhile(async () => {
      for (const [k, v] of await ctx.storage.list({ prefix: 'r:' })) {
        try { const x = JSON.parse(v); if (this.hub.stale(x.at, true)) await ctx.storage.delete(k); else this.hub.revive(x); } catch (e) { console.log('เปิดห้องกลับไม่ได้', k, e.message); await ctx.storage.delete(k); }
      }
    });
  }
  save(room) {
    if (this.timers.has(room.code)) return;
    this.timers.set(room.code, setTimeout(() => {
      this.timers.delete(room.code); if (this.hub.rooms.get(room.code) !== room) return;
      const d = Math.floor(Date.now() / 864e5); if (d !== this.day) { this.day = d; this.saves = 0; } if (++this.saves > MAX_SAVES) return;
      if (room.seats.some(s => !s.b) || room.links.size) this.ctx.storage.put('r:' + room.code, JSON.stringify(this.hub.pack(room))); else this.ctx.storage.delete('r:' + room.code);
    }, SAVE_MS));
  }
  drop(code) { clearTimeout(this.timers.get(code)); this.timers.delete(code); this.ctx.storage.delete('r:' + code); }
  // ทุกครึ่งนาทีระหว่างที่มีคนต่ออยู่: ปิดสายที่เงียบไปแล้ว และเก็บห้องเก่า
  sweep() {
    const now = Date.now();
    for (const l of [...this.links]) if (now - l.last > DEAD_MS) l.end(1001);
    this.hub.sweep();
    if (!this.links.size) { clearInterval(this.tick); this.tick = null; }
  }
  fetch() {
    const { 0: client, 1: ws } = new WebSocketPair(); ws.accept();
    const { hub, links } = this;
    const link = {
      readyState: 1,
      send(t) { try { ws.send(t); } catch { this.end(1011); } },
      end(code) { if (this.readyState !== 1) return; this.readyState = 3; links.delete(this); try { ws.close(code); } catch { /* ปิดไปแล้ว */ } hub.shut(this); },
      close() { this.end(1000); },
    };
    links.add(link); hub.open(link); this.tick ||= setInterval(() => this.sweep(), 30000);
    ws.addEventListener('message', e => { if (typeof e.data === 'string' && e.data.length <= 65536) hub.hear(link, e.data); });
    ws.addEventListener('close', () => link.end(1000));
    ws.addEventListener('error', () => link.end(1011));
    return new Response(null, { status: 101, webSocket: client });
  }
}

// Safari ขอวิดีโอทีละช่วงเสมอ แต่ Static Assets ส่งให้ทั้งไฟล์ จึงตัดช่วงเอง
let film = null;
async function video(req, env, url) {
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!r || !(r[1] || r[2])) return env.ASSETS.fetch(req);
  if (film?.path !== url.pathname) { const a = await env.ASSETS.fetch(new Request(url)); if (!a.ok) return a; film = { path: url.pathname, buf: await a.arrayBuffer(), type: a.headers.get('content-type'), etag: a.headers.get('etag') }; }
  const n = film.buf.byteLength, from = r[1] ? Number(r[1]) : Math.max(0, n - Number(r[2])), to = r[1] && r[2] ? Math.min(n - 1, Number(r[2])) : n - 1;
  const head = { 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=3600', 'content-type': film.type || 'video/mp4', etag: film.etag || '' };
  if (from > to) return new Response(null, { status: 416, headers: { ...head, 'content-range': `bytes */${n}` } });
  return new Response(new Uint8Array(film.buf, from, to - from + 1), { status: 206, headers: { ...head, 'content-range': `bytes ${from}-${to}/${n}` } });
}

// /selftest: ต่อเข้าห้องสองเครื่องผ่าน WebSocket จริงบน Cloudflare แล้วบอกผล  จำผลไว้หนึ่งนาที กันคนกดรัว
const room = env => env.HUB.get(env.HUB.idFromName('main'), { locationHint: 'apac' });
let last = null;
async function selftest(env) {
  if (last && Date.now() - last.at < 60000) return last.text;
  const dial = async (hear, fail) => {
    const ws = (await room(env).fetch('https://hub/ws', { headers: { upgrade: 'websocket' } })).webSocket; if (!ws) throw Error('ต่อ WebSocket ไม่ได้');
    ws.accept(); ws.addEventListener('message', e => hear(e.data)); ws.addEventListener('error', () => fail('สายขาด')); return { send: t => ws.send(t), end: () => ws.close(1000) };
  };
  let text; try { text = `ผ่าน (2 เครื่อง การ์ดระดับง่าย สติกเกอร์ หลุดแล้วกลับได้, ${await check(dial)} ms)`; } catch (e) { text = `ไม่ผ่าน: ${e.message}`; }
  last = { at: Date.now(), text }; return text;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (p === '/ws') {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('ต้องต่อด้วย WebSocket', { status: 426 });
      return room(env).fetch(req); // ห้องอยู่ใกล้ผู้เล่นในเอเชีย
    }
    if (p === '/healthz') return new Response('ok', { headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });
    if (p === '/selftest') return new Response(await selftest(env), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
    if (p === '/tv') { url.pathname = '/'; return env.ASSETS.fetch(new Request(url, req)); } // จอกลาง ใช้หน้าเดียวกัน
    if (p === '/tv/') return Response.redirect(url.origin + '/tv', 302);
    if (p.endsWith('.mp4')) return video(req, env, url);
    return env.ASSETS.fetch(req);
  },
};
