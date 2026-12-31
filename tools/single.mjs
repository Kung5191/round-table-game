// รวมเกมทั้งหมดเป็นไฟล์ HTML เดียว: node tools/single.mjs [ปลายทาง]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const P = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'), out = process.argv[2] || path.join(P, '..', 'round-table-game.html');
const read = f => fs.readFileSync(path.join(P, f), 'utf8'), b64 = f => fs.readFileSync(path.join(P, f)).toString('base64');
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1'), bar = t => `// ${'='.repeat(70)}\n// ${t}\n// ${'='.repeat(70)}\n`, tag = (t, s) => `<script>\n${bar(t)}${safe(s)}\n</script>\n`;

let html = read('index.html');
const fonts = []; html = html.replace(/^@font-face\{.*\}\n/gm, l => (fonts.push(l.replace(/url\((fonts\/[^)]+)\)/, (_, f) => `url(data:font/woff2;base64,${b64(f)})`)), ''));
const pics = fs.readdirSync(path.join(P, 'cast')).filter(f => f.endsWith('.webp')).map(f => `  '${f.slice(0, -5)}': 'data:image/webp;base64,${b64('cast/' + f)}',`).join('\n');
const cuts = fs.readdirSync(path.join(P, 'story')).filter(f => f.endsWith('.webp')).map(f => `  '${f.slice(0, -5)}': 'data:image/webp;base64,${b64('story/' + f)}',`).join('\n');
const lay = (re, cut) => fs.readdirSync(path.join(P, 'live')).filter(f => re.test(f)).map(f => `  '${f.slice(0, cut)}': 'data:image/webp;base64,${b64('live/' + f)}',`).join('\n'), bgs = lay(/^q-[a-z]+\.webp$/, -5), cutouts = lay(/^q-[a-z]+-s\.webp$/, -7);
const intro = fs.readdirSync(path.join(P, 'intro')).filter(f => f.endsWith('.webp')).map(f => `  'intro/${f}': 'data:image/webp;base64,${b64('intro/' + f)}',`).join('\n');
const masks = fs.readdirSync(path.join(P, 'live')).filter(f => f.endsWith('-m.webp')).map(f => `  '${f.slice(0, -7)}': 'data:image/webp;base64,${b64('live/' + f)}',`).join('\n');
// เรื่องเปิดเกม: รูปทุกใบในไฟล์เดียว
const PACK = 'const introPic = u => INTRO_IMG[u] || STORY_IMG[u.replace(/^story\\/|\\.webp$/g, "")] || u;\n';
const swap = (s, a, b) => { if (!s.includes(a)) throw Error('ไม่พบ ' + a); return s.replace(a, () => b); };
const story = PACK + swap(swap(swap(swap(read('story.js'), 'im.src = url;', 'im.src = introPic(url);'), 'src="${s.card}"', 'src="${introPic(s.card)}"'), 'src="${CG_SRC[s.loc]}"', 'src="${introPic(CG_SRC[s.loc])}"'), ".src = CG_SRC[cue.cg];", ".src = introPic(CG_SRC[cue.cg]);");
const art = swap(read('art.js'), 'href="cast/${r}.webp"', 'href="${CAST_IMG[r]}"'), live = read('crisp.js') + swap(swap(swap(read('live.js'), "`${big ? 'live' : 'story'}/${r}.webp`", '(big && SCENE_IMG[r] || STORY_IMG[r])'), '`live/${r}-m.webp`', 'MASK_IMG[r]'), '`live/${r}-s.webp`', 'PART_IMG[r]'), app = read('app.js');
const maps = fs.readdirSync(path.join(P, 'map')).filter(f => f.endsWith('.webp')).map(f => `  'map/${f}': 'data:image/webp;base64,${b64('map/' + f)}',`).join('\n'), snd = fs.readdirSync(path.join(P, 'voice')).filter(f => f.endsWith('.mp3')).map(f => `  '${f.slice(0, -4)}': 'data:audio/mpeg;base64,${b64('voice/' + f)}',`).join('\n');
const trek = swap(read('trek.js'), 'const src = u => u;', 'const src = u => MAP_IMG[u] || u;'), voice = swap(read('voice.js'), 'url: k => `voice/${k}.mp3`', 'url: k => VOICE_SND[k]');
html = html.replace(/url\((map\/[a-z]+\.webp)\)/g, (_, f) => `url(data:image/webp;base64,${b64(f)})`);

const body = [
  tag('รูปและไลบรารี (ข้ามส่วนนี้ได้) — ภาพตัวละคร 25 ตัวและฉากภารกิจ 10 ฉาก', `const CAST_IMG = {\n${pics}\n};\nconst STORY_IMG = {\n${cuts}\n};\nconst MASK_IMG = {\n${masks}\n};\nconst SCENE_IMG = {\n${bgs}\n};\nconst PART_IMG = {\n${cutouts}\n};\nconst INTRO_IMG = {\n${intro}\n};\nconst MAP_IMG = {\n${maps}\n};\nconst VOICE_SND = {\n${snd}\n};`), tag('qrcode.js (MIT) ไม่ต้องแก้', read('qrcode.js')),
  tag('engine.js — กติกาเกม บทบาท พลัง สมดุล และบอท', read('engine.js')), tag('art.js — ชื่อ บทพูด คำอธิบายพลัง ไอคอน', art), tag('live.js — ภาพมีชีวิต: การขยับ กะพริบตา ตารางเอฟเฟกต์ตัวละคร FX และฉากภารกิจ SCENE', live), tag('duel.js — ฉากต่อสู้ เจ้าถิ่น 10 ตัว และท่าของแต่ละอาชีพ', read('duel.js')), tag('trek.js — แมพเดินทางและจิบิ', trek), tag('rig.js — หุ่นจิบิผิวเดียว (WebGL)', read('rig.js')), tag('moves.js — แขน ข้อมือ และการจับอาวุธของจิบิ', read('moves.js')), tag('road.js — การ์ดกลางทาง ร้านค้า สัตว์เทพ', read('road.js')), tag('voice — ตารางเวลาเสียงเล่า', read('voice/t.js')), tag('voice.js — บทเสียงเล่า', voice), tag('story.js — เรื่องราวเปิดเกม สายสัมพันธ์ และบทเชื่อมภารกิจ', story), tag('sound.js — เสียงเอฟเฟกต์', read('sound.js')), tag('app.js — หน้าจอทั้งหมด', app),
].join('');
html = html.replace(/(<script src="[^"]+"><\/script>\s*)+/, () => body);
if (/<script src=/.test(html)) throw Error('ยังมีสคริปต์ภายนอก');
html = html.replace('</head>', () => `<style>/* ฟอนต์ Playpen Sans Thai (OFL) ฝังไว้ในไฟล์ */\n${fonts.join('')}</style>\n</head>`);
const note = `<!--
Oaths Before Dawn เวอร์ชัน ${read('app.js').match(/VERSION *= *'([^']+)'/)[1]} (ไฟล์เดียว)
เปิดไฟล์นี้ในเบราว์เซอร์ได้เลย: ดูตัวละครเคลื่อนไหวและเล่น "ซ้อมกับบอท" ได้ครบโดยไม่ต้องต่อเน็ต
"สร้างห้อง/เข้าห้อง" ใช้ได้เมื่อเปิดผ่านเซิร์ฟเวอร์ของเกม (server.js) เท่านั้น

จะแก้อะไร ให้ค้นหาคำนี้ในไฟล์:
  เอฟเฟกต์ประจำตัวละคร            ->  const FX = {
  แรงลม การหายใจ กะพริบตา         ->  live.js
  ฉากภารกิจ กล้อง น้ำ ไฟ         ->  const SCENE = {
  ชื่อ บทพูด คำอธิบายพลัง        ->  art.js
  เรื่องราวเปิดเกม สายสัมพันธ์    ->  story.js
  กติกา จำนวนรอบ พลัง สมดุล บอท  ->  engine.js
  หน้าจอและปุ่ม                  ->  app.js
  สีและการจัดวางหน้าเว็บ         ->  :root{
หมายเหตุ: CAST_IMG = ภาพหน้าปก  STORY_IMG = ภาพเต็มตัว  MASK_IMG = แผนที่บอกว่าส่วนไหนพลิ้วและส่วนไหนเรืองแสง  SCENE_IMG = ฉากหลัง  PART_IMG = ชิ้นส่วนที่ขยับได้
-->
`;
html = html.replace(/<!doctype html>\s*/i, m => m.trimEnd() + '\n' + note);
fs.writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB', html.split('\n').length + ' บรรทัด');
