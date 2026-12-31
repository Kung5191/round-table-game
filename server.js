// เซิร์ฟเวอร์ห้องเกม: เก็บบทบาทลับไว้ที่นี่ แล้วส่งให้ผู้เล่นแต่ละคนเฉพาะข้อมูลที่คนนั้นควรเห็น
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const E = require('./public/engine.js');

const PORT = Number(process.env.PORT) || 3000;
const PACE = (Number(process.env.BOT_MS) || 900) / 900; // จังหวะบอท: 1 = เหมือนคน (เวลาอยู่ที่ THINK ใน public/engine.js) ชุดทดสอบใช้ค่าน้อย ๆ
const PUB = path.join(__dirname, 'public');
const TYPES = { '.webmanifest': 'application/manifest+json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };
const MAX_ROOMS = 300, MAX_LINKS = E.MAX + 12;
const GRACE_MS = Number(process.env.GRACE_MS) || 60000; // หลุดนานเท่านี้ บอทเล่นแทนชั่วคราว และส่งต่อสิทธิ์หัวห้อง
const DEAD = { story: Number(process.env.STORY_MS) || 85000, power: Number(process.env.POWER_MS) || 40000, quest: Number(process.env.QUEST_MS) || 60000, gift: Number(process.env.GIFT_MS) || 45000 }; // ขั้นที่ต้องรอทุกคน มีเวลาจำกัด
const OWN = ['stab', 'lady', 'ladysee']; // ขั้นตัดสินสำคัญ บอทไม่เล่นแทนเอง ต้องให้หัวห้องกด

// ---------------- ไฟล์หน้าเว็บ ----------------
const TAGS = new Map(), MEDIA = new Set(['.webp', '.mp3', '.mp4', '.woff2', '.svg']);
function serve(req, res, file, total, tag) {
  const ext = path.extname(file), head = { 'cache-control': MEDIA.has(ext) ? 'public, max-age=3600' : 'no-cache', etag: tag, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' };
  if (String(req.headers['if-none-match'] || '').includes(tag)) { res.writeHead(304, head).end(); return; }
  head['content-type'] = TYPES[ext] || 'application/octet-stream';
  let start = 0, end = total - 1, code = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (r && (r[1] || r[2])) { // Safari ขอวิดีโอทีละช่วงเสมอ
    start = r[1] ? Number(r[1]) : Math.max(0, total - Number(r[2])); end = r[1] && r[2] ? Math.min(end, Number(r[2])) : end;
    if (start > end) { res.writeHead(416, { ...head, 'content-range': `bytes */${total}` }).end(); return; }
    code = 206; head['content-range'] = `bytes ${start}-${end}/${total}`;
  }
  head['content-length'] = total ? end - start + 1 : 0; res.writeHead(code, head);
  if (req.method === 'HEAD' || !total) { res.end(); return; }
  const f = fs.createReadStream(file, { start, end }); f.on('error', () => res.destroy()); res.on('close', () => f.destroy()); f.pipe(res);
}
const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (p === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('ok'); return; }
  if (p === '/' || p === '/tv') p = '/index.html'; // /tv = จอกลาง ใช้หน้าเดียวกัน
  if (p === '/tv/') { res.writeHead(302, { location: '/tv' }).end(); return; }
  const file = path.join(PUB, p);
  if (!file.startsWith(PUB + path.sep)) { res.writeHead(404).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found'); return; }
    // ป้ายตามเนื้อไฟล์: ไฟล์ไม่เปลี่ยน เครื่องผู้เล่นใช้ของที่โหลดไว้แล้วได้เลย  จำป้ายไว้ จะได้ไม่ต้องอ่านวิดีโอทั้งไฟล์ใหม่ทุกครั้งที่ขอบางช่วง
    const key = file + st.mtimeMs + st.size, tag = TAGS.get(key);
    if (tag) return serve(req, res, file, st.size, tag);
    const h = crypto.createHash('sha1'); fs.createReadStream(file).on('data', d => h.update(d)).on('error', () => res.writeHead(500).end()).on('end', () => { const t = `"${h.digest('hex').slice(0, 20)}"`; TAGS.set(key, t); serve(req, res, file, st.size, t); });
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

function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 4; i++) c += ALPHA[Math.floor(Math.random() * ALPHA.length)];
    if (!rooms.has(c)) return c;
  }
}
const cleanName = s => String(s || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 12);
const sex = g => (g === 'm' || g === 'f' ? g : ''); // เพศของจิบิที่ผู้เล่นเลือก ว่าง = สุ่ม
function freeName(room, name) {
  const used = new Set(room.seats.map(s => s.n));
  if (!used.has(name)) return name;
  for (let i = 2; ; i++) { const t = name.slice(0, 10) + i; if (!used.has(t)) return t; }
}

const online = (room, cid) => [...room.links].some(w => w.cid === cid);
// ห้องที่จอกลางเป็นคนเปิด: คนแรกที่เข้ามานั่งสั่งแทนได้ด้วย จอกลางจึงวางไว้เฉย ๆ ได้
const lead = room => { const i = room.seats.findIndex(s => s.cid === room.host); return i >= 0 ? i : room.seats.findIndex(s => !s.b); };
const isHost = (room, ws) => ws.cid === room.host || room.seats[lead(room)]?.cid === ws.cid;
// ใครอนุญาตให้เครื่องใหม่กลับเข้าที่นั่งเดิมได้: หัวห้อง หรือทุกคนในวงถ้าหัวห้องหลุดอยู่
const canGrant = (room, ws) => (online(room, room.host) ? isHost(room, ws) : room.seats.some(s => s.cid === ws.cid));
// บอทเล่นแทนที่นั่งนี้อยู่หรือไม่
const covered = (room, s) => s.sub === true || s.sub === 'auto' && !(room.G && OWN.includes(room.G.ph));

function send(ws, msg) { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); }
const fail = (ws, code) => send(ws, { t: 'err', code });

function push(room) {
  const now = room.at = Date.now(), screens = [...room.links].filter(w => !room.seats.some(s => s.cid === w.cid));
  const base = {
    t: 's', code: room.code, n: room.seats.length, screens: screens.length, ears: screens.filter(w => w.ear).length,
    off: room.seats.map((s, i) => (!s.b && !online(room, s.cid) ? i : -1)).filter(i => i >= 0),
    sub: room.seats.map((s, i) => (covered(room, s) ? i : -1)).filter(i => i >= 0),
    cov: room.G ? room.seats.map((s, i) => [i, s.gone && !s.sub && !s.b ? Math.max(0, s.gone + GRACE_MS - now) : -1]).filter(x => x[1] >= 0) : [],
    left: room.dead ? Math.max(0, room.dead - now) : 0,
    hostSeat: lead(room),
  };
  if (room.G) { base.p = E.pub(room.G); base.d = room.draft; }
  else base.lobby = { P: room.seats.map(s => ({ n: s.n, b: s.b, g: s.g })), o: room.o };
  for (const ws of room.links) {
    const me = room.seats.findIndex(s => s.cid === ws.cid);
    send(ws, { ...base, me, host: isHost(room, ws), asks: room.asks.length && canGrant(room, ws) ? room.asks.map(a => ({ id: a.id, i: a.i, n: room.seats[a.i].n })) : [], pv: room.G && me >= 0 ? E.priv(room.G, me) : null });
  }
}

const refit = room => {
  const n = room.seats.length;
  room.o = { ...(room.auto ? E.fresh(n, E.level(room.o), room.o.len, room.o.step) : E.cleanOptions(n, room.o)), grit: room.o.grit !== false, story: room.story }; // คนเข้าออกแล้ว ระดับความยากและจำนวนรอบยังเป็นตามที่เลือก
};
const newRoom = x => ({ host: null, seats: [], links: new Set(), o: E.fresh(E.MIN), auto: true, story: true, G: null, draft: [], timer: null, at: Date.now(), dead: 0, deadQ: -1, deadT: null, asks: [], snapQ: -1, ...x });

// ---------------- กู้ห้องหลังเซิร์ฟเวอร์รีสตาร์ต ----------------
// ห้องอยู่ในหน่วยความจำ จึงฝากสำเนาเข้ารหัสไว้กับผู้เล่นไม่กี่เครื่อง (เปิดอ่านไม่ได้) เมื่อเซิร์ฟเวอร์กลับมา เครื่องเหล่านั้นส่งคืนให้
const KEY = crypto.scryptSync(process.env.SNAP_KEY || process.env.RENDER_SERVICE_ID || crypto.randomBytes(24).toString('hex'), 'round-table-snap', 32);
function seal(x) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv), d = Buffer.concat([c.update(zlib.deflateRawSync(JSON.stringify(x))), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64');
}
function unseal(t) {
  try {
    const b = Buffer.from(String(t), 'base64'), c = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28));
    return JSON.parse(zlib.inflateRawSync(Buffer.concat([c.update(b.subarray(28)), c.final()]), { maxOutputLength: 1 << 20 }));
  } catch { return null; }
}
function snap(room, all) {
  const G = room.G;
  if (!G || !all && room.snapQ === G.q) return;
  room.snapQ = G.q;
  const d = seal({ code: room.code, host: room.host, seats: room.seats.map(s => ({ cid: s.cid, n: s.n, b: s.b, g: s.g })), o: room.o, auto: room.auto, story: room.story, G, draft: room.draft, at: Date.now() });
  let k = 0;
  for (const ws of [...room.links].sort((a, b) => isHost(room, b) - isHost(room, a))) if (all || k++ < 4) send(ws, { t: 'snap', code: room.code, d });
}

// หลังเกมเปลี่ยน: ส่งสถานะ ฝากสำเนา ให้บอทคิดต่อ และตั้งเวลาของขั้นที่ต้องรอทุกคน
function moved(room, q) {
  const G = room.G;
  if (G && G.q !== q) room.draft = [];
  clock(room); push(room); snap(room); bots(room);
}
function clock(room) {
  const G = room.G, ms = G && (G.ph !== 'quest' || G.hand) && DEAD[G.ph];
  if (!ms) { clearTimeout(room.deadT); room.dead = 0; room.deadQ = -1; return; }
  if (room.deadQ === G.q) return;
  clearTimeout(room.deadT); room.deadQ = G.q; room.dead = Date.now() + ms;
  room.deadT = setTimeout(() => { if (room.G === G && room.deadQ === G.q) hurry(room); }, ms);
}
// หมดเวลา: คนที่ยังไม่ตอบถือว่าดูจบแล้ว หรือยังไม่ใช้พลัง
function hurry(room) {
  const G = room.G, q = G.q;
  for (const i of E.waiting(G)) { if (G.q !== q) break; if (G.ph === 'quest' && G.T.includes(i)) continue; E.apply(G, i, { story: 'ready', quest: 'keep', gift: 'random' }[G.ph] || 'pass'); } // ภารกิจ: เร่งเฉพาะคนนอกทีม
  moved(room, q);
}

// บอทคิดพร้อมกันแล้วทยอยตอบเหมือนคน ผู้นำบอทหยิบคนเข้าทีมทีละคนให้โต๊ะเห็น
function bots(room) {
  clearTimeout(room.timer);
  const G = room.G;
  if (!G || G.ph === 'over') return;
  const mine = room.seats.map((s, i) => (s.b || covered(room, s) ? i : -1)).filter(i => i >= 0);
  if (!mine.length) return;
  // ผู้นำเป็นบอท: เว้นเวลาให้คนที่มีพลังได้ใช้ก่อน
  const pace = room.pace ||= E.pacer(), now = Date.now() / 1000 / PACE, wait = (s, fn) => { room.timer = setTimeout(() => { if (room.G === G) fn(); }, s * 1000 * PACE); };
  const act = a => { const q = G.q; if (E.apply(G, a.i, a.k, a.v) && ['power', 'bid'].includes(a.k)) pace.again(a.i, Date.now() / 1000 / PACE); moved(room, q); };
  const human = G.V > 0 && room.seats.some((s, i) => !mine.includes(i) && online(room, s.cid) && E.powerState(G, i) === '');
  // ฉากคั่นที่ทุกเครื่องกำลังดูอยู่ บอทเริ่มคิดหลังจากนั้น
  const lag = G.ph === 'quest' ? 3 : G.ph === 'gift' ? 2 : !G.V && (G.ph === 'power' || G.ph === 'propose' && G.o.classic) ? (G.R ? 3 : 5) : 0;
  if (G.ph === 'propose' && mine.includes(G.L)) {
    const l = pace.lead(G, now, lag + (human ? 3 : 0), () => E.step(G, mine)); if (!l) return;
    if (l.act) return act(l.act);
    if (l.pick) { room.draft = l.pick; push(room); return bots(room); }
    return wait(l.wait, () => bots(room));
  }
  const n = pace.next(G, mine, now, lag);
  wait(n ? n.wait : 1.2, () => { const a = E.step(G, n ? [n.i] : mine); if (a) act(a); });
}

function attach(room, ws) {
  // เปิดซ้ำจากเครื่องเดิม: ใช้หน้าต่างล่าสุด
  for (const w of [...room.links]) if (w.cid === ws.cid) { room.links.delete(w); w.room = null; send(w, { t: 'moved' }); }
  room.links.add(ws); ws.room = room;
  const s = room.seats.find(x => x.cid === ws.cid);
  if (s) { s.sub = false; s.gone = 0; }
  room.asks = room.asks.filter(a => a.ws !== ws && (!s || room.seats[a.i] !== s)); ws.ask = null;
  if (!room.host) room.host = ws.cid;
}
// หลุดนานเกินกำหนด: ออกจากล็อบบี้ บอทเล่นแทนระหว่างเกม และส่งต่อสิทธิ์หัวห้อง
function lapse(room, cid, seat, t) {
  setTimeout(() => {
    if (rooms.get(room.code) !== room || online(room, cid)) return;
    if (seat && (seat.gone > t || seat.cid !== cid)) return; // กลับมาแล้วหลุดอีกรอบ ให้รอบหลังจัดการ
    if (!room.G) { room.seats = room.seats.filter(s => s.cid !== cid); refit(room); }
    else if (seat && !seat.sub && room.links.size) seat.sub = 'auto';
    if (room.host === cid) {
      const w = [...room.links].find(x => room.seats.some(s => s.cid === x.cid)) || [...room.links][0];
      if (w) room.host = w.cid;
    }
    push(room); bots(room);
  }, GRACE_MS).unref();
}
function detach(ws) {
  const room = ws.room;
  if (!room) return;
  ws.room = null; room.links.delete(ws);
  const cid = ws.cid, seat = room.seats.find(s => s.cid === cid), t = Date.now();
  if (seat && !online(room, cid)) seat.gone = t;
  push(room);
  lapse(room, cid, seat, t);
}

const handlers = {
  create(ws, m) {
    if (rooms.size >= MAX_ROOMS) return fail(ws, 'busy');
    if (!m.tv && !cleanName(m.name)) return fail(ws, 'name');
    if (ws.room) detach(ws);
    const room = newRoom({ code: newCode(), host: ws.cid, o: E.fresh(E.MIN, m.lv, m.len, !!m.step), story: m.story !== false });
    rooms.set(room.code, room);
    if (!m.tv) room.seats.push({ cid: ws.cid, n: cleanName(m.name), b: 0, g: sex(m.g) });
    refit(room); attach(room, ws); push(room);
  },
  join(ws, m) {
    const room = rooms.get(String(m.code || '').toUpperCase());
    if (!room) { ws.miss = (ws.miss || 0) + 1; fail(ws, 'noroom'); if (ws.miss > 20) ws.close(); return; }
    if (ws.room && ws.room !== room) detach(ws);
    if (room.links.size >= MAX_LINKS) return fail(ws, 'busy');
    const seated = room.seats.some(s => s.cid === ws.cid);
    if (!seated && !m.tv) {
      if (room.G) { // เกมเริ่มแล้ว: ถ้ามีที่นั่งที่หลุดอยู่ ให้เลือกว่าเป็นใคร แล้วขอให้หัวห้องยืนยัน
        const P = room.seats.map((s, i) => ({ i, n: s.n, s })).filter(x => !x.s.b && !online(room, x.s.cid)).map(({ i, n }) => ({ i, n }));
        return P.length ? send(ws, { t: 'claim', code: room.code, P }) : fail(ws, 'started');
      }
      if (room.seats.length >= E.MAX) return fail(ws, 'full');
      if (!cleanName(m.name)) return fail(ws, 'name');
      room.seats.push({ cid: ws.cid, n: freeName(room, cleanName(m.name)), b: 0, g: sex(m.g) });
      refit(room);
    }
    attach(room, ws); clock(room); push(room); bots(room);
    if (room.G && room.links.size <= 4) { room.snapQ = -1; snap(room); }
  },
  // กลับเข้าที่นั่งเดิมจากเครื่องใหม่
  claim(ws, m) {
    const room = rooms.get(String(m.code || '').toUpperCase()), s = room && room.seats[m.i];
    if (!room || !room.G || !s || s.b || online(room, s.cid) || room.asks.length >= 12) return fail(ws, 'claim');
    room.asks = room.asks.filter(a => a.ws !== ws); room.asks.push({ id: crypto.randomBytes(6).toString('hex'), ws, i: m.i }); ws.ask = room;
    send(ws, { t: 'asked', n: s.n }); push(room);
  },
  grant(ws, m) {
    const room = ws.room, a = room && room.asks.find(x => x.id === m.id);
    if (!a || !canGrant(room, ws)) return;
    room.asks = room.asks.filter(x => x !== a); a.ws.ask = null;
    const s = room.seats[a.i];
    if (!m.ok || online(room, s.cid) || a.ws.readyState !== 1) { fail(a.ws, 'denied'); return push(room); }
    if (room.host === s.cid) room.host = a.ws.cid;
    if (a.ws.room) detach(a.ws);
    s.cid = a.ws.cid; attach(room, a.ws); room.snapQ = -1; moved(room, room.G.q);
  },
  // เซิร์ฟเวอร์เพิ่งรีสตาร์ต: สร้างห้องกลับจากสำเนาที่ฝากไว้
  restore(ws, m) {
    const x = unseal(m.d);
    if (!x || Date.now() - x.at > 6 * 3600e3 || rooms.size >= MAX_ROOMS || !(x.host === ws.cid || x.seats.some(s => s.cid === ws.cid))) return fail(ws, 'noroom');
    if (!rooms.has(x.code)) {
      const { at, ...r } = x, t = Date.now(), room = newRoom({ ...r, seats: x.seats.map(s => ({ ...s, gone: s.b ? 0 : t })) });
      rooms.set(x.code, room); console.log('กู้ห้อง', x.code, 'จากสำเนา');
      for (const s of room.seats) if (!s.b) lapse(room, s.cid, s, t);
      if (!room.seats.some(s => s.cid === room.host)) lapse(room, room.host, null, t);
    }
    handlers.join(ws, { code: x.code, tv: !x.seats.some(s => s.cid === ws.cid) });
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
    if (E.apply(G, me, m.k, m.v)) moved(room, q);
  },
  draft(ws, m) {
    const room = ws.room, G = room && room.G;
    if (!G || G.ph !== 'propose' || room.seats[G.L].cid !== ws.cid || !Array.isArray(m.v)) return;
    room.draft = [...new Set(m.v)].filter(i => Number.isInteger(i) && i >= 0 && i < G.P.length).slice(0, E.MAX);
    push(room);
  },
  say(ws, m) { // คำพูดสวมบทบนโต๊ะ
    const room = ws.room, now = Date.now();
    if (!room || !room.G || !Number.isInteger(m.i) || m.i < 0 || m.i > 9 || now - (ws.said || 0) < 1200) return;
    const seat = room.seats.findIndex(s => s.cid === ws.cid);
    if (seat < 0) return;
    ws.said = now;
    for (const w of room.links) send(w, { t: 'say', seat, i: m.i });
  },
  look(ws, m) { const room = ws.room, s = room && !room.G && room.seats.find(x => x.cid === ws.cid); if (s) { s.g = sex(m.g); push(room); } },
  ear(ws, m) { const room = ws.room, on = m.v === 1; if (ws.ear === on) return; ws.ear = on; if (room) push(room); }, // จอกลางบอกว่าเสียงดังอยู่หรือไม่
  opt(ws, m) {
    const room = ws.room;
    if (!room || room.G || !isHost(room, ws) || !m.o) return;
    const n = room.seats.length, o = E.cleanOptions(n, m.o);
    room.story = o.story; room.auto = JSON.stringify({ ...o, story: 0, grit: 0 }) === JSON.stringify({ ...E.fresh(n, E.level(o), o.len, o.step), story: 0, grit: 0 }); // เปลี่ยนแค่ระดับความยาก จำนวนรอบ หรือเรื่องราว ไม่นับว่าเลือกตัวละครเอง
    room.o = o; push(room);
  },
  auto(ws) { const room = ws.room; if (room && !room.G && isHost(room, ws)) { room.auto = true; refit(room); push(room); } },
  bot(ws, m) {
    const room = ws.room;
    if (!room || room.G || !isHost(room, ws)) return;
    for (let k = Math.min(5, Math.max(1, m.k | 0)); k > 0 && room.seats.length < E.MAX; k--) {
      const used = new Set(room.seats.map(s => s.n));
      room.seats.push({ cid: null, ...(E.bots(1, [...used])[0] || { n: freeName(room, 'Bot'), b: 1 }) });
    }
    refit(room); push(room);
  },
  skipstory(ws) { const room = ws.room; if (room && room.G && room.G.ph === 'story' && isHost(room, ws)) hurry(room); },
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
    room.G = E.create(room.seats, room.o); room.pace = null; room.draft = []; room.snapQ = -1; room.deadQ = -1;
    moved(room, room.G.q);
  },
  again(ws, m) { // m.lv = ชวนขึ้นระดับถัดไปหลังจบเกม
    const room = ws.room;
    if (!room || !room.G || !isHost(room, ws)) return;
    if (room.G.ph === 'over') { room.o = { ...room.o, step: false }; if (Number.isInteger(m.lv) && E.LEVEL[m.lv]) { room.o = E.fresh(room.seats.length, m.lv, room.o.len); room.auto = true; } }
    clearTimeout(room.timer); room.G = null; room.draft = []; room.asks = []; clock(room);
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
// บีบอัดแบบจำบริบท: สถานะที่ส่งซ้ำให้ 30 เครื่องเหลือไม่กี่ร้อยไบต์
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536, perMessageDeflate: { threshold: 400, concurrencyLimit: 8, zlibDeflateOptions: { level: 4, memLevel: 7 } } });
wss.on('connection', (ws, req) => {
  ws.alive = true; ws.tokens = 150; ws.last = Date.now();
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => { const r = ws.ask; if (r) { r.asks = r.asks.filter(a => a.ws !== ws); push(r); } detach(ws); });
  ws.on('message', raw => {
    ws.alive = true;
    const now = Date.now();
    ws.tokens = Math.min(150, ws.tokens + (now - ws.last) / 25); ws.last = now;
    if (ws.tokens < 1) return;
    ws.tokens--;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'p') return send(ws, { t: 'p' });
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
    if ((!r.links.size && idle > 30 * 60e3) || idle > 6 * 3600e3) { clearTimeout(r.timer); clearTimeout(r.deadT); for (const w of r.links) w.room = null; rooms.delete(c); }
  }
}, 30000).unref();

server.listen(PORT, () => {
  console.log(`\nOaths Before Dawn พร้อมแล้ว\n  เครื่องนี้:            http://localhost:${PORT}`);
  const site = process.env.RENDER_EXTERNAL_URL;
  if (site) { require('./selftest.js')(site); return; }
  const l = lanUrl();
  if (l) console.log(`  เครื่องอื่นใน Wi-Fi:   ${l}\n`);
});

// ก่อนปิดเครื่อง (อัปเดตเวอร์ชัน): ฝากสำเนาล่าสุดให้ทุกคน แล้วให้ต่อใหม่ไปที่เครื่องใหม่
process.on('SIGTERM', () => {
  for (const r of rooms.values()) snap(r, true);
  server.close();
  setTimeout(() => { for (const ws of wss.clients) ws.close(1012); }, 300);
  setTimeout(() => process.exit(0), 2500);
});
