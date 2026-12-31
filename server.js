// เซิร์ฟเวอร์แบบ Node (Render หรือเครื่องตัวเอง): ไฟล์หน้าเว็บและการเชื่อมต่อ  ระบบห้องอยู่ใน rooms.js
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.webmanifest': 'application/manifest+json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };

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
// ห้องอยู่ในหน่วยความจำ จึงฝากสำเนาเข้ารหัสไว้กับเครื่องผู้เล่น เผื่อเซิร์ฟเวอร์รีสตาร์ต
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
const hub = require('./rooms.js')({ env: process.env, uid: () => crypto.randomBytes(6).toString('hex'), seal, unseal });

// ---------------- การเชื่อมต่อ ----------------
// บีบอัดแบบจำบริบท: สถานะที่ส่งซ้ำให้ 30 เครื่องเหลือไม่กี่ร้อยไบต์
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536, perMessageDeflate: { threshold: 400, concurrencyLimit: 8, zlibDeflateOptions: { level: 4, memLevel: 7 } } });
wss.on('connection', (ws, req) => {
  ws.alive = true; hub.open(ws);
  const url = /^(localhost|127\.|\[::1\])/.test(req.headers.host || '') ? lanUrl : null;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => hub.shut(ws));
  ws.on('message', raw => { ws.alive = true; hub.hear(ws, raw, url); });
});

setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  hub.sweep();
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
  for (const r of hub.rooms.values()) hub.snap(r, true);
  server.close();
  setTimeout(() => { for (const ws of wss.clients) ws.close(1012); }, 300);
  setTimeout(() => process.exit(0), 2500);
});
