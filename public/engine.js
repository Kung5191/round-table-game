// กติกาเกมทั้งหมดอยู่ที่ไฟล์นี้ไฟล์เดียว ใช้ร่วมกันทั้งเซิร์ฟเวอร์ (ห้องหลายคน) และเบราว์เซอร์ (โหมดซ้อมกับบอท)
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Engine = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const MIN = 5, MAX = 30, SMALL = 15; // SMALL = ขนาดโต๊ะที่บอทไล่ความเป็นไปได้ได้ครบทุกแบบ

  // ================= ตารางสมดุล แก้ตรงนี้ได้ =================
  // 5–10 คน: จำนวนตามเกมต้นฉบับ  |  11–30 คน: ส่วนขยายของเรา
  const EVIL = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4, 11: 4, 12: 4, 13: 5, 14: 5, 15: 5, 16: 6, 17: 6, 18: 7, 19: 7, 20: 7, 21: 8, 22: 8, 23: 8, 24: 8, 25: 9, 26: 9, 27: 9, 28: 9, 29: 10, 30: 10 };
  const SIZE = {
    5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5],
    11: [3, 4, 5, 5, 6], 12: [4, 5, 5, 6, 6], 13: [4, 5, 5, 6, 6], 14: [4, 5, 5, 6, 6], 15: [4, 5, 5, 6, 7],
    16: [6, 7, 7, 8, 8], 17: [6, 7, 7, 8, 8], 18: [6, 7, 8, 8, 9], 19: [6, 7, 8, 8, 9], 20: [7, 8, 8, 9, 9], 21: [7, 8, 8, 9, 9], 22: [7, 8, 9, 9, 10], 23: [7, 8, 9, 9, 10],
    24: [8, 9, 9, 10, 10], 25: [8, 9, 9, 10, 10], 26: [8, 9, 9, 10, 11], 27: [8, 9, 9, 10, 11], 28: [8, 9, 10, 10, 11], 29: [8, 9, 10, 10, 11], 30: [9, 10, 10, 11, 11],
  };
  // ความยาวเกม (len): 10 รอบ = แบบหลัก, 5 รอบ = เกมสั้น
  // WIN = [ฝ่ายดีต้องสำเร็จกี่รอบ, ฝ่ายร้ายต้องทำล้มกี่รอบ] ครบเมื่อไรจบเลย สองเลขรวมกันมากกว่าจำนวนรอบอยู่ 1 จึงไม่มีเสมอ
  const WIN = { 5: [3, 3], 10: [6, 5] };
  // แต่ละรอบใช้ขนาดทีมช่องไหนของ SIZE (โต๊ะเล็กเล่น 10 รอบมีเวลาจับพิรุธนานกว่า ทีมจึงโตเร็วกว่าให้ฝ่ายร้ายมีช่อง)
  const stair = (n, len) => (len === 5 ? [0, 1, 2, 3, 4] : n > SMALL ? [0, 0, 1, 1, 2, 2, 3, 3, 4, 4] : [0, 1, 1, 2, 3, 3, 4, 4, 4, 4]);
  // รอบที่ต้องมีการ์ดล้มเหลวเพิ่มอีก 1 ใบ (นับจาก 0)
  const hard = (n, len) => (n < 7 ? [] : len === 5 ? [3] : n > SMALL ? [3, 7] : [7]);
  const sizes = (n, len) => stair(n, len).map(i => SIZE[n][i]);
  // จำนวนการ์ดล้มเหลวที่ทำให้ภารกิจล้ม: โต๊ะ 16 คนขึ้นไปใช้ 2 ใบ
  const failsNeeded = (n, r, len) => (n > SMALL ? 2 : 1) + (hard(n, len).includes(r) ? 1 : 0);

  // ค่าพลัง: ตัวละครนั้นช่วยฝ่ายตัวเองกี่แต้ม เทียบกับค่าเฉลี่ยของฝ่าย (1 แต้ม = โอกาสชนะราว 1%) วัดจาก test/balance.js
  const POWER5 = {
    merlin: 0, percival: 2.7, knight: -1.9, guinevere: 3.5, gawain: -0.5, galahad: 3.8, lancelot: -4.1, nimue: 0.9, bedivere: -1, arthur: -3, dagonet: -1.5, ector: 3.2, kay: -2.1,
    assassin: 0, morgana: 0.3, mordred: -4.6, oberon: 6.1, minion: -0.2, agravain: 2.3, vortigern: -1.4, morgause: -2.3, accolon: 5.9, meleagant: -1.3, claudas: -0.5, annowre: -4.4,
  };
  // ผลต่างแต้ม (ดี − ร้าย) ที่ทำให้สองฝ่ายสูสี ตามจำนวนผู้เล่น
  const TARGET5 = { 5: 3.3, 6: -5.4, 7: 1.3, 8: 5.8, 9: -5.3, 10: 3.6, 11: 1.3, 12: 1.2, 13: 7.4, 14: -0.6, 15: -1.4,
    16: -0.6, 17: -3.5, 18: 2, 19: -5.5, 20: -4.5, 21: -1.9, 22: -1.6, 23: -6.1, 24: -7.3, 25: -6.2, 26: -7.3, 27: -11.5, 28: -11, 29: -9.9, 30: -9.8 };
  // เกม 10 รอบ: วัดแยก เพราะพลังที่ใช้ครั้งเดียวมีผลน้อยลง ส่วนพลังที่รู้ข้อมูลมีผลมากขึ้น
  const POWER10 = { merlin: 0, percival: 2.6, knight: -2.5, guinevere: 2.8, gawain: -0.4, galahad: -0.5, lancelot: -3.3, nimue: 1.2, bedivere: 0, arthur: -1.9, dagonet: -1.6, ector: 5, kay: -1.4, assassin: 0, morgana: 0.3, mordred: -5.8, oberon: 10.6, minion: -1, agravain: -0.1, vortigern: -1.7, morgause: -1.8, accolon: 10.6, meleagant: -1.9, claudas: -0.9, annowre: -8.3 };
  const TARGET10 = { 5: -0.5, 6: -15.4, 7: -1.9, 8: 2.7, 9: -11, 10: 0.1, 11: -7.3, 12: -2.8, 13: 1.1, 14: -2.3, 15: -4.2, 16: -0.2, 17: -4.1, 18: 3.4, 19: -2.2, 20: -0.6, 21: 0.9, 22: -0.6, 23: -6.6, 24: -4.1, 25: -4.6, 26: -5.8, 27: -8.4, 28: -8.6, 29: -9.7, 30: -6.8 };
  const POWER = { 5: POWER5, 10: POWER10 }, TARGET = { 5: TARGET5, 10: TARGET10 };
  // เล่นแบบมีการ์ด: การ์ดทำให้เดายากขึ้นและพลิกผลได้ จึงเลื่อนเป้าตามที่จำลองได้ในแต่ละขนาดโต๊ะ (+ = ฝ่ายดีต้องได้ตัวละครแรงขึ้น)
  const CARDS = {
    5: { 5: -0.1, 6: -1.3, 7: -2.1, 8: -1.1, 9: -8.8, 10: -1.6, 11: -7.2, 12: -7.1, 13: -6.1, 14: -6.2, 15: -8, 16: -6.8, 17: -9.5, 18: -4.9, 19: -5.1, 20: -2.1, 21: -2.6, 22: -3.3, 23: -4.6, 24: -4.9, 25: -3.3, 26: -4.3, 27: -1.9, 28: -5.9, 29: -3.1, 30: -4.7 },
    10: { 5: 9.5, 6: 2.6, 7: 14.8, 8: 5.6, 9: -3.3, 10: 0.5, 11: -0.2, 12: -2, 13: -0.6, 14: -4.3, 15: -6.2, 16: -3.5, 17: 1.2, 18: -2.1, 19: -3.3, 20: -4.5, 21: -3.9, 22: -2.1, 23: -0.7, 24: -1.9, 25: -3.6, 26: -2.7, 27: -4, 28: -2.1, 29: -1.2, 30: -2.2 } };
  // ระดับปานกลาง (การ์ด 8 แบบ สมบัติ 3 แบบ) โล่มีสัดส่วนมากกว่า จึงต้องเลื่อนเป้ามากกว่าในเกมสั้น
  const CARDS1 = {
    5: { 5: 0.8, 6: -4.9, 7: -6, 8: -5.8, 9: -16, 10: -11.8, 11: -15.6, 12: -17.5, 13: -17.9, 14: -15.9, 15: -18.2, 16: -18.8, 17: -15.6, 18: -13.4, 19: -14.3, 20: -11, 21: -13.4, 22: -11.8, 23: -10.6, 24: -11.4, 25: -13.8, 26: -16.2, 27: -13.8, 28: -14.6, 29: -11.7, 30: -12.2 },
    10: { 5: 0.2, 6: -0.9, 7: 3.3, 8: 0.6, 9: -6, 10: 0, 11: -4.6, 12: -8.9, 13: -7.1, 14: -5.5, 15: -8.9, 16: -1, 17: -1.5, 18: -3.5, 19: -5.5, 20: -4.8, 21: -6.2, 22: -4.2, 23: -1.4, 24: -8.6, 25: -4.8, 26: -3.8, 27: -8.7, 28: -5.7, 29: -4.4, 30: -9.6 } };
  // เต็มระบบ 10 รอบ โต๊ะไม่ถึง 10 คน: ร้านค้าและสัตว์เทพช่วยฝ่ายร้ายมากกว่า ฝ่ายดีจึงต้องได้แต้มเพิ่มอีก 7 (ใน `create`)
  const SLACK = 2;
  // บอทคุยกันไม่ได้ จึงแทนการถกบนโต๊ะด้วย "เสียงลือ" ร่วมของวงหลังจบแต่ละภารกิจ ซึ่งชี้ถูกคนด้วยโอกาสนี้
  // ปรับให้โหมดคลาสสิกได้ผลใกล้สถิติเกมที่คนเล่นจริง (ดู README)
  const CFG = { talk: { 5: 0.63, 10: 0.6 }, stab: 10 };
  // การ์ดกลางทาง: คนที่ไม่ได้ไปภารกิจแอบวางได้คนละ 1 ใบ แล้วเปิดทุกใบพร้อมกัน ตัวเลข = น้ำหนักในกอง (โอกาสจั่ว) ปรับสมดุลตรงนี้
  // shield ลบการ์ดล้มเหลว 1 ใบ | bread คนในทีมจั่วเพิ่มคนละใบ | fog ปิดจำนวนการ์ดล้มเหลว
  // pit นับเป็นการ์ดล้มเหลวเพิ่ม 1 ใบ แม้ไม่มีใครทรยศ (โล่และจอกที่เหลือใช้กันได้ โต๊ะเห็นว่าเปิดหลุมพราง จึงยังเดาคนทรยศได้)
  // net สุ่มคนในทีม 1 คนพักภารกิจหน้า | seal การ์ดใบอื่นที่เปิดไม่มีผล | mirror โล่กลายเป็นหลุมพราง หลุมพรางกลายเป็นโล่ | wind สุ่มผู้นำคนใหม่
  // key กับดักทุกใบไม่มีผล | rust ขัดขวางการแก้: การ์ดเสริมทุกใบและจอกไม่มีผล และรอบนี้อดหีบสมบัติ (เปิดคู่กับ key สองใบนี้หักล้างกัน)
  const ROAD = { shield: 8, key: 4, bread: 6, pit: 2, fog: 5, net: 6, rust: 4, seal: 2, mirror: 4, wind: 4 };
  // ทุกใบที่วางเปิดหมด โต๊ะใหญ่จึงเจอใบที่มีผลทั้งโต๊ะ (ผนึกเวท หมอก กุญแจ สนิม) บ่อยเกินไป ต้องให้จั่วเจอยากขึ้นตามขนาดโต๊ะ การ์ดใบอื่นจะได้มีผลจริง
  const BIG = [[10, {}], [16, { fog: 3 }], [20, { fog: 3, pit: 4 }], [99, { fog: 2, pit: 6, shield: 6, seal: 1, key: 3, rust: 3 }]];
  // หลุมพรางแรงมากในโต๊ะไม่เกิน 15 คน (ล้มภารกิจได้ด้วยใบเดียว) จึงมีน้อยกว่า โต๊ะใหญ่ต้องล้ม 2 ใบขึ้นไป จึงมีมากกว่า
  // ชุดการ์ดตามระดับ (o.pack): 0 ง่าย รู้จักการ์ดอย่างละนิด  1 ปานกลาง เพิ่มใบแก้ทางและขัดขวาง  2 ครบทุกใบ
  const PACK = [['shield', 'bread', 'pit', 'fog', 'wind'], ['shield', 'key', 'bread', 'pit', 'fog', 'net', 'wind', 'mirror'], Object.keys(ROAD)], LOOT = [['grail', 'blade'], ['grail', 'lamp', 'blade'], ['grail', 'lamp', 'blade', 'crown']];
  // ชื่อบอท: เทพกรีกและโรมัน [ชื่อ, เพศของจิบิ] ไม่ซ้ำกับชื่อตัวละครในเกม
  const BOTS = 'Zeus Hera- Apollo Athena- Ares Artemis- Hermes Aphrodite- Poseidon Demeter- Hades Persephone- Dionysus Hestia- Helios Selene- Eros Nike- Triton Iris- Atlas Gaia- Chronos Eos- Jupiter Juno- Mars Minerva- Neptune Venus- Vulcan Diana- Janus Aurora-'.split(' ').map(n => [n.replace('-', ''), n.endsWith('-') ? 'f' : 'm']);
  // เลือกบอท n ตัวแบบสุ่ม ไม่ซ้ำกับชื่อที่ใช้แล้ว
  const bots = (n, used = []) => { const u = new Set(used.map(x => x.toLowerCase())), l = BOTS.filter(b => !u.has(b[0].toLowerCase())); for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } return l.slice(0, n).map(([n, g]) => ({ n, b: 1, g })); };
  // ระดับง่ายไม่มีแต้มพลังให้ปรับ จึงคุมสมดุลที่กองการ์ด แยกตามจำนวนรอบ: [โต๊ะเล็กกว่ากี่คน, โล่, หลุมพราง, ตัวคูณ]
  // ช่องที่ 4 = ตัวคูณของการ์ดใบอื่น (เสบียง หมอก ลม) ยิ่งมากหลุมพรางยิ่งจั่วเจอยาก โต๊ะ 5–15 คนล้มด้วยใบเดียว ทีมที่ไม่มีคนทรยศจึงไม่ควรล้มบ่อย
  const EASY = { 5: [[6, 10, 1, 2], [7, 4, 1, 2], [8, 3, 1, 2], [9, 2, 1, 2], [10, 1, 1, 2], [11, 4, 1, 2], [13, 2, 1, 2], [14, 3, 1, 2], [15, 2, 1, 2], [16, 1, 1, 2], [20, 3, 6, 2], [24, 2, 3, 2], [99, 2, 4, 2]], 10: [[6, 12, 1, 2], [7, 1, 1, 2], [8, 4, 1, 2], [9, 3, 1, 2], [10, 1, 3, 2], [13, 4, 1, 2], [15, 5, 1, 2], [16, 3, 1, 2], [20, 8, 3, 2], [25, 5, 3, 2], [99, 4, 3, 2]] };
  const mix = (n, pack = 2, len = 5) => { const m = { ...ROAD, ...BIG.find(x => n < x[0])[1] }; if (pack === 0) { const e = EASY[len].find(x => n < x[0]); for (const k in m) m[k] = Math.round(m[k] * e[3]); m.shield = e[1]; m.pit = e[2]; } return Object.fromEntries(Object.entries(m).filter(([k, w]) => w && PACK[pack].includes(k))); };
  const KIND = { shield: 'aid', key: 'aid', bread: 'aid', pit: 'trap', fog: 'trap', net: 'trap', rust: 'trap', seal: 'magic', mirror: 'magic', wind: 'magic', snare: 'magic', grail: 'gold', lamp: 'gold', blade: 'gold', crown: 'gold' };
  // สมบัติ: ภารกิจสำเร็จ ผู้นำรอบนั้นมอบให้คนอื่น วางบนเส้นทางได้เหมือนการ์ดทั่วไป แต่เปิดเสมอและผนึกไม่ได้
  // grail ลบการ์ดล้มเหลวได้ถึง 2 ใบ | lamp เผยชื่อคนวางการ์ดที่เปิด | blade การ์ดล้มเหลวทุกใบนับสองเท่า | crown คนวางเป็นผู้นำภารกิจหน้า
  const GOLD = ['grail', 'lamp', 'blade', 'crown'];
  const packOf = o => (o.classic ? 0 : o.pack === 0 || o.pack === 1 || o.pack === 2 ? o.pack : o.road ? 2 : 1); // ห้องเก่าที่ยังไม่มีค่านี้: มีการ์ด = ครบทุกใบ
  const giftCount = n => (n < 16 ? 1 : 2);
  const HAND = [3, 6]; // เริ่มเกมได้กี่ใบ, ถือได้ไม่เกินกี่ใบ (ไม่นับสมบัติ)
  // ร้านค้าประมูล: ราคาขั้นต่ำเป็นจำนวนการ์ด ตามความแรงของใบนั้น  สมบัติใช้จ่ายได้ มีค่าเท่า 2 ใบ
  const PRICE = { bread: 2, fog: 2, wind: 2, mirror: 2, shield: 3, key: 3, pit: 3, net: 3, rust: 3, seal: 3, snare: 3, lamp: 4, crown: 4, grail: 5, blade: 5 };
  const shopOpen = (r, len) => r % 2 === 1 && !(len === 10 && r in LAND); // เกม 10 รอบเปิดก่อนภารกิจที่ 2, 6, 8, 10 (ภารกิจที่ 4 เป็นดินแดนสัตว์เทพ) เกมสั้นเปิด 2, 4
  // ดินแดนสัตว์เทพ (ป่าและถ้ำมังกร ภารกิจที่ 4 กับ 7 ของเกม 10 รอบ): ทุกคนยื่นการ์ดแย่งสิทธิ์เข้า คนจ่ายมากสุดได้ที่นั่งในทีมแน่นอน แล้วลุ้นไข่สัตว์เทพ
  // egg ใช้ไม่ได้ ฟักเองภารกิจถัดไป → cub การ์ดกลางทางใบอื่นทุกใบไม่มีผล รวมทั้งสมบัติ → พาเข้าดินแดนสัตว์เทพซ้ำ → god สั่งผลภารกิจได้เลย
  // เลขท้าย = สายพันธุ์ 0 มังกร 1 ฟีนิกซ์ 2 จิ้งจอก  ป่าได้จิ้งจอก ถ้ำได้มังกร ฟีนิกซ์หายากกว่าและเจอได้ทั้งสองที่
  const LAND = { 3: 2, 6: 0 }, isBeast = c => /^(egg|cub|god)\d$/.test(c), gateSlots = n => (n < 10 ? 1 : n < 20 ? 2 : 3);
  // สมบัติที่ดรอปในแต่ละแมพ (เปอร์เซ็นต์ เรียงตาม GOLD: จอก ตะเกียง ดาบ มงกุฎ) เลขแมพตรงกับ Art.QUEST  แมพสุดท้ายเป็นภารกิจตัดสิน ไม่มีของดรอป
  const DROP = [[15, 55, 15, 15], [20, 20, 40, 20], [10, 45, 10, 35], [40, 25, 15, 20], [15, 25, 45, 15], [20, 30, 10, 40], [35, 10, 35, 20], [10, 10, 50, 30], [10, 10, 20, 60], null];
  const SHORT = [0, 1, 2, 7, 9], mapOf = (r, len) => (len === 5 ? SHORT[r] : r);
  // ของดรอปของแมพ s ในระดับนั้น: [[เปอร์เซ็นต์, สมบัติ]] ระดับต้นมีสมบัติน้อยแบบกว่า จึงคิดสัดส่วนใหม่ให้รวมได้ 100
  const dropOf = (s, pack = 2) => { const d = DROP[s]; if (!d) return null; const l = d.map((v, i) => [v, GOLD[i]]).filter(x => LOOT[pack].includes(x[1])), t = l.reduce((a, x) => a + x[0], 0), o = l.map(([v, k]) => [Math.round(v / t * 100), k]); o[0][0] += 100 - o.reduce((a, x) => a + x[0], 0); return o; };
  const loot = (G, rnd) => { const L = LOOT[packOf(G.o)], d = dropOf(mapOf(G.R, G.o.len || 5), packOf(G.o)); if (!d) return L[Math.floor(rnd() * L.length)]; let x = rnd() * 100; for (const [v, k] of d) if ((x -= v) < 0) return k; return L[0]; };
  const EGG = [.35, .1, .6]; // โอกาสเจอไข่: เริ่มที่, เพิ่มต่อการ์ดที่ยื่นเฉลี่ยคนละ 1 ใบ, สูงสุด
  const eggChance = (cards, n) => Math.min(EGG[2], EGG[0] + EGG[1] * cards / n); // cards = การ์ดที่ทั้งโต๊ะยื่นแย่งกัน
  // ============================================================

  const GOOD = ['merlin', 'percival', 'knight', 'guinevere', 'gawain', 'galahad', 'lancelot', 'nimue', 'bedivere', 'arthur', 'dagonet', 'ector', 'kay'];
  const BAD = ['assassin', 'morgana', 'mordred', 'oberon', 'minion', 'agravain', 'vortigern', 'morgause', 'accolon', 'meleagant', 'claudas', 'annowre'];
  const ALL = [...GOOD, ...BAD];
  const isGood = role => GOOD.includes(role);
  const clamp = n => Math.min(MAX, Math.max(MIN, n | 0));

  // พลังที่กดใช้เอง 1 ครั้งต่อเกม: ใช้ช่วงไหน เลือกเป้าหมายกี่คน เลือกตัวเองได้ไหม
  const ACTIVE = {
    galahad: { k: 'purge', ph: ['quest'], pick: 0 },
    lancelot: { k: 'ban', ph: ['propose'], pick: 1 },
    nimue: { k: 'look', ph: ['propose'], pick: 1 },
    bedivere: { k: 'cmp', ph: ['propose'], pick: 2 },
    arthur: { k: 'x3', ph: ['propose', 'vote'], pick: 0 },
    dagonet: { k: 'card', ph: ['propose'], pick: 1 },
    ector: { k: 'guard', ph: ['propose'], pick: 1 },
    kay: { k: 'lead', ph: ['propose'], pick: 1, self: true },
    agravain: { k: 'ban', ph: ['propose'], pick: 1 },
    vortigern: { k: 'x3', ph: ['propose', 'vote'], pick: 0 },
    morgause: { k: 'curse', ph: ['propose'], pick: 1 },
    meleagant: { k: 'lead', ph: ['propose'], pick: 1, self: true },
    claudas: { k: 'hide', ph: ['quest'], pick: 0 },
  };

  // จำนวนฝ่ายร้าย: ห้อง 11 คนขึ้นไปเพิ่มได้อีก 1 คน (o.hard)
  const evilCount = (n, o) => EVIL[clamp(n)] + (n >= 11 && o && o.hard ? 1 : 0);

  const recommend = n => ({
    classic: false, percival: true, morgana: true, mordred: n >= 8, oberon: n >= 10, lady: n >= 7, hard: false, rp: true, story: true, road: true, pack: 2, deep: true, len: 10,
  });
  // โหมดคลาสสิกเลือกตัวละครเองได้: ตัดตัวเลือกที่เกินจำนวนฝ่ายร้ายออก
  function cleanOptions(n, o) {
    const step = !!o.step && !!o.classic && !!o.road; // เกมแรก: เปิดระบบทีละภารกิจ
    const r = { classic: !!o.classic, step, grit: o.grit !== false, percival: !!o.percival, lady: !!o.lady && n >= 7, hard: !!o.hard && n >= 11, rp: o.rp !== false, story: o.story !== false, road: !!o.road, pack: packOf(o), deep: o.deep !== false && !!o.road && packOf(o) === 2, len: Number(o.len) === 5 ? 5 : 10, tm: o.tm === 1 || o.tm === 2 ? o.tm : 0 }; // tm = เวลาอ่านการ์ด 0 ปกติ 1 นานขึ้น 2 ไม่จับเวลา
    let room = evilCount(n, r) - 1;
    for (const k of ['morgana', 'mordred', 'oberon']) { r[k] = !!o[k] && room > 0; if (r[k]) room--; }
    return r;
  }

  // ระดับความยาก: 0 ง่าย (บทบาทดั้งเดิม + การ์ดพื้นฐาน)  1 ปานกลาง (พลังตัวละคร + การ์ด 8 แบบ)  2 ยาก (การ์ดและสมบัติครบ)  3 ยากมาก (+ ร้านประมูลและสัตว์เทพ)
  const LEVEL = [{ classic: true, road: true, pack: 0, deep: false }, { classic: false, road: true, pack: 1, deep: false }, { classic: false, road: true, pack: 2, deep: false }, { classic: false, road: true, pack: 2, deep: true }];
  const level = o => (o.classic ? 0 : packOf(o) < 2 ? 1 : o.deep === false ? 2 : 3), START = { lv: 1, len: 5 }; // START = ค่าเริ่มต้นของห้องใหม่
  // ตั้งค่าเริ่มต้นของระดับนั้น ตามจำนวนคน
  const fresh = (n, lv = START.lv, len = START.len, step = false) => cleanOptions(n, { ...recommend(n), ...(LEVEL[lv] || LEVEL[START.lv]), len, step });

  function shuffle(a, rnd) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const sum = a => a.reduce((x, y) => x + y, 0);
  const pots = {}, pot = (n, w, k, len) => (pots[[n, w, k, len]] ||= Object.entries({ ...mix(n, k, len), ...(w ? { snare: 4 } : {}) }).flatMap(([k, m]) => Array(m).fill(k)));
  const deep = G => !!G.hand && G.o.deep !== false, wild = G => deep(G) && (G.o.len || 5) === 10; // deep = มีร้านประมูล  wild = มีสัตว์เทพ (บ่วงจับสัตว์จึงมีในกองด้วย)
  const gain = (G, i, c) => { G.hand[i].push(c); (G.got[i] = G.got[i] || []).push(c); }; // got = ใบที่เพิ่งได้ ไว้โชว์ตอนต้นภารกิจ
  const draw = (G, i, rnd) => { if (G.hand && G.hand[i].filter(c => !GOLD.includes(c) && !isBeast(c)).length < HAND[1]) { const p = pot(G.P.length, wild(G), packOf(G.o), G.o.len || 5); gain(G, i, p[Math.floor(rnd() * p.length)]); } };
  const worth = c => (isBeast(c) ? 0 : GOLD.includes(c) ? 2 : 1); // สัตว์เทพใช้จ่ายไม่ได้
  const kindOf = c => (isBeast(c) ? 'beast' : KIND[c]);
  // ของ 3 ใบบนชั้น: ถูก กลาง แพง ไม่ซ้ำกัน
  const stock = (rnd, w) => { const at = l => l[Math.floor(rnd() * l.length)], k = p => Object.keys(PRICE).filter(c => p.includes(PRICE[c]) && (w || c !== 'snare')); return [at(k([2])), at(k([3])), at(k([4, 5]))]; };
  // จำนวนชุดจิบิ [ชาย, หญิง] ต้องตรงกับ SUIT ใน trek.js ลำดับชุด = ชายก่อนแล้วต่อด้วยหญิง
  const SUITS = [13, 12];
  // ชุดจิบิ: สุ่มจากเพศที่ผู้เล่นเลือก ไม่ดูบทบาทเลย จึงใช้ชุดเดาบทบาทไม่ได้
  function costumes(players, rnd) {
    const bag = { m: [], f: [] };
    return players.map(p => { const g = p.g === 'm' || p.g === 'f' ? p.g : rnd() < .5 ? 'm' : 'f'; if (!bag[g].length) bag[g] = shuffle(Array.from({ length: SUITS[g === 'm' ? 0 : 1] }, (_, i) => i), rnd); return bag[g].pop() + (g === 'f' ? SUITS[0] : 0); });
  }

  // สุ่มตัวละครไม่ซ้ำกัน แล้วรับเฉพาะชุดที่แต้มพลังสองฝ่ายสมดุล
  // โต๊ะที่ฝ่ายดีมากกว่าจำนวนตัวละคร ที่เหลือเป็นอัศวินโต๊ะกลม (ซ้ำกันได้เฉพาะตัวนี้)
  const fill = (a, k) => { while (a.length < k) a.push('knight'); return a; };
  function deal(n, o, rnd, free) {
    const ne = evilCount(n, o), ng = n - ne, W = POWER[o.len], goal = TARGET[o.len][n] + (o.road ? (packOf(o) === 1 ? CARDS1 : CARDS)[o.len][n] || 0 : 0) + (o.road && packOf(o) === 2 && o.deep !== false && o.len === 10 && n < 10 ? 7 : 0) + (o.hard && n < 22 ? 6 : 0) + (!o.grit ? 0 : o.len === 5 ? (n < 9 ? 7.5 : n < 12 ? 4 : 1.5) : n < 6 ? 6 : n < 8 ? 3 : 0); // แรงฮึดช่วยฝ่ายร้ายมากกว่าในเกม 5 รอบและโต๊ะเล็ก จึงแจกตัวละครฝ่ายดีให้แรงขึ้นชดเชย (จำลองทีละขนาดโต๊ะ)
    let best = null, gap = Infinity;
    for (let t = 0; t < 300; t++) {
      const g = fill(['merlin', ...shuffle(GOOD.slice(1), rnd).slice(0, ng - 1 > 10 ? Math.min(ng - 1, 9 + Math.floor(rnd() * 4)) : ng - 1)], ng);
      const e = ['assassin', ...shuffle(BAD.slice(1).filter(r => r !== 'morgana' || g.includes('percival')), rnd).slice(0, ne - 1)];
      const d = Math.abs(sum(g.map(r => W[r])) - sum(e.map(r => W[r])) - goal);
      if (d < gap) { gap = d; best = [...g, ...e]; }
      if (free || gap <= SLACK) break;
    }
    return best;
  }

  function create(players, options, rnd = Math.random, forced) {
    const n = players.length;
    if (n < MIN || n > MAX) throw new Error('players');
    const o = cleanOptions(n, options || {}), ne = evilCount(n, o);
    let cast;
    if (o.classic) {
      cast = ['assassin', ...['morgana', 'mordred', 'oberon'].filter(k => o[k])];
      while (cast.length < ne) cast.push('minion');
      cast.push('merlin'); if (o.percival) cast.push('percival');
      while (cast.length < n) cast.push('knight');
    } else { o.lady = false; cast = forced || deal(n, o, rnd, options && options.free); }
    if (o.step) o.road = o.lady = false; // เกมแรก: การ์ดกลางทางเปิดในภารกิจที่ 2 หีบสมบัติในภารกิจที่ 3 ยังไม่มีกระจกและแรงฮึด
    const roles = shuffle(cast, rnd), L = Math.floor(rnd() * n), persona = shuffle([...Array(MAX).keys()], rnd), suit = costumes(players, rnd);
    const G = {
      q: 1, ph: o.story ? 'story' : 'reveal', P: players.map((p, i) => ({ n: p.n, b: p.b ? 1 : 0, z: o.rp ? persona[i] : -1, k: suit[i] })), o, ne,
      roles, know: [], L, R: 0, V: 0, T: [], act: {}, res: [], H: [],
      lady: o.lady ? (L + n - 1) % n : -1, past: [], claims: [], look: -1, seen: {},
      used: {}, notes: {}, ban: [], curse: -1, x3: [], purge: false, hide: false, guard: -1, news: [], cards: null,
      ok: false, win: null, why: '', hit: -1, asked: null, pend: [],
      hand: o.road ? players.map(() => []) : null, road: {}, got: {}, hurt: [], gust: false, heir: -1, giver: -1, shop: null, bids: {}, deal: {}, gate: null, must: [], snag: {}, saga: { m: [], g: [], s: [], w: [] },
    };
    if (G.hand) for (let k = 0; k < HAND[0]; k++) seats(G).forEach(i => draw(G, i, rnd));
    G.know = roles.map((r, i) => start(G, i, rnd)); grit(G); G.nx = ahead(G);
    G.talk = Array.from({ length: o.len }, () => roles.reduce((m, r, j) => m | ((isGood(r) !== (rnd() < CFG.talk[o.len])) ? 1 << j : 0), 0));
    return G;
  }

  const seats = G => G.P.map((_, i) => i);
  const lenOf = G => G.o.len || 5; // เกมที่ค้างจากเวอร์ชันก่อนไม่มีค่านี้ = 5 รอบ
  // แรงฮึด: ก่อนภารกิจที่ 2 เป็นต้นไป ฝ่ายที่ห่างชัยชนะกว่าได้ภารกิจที่ง่ายขึ้น  -1 = ฝ่ายดีตาม ทีมเล็กลง 1 คน  1 = ฝ่ายร้ายตาม ทีมใหญ่ขึ้น 1 คน
  // ทุกคนเห็นคะแนนอยู่แล้ว จึงไม่บอกใบ้บทบาท  คิดครั้งเดียวตอนเปิดภารกิจ แล้วเก็บไว้ที่ G.z (จำนวนคน) กับ G.gr
  const baseSize = G => SIZE[G.P.length][stair(G.P.length, lenOf(G))[G.R]];
  function grit(G) { const { won, lost, w, l } = tally(G), d = G.o.grit && !G.o.step && G.R ? Math.sign(l - lost - (w - won)) : 0, b = baseSize(G); G.z = Math.max(2, Math.min(G.P.length - 1, b + d)); G.gr = G.z - b; }
  const sizeOf = G => G.z || baseSize(G), needOf = (G, r = G.R) => failsNeeded(G.P.length, r, lenOf(G));
  const tally = G => { const won = G.res.filter(x => x.ok).length, lost = G.res.length - won, [w, l] = WIN[lenOf(G)]; return { won, lost, w, l, last: won === w - 1 || lost === l - 1 }; };
  // กระจกแห่งทะเลสาบส่อง 3 ครั้งต่อเกม: หลังรอบ 2, 3, 4 (เกมสั้น) หรือหลังรอบ 3, 5, 7
  const MIRROR = { 5: [1, 2, 3], 10: [2, 4, 6] };
  const evilSeats = G => seats(G).filter(i => !isGood(G.roles[i]));

  // สิ่งที่แต่ละคนรู้ตั้งแต่เริ่ม: e = ฝ่ายร้าย, m = เมอร์ลินหรือมอร์กานา, g = ฝ่ายดีแน่นอน, p = หนึ่งในสองคนนี้เป็นฝ่ายร้าย, t = หนึ่งในกลุ่มนี้คือเมอร์ลิน
  function start(G, i, rnd) {
    const n = G.P.length, R = G.roles, r = R[i], others = seats(G).filter(j => j !== i), pick = a => a[Math.floor(rnd() * a.length)];
    if (r === 'merlin') {
      const l = others.filter(j => !isGood(R[j]) && R[j] !== 'mordred');
      if (!G.o.classic && R.includes('annowre')) l.push(pick(others.filter(j => isGood(R[j]) && R[j] !== 'knight')));
      return l.sort((a, b) => a - b).map(j => [j, 'e']);
    }
    if (r === 'percival') return others.filter(j => ['merlin', 'morgana'].includes(R[j])).map(j => [j, 'm']);
    if (!isGood(r) && r !== 'oberon') {
      const l = others.filter(j => !isGood(R[j]) && R[j] !== 'oberon').map(j => [j, 'e']);
      if (r === 'accolon' && !G.o.classic) l.push(...shuffle([R.indexOf('merlin'), ...shuffle(others.filter(j => isGood(R[j]) && R[j] !== 'merlin'), rnd).slice(0, Math.min(4, n - G.ne - 1) - 1)], rnd).map(j => [j, 't']));
      return l;
    }
    if (r === 'guinevere') return [[pick(others.filter(j => isGood(R[j]))), 'g']];
    if (r === 'gawain') return shuffle([pick(others.filter(j => !isGood(R[j]))), pick(others.filter(j => isGood(R[j])))], rnd).map(j => [j, 'p']);
    return [];
  }

  const go = (G, ph) => { G.ph = ph; G.q++; G.act = {}; };

  // ใครต้องลงมือในขั้นนี้
  function actors(G) {
    switch (G.ph) {
      case 'story': case 'reveal': case 'power': case 'vote': return seats(G);
      case 'propose': return [G.L];
      case 'quest': return G.hand ? seats(G) : G.T; // คนที่ไม่ได้ไปก็ต้องตอบ (วางหรือเก็บการ์ด) จึงไม่มีใครรู้ว่าใครวาง
      case 'lady': case 'ladysee': return [G.lady];
      case 'gift': return [G.giver];
      case 'stab': return [G.roles.indexOf('assassin')];
      default: return [];
    }
  }
  const waiting = G => actors(G).filter(i => !(i in G.act));

  // ต้นภารกิจ: ทุกคนได้การ์ดจังหวะพลังพร้อมกัน (ทั้งคนที่มีและไม่มีพลังให้กด) โต๊ะจึงดูไม่ออกว่าใครใช้
  const open = G => go(G, G.o.classic ? 'propose' : 'power');
  // ของที่รออยู่ในภารกิจถัดไป บอกทั้งโต๊ะล่วงหน้า จะได้อ่านการ์ดและเก็บการ์ดไว้จ่ายทัน: c = ของในร้าน  g = เปิดดินแดนสัตว์เทพ
  function ahead(G) { const r = G.R + 1, len = lenOf(G); return r >= len || !deep(G) ? null : shopOpen(r, len) ? { c: stock(Math.random, wild(G)) } : wild(G) && r in LAND ? { g: 1 } : null; }
  // เวลาอ่านและตัดสินใจของขั้นนี้ (วินาที) เริ่มนับหลังทุกคนดูฉากคั่นจบ  คิดจากสิ่งที่ทุกคนเห็นเหมือนกันเท่านั้น เวลาจึงไม่บอกใบ้อะไร  0 = ไม่จับเวลา
  function allow(G) {
    const ph = G.ph, early = G.hand && G.R < 2 ? 15 : 0, buy = G.shop && !G.shop.sold || G.gate && !G.gate.run;
    const s = ph === 'power' ? 40 + (G.hand ? (G.R ? 15 : 35) : 0) + (buy ? 60 : 0) + early : ph === 'quest' ? (G.hand ? 75 + early : 0) : ph === 'gift' ? 60 : 0;
    return G.o.tm === 2 ? 0 : Math.round(s * (G.o.tm === 1 ? 1.75 : 1));
  }
  function nextRound(G) {
    G.R++; G.V = 0; G.T = []; G.ban = []; G.road = {}; grit(G);
    if (G.o.step && !G.hand) { G.o.road = true; G.hand = G.P.map(() => []); for (let k = 0; k < HAND[0]; k++) seats(G).forEach(i => draw(G, i, Math.random)); }
    else if (G.hand) seats(G).forEach(i => draw(G, i, Math.random));
    for (const i of [].concat(G.hurt)) if (i >= 0 && G.P.length - G.ban.length - 1 >= sizeOf(G)) { G.ban.push(i); G.news.push({ r: G.R, v: 0, k: 'hurt', a: i }); }
    G.hurt = []; G.bids = {}; G.deal = {}; G.shop = deep(G) && shopOpen(G.R, lenOf(G)) ? { c: G.nx?.c || stock(Math.random, wild(G)), sold: null } : null; G.nx = ahead(G);
    G.must = []; G.gate = wild(G) && G.R in LAND ? { m: gateSlots(G.P.length), run: null, p: 0 } : null;
    if (G.hand) G.hand.forEach((h, i) => h.forEach((c, j) => { if (c.startsWith('egg')) { h[j] = 'cub' + c[3]; (G.got[i] = G.got[i] || []).push(h[j]); } })); // ไข่ฟัก
    open(G);
  }
  const onward = G => (G.lady >= 0 && MIRROR[lenOf(G)].includes(G.R) && G.past.length + 1 < G.P.length ? go(G, 'lady') : nextRound(G));
  function finish(G, side, why) { G.win = side; G.why = why; go(G, 'over'); }

  // ---------------- พลัง ----------------
  // คืน '' เมื่อใช้ได้ หรือเหตุผลที่ยังใช้ไม่ได้
  function powerState(G, seat) {
    const a = !G.o.classic && ACTIVE[G.roles[seat]];
    if (!a) return 'none';
    if (G.used[seat]) return 'used';
    if (G.ph === 'power') return !a.ph.includes('propose') || a.k === 'x3' || seat in G.act || targets(G, seat).length < a.pick ? 'later' : '';
    if (!a.ph.includes(G.ph)) return 'later';
    if (G.ph === 'vote' && seat in G.act) return 'later';
    if (G.ph === 'quest' && (!G.T.includes(seat) || seat in G.act)) return 'later';
    if (a.k === 'card' && !targets(G, seat).length) return 'later';
    if (a.k === 'ban' || a.k === 'lead') return 'later'; // ใช้ได้เฉพาะจังหวะพลัง ถ้าใช้ตอนเลือกทีม โต๊ะเห็นผลทันทีแล้วจับได้ว่าใครเพิ่งกด
    return '';
  }
  function targets(G, seat) {
    const a = ACTIVE[G.roles[seat]], n = G.P.length;
    let l = seats(G).filter(j => j !== seat || a.self);
    if (a.k === 'card') { const x = G.res[G.res.length - 1]; l = x ? l.filter(j => x.t.includes(j)) : []; }
    if (a.k === 'ban') l = n - G.ban.length - 1 >= sizeOf(G) ? l.filter(j => !G.ban.includes(j) && !(G.must || []).includes(j)) : [];
    if (a.k === 'lead') l = l.filter(j => j !== G.L);
    return l;
  }
  // เวลาถูกส่องด้วยพลัง สมุนมอร์เดร็ดดูเหมือนฝ่ายดี
  const seems = (G, j) => isGood(G.roles[j]) || G.roles[j] === 'minion';

  function usePower(G, seat, v) {
    if (powerState(G, seat)) return false;
    const a = ACTIVE[G.roles[seat]], ok = targets(G, seat), t = Array.isArray(v) ? v : [];
    if (t.length !== a.pick || new Set(t).size !== t.length || !t.every(j => ok.includes(j))) return false;
    const note = x => (G.notes[seat] = G.notes[seat] || []).push({ k: a.k, t, ...x });
    G.used[seat] = 1; if (G.saga) (G.saga.w ||= []).push([G.R, seat, t]); // โต๊ะไม่เห็นว่าใครใช้พลัง เฉลยทีเดียวหลังจบเกม
    if (!isGood(G.roles[seat]) && t.some(j => G.roles[j] === 'knight')) { note({ x: 1 }); return true; } // อัศวินโต๊ะกลมต้านพลังฝ่ายร้าย
    const news = j => G.news.push({ r: G.R, v: G.V, k: a.k, a: j });
    // ผลที่ทุกคนเห็นจะเผยพร้อมกันเมื่อทุกคนตอบครบ ไม่ให้จับได้ว่าใครเพิ่งกด
    if (G.ph === 'power' && ['ban', 'curse', 'lead'].includes(a.k)) { G.pend.push([a.k, t[0]]); note({}); return true; }
    switch (a.k) {
      case 'look': note({ good: seems(G, t[0]) }); break;
      case 'cmp': note({ same: seems(G, t[0]) === seems(G, t[1]) }); break;
      case 'card': note({ good: !!G.cards[t[0]] }); break;
      case 'guard': G.guard = t[0]; note({}); break;
      case 'ban': G.ban.push(t[0]); news(t[0]); note({}); break;
      case 'curse': G.curse = t[0]; news(t[0]); note({}); break;
      case 'x3': G.x3.push(seat); note({}); break;
      case 'purge': G.purge = true; note({}); break;
      case 'hide': G.hide = true; note({}); break;
      case 'lead': G.L = t[0]; news(t[0]); note({}); go(G, 'propose'); break;
    }
    return true;
  }

  // จบจังหวะพลัง: เผยผลที่ค้างไว้แบบสลับลำดับ แล้วให้ผู้นำเลือกทีม
  // ปิดร้าน: ใบเดียวกันหลายคนยื่น คนจ่ายมากสุดได้ เท่ากันสุ่ม คนแพ้ไม่เสียการ์ด ทุกคนรู้แค่ว่าใบไหนขายออก
  function closeShop(G) {
    if (!G.shop || G.shop.sold) return;
    G.shop.sold = G.shop.c.map((c, g) => {
      const l = shuffle(Object.entries(G.bids).filter(x => x[1].g === g), Math.random).sort((a, b) => b[1].val - a[1].val);
      l.forEach(([i], k) => { G.deal[i] = { c, ok: k ? 0 : 1 }; });
      if (!l.length) return 0;
      const [i, b] = l[0]; G.hand[i] = G.hand[i].filter((_, j) => !b.pay.includes(j)); G.hand[i].push(c); G.saga?.s.push([G.R, Number(i), c, b.val]); return 1;
    });
    G.bids = {};
  }
  // เปิดปากถ้ำ: run = [[ที่นั่ง, จำนวนการ์ดที่ยื่น]] เรียงจากมากไปน้อย คนแรก ๆ ได้เข้า จ่ายเฉพาะคนที่ได้เข้า
  function openGate(G) {
    if (!G.gate || G.gate.run) return;
    const run = shuffle(Object.entries(G.bids), Math.random).map(([i, b]) => [Number(i), b.val]).sort((a, b) => b[1] - a[1]);
    G.must = run.slice(0, G.gate.m).map(x => x[0]); G.gate.run = run; G.gate.p = eggChance(sum(run.map(x => x[1])), G.P.length);
    G.must.forEach(i => { const b = G.bids[i]; G.hand[i] = G.hand[i].filter((_, j) => !b.pay.includes(j)); });
    G.bids = {};
  }
  function reveal(G) {
    closeShop(G); openGate(G);
    const n = G.P.length;
    for (const [k, a] of shuffle(G.pend, Math.random)) {
      if (k === 'ban' && (G.ban.includes(a) || G.must.includes(a) || n - G.ban.length - 1 < sizeOf(G))) continue;
      if (k === 'ban') G.ban.push(a); else if (k === 'curse') G.curse = a; else G.L = a;
      G.news.push({ r: G.R, v: G.V, k, a });
    }
    G.pend = []; go(G, 'propose');
  }
  // ทุกคนตอบครบ: สับการ์ดกลางทาง เปิดทุกใบ แล้วค่อยนับการ์ดภารกิจ
  function settle(G) {
    if (waiting(G).length) return;
    const all = shuffle(Object.entries(G.road || {}), Math.random), laid = all.map(x => x[1]);
    const sure = x => GOLD.includes(x[1]) || isBeast(x[1]), show = [...all.filter(x => !sure(x)), ...all.filter(sure)], c = show.map(x => x[1]), roar = c.some(k => k.startsWith('cub')), will = [...new Set(show.filter(x => x[1].startsWith('god')).map(x => G.fate[x[0]]))], god = will.length === 1, dead = c.includes('seal'), flip = !dead && c.filter(k => k === 'mirror').length % 2 === 1;
    // ใบไหนไม่มีผล: ผนึกเวทปิดทุกใบที่ไม่ใช่สมบัติ แล้วกุญแจปิดกับดัก สนิมปิดการแก้ (กุญแจกับสนิมมาคู่กันหักล้างกันเอง)
    const key = !dead && c.includes('key'), rust = !dead && c.includes('rust'), both = key && rust;
    const off = c.map(k => (isBeast(k) ? 0 : roar ? 1 : GOLD.includes(k) ? (k === 'grail' && rust && !both ? 1 : 0) : dead ? (k === 'seal' ? 0 : 1) : both ? (k === 'key' || k === 'rust' ? 1 : 0) : key && KIND[k] === 'trap' || rust && KIND[k] === 'aid' ? 1 : 0));
    const live = c.filter((_, i) => !off[i]).map(k => (flip ? { shield: 'pit', pit: 'shield' }[k] || k : k)), num = k => live.filter(x => x === k).length;
    const bad = G.T.filter(i => !G.act[i]).sort((a, b) => (G.roles[a] === 'oberon') - (G.roles[b] === 'oberon'));
    const wiped = G.purge && bad.length > 0;
    if (wiped) bad.pop(); // กาลาฮัดล้างใบที่แรงที่สุด
    if (G.purge) { const i = G.roles.indexOf('galahad'), x = (G.notes[i] || []).find(x => x.k === 'purge'); if (x) x.good = wiped; } // เจ้าตัวรู้คนเดียวว่าลบได้จริงไหม
    const guard = num('shield') + 2 * num('grail'), saved = Math.min(guard, bad.length), stop = Math.min(guard - saved, num('pit')); bad.length -= saved; // โล่กันการ์ดล้มเหลวก่อน ที่เหลือกันหลุมพราง
    const base = sum(bad.map(i => (G.roles[i] === 'oberon' && !G.o.classic ? 2 : 1))), twice = bad.length && num('blade') ? 1 : 0, s = base * (1 + twice) + num('pit') - stop, deep = s - base;
    const met = s < needOf(G), ok = god ? will[0] === 1 : met; // ร่างเทพสั่งผลได้เหนือการ์ดทุกใบ ถ้ามีสองตัวสั่งสวนกันถือว่าหักล้างกัน
    for (let k = num('bread'); k--;) G.T.forEach(i => draw(G, i, Math.random)); // ทุกใบมีผล วางเสบียง 2 ใบ ทีมจั่ว 2 รอบ
    G.hurt = shuffle(G.T, Math.random).slice(0, num('net')); // ตาข่ายใบละ 1 คน ไม่ซ้ำกัน
    if (num('wind')) G.gust = true;
    if (num('crown')) G.heir = Number(show.find(x => x[1] === 'crown')[0]);
    // บ่วงจับสัตว์: ถ้ามีคนในทีมซ่อนไข่ ลูกสัตว์ หรือร่างเทพ สัตว์ 1 ตัวย้ายไปอยู่กับคนวาง (โต๊ะเห็นแค่ว่ามีบ่วง)
    const tale = { t: G.T.slice(), b: G.T.filter(i => !G.act[i]), c: all.map(x => { const j = show.indexOf(x); return [Number(x[0]), x[1], j < 0 ? 0 : off[j] ? 2 : 1]; }) }; G.snag = {};
    show.forEach((x, j) => { if (x[1] !== 'snare' || off[j]) return; const own = G.T.flatMap(i => G.hand[i].map((c, k) => (isBeast(c) ? [i, k] : null)).filter(Boolean)); if (!own.length) return; const [i, k] = own[Math.floor(Math.random() * own.length)], to = Number(x[0]), b = G.hand[i].splice(k, 1)[0]; gain(G, to, b); G.snag[to] = { got: b }; G.snag[i] = { lost: b }; (tale.sn = tale.sn || []).push([i, to, b]); });
    let egg, evo = 0; // evo = มีลูกสัตว์ในทีมวิวัฒนาการกี่ตัว  egg 1 = มีคนในทีมได้ไข่ 0 = รังว่าง ทีมได้การ์ดปลอบใจคนละใบ
    if (G.gate && G.gate.run) {
      G.T.forEach(i => { const h = G.hand[i], j = h.findIndex(c => c.startsWith('cub')); if (j >= 0) { h[j] = 'god' + h[j][3]; (G.got[i] = G.got[i] || []).push(h[j]); evo++; (tale.ev = tale.ev || []).push([i, h[j]]); } });
      egg = Math.random() < G.gate.p ? 1 : 0;
      if (egg) { const pot = G.T.flatMap(i => Array(G.must.includes(i) ? 3 : 1).fill(i)), i = pot[Math.floor(Math.random() * pot.length)]; gain(G, i, 'egg' + (Math.random() < 1 / 3 ? 1 : LAND[G.R])); tale.eg = i; } else G.T.forEach(i => draw(G, i, Math.random));
    }
    G.cards = Object.fromEntries(G.T.map(i => [i, G.act[i]]));
    G.res.push({ f: bad.length, s, ok, t: G.T, ...(ok !== met ? { fl: 1 } : {}), ...(egg === undefined ? {} : { egg, evo }), p: wiped ? 1 : 0, h: num('fog') ? 1 : 0, ...(G.hide ? { hd: needOf(G) } : {}), ...(G.hand ? { rd: { n: laid.length, c, off, x: dead ? 1 : 0, m: flip ? 1 : 0, g: saved, d: deep, ...(stop ? { pg: stop } : {}), ...(num('rust') ? { nb: 1 } : {}), hurt: G.hurt.length ? G.hurt[0] : -1, ...(G.hurt.length > 1 ? { hurts: G.hurt } : {}), heir: G.heir, ...(will.length ? { will: god ? will[0] : -1 } : {}), ...(num('lamp') ? { by: show.map(x => Number(x[0])) } : {}) } } : {}) });
    G.saga?.m.push(tale); G.purge = G.hide = false;
    go(G, 'result');
  }
  // คืน true เมื่อการกระทำถูกกติกาและสถานะเปลี่ยน
  function apply(G, seat, k, v) {
    const n = G.P.length;
    if (k === 'next') {
      if (G.ph === 'voted') {
        if (G.ok) { G.got = {}; go(G, 'quest'); return true; }
        G.V++;
        if (G.V >= 5) { finish(G, 'evil', 'votes'); return true; }
        G.L = (G.L + 1) % n; G.T = []; go(G, 'propose'); return true;
      }
      if (G.ph === 'result') {
        const was = G.L, won1 = G.res[G.res.length - 1].ok; G.L = (G.L + 1) % n;
        const { won, lost, w, l } = tally(G);
        if (lost < l && won < w) {
          if (G.heir >= 0) { G.L = G.heir; G.news.push({ r: G.R + 1, v: 0, k: 'heir', a: G.L }); }
          else if (G.gust) { do G.L = Math.floor(Math.random() * n); while (G.L === was); G.news.push({ r: G.R + 1, v: 0, k: 'gust', a: G.L }); }
        }
        G.gust = false; G.heir = -1;
        if (lost >= l) finish(G, 'evil', 'quests');
        else if (won >= w) go(G, 'stab');
        else if (G.hand && won1 && !G.res[G.res.length - 1].rd?.nb && !(G.o.step && G.R < 2)) { G.giver = was; go(G, 'gift'); }
        else onward(G);
        return true;
      }
      return false;
    }
    if (!Number.isInteger(seat) || seat < 0 || seat >= n) return false;
    if (k === 'power') {
      const now = G.ph === 'power';
      if (!usePower(G, seat, v)) return false;
      if (now) { G.act[seat] = 1; if (!waiting(G).length) reveal(G); }
      return true;
    }
    if (!waiting(G).includes(seat)) return false;
    const seatOk = t => Number.isInteger(t) && t >= 0 && t < n;

    if ((G.ph === 'story' || G.ph === 'reveal') && k === 'ready') {
      G.act[seat] = 1;
      if (!waiting(G).length) { if (G.ph === 'story') go(G, 'reveal'); else open(G); }
      return true;
    }
    // ยื่นประมูลลับ v = {g: ใบที่ 0–2 บนชั้น, pay: ลำดับการ์ดในมือที่ใช้จ่าย} แล้วยังต้องตอบจังหวะพลังต่อ
    if (G.ph === 'power' && k === 'bid') {
      if (G.gate && !G.gate.run) {
        const h = G.hand[seat], P = v && v.pay;
        if (seat in G.bids || G.ban.includes(seat) || !Array.isArray(P) || !P.length || new Set(P).size !== P.length || !P.every(j => Number.isInteger(j) && j >= 0 && j < h.length && worth(h[j]))) return false;
        G.bids[seat] = { g: -1, pay: P.slice(), val: sum(P.map(j => worth(h[j]))) }; return true;
      }
      const h = G.hand && G.hand[seat], P = v && v.pay, c = G.shop && !G.shop.sold && G.shop.c[v && v.g];
      if (!h || !c || seat in G.bids || !Array.isArray(P) || new Set(P).size !== P.length || !P.every(j => Number.isInteger(j) && j >= 0 && j < h.length && worth(h[j]))) return false;
      const val = sum(P.map(j => worth(h[j]))); if (val < PRICE[c]) return false;
      G.bids[seat] = { g: v.g, pay: P.slice(), val }; return true;
    }
    if (G.ph === 'power' && k === 'pass') {
      G.act[seat] = 1;
      if (!waiting(G).length) reveal(G);
      return true;
    }
    if (G.ph === 'propose' && k === 'team') {
      if (!Array.isArray(v) || !v.every(seatOk) || new Set(v).size !== v.length || v.length !== sizeOf(G) || v.some(j => G.ban.includes(j)) || !(G.must || []).every(j => v.includes(j))) return false;
      G.T = v.slice().sort((a, b) => a - b);
      go(G, 'vote');
      return true;
    }
    if (G.ph === 'vote' && k === 'vote') {
      G.act[seat] = v ? 1 : 0;
      if (!waiting(G).length) {
        const weight = i => (i === G.curse ? 0 : G.x3.includes(i) ? 3 : 1);
        const yes = seats(G).filter(i => G.act[i]);
        const wy = sum(yes.map(weight)), wn = sum(seats(G).filter(i => !G.act[i]).map(weight));
        G.ok = wy > wn;
        G.H.push({ r: G.R, l: G.L, t: G.T, y: yes, wy, wn, ok: G.ok, x3: G.x3.length, c: G.curse });
        G.curse = -1; G.x3 = [];
        go(G, 'voted');
      }
      return true;
    }
    if (G.ph === 'quest' && G.hand && !G.T.includes(seat)) {
      const h = G.hand[seat];
      if (k === 'keep') G.act[seat] = 1;
      else if (k === 'lay') { // v = ลำดับการ์ด หรือ {i, ok} สำหรับร่างเทพ (อยากให้สำเร็จหรือล้มเหลว)
        const j = v && typeof v === 'object' ? v.i : v, c = h[j];
        if (!Number.isInteger(j) || !c || c.startsWith('egg') || c.startsWith('god') && !(v && typeof v === 'object')) return false;
        h.splice(j, 1); G.road[seat] = c; if (c.startsWith('god')) (G.fate = G.fate || {})[seat] = v.ok ? 1 : 0; G.act[seat] = 1;
      }
      else return false;
      settle(G); return true;
    }
    if (G.ph === 'quest' && k === 'card') {
      G.act[seat] = isGood(G.roles[seat]) || v ? 1 : 0; // ฝ่ายดีเล่นได้แต่การ์ดสำเร็จ
      settle(G); return true;
    }
    // ผู้นำมอบสมบัติ: ทุกคนเห็นว่าใครได้ แต่คนได้รู้คนเดียวว่าเป็นอะไร ('random' = หมดเวลา สุ่มให้)
    if (G.ph === 'gift' && (k === 'gift' || k === 'random')) {
      const m = giftCount(n), t = k === 'random' ? shuffle(seats(G).filter(j => j !== seat), Math.random).slice(0, m) : v;
      if (!Array.isArray(t) || t.length !== m || new Set(t).size !== m || !t.every(j => seatOk(j) && j !== seat)) return false;
      t.forEach(j => { const c = loot(G, Math.random); gain(G, j, c); G.saga?.g.push([G.R, seat, j, c]); G.news.push({ r: G.R + 1, v: 0, k: 'gift', a: j, b: seat }); });
      onward(G); return true;
    }
    if (G.ph === 'lady' && k === 'look') {
      if (!seatOk(v) || v === seat || G.past.includes(v)) return false;
      G.look = v;
      (G.seen[seat] = G.seen[seat] || []).push([v, isGood(G.roles[v]) ? 'good' : 'evil']);
      go(G, 'ladysee');
      return true;
    }
    if (G.ph === 'ladysee' && k === 'claim') {
      G.claims.push({ r: G.R, by: seat, who: G.look, say: v === 'good' || v === 'evil' ? v : '' });
      G.past.push(seat);
      G.lady = G.look; G.look = -1;
      nextRound(G);
      return true;
    }
    if (G.ph === 'stab' && k === 'stab') {
      if (!seatOk(v) || !isGood(G.roles[v])) return false;
      G.hit = v;
      if (G.roles[v] !== 'merlin') finish(G, 'good', 'missed');
      else if (G.guard === v) finish(G, 'good', 'guarded');
      else finish(G, 'evil', 'merlin');
      return true;
    }
    return false;
  }

  // ผลภารกิจที่ทุกคนเห็น (คลอดัสปิดบังจำนวนได้)
  // หมอกปิดจำนวน: ห้ามบอกทางอ้อมว่าโล่ลบไปกี่ใบหรือหลุมพรางนับเพิ่มเท่าไร
  // สิ่งที่โต๊ะเห็นจากผลภารกิจ: พลังไม่ถูกประกาศ ใบที่กาลาฮัดลบ (p) เห็นเป็นการ์ดสำเร็จ
  // คลอดัส (hd = จำนวนที่ทำให้ล้ม) ให้เห็นการ์ดล้มเหลวเท่าที่พอให้ภารกิจล้ม ภารกิจสำเร็จก็ไม่เห็นเลย   h = การ์ดหมอก ซึ่งทุกคนเห็นว่าเปิด
  const veil = ({ hd, ...x }) => ({ ...x, p: 0, ...(hd ? { f: x.ok ? 0 : Math.min(x.f, hd), s: x.ok ? 0 : Math.min(x.s, hd) } : {}) });
  const pubRes = x => (x.h ? { f: -1, s: -1, ok: x.ok, t: x.t, p: 0, h: 1, ...('egg' in x ? { egg: x.egg, evo: x.evo } : {}), ...(x.rd ? { rd: { ...x.rd, g: -1, d: -1, pg: 0 } } : {}) } : veil(x));
  // ผลโหวตที่โต๊ะเห็น: ใครโหวตอะไร และผ่านหรือไม่  tw = ผลไม่ตรงกับจำนวนเสียง (มีตราหลวงหรือคำสาปอยู่) โดยไม่บอกว่าของใคร
  const pubVote = (n, h) => ({ r: h.r, l: h.l, t: h.t, y: h.y, ok: h.ok, tw: h.y.length > n - h.y.length !== h.ok ? 1 : 0 });
  // เหตุการณ์ที่โต๊ะเห็น: มีแต่เรื่องจากการ์ดกลางทาง พลังไม่ขึ้นประกาศ (คนที่ไปไม่ได้ดูจาก ban ผู้นำดูจาก L)
  const POWERS = ['ban', 'curse', 'lead'], pubNews = G => G.news.filter(x => !POWERS.includes(x.k));
  // ข้อมูลที่ทุกคนเห็นได้
  function pub(G) {
    const end = G.ph === 'stab' || G.ph === 'over';
    return {
      q: G.q, ph: G.ph, P: G.P, o: G.o, ne: G.ne, L: G.L, R: G.R, V: G.V, T: G.T, z: sizeOf(G), gr: G.gr || 0,
      D: Object.keys(G.act).map(Number), res: G.res.map(pubRes), H: G.H.map(h => pubVote(G.P.length, h)), ok: G.ok,
      lady: G.lady, past: G.past, claims: G.claims, look: G.look, shop: G.shop || null, nx: G.nx || null, gate: G.gate ? { m: G.gate.m, run: G.gate.run, p: G.gate.p } : null, must: G.must || [], ban: G.ban, news: pubNews(G),
      cast: G.roles.slice().sort((a, b) => ALL.indexOf(a) - ALL.indexOf(b)),
      ev: end ? evilSeats(G) : null, as: end ? G.roles.indexOf('assassin') : -1, giver: G.ph === 'gift' ? G.giver : -1,
      roles: G.ph === 'over' ? G.roles : null, ...(G.ph === 'over' && G.saga ? { saga: G.saga } : {}), win: G.win, why: G.why, hit: G.hit,
    };
  }
  // ข้อมูลลับของผู้เล่นคนเดียว
  function priv(G, i) {
    const st = powerState(G, i);
    return {
      role: G.roles[i], know: G.know[i], seen: G.seen[i] || [], notes: G.notes[i] || [],
      did: i in G.act ? G.act[i] : null, hand: G.hand ? G.hand[i] : null, got: G.got ? G.got[i] || [] : [], laid: (G.road || {})[i] || '', bid: G.bids && G.bids[i] ? { g: G.bids[i].g, val: G.bids[i].val } : null, deal: G.deal && G.deal[i] || null, snag: G.snag && G.snag[i] || null, pw: st, tg: st === '' ? targets(G, i) : [],
    };
  }

  // ======================= บอท =======================
  // บอทคิดจากข้อมูลที่ผู้เล่นที่นั่งนั้นรู้จริงเท่านั้น: ไล่ทุกชุดฝ่ายร้ายที่เป็นไปได้แล้วให้น้ำหนักตามผลภารกิจและการโหวต
  const POP = new Uint8Array(1 << SMALL);
  for (let i = 1; i < POP.length; i++) POP[i] = POP[i >> 1] + (i & 1);
  const pc = m => POP[m & 32767] + POP[m >>> SMALL]; // นับบิตได้ถึง 30 ที่นั่ง
  const combos = {};
  function sets(n, k) {
    return combos[n + '-' + k] ||= Int32Array.from({ length: 1 << n }, (_, i) => i).filter(m => POP[m] === k);
  }
  const mask = a => a.reduce((m, j) => m | (1 << j), 0);
  const memo = new WeakMap();
  const pw = (b, m) => Array.from({ length: m + 1 }, (_, i) => b ** i);
  // หลุมพรางที่เปิดแล้วมีผล ทำให้ทีมที่ไม่มีคนทรยศล้มได้
  const trapped = r => !!r.rd && r.rd.c.some((k, i) => k === (r.rd.m ? 'shield' : 'pit') && !r.rd.off[i]);
  const NEMAX = 12, yd = pw(1.28, NEMAX), nd = pw(0.68, NEMAX), yc = pw(0.86, NEMAX), nc = pw(1.13, NEMAX);
  // น้ำหนักของชุดฝ่ายร้ายหนึ่งชุด จากผลภารกิจ การโหวต และเสียงลือบนโต๊ะ (soft = ไม่ตัดทิ้งขาด ใช้ตอนสุ่มเดิน)
  function scorer(G, soft) {
    const H = G.H.map(h => [mask(h.t), mask(h.y)]), X = G.res.map(pubRes).map((x, r) => ({ ...x, m: mask(x.t), pf: r ? 0.75 : 0.5, need: needOf(G, r) }));
    const tk = CFG.talk[lenOf(G)], tr = tk / (1 - tk), says = G.talk.slice(1, G.R + 1), ne = G.ne, lie = big(G) ? 2.2 : 2;
    return S => {
      let x = 1;
      for (const r of X) {
        const k = pc(r.m & S);
        if (r.fl) continue; // สัตว์เทพพลิกผล ใช้เดาไม่ได้
        if (r.h) { if (!r.ok && !k) x *= trapped(r) ? .8 : soft ? 0.02 : 0; else if (r.ok) x *= 0.4 ** k; continue; }
        const f = r.f + r.p + (r.rd ? r.rd.g : 0);
        if (k < f) { if (!soft) return 0; x *= 0.02 ** (f - k); continue; }
        // โต๊ะใหญ่ต้องใช้การ์ดล้มเหลวหลายใบ มีฝ่ายร้ายไม่ครบจำนวนก็มักส่งสำเร็จไปก่อน
        x *= f === 0 ? (r.need > 1 && k < r.need ? 0.85 ** k : (1 - r.pf) ** Math.min(k, 2)) : f === 1 ? 0.75 : 0.5;
      }
      if (x) for (const [t, y] of H) {
        const a = pc(y & S), b = ne - a;
        x *= t & S ? yd[a] * nd[b] : yc[a] * nc[b];
      }
      if (x) for (const t of says) x *= tr ** (lie * pc(t & S) - ne);
      return x;
    };
  }
  const big = G => G.P.length > SMALL;
  // โต๊ะใหญ่มีชุดที่เป็นไปได้หลายสิบล้านแบบ จึงสุ่มเดินไปตามชุดที่น่าเชื่อ (Metropolis) แล้วเก็บตัวอย่างแทน
  function sample(G) {
    const n = G.P.length, ne = G.ne, f = scorer(G, true), out = new Int32Array(700), inn = [], outs = [];
    shuffle(seats(G), Math.random).forEach((j, i) => (i < ne ? inn : outs).push(j));
    let S = mask(inn), w = f(S);
    for (let k = -900; k < out.length * 9; k++) {
      const a = Math.floor(Math.random() * ne), b = Math.floor(Math.random() * (n - ne)), Z = S ^ (1 << inn[a]) ^ (1 << outs[b]), z = f(Z);
      if (z >= w || Math.random() * w < z) { S = Z; w = z; [inn[a], outs[b]] = [outs[b], inn[a]]; }
      if (k >= 0 && k % 9 === 8) out[(k - 8) / 9] = S;
    }
    return out;
  }
  // คืน [ชุดฝ่ายร้าย, น้ำหนัก]
  function beliefs(G) {
    const key = big(G) ? G.H.length + '/' + G.res.length + '/' + G.R : G.q, old = memo.get(G);
    if (old && old.key === key) return old.v;
    let v;
    if (big(G)) { const S = sample(G); v = [S, new Float64Array(S.length).fill(1)]; }
    else { const S = sets(G.P.length, G.ne), f = scorer(G); v = [S, Float64Array.from(S, f)]; }
    memo.set(G, { key, v });
    return v;
  }
  // โอกาสที่แต่ละคนเป็นฝ่ายร้าย ในสายตาของที่นั่ง i (i = -1 คือสายตาคนนอก)
  function suspect(G, i) {
    const n = G.P.length, [S, w] = beliefs(G), p = Array(n).fill(0), f = [];
    if (i >= 0) {
      const me = 1 << i, good = isGood(G.roles[i]), cast = r => G.roles.includes(r); // รายชื่อตัวละครในเกมเป็นข้อมูลเปิดเผย
      f.push(s => (good ? !(s & me) : s & me) ? 1 : 0);
      const K = tag => mask(G.know[i].filter(x => x[1] === tag).map(x => x[0]));
      const e = K('e'), m = K('m'), g = K('g'), pr = K('p');
      if (e && G.roles[i] === 'merlin') f.push(s => { const miss = pc(e & ~s); return miss > (cast('annowre') && !G.o.classic ? 1 : 0) ? 0 : 1; });
      else if (e) f.push(s => ((s & e) === e ? 1 : 0));
      if (m) f.push(s => (pc(s & m) === (pc(m) > 1 ? 1 : 0) ? 1 : 0));
      if (g) f.push(s => (s & g ? 0 : 1));
      if (pr) f.push(s => (pc(s & pr) === 1 ? 1 : 0));
      const doubt = cast('minion') ? 1 / G.ne : 0;
      for (const x of G.notes[i] || []) {
        const t = mask(x.t);
        if (x.k === 'look') f.push(s => (x.good ? (s & t ? doubt : 1) : s & t ? 1 : 0));
        if (x.k === 'cmp') f.push(s => ((pc(s & t) !== 1) === x.same ? 1 : doubt));
        if (x.k === 'card') f.push(s => (x.good ? (s & t ? 0.3 : 1) : s & t ? 1 : 0));
      }
      for (const [j, side] of G.seen[i] || []) f.push(s => (!!(s & (1 << j)) === (side === 'evil') ? 1 : 0));
    }
    for (const c of G.claims) if (c.say && c.by !== i) f.push(s => (!(s & (1 << c.by)) && !!(s & (1 << c.who)) !== (c.say === 'evil') ? 0.15 : 1));
    if (big(G) && i >= 0) {
      const know = G.know[i].filter(x => x[1] === 'e').map(x => x[0]), role = G.roles[i];
      if (know.length) { // เมอร์ลินกับฝ่ายร้ายรู้ชื่อเกือบครบอยู่แล้ว เหลือกระจายส่วนที่ขาดตามเสียงโต๊ะ
        const out = suspect(G, -1), fake = role === 'merlin' && G.roles.includes('annowre') && !G.o.classic ? 1 : 0, miss = Math.max(0, G.ne - (know.length - fake) - (isGood(role) ? 0 : 1)), rest = seats(G).filter(j => j !== i && !know.includes(j)), tot = sum(rest.map(j => out[j])) || 1;
        return out.map((x, j) => (j === i ? (isGood(role) ? 0 : 1) : know.includes(j) ? 1 - fake / know.length * (1 - x) : Math.min(1, x / tot * miss)));
      }
    }
    let all = 0;
    for (let k = 0; k < S.length; k++) {
      let x = w[k];
      for (let z = 0; x && z < f.length; z++) x *= f[z](S[k]);
      if (!x) continue;
      all += x;
      for (let j = 0; j < n; j++) if (S[k] >> j & 1) p[j] += x;
    }
    return all ? p.map(x => x / all) : p.map((_, j) => (j === i ? 0 : G.ne / n));
  }

  // บอทเข้าร้านค้า: จ่ายด้วยใบที่ฝ่ายตัวเองไม่ใช้ก่อน
  const LIKE = { good: ['grail', 'shield', 'key', 'crown', 'lamp', 'seal'], evil: ['blade', 'pit', 'rust', 'net', 'crown', 'fog'] };
  function shopBot(G, i, rnd) {
    const like = LIKE[isGood(G.roles[i]) ? 'good' : 'evil'], h = G.hand[i], g = like.map(c => G.shop.c.indexOf(c)).find(x => x >= 0); if (g === undefined) return null;
    const c = G.shop.c[g], order = h.map((x, j) => [like.includes(x) ? like.length - like.indexOf(x) : 0, rnd(), j]).filter(x => worth(h[x[2]])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), pay = []; let val = 0, loss = 0;
    const goal = PRICE[c] + (rnd() < .25 ? 1 : 0);
    for (const [v, , j] of order) { if (val >= goal) break; pay.push(j); val += worth(h[j]); loss += v; }
    return val >= PRICE[c] && loss < 4 && rnd() < .8 ? { g, pay } : null;
  }
  // บอทแย่งเข้าถ้ำ: จ่ายด้วยใบที่ฝ่ายตัวเองไม่ค่อยใช้
  function gateBot(G, i, rnd) {
    if (G.ban.includes(i) || rnd() > (G.hand[i].some(isBeast) ? .95 : .62)) return null;
    const like = LIKE[isGood(G.roles[i]) ? 'good' : 'evil'], h = G.hand[i], l = h.map((x, j) => [like.includes(x) ? 1 : 0, rnd(), j]).filter(x => worth(h[x[2]])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const k = Math.min(l.length, h.some(x => x.startsWith('cub')) ? 9 : 1 + Math.floor(rnd() * 3)); // มีลูกสัตว์แล้วทุ่มหมดมือ
    return k ? { pay: l.slice(0, k).map(x => x[2]) } : null;
  }
  // บอทนอกทีม: วางการ์ดที่ช่วยฝ่ายตัวเอง หรือเก็บไว้
  function roadBot(G, i, rnd) {
    const H = G.hand[i], good = isGood(G.roles[i]), s = suspect(G, i), risk = sum(G.T.map(j => s[j])), need = needOf(G), { last } = tally(G), has = k => H.includes(k);
    const mates = good ? [] : G.know[i].filter(k => k[1] === 'e').map(k => k[0]), pals = G.T.filter(j => mates.includes(j)).length;
    const W = good ? { grail: risk > .5 || last ? .85 : .15, lamp: G.R ? .45 : .2, crown: s[(G.L + 1) % G.P.length] > .4 ? .6 : .2, shield: risk > .35 || last ? .85 : .45, key: risk > .3 || last ? .6 : .4, seal: risk > .6 ? .3 : .1, bread: risk < .5 ? .45 : .1, wind: s[(G.L + 1) % G.P.length] > .5 ? .4 : .05 }
      : { blade: pals ? .85 : .05, crown: .5, lamp: 0, grail: 0, rust: pals ? .6 : .2, pit: pals >= need ? .35 : pals + 1 >= need ? .9 : .2, fog: pals ? .55 : .1, net: pals ? .05 : .45, seal: pals ? .45 : .05, mirror: pals ? .3 : 0, wind: .15, bread: .08 };
    const g = H.findIndex(k => k.startsWith('god')), cb = H.findIndex(k => k.startsWith('cub'));
    if (g >= 0 && (last || G.R >= lenOf(G) - 2 || (good ? risk > .45 : !pals))) return ['lay', { i: g, ok: good }];
    if (cb >= 0 && G.R === lenOf(G) - 1) return ['lay', cb];
    W.snare = G.res.some(x => x.egg) ? .8 : .1;
    for (const k of shuffle(Object.keys(W), rnd)) if (has(k) && rnd() < W[k]) return ['lay', H.indexOf(k)];
    return ['keep', 0];
  }

  const lowest = (list, s, rnd, fuzz = 0.05) => list.map(j => [j, s[j] + rnd() * fuzz]).sort((a, b) => a[1] - b[1]).map(x => x[0]);

  function bot(G, i, rnd = Math.random) {
    const n = G.P.length, role = G.roles[i], good = isGood(role), size = sizeOf(G), all = seats(G);
    const mates = good ? [] : G.know[i].filter(k => k[1] === 'e').map(k => k[0]);
    const free = all.filter(j => !G.ban.includes(j));
    if (G.ph === 'story' || G.ph === 'reveal') return ['ready', 1];
    if (G.ph === 'power') return ['pass', 1];
    if (G.ph === 'quest' && !G.T.includes(i)) return roadBot(G, i, rnd);
    if (G.ph === 'quest' && good) return ['card', 1];
    // เมอร์ลินแกล้งไม่รู้บ้าง โดยเฉพาะต้นเกม
    const act = role === 'merlin' && rnd() < (G.R === 0 ? 0.6 : 0.2);
    const s = suspect(G, act || !good ? -1 : i);
    if (good) s[i] = 0;

    switch (G.ph) {
      case 'propose': {
        const me = free.includes(i) ? [i] : [], rest = free.filter(j => j !== i);
        const must = G.must || [], fix = l => [...must, ...l.filter(j => !must.includes(j))].slice(0, size);
        if (good) return ['team', fix([...me, ...lowest(rest, s, rnd)])];
        const team = me.slice();
        const want = needOf(G);
        for (const j of lowest(mates.filter(j => free.includes(j)), s, rnd)) if (team.length < want) team.push(j);
        for (const j of lowest(rest.filter(j => !mates.includes(j)), s, rnd)) if (team.length < size) team.push(j);
        for (const j of rest) if (team.length < size && !team.includes(j)) team.push(j);
        return ['team', fix(team)];
      }
      case 'vote': {
        const T = G.T;
        if (!good) {
          const k = T.filter(j => j === i || mates.includes(j)).length, enough = k >= needOf(G);
          if (G.V === 4) return ['vote', enough ? 1 : 0];
          return ['vote', rnd() < (enough ? 0.8 : 0.35) ? 1 : 0];
        }
        if (G.V === 4) return ['vote', 1];
        const risk = sum(T.map(j => s[j])), best = sum(all.filter(j => j !== i && free.includes(j)).map(j => s[j]).sort((a, b) => a - b).slice(0, T.includes(i) ? size - 1 : size));
        return ['vote', risk - best < 0.16 + 0.12 * G.V + (rnd() - 0.5) * 0.25 ? 1 : 0];
      }
      case 'quest': {
        const need = needOf(G), { won, w, last: urgent } = tally(G);
        const pals = G.T.filter(j => j === i || mates.includes(j)).sort((a, b) => s[a] - s[b]);
        const hit = pals.length * (1) + (pals.some(j => G.roles[j] === 'oberon') ? 1 : 0);
        if (role === 'oberon') return ['card', urgent || rnd() < 0.75 ? 0 : 1];
        if (hit < need) return ['card', won === w - 1 ? 0 : 1];
        if (pals.length > need && pals.indexOf(i) >= need) return ['card', rnd() < 0.9 ? 1 : 0];
        return ['card', urgent || rnd() < (G.R === 0 ? 0.45 : 0.85) ? 0 : 1];
      }
      case 'gift': {
        const l = lowest(all.filter(j => j !== i), s, rnd), m = giftCount(n), pal = l.filter(j => mates.includes(j));
        if (good) return ['gift', l.slice(0, m)];
        const t = rnd() < .65 ? pal.slice(0, m) : []; for (const j of l) if (t.length < m && !t.includes(j)) t.push(j);
        return ['gift', t];
      }
      case 'lady': {
        const l = lowest(all.filter(j => j !== i && !G.past.includes(j)), s, rnd);
        return ['look', good ? l[l.length - 1] : l[0]];
      }
      case 'ladysee': {
        const truth = isGood(G.roles[G.look]) ? 'good' : 'evil';
        return ['claim', good ? truth : truth === 'evil' ? 'good' : rnd() < 0.5 ? 'evil' : 'good'];
      }
      case 'stab': {
        // หาคนที่โหวตและเลือกทีมเหมือนรู้คำตอบอยู่แล้ว (คุยกับพวกได้ จึงใช้ข้อมูลของแอคโคลอนด้วย)
        const bad = evilSeats(G), ac = G.roles.indexOf('accolon'), hint = ac >= 0 ? G.know[ac].filter(x => x[1] === 't').map(x => x[0]) : [];
        const score = all.map(j => {
          if (bad.includes(j)) return -99;
          let x = rnd() * CFG.stab + (hint.length && !hint.includes(j) ? -20 : 0);
          for (const h of G.H) {
            const dirty = h.t.some(t => bad.includes(t));
            x += (dirty === h.y.includes(j) ? -0.5 : 0.5) * (h.r === 0 ? 1.4 : 1);
            if (h.l === j) x += dirty ? -0.9 : 0.9;
          }
          return x;
        });
        return ['stab', score.indexOf(Math.max(...score))];
      }
    }
    return null;
  }

  // บอทตัดสินใจว่าจะใช้พลังตอนนี้ไหม คืนเป้าหมาย หรือ null
  function botPower(G, i, rnd) {
    if (powerState(G, i)) return null;
    const role = G.roles[i], good = isGood(role), k = ACTIVE[role].k, T = targets(G, i), n = G.P.length;
    const s = suspect(G, i), out = suspect(G, -1), { won, w, last: late } = tally(G);
    const by = lowest(T, s, rnd), top = by[by.length - 1];
    const mates = good ? [] : G.know[i].filter(x => x[1] === 'e').map(x => x[0]);
    const open = T.filter(j => s[j] > 0.02 && s[j] < 0.98);
    switch (k) {
      case 'look': return (G.R >= 1 || G.V >= 2) && open.length ? [lowest(open, s.map(x => -Math.abs(x - 0.5) * -1), rnd)[0]] : null;
      case 'cmp': return G.R >= 1 && open.length > 1 ? lowest(open, s.map(x => Math.abs(x - 0.45)), rnd).slice(0, 2) : null;
      case 'card': { const x = G.res[G.res.length - 1]; return !x.ok || G.R >= 3 ? [top] : null; }
      case 'guard': return won === w - 1 ? [by[Math.floor(rnd() * Math.min(3, by.length))]] : null;
      case 'x3': {
        if (G.ph !== 'vote') return null;
        const risk = sum(G.T.map(j => s[j]));
        if (good) return (late && (risk > 1.1 || risk < 0.35)) || (G.R >= 2 && risk > 1.4) ? [] : null;
        const k2 = G.T.filter(j => j === i || mates.includes(j)).length;
        return late && G.V < 4 || G.V === 4 && !k2 ? [] : null;
      }
      case 'ban': if (good) return G.R >= 1 && s[top] > 0.6 ? [top] : null;
        return G.R >= 1 && late ? [lowest(T.filter(j => !mates.includes(j)), out, rnd)[0]] : null;
      case 'curse': return late || G.R >= 2 ? [lowest(T.filter(j => !mates.includes(j)), out, rnd)[0]] : null;
      case 'lead': if (good) return late && s[G.L] > 0.3 && G.L !== i ? [i] : null;
        return late && G.L !== i && !mates.includes(G.L) ? [i] : null;
      case 'purge': return late || sum(G.T.map(j => s[j])) > 0.8 ? [] : null;
      case 'hide': return G.T.filter(j => mates.includes(j)).length >= 1 || G.R >= 1 ? [] : null;
    }
    return null;
  }

  // การกระทำถัดไปของบอทในรายการที่นั่งที่ให้มา: {i, k, v} หรือ null ถ้าต้องรอคน
  function step(G, botSeats, rnd = Math.random) {
    if (!G.asked || G.asked.q !== G.q) G.asked = { q: G.q, l: [] };
    for (const i of shuffle(botSeats, rnd)) {
      if (G.asked.l.includes(i)) continue;
      G.asked.l.push(i);
      if (G.ph === 'power' && (G.shop && !G.shop.sold || G.gate && !G.gate.run) && !(i in G.act) && !(i in G.bids)) { const b = G.gate ? gateBot(G, i, rnd) : shopBot(G, i, rnd); if (b) { G.asked.l.pop(); return { i, k: 'bid', v: b }; } }
      const v = botPower(G, i, rnd);
      if (v) return { i, k: 'power', v };
    }
    const todo = waiting(G).filter(i => botSeats.includes(i));
    if (!todo.length) return null;
    const i = todo[Math.floor(rnd() * todo.length)], [k, v] = bot(G, i, rnd);
    return { i, k, v };
  }

  // ---------- จังหวะคิดของบอท (วินาที) ----------
  // ทุกตัวคิดพร้อมกันเหมือนคนนั่งล้อมวง ตอบเร็วช้าไม่เท่ากัน  สุ่มล้วน ไม่ดูบทบาท ไม่ดูว่ามีพลังไหม จังหวะจึงบอกใบ้อะไรไม่ได้
  const THINK = { story: [1.2, 3.4], reveal: [1.4, 4.2], power: [1, 3.6], vote: [.9, 3.8], quest: [1, 4], gift: [1.8, 3.8], lady: [2.2, 4.2], ladysee: [1.8, 3.6], stab: [3.6, 6.5], propose: [1.2, 2.4] };
  function pacer(rnd = Math.random) {
    const tempo = {}; let q = -1, t0 = 0, due = {}, L = null;
    const think = (ph, i) => { const [a, b] = THINK[ph] || [1, 3]; tempo[i] ||= .7 + rnd() * .6; return a + (b - a) * rnd() ** 1.4 * tempo[i] + (rnd() < .08 ? 1.1 : 0); };
    const at = (G, now, lag) => { if (G.q !== q) { q = G.q; t0 = now + lag; due = {}; L = null; } };
    return {
      // บอทตัวที่จะตอบถัดไป และอีกกี่วินาที  lag = เวลาของฉากคั่นก่อนเริ่มคิด
      next(G, bots, now, lag = 0) {
        at(G, now, lag); let b = -1; for (const i of waiting(G)) if (bots.includes(i)) { if (!(i in due)) due[i] = Math.max(now, t0) + think(G.ph, i); if (b < 0 || due[i] < due[b]) b = i; }
        return b < 0 ? null : { i: b, wait: Math.max(0, due[b] - now) };
      },
      again(i, now) { due[i] = now + .6 + rnd() * 1.4; }, // เพิ่งใช้พลังหรือยื่นราคา อีกครู่จึงกดเสร็จ
      // ผู้นำบอท: คิดก่อน แล้วหยิบทีละคน บางครั้งเปลี่ยนใจ  คืน { wait, pick: รายชื่อบนโต๊ะ } จนถึง { wait, team }
      lead(G, now, lag, choose) {
        at(G, now, lag); due.L ??= Math.max(now, t0) + think('propose', G.L); if (!L && now < due.L) return { wait: due.L - now };
        if (!L) {
          const a = choose(); if (!a || a.k !== 'team') return a && { act: a, wait: 0 };
          const must = (G.must || []).filter(i => a.v.includes(i)), rest = shuffle(a.v.filter(i => !must.includes(i)), rnd), alt = shuffle(seats(G).filter(i => !a.v.includes(i) && !G.ban.includes(i)), rnd)[0], turn = alt !== undefined && rnd() < .3 ? Math.floor(rnd() * rest.length) : -1, gap = Math.min(.95, 4.2 / Math.max(1, rest.length));
          let t = now, cur = [...must]; L = { a, s: [] }; const put = v => L.s.push([t, v]);
          rest.forEach((i, k) => { if (k === turn) { put([...cur, alt]); t += .7 + rnd() * .8; put([...cur]); t += .3 + rnd() * .3; } cur = [...cur, i]; put(cur); t += gap * (.5 + rnd()); }); t += .5 + rnd() * .8; put(null);
        }
        const [t, v] = L.s[0]; if (now < t - .001) return { wait: t - now }; L.s.shift(); if (v) return { wait: 0, pick: v }; const a = L.a; L = null; return { wait: 0, act: a };
      },
    };
  }

  return { allow, pacer, THINK, BOTS, bots, CFG, DROP, mapOf, LAND, isBeast, kindOf, gateSlots, EGG, eggChance, ROAD, mix, PACK, LOOT, EASY, SUITS, packOf, dropOf, KIND, GOLD, HAND, PRICE, worth, shopOpen, giftCount, MIN, MAX, SMALL, EVIL, SIZE, WIN, MIRROR, hard, sizes, tally, POWER, TARGET, CARDS, CARDS1, ACTIVE, GOOD, BAD, ALL, failsNeeded, evilCount, isGood, recommend, LEVEL, level, START, fresh, cleanOptions, create, apply, waiting, targets, powerState, pub, priv, step };
});
