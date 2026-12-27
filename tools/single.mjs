// รวมเกมทั้งหมดเป็นไฟล์ HTML เดียว: node tools/single.mjs [ปลายทาง]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), out = process.argv[2] || path.join(P, '..', 'round-table-game.html');
const read = f => fs.readFileSync(path.join(P, f), 'utf8'), b64 = f => fs.readFileSync(path.join(P, f)).toString('base64');
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1'), bar = t => `// ${'='.repeat(70)}\n// ${t}\n// ${'='.repeat(70)}\n`, tag = (t, s) => `<script>\n${bar(t)}${safe(s)}\n</script>\n`;

// ES module → ฟังก์ชันคืนค่า จะได้เปิดจากไฟล์ในเครื่องได้โดยไม่ต้องมีเซิร์ฟเวอร์
const VAR = { 'anime_cast_spec.js': 'Spec', 'toon.js': 'Toon', 'scene3d.js': 'Scene' };
async function wrap(f) {
  const names = Object.keys(await import(pathToFileURL(path.join(P, f))));
  let s = read(f).replace(/^import \* as T from .*;$/m, 'const T = THREE;').replace(/^import \{([^}]*)\} from '\.\/(.*?)';$/gm, (_, a, m) => `const {${a}} = ${VAR[m]};`).replace(/^export \{[^}]*\};\n/gm, '').replace(/^export (?=(const|let|function|async) )/gm, '');
  if (/^\s*(import|export) /m.test(s)) throw Error(f + ': ยังเหลือ import/export');
  return `const ${VAR[f]} = (() => {\n${s}\nreturn { ${names.map(n => `get ${n}() { return ${n}; }`).join(', ')} };\n})();`;
}
const three = read('three/three.min.js').replace(/export\s*\{([^{}]*)\};/, (_, l) => '\nreturn {' + l.split(',').map(x => { const [a, b] = x.trim().split(/\s+as\s+/); return `${b || a}:${a}`; }).join(',') + '};');
if (/export\s*\{/.test(three.slice(-4000))) throw Error('three: ยังเหลือ export');

let html = read('index.html');
const fonts = []; html = html.replace(/^@font-face\{.*\}\n/gm, l => (fonts.push(l.replace(/url\((fonts\/[^)]+)\)/, (_, f) => `url(data:font/woff2;base64,${b64(f)})`)), ''));
const pics = fs.readdirSync(path.join(P, 'cast')).filter(f => f.endsWith('.webp')).map(f => `  ${f.slice(0, -5)}: 'data:image/webp;base64,${b64('cast/' + f)}',`).join('\n');
const cuts = fs.readdirSync(path.join(P, 'story')).filter(f => f.endsWith('.webp')).map(f => `  ${f.slice(0, -5)}: 'data:image/webp;base64,${b64('story/' + f)}',`).join('\n');
const masks = fs.readdirSync(path.join(P, 'live')).filter(f => f.endsWith('-m.webp')).map(f => `  ${f.slice(0, -7)}: 'data:image/webp;base64,${b64('live/' + f)}',`).join('\n');
const swap = (s, a, b) => { if (!s.includes(a)) throw Error('ไม่พบ ' + a); return s.replace(a, () => b); };
const art = swap(read('art.js'), 'href="cast/${r}.webp"', 'href="${CAST_IMG[r]}"'), live = swap(swap(read('live.js'), "`${big ? 'live' : 'story'}/${r}.webp`", 'STORY_IMG[r]'), '`live/${r}-m.webp`', 'MASK_IMG[r]'), story = read('story.js'), app = swap(read('app.js'), "import('./scene3d.js')", 'Promise.resolve(Scene)');
const mods = []; for (const [f, t] of [['anime_cast_spec.js', 'สเปกตัวละครฉบับแรก (ค่าเส้นขอบของฉากภารกิจอ่านจากที่นี่)'], ['toon.js', 'สไตล์ภาพของฉากภารกิจ: เส้นขอบ แสงเงา รูปทรงพื้นฐาน'], ['scene3d.js', 'กล้อง แสง เอฟเฟกต์ และฉากภารกิจ 5 ฉาก']]) mods.push(tag(`${f} — ${t}`, await wrap(f)));

const body = [
  tag('รูปและไลบรารี (ข้ามส่วนนี้ได้) — ภาพปกและภาพเรื่องราวของตัวละคร 25 ตัว', `const CAST_IMG = {\n${pics}\n};\nconst STORY_IMG = {\n${cuts}\n};\nconst MASK_IMG = {\n${masks}\n};`), tag('three.js 0.187 (MIT) ย่อแล้ว ไม่ต้องแก้', `const THREE = (() => {${three}})();`), tag('qrcode.js (MIT) ไม่ต้องแก้', read('qrcode.js')),
  tag('engine.js — กติกาเกม บทบาท พลัง สมดุล และบอท', read('engine.js')), tag('art.js — ชื่อ บทพูด คำอธิบายพลัง ไอคอน', art), tag('live.js — ภาพตัวละครมีชีวิต: การขยับ กะพริบตา และตารางเอฟเฟกต์ FX', live), tag('story.js — เรื่องราวเปิดเกม สายสัมพันธ์ และบทเชื่อมภารกิจ', story), tag('sound.js — เสียงเอฟเฟกต์', read('sound.js')), ...mods, tag('app.js — หน้าจอทั้งหมด', app),
].join('');
html = html.replace(/(<script src="[^"]+"><\/script>\s*)+/, () => body);
if (/<script src=/.test(html)) throw Error('ยังมีสคริปต์ภายนอก');
html = html.replace('</head>', () => `<style>/* ฟอนต์ Charm, Itim และ Noto Sans Thai Looped (OFL) ฝังไว้ในไฟล์ */\n${fonts.join('')}</style>\n</head>`);
const note = `<!--
Oaths Before Dawn เวอร์ชัน ${read('app.js').match(/VERSION *= *'([^']+)'/)[1]} (ไฟล์เดียว)
เปิดไฟล์นี้ในเบราว์เซอร์ได้เลย: ดูตัวละครเคลื่อนไหวและเล่น "ซ้อมกับบอท" ได้ครบโดยไม่ต้องต่อเน็ต
"สร้างห้อง/เข้าห้อง" ใช้ได้เมื่อเปิดผ่านเซิร์ฟเวอร์ของเกม (server.js) เท่านั้น

จะแก้อะไร ให้ค้นหาคำนี้ในไฟล์:
  เอฟเฟกต์ประจำตัวละคร            ->  const FX = {
  แรงลม การหายใจ กะพริบตา         ->  live.js
  ฉากภารกิจ กล้อง แสง            ->  scene3d.js
  ชื่อ บทพูด คำอธิบายพลัง        ->  art.js
  เรื่องราวเปิดเกม สายสัมพันธ์    ->  story.js
  กติกา พลัง สมดุล บอท           ->  engine.js
  หน้าจอและปุ่ม                  ->  app.js
  สีและการจัดวางหน้าเว็บ         ->  :root{
หมายเหตุ: CAST_IMG = ภาพหน้าปก  STORY_IMG = ภาพเต็มตัว  MASK_IMG = แผนที่บอกว่าส่วนไหนพลิ้วและส่วนไหนเรืองแสง
-->
`;
html = html.replace(/<!doctype html>\s*/i, m => m.trimEnd() + '\n' + note);
fs.writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB', html.split('\n').length + ' บรรทัด');
