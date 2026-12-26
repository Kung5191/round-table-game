// เซิร์ฟเวอร์ห้องเกม: เก็บบทบาทลับไว้ที่นี่ แล้วส่งให้ผู้เล่นแต่ละคนเฉพาะข้อมูลที่คนนั้นควรเห็น
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { WebSocketServer } = require('ws');
const E = require('./public/engine.js');

const PORT = Number(process.env.PORT) || 3000;
const BOT_MS = Number(process.env.BOT_MS) || 900;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
const MAX_ROOMS = 300, MAX_LINKS = 40;

// ---------------- ไฟล์หน้าเว็บ ----------------
const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('ok'); return; }
  if (p === '/') p = '/index.html';
  const file = path.join(PUB, p);
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(404).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('ไม่พบหน้านี้'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' }).end(data);
  });
});

function lanUrl() {
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list) if (a.family === 'IPv4' && !a.internal) return `http://${a.address}:${PORT}`;
  return '';
}

// ---------------- ห้อง ----------------
const rooms = new Map();
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // ไม่มีตัวที่อ่านสับสน
const BOTS = ['ทองอิน', 'มะลิ', 'ก้อนเมฆ', 'ขนุน', 'ตะวัน', 'ใบบัว', 'ภูผา', 'กะทิ', 'ต้นกล้า', 'ฟ้าใส', 'ลูกหว้า', 'ปลาวาฬ', 'น้ำหวาน', 'ไม้เอก'];

function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += ALPHA[Math.floor(Math.random() * ALPHA.length)];
    if (!rooms.has(c)) return c;
  }
}
const cleanName = s => String(s || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 12);
function freeName(room, name) {
  const used = new Set(room.seats.map(s => s.n));
  if (!used.has(name)) return name;
  for (let i = 2; ; i++) { const t = name.slice(0, 10) + i; if (!used.has(t)) return t; }
}

const online = (room, cid) => [...room.links].some(w => w.cid === cid);
const isHost = (room, ws) => ws.cid === room.host;

function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
const fail = (ws, code) => send(ws, { t: 'err', code });

function push(room) {
  room.at = Date.now();
  const base = {
    t: 's', code: room.code, n: room.seats.length, screens: [...room.links].filter(w => !room.seats.some(s => s.cid === w.cid)).length,
    off: room.seats.map((s, i) => (!s.b && !online(room, s.cid) ? i : -1)).filter(i => i >= 0),
    sub: room.seats.map((s, i) => (s.sub ? i : -1)).filter(i => i >= 0),
    hostSeat: room.seats.findIndex(s => s.cid === room.host),
  };
  if (room.G) { base.p = E.pub(room.G); base.d = room.draft; }
  else base.lobby = { P: room.seats.map(s => ({ n: s.n, b: s.b })), o: room.o };
  for (const ws of room.links) {
    const me = room.seats.findIndex(s => s.cid === ws.cid);
    send(ws, { ...base, me, host: isHost(room, ws), pv: room.G && me >= 0 ? E.priv(room.G, me) : null });
  }
}

const refit = room => {
  const n = room.seats.length;
  room.o = E.cleanOptions(n, room.auto ? E.recommend(n) : room.o);
};

// บอทเล่นทีละตัว ให้คนอ่านทัน
function bots(room) {
  clearTimeout(room.timer);
  const G = room.G;
  if (!G || G.ph === 'over') return;
  const mine = room.seats.map((s, i) => (s.b || s.sub ? i : -1)).filter(i => i >= 0);
  if (!mine.length) return;
  // ผู้นำเป็นบอท: เว้นเวลาให้คนที่มีพลังได้ใช้ก่อน
  const human = room.seats.some((s, i) => !mine.includes(i) && E.powerState(G, i) === '');
  const slow = G.ph === 'propose' && mine.includes(G.L) && human ? 9 : ['propose', 'lady', 'ladysee', 'stab'].includes(G.ph) ? 2 : 0.35;
  room.timer = setTimeout(() => {
    if (room.G !== G) return;
    const a = E.step(G, mine);
    if (!a) return;
    const q = G.q;
    E.apply(G, a.i, a.k, a.v);
    if (G.q !== q) room.draft = [];
    push(room); bots(room);
  }, BOT_MS * slow * (0.7 + Math.random() * 0.6));
}

function attach(room, ws) {
  // เปิดซ้ำจากเครื่องเดิม: ใช้หน้าต่างล่าสุด
  for (const w of [...room.links]) if (w.cid === ws.cid) { room.links.delete(w); w.room = null; send(w, { t: 'moved' }); }
  room.links.add(ws); ws.room = room;
  const s = room.seats.find(x => x.cid === ws.cid);
  if (s) s.sub = false;
  if (!room.host) room.host = ws.cid;
}
function detach(ws) {
  const room = ws.room;
  if (!room) return;
  ws.room = null; room.links.delete(ws);
  push(room);
  const cid = ws.cid;
  // หลุดนานเกิน 60 วินาที: ออกจากล็อบบี้ และส่งต่อสิทธิ์หัวห้อง
  setTimeout(() => {
    if (!rooms.has(room.code) || online(room, cid)) return;
    if (!room.G) { room.seats = room.seats.filter(s => s.cid !== cid); refit(room); }
    if (room.host === cid) {
      const w = [...room.links].find(x => room.seats.some(s => s.cid === x.cid)) || [...room.links][0];
      if (w) room.host = w.cid;
    }
    push(room);
  }, Number(process.env.GRACE_MS) || 60000).unref();
}

const handlers = {
  create(ws, m) {
    if (rooms.size >= MAX_ROOMS) return fail(ws, 'busy');
    if (!m.tv && !cleanName(m.name)) return fail(ws, 'name');
    if (ws.room) detach(ws);
    const room = { code: newCode(), host: ws.cid, seats: [], links: new Set(), o: {}, auto: true, G: null, draft: [], timer: null, at: Date.now() };
    rooms.set(room.code, room);
    if (!m.tv) room.seats.push({ cid: ws.cid, n: cleanName(m.name), b: 0 });
    refit(room); attach(room, ws); push(room);
  },
  join(ws, m) {
    const room = rooms.get(String(m.code || '').toUpperCase());
    if (!room) { ws.miss = (ws.miss || 0) + 1; fail(ws, 'noroom'); if (ws.miss > 20) ws.close(); return; }
    if (ws.room && ws.room !== room) detach(ws);
    if (room.links.size >= MAX_LINKS) return fail(ws, 'busy');
    const seated = room.seats.some(s => s.cid === ws.cid);
    if (!seated && !m.tv) {
      if (room.G) return fail(ws, 'started');
      if (room.seats.length >= E.MAX) return fail(ws, 'full');
      if (!cleanName(m.name)) return fail(ws, 'name');
      room.seats.push({ cid: ws.cid, n: freeName(room, cleanName(m.name)), b: 0 });
      refit(room);
    }
    attach(room, ws); push(room); bots(room);
  },
  leave(ws) {
    const room = ws.room;
    if (!room) return;
    if (!room.G) { room.seats = room.seats.filter(s => s.cid !== ws.cid); refit(room); }
    detach(ws);
    send(ws, { t: 'left' });
  },
  act(ws, m) {
    const room = ws.room, G = room && room.G;
    if (!G || m.q !== G.q) return; // คำสั่งของขั้นก่อนหน้า
    const me = room.seats.findIndex(s => s.cid === ws.cid);
    if (m.k === 'next' ? (me < 0 && !isHost(room, ws)) : me < 0) return;
    const q = G.q;
    if (E.apply(G, me, m.k, m.v)) { if (G.q !== q) room.draft = []; push(room); bots(room); }
  },
  draft(ws, m) {
    const room = ws.room, G = room && room.G;
    if (!G || G.ph !== 'propose' || room.seats[G.L].cid !== ws.cid || !Array.isArray(m.v)) return;
    room.draft = [...new Set(m.v)].filter(i => Number.isInteger(i) && i >= 0 && i < G.P.length).slice(0, E.MAX);
    push(room);
  },
  say(ws, m) { // คำพูดสวมบทบนโต๊ะ
    const room = ws.room, now = Date.now();
    if (!room || !room.G || !Number.isInteger(m.i) || m.i < 0 || m.i > 5 || now - (ws.said || 0) < 1200) return;
    const seat = room.seats.findIndex(s => s.cid === ws.cid);
    if (seat < 0) return;
    ws.said = now;
    for (const w of room.links) send(w, { t: 'say', seat, i: m.i });
  },
  opt(ws, m) {
    const room = ws.room;
    if (!room || room.G || !isHost(room, ws) || !m.o) return;
    room.auto = false; room.o = E.cleanOptions(room.seats.length, m.o); push(room);
  },
  auto(ws) { const room = ws.room; if (room && !room.G && isHost(room, ws)) { room.auto = true; refit(room); push(room); } },
  bot(ws) {
    const room = ws.room;
    if (!room || room.G || !isHost(room, ws) || room.seats.length >= E.MAX) return;
    const used = new Set(room.seats.map(s => s.n));
    room.seats.push({ cid: null, n: BOTS.find(b => !used.has(b)) || freeName(room, 'บอท'), b: 1 });
    refit(room); push(room);
  },
  kick(ws, m) {
    const room = ws.room, s = room && room.seats[m.i];
    if (!s || room.G || !isHost(room, ws) || s.cid === ws.cid) return;
    room.seats.splice(m.i, 1); refit(room);
    for (const w of [...room.links]) if (s.cid && w.cid === s.cid) { room.links.delete(w); w.room = null; send(w, { t: 'kicked' }); }
    push(room);
  },
  move(ws, m) {
    const room = ws.room, a = m.i, b = m.i + (m.d < 0 ? -1 : 1);
    if (!room || room.G || !isHost(room, ws) || !room.seats[a] || !room.seats[b]) return;
    [room.seats[a], room.seats[b]] = [room.seats[b], room.seats[a]]; push(room);
  },
  start(ws) {
    const room = ws.room;
    if (!room || room.G || !isHost(room, ws)) return;
    if (room.seats.length < E.MIN) return fail(ws, 'few');
    room.seats.forEach(s => { s.sub = false; });
    room.G = E.create(room.seats, room.o); room.draft = [];
    push(room); bots(room);
  },
  again(ws) {
    const room = ws.room;
    if (!room || !room.G || !isHost(room, ws)) return;
    clearTimeout(room.timer); room.G = null; room.draft = [];
    room.seats = room.seats.filter(s => s.b || online(room, s.cid));
    refit(room); push(room);
  },
  sub(ws, m) { // ให้บอทเล่นแทนคนที่หลุด จนกว่าเจ้าตัวจะกลับมา
    const room = ws.room, s = room && room.seats[m.i];
    if (!s || !room.G || !isHost(room, ws) || s.b || online(room, s.cid)) return;
    s.sub = true; push(room); bots(room);
  },
};

// ---------------- การเชื่อมต่อ ----------------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
wss.on('connection', (ws, req) => {
  ws.alive = true; ws.tokens = 150; ws.last = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => detach(ws));
  ws.on('message', raw => {
    ws.alive = true;
    const now = Date.now();
    ws.tokens = Math.min(150, ws.tokens + (now - ws.last) / 25); ws.last = now;
    if (ws.tokens < 1) return;
    ws.tokens--;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'p') return;
    if (m.t === 'hi') {
      if (ws.cid || typeof m.cid !== 'string' || !/^[a-z0-9]{20,40}$/.test(m.cid)) return;
      ws.cid = m.cid;
      const local = /^(localhost|127\.|\[::1\])/.test(req.headers.host || '');
      send(ws, { t: 'hi', url: local ? lanUrl() : '' });
      return;
    }
    if (ws.cid && Object.hasOwn(handlers, m.t)) handlers[m.t](ws, m);
  });
});

setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  for (const [c, r] of rooms) {
    const idle = Date.now() - r.at;
    if ((!r.links.size && idle > 30 * 60e3) || idle > 6 * 3600e3) { clearTimeout(r.timer); for (const w of r.links) w.room = null; rooms.delete(c); }
  }
}, 30000).unref();

server.listen(PORT, () => {
  console.log(`\nศึกโต๊ะกลมพร้อมแล้ว\n  เครื่องนี้:            http://localhost:${PORT}`);
  const site = process.env.RENDER_EXTERNAL_URL;
  if (site) { require('./selftest.js')(site); return; }
  const l = lanUrl();
  if (l) console.log(`  เครื่องอื่นใน Wi-Fi:   ${l}\n`);
});
