// ภาพวาดและบทพูดทั้งหมดของเกม (SVG วาดเอง) แก้เนื้อเรื่องหรือเพิ่มตัวละครได้ที่ไฟล์นี้
const Art = (() => {
  'use strict';

  // ---------- ตัวละคร ----------
  const person = (back, robe, skin, front, eye = '#1d1a1a') => `<g class="breath">${back}
<path d="M6 124Q10 92 44 88h32q34 4 38 36z" fill="${robe}"/><path d="M60 88h16q34 4 38 36H60z" fill="#000" opacity=".16"/>
<rect x="50" y="74" width="20" height="20" rx="8" fill="${skin}"/><ellipse cx="60" cy="60" rx="21" ry="25" fill="${skin}"/><path d="M60 35a21 25 0 0 1 0 50z" opacity=".1"/>
<g class="blink"><ellipse cx="52" cy="60" rx="2.6" ry="3.4" fill="${eye}"/><ellipse cx="68" cy="60" rx="2.6" ry="3.4" fill="${eye}"/></g>${front}</g>`;

  const star = (x, y, r, c, d = 0) => `<path class="twinkle" style="animation-delay:${d}s" fill="${c}" d="M${x} ${y - r}l${r * .28} ${r * .72} ${r * .72} ${r * .28} ${-r * .72} ${r * .28} ${-r * .28} ${r * .72} ${-r * .28} ${-r * .72} ${-r * .72} ${-r * .28} ${r * .72} ${-r * .28}z"/>`;
  const dots = (list, c, cls) => list.map(([x, y, r], i) => `<circle class="${cls}" style="animation-delay:${-i * .7}s" cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');

  const ROLE = {
    merlin: {
      n: 'เมอร์ลิน', side: 'good', bg: ['#1c3f7a', '#7fb0d8'],
      d: 'รู้ว่าใครเป็นฝ่ายร้าย ยกเว้นมอร์เดร็ด แต่ถ้ามือสังหารจับได้ตอนจบ ฝ่ายดีแพ้ทันที',
      pw: ['ญาณหยั่งรู้', 'เห็นตัวฝ่ายร้ายตั้งแต่เริ่มเกม ยกเว้นมอร์เดร็ด (ถ้ามีแอนนาวร์ในเกม จะมีฝ่ายดีปนมาในรายชื่อ 1 คน)'],
      say: 'ข้าเห็นเงาของคนทรยศ แต่ถ้าพูดออกไป คมดาบจะมาถึงข้าก่อน',
      tip: 'ใบ้ให้เบาที่สุด ลองลังเลให้เหมือนคนที่ไม่รู้อะไร',
      art: `<circle cx="92" cy="26" r="13" fill="#eef4f0"/><circle cx="97" cy="23" r="11" fill="#48729f"/>${star(18, 22, 7, '#ffe3b8')}${star(30, 52, 4, '#fff', .6)}${star(104, 58, 5, '#ffe3b8', 1.1)}${star(12, 74, 4, '#fff', 1.6)}
<g class="sway"><path d="M101 124L97 46" stroke="#6b4527" stroke-width="5" stroke-linecap="round"/><circle cx="97" cy="40" r="8" fill="#9be7f5"/><circle class="pulse" cx="97" cy="40" r="13" fill="#9be7f5" opacity=".4"/></g>
${person('', '#2d4f9e', '#f0cfa8', '<path d="M37 60Q36 108 60 120 84 108 83 60 78 80 60 76 42 80 37 60z" fill="#f4f6f2"/><path d="M60 76q18 4 23-16-1 48-23 60z" fill="#000" opacity=".08"/><path d="M46 52q6-4 11 0M63 52q5-4 11 0" stroke="#f4f6f2" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M30 47Q60 34 90 47 78 40 66 2 50 18 42 40z" fill="#23407f"/><path d="M66 2q12 38 24 45-14-7-30-7z" fill="#000" opacity=".18"/><ellipse cx="60" cy="46" rx="34" ry="6" fill="#1b3266"/>' + star(56, 28, 6, '#ffe3b8', .3))}`,
    },
    percival: {
      n: 'เพอร์ซิวัล', side: 'good', bg: ['#2c7f86', '#f4dba4'],
      d: 'เห็นเมอร์ลิน แต่ถ้ามีมอร์กานาอยู่ด้วยจะเห็นทั้งสองคนโดยแยกไม่ออก หน้าที่คือปกป้องเมอร์ลินตัวจริง',
      pw: ['ผู้แสวงหา', 'เห็นเมอร์ลินตั้งแต่เริ่มเกม แต่ถ้ามีมอร์กานา จะเห็นทั้งสองคนโดยแยกไม่ออก'],
      say: 'มีสองคนที่ส่องแสงเหมือนกัน แต่ของจริงมีเพียงหนึ่ง',
      tip: 'ล่อให้มือสังหารสนใจคุณแทนเมอร์ลิน',
      art: `<g class="spin" style="transform-origin:60px 60px">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M60 60L52 -20h16z" fill="#fff" opacity=".22" transform="rotate(${a} 60 60)"/>`).join('')}</g>
${person('', '#f2f5ec', '#eec39a', '<path d="M39 60V48q2-20 21-20t21 20v12q-3-14-9-17-12 4-24 0-6 3-9 17z" fill="#d9a441"/><ellipse cx="60" cy="58" rx="26" ry="31" fill="none" stroke="#a9bcc4" stroke-width="8"/><path d="M53 73q7 5 14 0" stroke="#8a4b34" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M34 124l8-34M86 124l-8-34" stroke="#2c7f86" stroke-width="7"/>')}
<g class="bob"><circle class="pulse" cx="60" cy="102" r="19" fill="#ffe08a" opacity=".45"/><path d="M48 92h24q0 14-9 16v6h6v5H51v-5h6v-6q-9-2-9-16z" fill="#f2b632"/><path d="M60 92h12q0 14-9 16v6h6v5h-9z" fill="#a8701a" opacity=".5"/></g>`,
    },
    knight: {
      n: 'อัศวินผู้ภักดี', side: 'good', bg: ['#3b7fc4', '#cfe5dc'],
      d: 'ไม่มีข้อมูลพิเศษ ใช้การสังเกตและการพูดคุยหาตัวคนทรยศให้เจอ',
      pw: ['ใจแกร่งดั่งเหล็ก', 'พลังของฝ่ายร้ายใช้กับคุณไม่ได้ผล ทั้งยุแยง สาปเสียง และภาพลวง'],
      say: 'ข้าไม่มีเวทมนตร์ มีแค่ตาคู่นี้กับคำสัตย์ของข้า',
      tip: 'ถามให้เยอะ จำว่าใครโหวตอะไร และช่วยพรางตัวให้เมอร์ลิน',
      art: `<g class="flag"><path d="M14 124V14" stroke="#6b4527" stroke-width="4"/><path d="M16 16q14-7 26 0t24 0v24q-12 7-24 0t-26 0z" fill="#f2f5ec"/><path d="M34 20h7v18h-7z" fill="#3b7fc4"/></g>
<g class="breath"><path d="M6 124Q10 92 44 88h32q34 4 38 36z" fill="#2458a0"/><path d="M60 88h16q34 4 38 36H60z" opacity=".16"/><path d="M55 92h10v32H55z" fill="#f2f5ec"/>
<g class="sway" style="transform-origin:62px 30px"><path d="M60 30Q58 6 84 8q18 2 22 20-14-8-24-2-8 6-22 4z" fill="#ff9d5c"/></g>
<path d="M36 84V54q0-28 24-28t24 28v30q-10 10-24 10T36 84z" fill="#b9c9cf"/><path d="M60 26q24 0 24 28v30q-10 10-24 10z" fill="#7f949c"/><path d="M36 56h48v9H64v22h-8V65H36z" fill="#1c2b31"/><g class="blink"><circle cx="49" cy="60.500" r="2.200" fill="#fff"/><circle cx="71" cy="60.500" r="2.200" fill="#fff"/></g><path class="shine" d="M43 34l7-5-5 50-6 2z" fill="#fff" opacity=".7"/></g>`,
    },
    assassin: {
      n: 'มือสังหาร', side: 'evil', bg: ['#2a1420', '#a03a34'],
      d: 'รู้จักพวกฝ่ายร้าย ถ้าฝ่ายดีทำภารกิจครบ 3 ครั้ง คุณมีโอกาสสุดท้าย: ทายว่าใครคือเมอร์ลิน',
      pw: ['คมมีดสุดท้าย', 'ถ้าฝ่ายดีทำภารกิจครบ 3 ครั้ง คุณทายว่าใครคือเมอร์ลินได้ 1 ครั้ง ถูกแล้วฝ่ายร้ายชนะ'],
      say: 'ปล่อยให้พวกเขาฉลองไปก่อน ข้าต้องการแค่ชื่อเดียว',
      tip: 'จับตาคนที่เดาถูกบ่อยเกินไป',
      art: `<circle cx="60" cy="46" r="38" fill="#c9503f" opacity=".55"/>
<g class="lurk">${person('<path d="M60 8Q104 20 98 100H22Q16 20 60 8z" fill="#33202e"/>', '#33202e', '#d9a982', '<path d="M38 62q22 10 44 0 2 24-22 28-24-4-22-28z" fill="#7c2130"/><path d="M60 67q14 0 22-5 2 24-22 28z" opacity=".2"/><path d="M60 14Q28 22 34 70q2-32 26-36 24 4 26 36 6-48-26-56z" fill="#24141f"/><path d="M46 54l11 4M74 54l-11 4" stroke="#24141f" stroke-width="3" stroke-linecap="round"/>', '#e8f3f0')}</g>
<g class="stab"><path d="M94 96V44l6-10 6 10v52z" fill="#dfe8ea"/><path d="M100 34l6 10v52h-6z" fill="#93a4aa"/><path d="M86 95h28v6H86z" fill="#c79b45"/><path d="M96 101h8v16h-8z" fill="#4c2c1b"/><path class="shine" d="M95 48l3-5v46h-3z" fill="#fff"/></g>`,
    },
    morgana: {
      n: 'มอร์กานา', side: 'evil', bg: ['#4a1d4f', '#d98a9c'],
      d: 'รู้จักพวกฝ่ายร้าย และปรากฏตัวเป็นเมอร์ลินในสายตาของเพอร์ซิวัล',
      pw: ['จำแลง', 'เพอร์ซิวัลเห็นคุณเป็นเมอร์ลินอีกคน'],
      say: 'ในสายตาของเพอร์ซิวัล ข้าก็คือเมอร์ลิน',
      tip: 'พูดเหมือนรู้อะไรบางอย่าง แล้วปล่อยให้เพอร์ซิวัลเลือกผิดคน',
      art: `${[[20, 30], [98, 22], [104, 70], [12, 78]].map(([x, y], i) => `<path class="feather" style="animation-delay:${-i * 1.3}s" d="M${x} ${y}q9-6 7-17-11 3-7 17z" fill="#1c1022"/>`).join('')}
${person('<path class="sway" d="M60 24Q22 24 26 76q2 26-10 40 26 4 44-8 18 12 44 8-12-14-10-40 4-52-34-52z" fill="#1c1022"/>', '#6a1f5c', '#f3dccb', '<path d="M39 58q-2-26 21-26t21 26q-6-16-21-18-15 2-21 18z" fill="#1c1022"/><path d="M39 45q21-11 42 0" stroke="#f0c25a" stroke-width="3.500" fill="none"/><path class="pulse" d="M60 33l5 7-5 7-5-7z" fill="#e8415a"/><path d="M54 74q6 4 12 0-6-4-12 0z" fill="#b3203e"/><path d="M47 53q5-3 9 0M64 53q5-3 9 0" stroke="#1c1022" stroke-width="2.200" fill="none"/><path d="M42 90l18 16 18-16" stroke="#f0c25a" stroke-width="3" fill="none"/>', '#5b2a86')}`,
    },
    mordred: {
      n: 'มอร์เดร็ด', side: 'evil', bg: ['#14181d', '#b5332a'],
      d: 'รู้จักพวกฝ่ายร้าย และเมอร์ลินมองไม่เห็นคุณ',
      pw: ['ไร้เงา', 'เมอร์ลินมองไม่เห็นว่าคุณเป็นฝ่ายร้าย'],
      say: 'แม้แต่เมอร์ลินก็มองไม่เห็นข้า',
      tip: 'ทำตัวเป็นผู้นำฝ่ายดีได้เต็มที่ ไม่มีใครค้านคุณได้ด้วยเวทมนตร์',
      art: `<path class="bolt" d="M20 0L32 34 22 36 38 78 30 42 40 40 30 0z" fill="#ffd9c2"/><path class="bolt" style="animation-delay:1.4s" d="M104 4L92 30 100 32 86 66 90 38 82 36 92 4z" fill="#ffd9c2"/>
${person('<path d="M12 124Q20 60 44 70h32q24-10 32 54z" fill="#7d1b1b"/>', '#23282f', '#e3c2ab', '<path d="M37 62V44l-8-28 16 14 15-24 15 24 16-14-8 28v18q-4-14-23-14T37 62z" fill="#3b444d"/><path d="M60 6l15 24 16-14-8 28v18q-4-14-23-14z" fill="#1d2329"/><path d="M71 52l-6 24" stroke="#a83a32" stroke-width="2.400" stroke-linecap="round"/><path d="M45 55l11 4M75 55l-11 4" stroke="#23282f" stroke-width="3" stroke-linecap="round"/><path d="M53 76h14" stroke="#7d3a30" stroke-width="2.400" stroke-linecap="round"/><path d="M40 92l20 10 20-10v8l-20 10-20-10z" fill="#8f979e"/>', '#c4261d')}`,
    },
    oberon: {
      n: 'โอเบอรอน', side: 'evil', bg: ['#12353a', '#6d9a6c'],
      d: 'เป็นฝ่ายร้ายที่เดินลำพัง คุณไม่รู้ว่าใครเป็นพวก และพวกก็ไม่รู้จักคุณ แต่เมอร์ลินเห็นคุณ',
      pw: ['พลังป่า', 'การ์ดล้มเหลวของคุณแรงเท่ากับ 2 ใบ แต่คุณกับพวกฝ่ายร้ายไม่รู้จักกัน'],
      say: 'ข้าเดินลำพัง แม้แต่พวกเดียวกันก็ไม่รู้ว่าข้าอยู่ข้างไหน',
      tip: 'สร้างความสับสน แล้วหาพวกจากคนที่อยู่ในภารกิจที่ล้ม',
      art: `<path d="M0 124V50q8-20 14 0v74zM106 124V38q8-20 14 0v86z" fill="#0c262a"/>${dots([[20, 30, 2.4], [100, 24, 2], [30, 90, 2], [94, 84, 2.6], [60, 14, 1.800], [14, 66, 1.800]], '#f6f3a0', 'fly')}
${person('<g class="sway"><path d="M46 36Q30 30 28 8M36 26q-12 0-16-10M74 36q16-6 18-28M84 26q12 0 16-10" stroke="#a07b4f" stroke-width="5" fill="none" stroke-linecap="round"/></g>', '#2c5a45', '#b7cfc6', '<path d="M38 56q0-24 22-24t22 24q-10-12-22-12T38 56z" fill="#3d5c2c"/><path d="M36 58q12-10 24-1 12-9 24 1-4 14-14 12-7-2-10-8-3 6-10 8-10 2-14-12z" fill="#6f8f3a"/><path d="M60 57q12-9 24 1-4 14-14 12-7-2-10-8z" fill="#3f5b22" opacity=".6"/><g class="blink"><ellipse cx="51" cy="61" rx="4" ry="3" fill="#f6f3a0"/><ellipse cx="69" cy="61" rx="4" ry="3" fill="#f6f3a0"/></g><path d="M54 76q8 3 13-2" stroke="#3a5a54" stroke-width="2.200" fill="none" stroke-linecap="round"/>', '#f6f3a0')}`,
    },
    minion: {
      n: 'สมุนมอร์เดร็ด', side: 'evil', bg: ['#4a201c', '#e08a55'],
      d: 'รู้จักพวกฝ่ายร้าย ช่วยกันล้มภารกิจให้ได้ 3 ครั้งโดยไม่ให้ใครจับได้',
      pw: ['หน้าซื่อ', 'เวลาถูกนิมูเอหรือเบดิเวียร์ส่อง คุณจะดูเหมือนฝ่ายดี'],
      say: 'ยิ้มเข้าไว้ แล้วรอจังหวะ',
      tip: 'ยอมให้ภารกิจแรกผ่านบ้างก็ได้ ความไว้ใจมีค่ากว่า',
      art: `<g class="sway"><path d="M101 124V52" stroke="#5a371f" stroke-width="6" stroke-linecap="round"/><path class="flame" d="M101 54q-16-10-5-26 1 7 5 8 0-12 6-18 1 10 6 16 6 12-12 20z" fill="#ffb347"/><path class="flame" style="animation-delay:.2s" d="M101 52q-8-6-2-14 5 4 6 0 6 9-4 14z" fill="#fff0b8"/></g>
${person('', '#7b2d26', '#e0ad84', '<path d="M45 73q8-7 15-1 7-6 15 1-7 4-15 2-8 2-15-2z" fill="#4c2c1b"/><path d="M55 80q6 3 10-1" stroke="#7a3a28" stroke-width="2.200" fill="none"/><path d="M38 50q0-26 22-26t22 26z" fill="#8b979c"/><path d="M60 24q22 0 22 26H60z" fill="#59666c"/><ellipse cx="60" cy="50" rx="33" ry="7" fill="#6d7a80"/><path d="M47 55q4-2 9 1M73 55q-4-2-9 1" stroke="#4c2c1b" stroke-width="3" fill="none"/>')}`,
    },
    guinevere: {
      n: 'กวินิเวียร์', side: 'good', bg: ['#7a5aa0', '#f3cdb8'],
      d: 'ราชินีผู้มองคนออก รู้แน่ชัดว่าผู้เล่นคนหนึ่งเป็นฝ่ายดี',
      pw: ['ตาราชินี', 'รู้ตัวผู้เล่นฝ่ายดี 1 คนตั้งแต่เริ่มเกม'],
      say: 'ในท้องพระโรงที่มีแต่รอยยิ้ม ข้ารู้ว่ารอยยิ้มไหนจริง',
      tip: 'สร้างทีมจากคนที่คุณรู้ว่าเชื่อได้ แต่อย่าบอกเหตุผลจนหมด',
      art: `${dots([[20, 26, 3], [98, 34, 2.4], [16, 74, 2], [104, 80, 3], [88, 14, 2]], '#fff', 'fly')}
${person('<path d="M60 26Q28 26 32 74q0 24-8 42h72q-8-18-8-42 4-48-28-48z" fill="#c9843c"/>', '#f2f5ec', '#f6dcc6', '<path d="M39 56q0-24 21-24t21 24q-8-14-21-16-13 2-21 16z" fill="#c9843c"/><path d="M42 40l3-14 8 8 7-11 7 11 8-8 3 14q-18-6-36 0z" fill="#ffcf5c"/><path d="M60 23l7 11 8-8 3 14q-9-3-18-3z" fill="#a8701a" opacity=".45"/><circle class="pulse" cx="60" cy="33" r="3" fill="#e58fa8"/><path d="M54 73q6 5 12 0" stroke="#b3506a" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M40 92q20 14 40 0" stroke="#ffcf5c" stroke-width="3" fill="none"/><circle cx="60" cy="101" r="4" fill="#7a5aa0"/>', '#35507a')}`,
    },
    gawain: {
      n: 'กาเวน', side: 'good', bg: ['#e58a3c', '#ffe7ae'],
      d: 'อัศวินแห่งดวงตะวัน ได้ข่าวว่าผู้เล่นสองคนนี้ มีคนหนึ่งเป็นฝ่ายร้าย',
      pw: ['แสงเที่ยงวัน', 'เห็นผู้เล่น 2 คนตั้งแต่เริ่มเกม หนึ่งในนั้นเป็นฝ่ายร้าย อีกคนเป็นฝ่ายดี'],
      say: 'ใต้แสงตะวันมีเงาสองเงา แต่มีเพียงเงาเดียวที่ถือมีด',
      tip: 'อย่าให้สองคนนั้นไปภารกิจพร้อมกัน แล้วดูว่าใครร้อนตัว',
      art: `<g class="spin" style="transform-origin:60px 52px">${[...Array(12)].map((_, a) => `<path d="M60 52L55 -16h10z" fill="#fff6cf" opacity=".5" transform="rotate(${a * 30} 60 52)"/>`).join('')}</g><circle cx="60" cy="52" r="36" fill="#ffd76a"/>
${person('', '#1f6a4f', '#e9b88c', '<path d="M38 60q-3-30 22-30t22 30l-5-12q-17-6-34 0z" fill="#b5502a"/><path d="M40 64q2 26 20 28 18-2 20-28-6 14-20 13-14 1-20-13z" fill="#b5502a"/><path d="M53 76q7 4 14 0" stroke="#7a2f1a" stroke-width="2.400" fill="none"/><path d="M44 90l16 14 16-14 6 6-22 20-22-20z" fill="#ffcf5c"/><circle cx="60" cy="108" r="6" fill="#ffcf5c"/>')}`,
    },
    galahad: {
      n: 'กาลาฮัด', side: 'good', bg: ['#5fa8b8', '#f8fbfb'], on: 'พลังถูกเตรียมไว้แล้ว',
      d: 'อัศวินผู้บริสุทธิ์ ล้างคำสาปออกจากภารกิจได้หนึ่งครั้ง',
      pw: ['ชำระล้าง', 'ขณะอยู่ในทีมภารกิจ ลบการ์ดล้มเหลวออก 1 ใบ'],
      say: 'มือที่สะอาดข้างเดียว ล้างรอยเปื้อนของทั้งโต๊ะได้',
      tip: 'เก็บไว้ใช้ในภารกิจชี้ชะตา ใช้ก่อนส่งการ์ดของคุณ',
      art: `<path class="feather" d="M18 60q12-8 8-24-15 6-8 24z" fill="#fff"/><path class="feather" style="animation-delay:-3s" d="M98 50q12-8 8-24-15 6-8 24z" fill="#fff"/><ellipse class="pulse" cx="60" cy="26" rx="22" ry="6" fill="none" stroke="#ffe08a" stroke-width="4"/>
${person('', '#f8fbfb', '#f0d0b0', '<path d="M39 58q-2-26 21-27 23 1 21 27-3-10-8-14-12 5-26 0-5 4-8 14z" fill="#f3e2a8"/><path d="M55 75q5 3 10 0" stroke="#a86a4a" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M55 92h10v32H55zM42 100h36v9H42z" fill="#d8412f"/><path d="M20 124q2-26 18-32l6 12-8 20zM100 124q-2-26-18-32l-6 12 8 20z" fill="#b9c9cf"/>', '#2d6f86')}`,
    },
    lancelot: {
      n: 'แลนสล็อต', side: 'good', bg: ['#2f4a8a', '#a9c8e8'], on: 'คำท้าดวลมีผลแล้ว',
      d: 'ยอดนักดาบ ท้าดวลใครคนหนึ่งเพื่อกันออกจากภารกิจ',
      pw: ['ท้าดวล', 'เลือก 1 คน คนนั้นไปภารกิจรอบนี้ไม่ได้ (โต๊ะรู้ว่าใครถูกท้า แต่ไม่รู้ว่าใครท้า)'],
      say: 'ถ้าเจ้าบริสุทธิ์ใจจริง ก็ไม่ต้องกลัวดาบของข้า',
      tip: 'ใช้กับคนที่สงสัยที่สุดก่อนผู้นำเลือกทีม',
      art: `<g class="sway" style="transform-origin:26px 110px"><path d="M22 116L16 30l6-14 6 14 2 86z" fill="#eef4f5"/><path d="M22 16l6 14 2 86h-6z" fill="#9fb4ba"/><path d="M8 100h32v6H8z" fill="#ffcf5c"/></g>
${person('', '#c3d0d6', '#e8bf98', '<path d="M38 64q-6-34 22-35 28 1 22 35l-4 14q2-24-6-32-14 4-26-2-6 10-4 34z" fill="#2c2220"/><path d="M53 74q7 4 14-1" stroke="#7d3a30" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M48 52l9 1M72 52l-9 1" stroke="#2c2220" stroke-width="2.600"/><path d="M26 92q34 16 68 0l6 10q-40 18-80 0z" fill="#2458a0"/><path d="M60 98q18 0 34-6l6 10q-20 9-40 9z" opacity=".18"/><circle cx="60" cy="104" r="5" fill="#ffcf5c"/>')}`,
    },
    nimue: {
      n: 'นิมูเอ', side: 'good', bg: ['#0f5f6d', '#a8e4df'],
      d: 'ธิดาแห่งทะเลสาบ มองทะลุผิวน้ำเข้าไปเห็นใจคน',
      pw: ['ผิวน้ำพยากรณ์', 'ส่องดูว่าผู้เล่น 1 คนอยู่ฝ่ายไหน (สมุนมอร์เดร็ดจะดูเหมือนฝ่ายดี)'],
      say: 'น้ำนิ่งไม่เคยโกหก มีแต่คนที่โกหกเงาตัวเอง',
      tip: 'ส่องคนที่ตัดสินใจยากที่สุด ไม่ใช่คนที่แน่ใจอยู่แล้ว',
      art: `${[[22, 90], [98, 70], [30, 40], [92, 26]].map(([x, y], i) => `<circle class="rise2" style="animation-delay:${-i * 1.1}s" cx="${x}" cy="${y}" r="${4 + i % 2 * 2}" fill="none" stroke="#e6fbfa" stroke-width="2"/>`).join('')}
${person('<path class="sway" d="M60 24Q24 24 30 74q-14 26-4 48 18-10 34-10t34 10q10-22-4-48 6-50-30-50z" fill="#2aa39a"/>', '#d9f5f2', '#cfe9e2', '<path d="M39 56q0-26 21-26t21 26q-10-14-21-14T39 56z" fill="#2aa39a"/><path d="M38 46q22-12 44 0" stroke="#f8fbfb" stroke-width="3" fill="none" stroke-dasharray="1 6" stroke-linecap="round"/><path class="pulse" d="M60 34q6 8 0 13-6-5 0-13z" fill="#9be7f5"/><path d="M55 74q5 3 10 0" stroke="#2c6f78" stroke-width="2.400" fill="none" stroke-linecap="round"/>', '#0f5f6d')}`,
    },
    bedivere: {
      n: 'เบดิเวียร์', side: 'good', bg: ['#5a6b3a', '#e4e0b4'],
      d: 'อัศวินมือเดียวผู้ช่างสังเกต จับได้ว่าใครอยู่พวกเดียวกัน',
      pw: ['ตาชั่ง', 'เลือก 2 คน แล้วรู้ว่าสองคนนั้นอยู่ฝ่ายเดียวกันหรือไม่'],
      say: 'ข้ามีมือเดียว แต่ชั่งน้ำหนักคำพูดได้สองข้างเสมอ',
      tip: 'จับคู่คนที่คุณเชื่อกับคนที่คุณสงสัย จะได้คำตอบที่ใช้ได้ทันที',
      art: `<g class="sway" style="transform-origin:60px 14px"><path d="M60 8v8M24 20h72" stroke="#5a371f" stroke-width="4" stroke-linecap="round"/><path d="M24 20l-10 24h20zM96 20l-10 24h20z" fill="none" stroke="#5a371f" stroke-width="2"/><path d="M10 44h28q-2 10-14 10T10 44zM82 44h28q-2 10-14 10T82 44z" fill="#e9b44c"/></g>
${person('', '#6d5a3c', '#d9a57c', '<path d="M39 56q0-22 21-23 21 1 21 23-8-9-21-9t-21 9z" fill="#8b8f8a"/><path d="M42 68q4 20 18 21 14-1 18-21-8 8-18 7-10 1-18-7z" fill="#a9ada6"/><path d="M70 50l6 14" stroke="#a83a32" stroke-width="2"/><path d="M84 96q14 4 16 28H84z" fill="#c3a24a"/><path d="M82 104h18" stroke="#5a371f" stroke-width="4"/>')}`,
    },
    arthur: {
      n: 'กษัตริย์อาร์เธอร์', side: 'good', bg: ['#8a1f2f', '#f0b85a'], on: 'เสียงโหวตครั้งถัดไปของคุณนับเป็น 3',
      d: 'เจ้าของโต๊ะกลม เสียงของพระองค์หนักกว่าใคร',
      pw: ['ตราหลวง', 'เสียงโหวตครั้งถัดไปของคุณนับเป็น 3 เสียง'],
      say: 'โต๊ะตัวนี้ไม่มีหัวโต๊ะ แต่คืนนี้ข้าขอพูดดังกว่าคนอื่น',
      tip: 'ใช้คว่ำทีมที่น่าสงสัยตอนแต้มสูสี',
      art: `<path d="M8 0h22v124H8zM90 0h22v124H90z" fill="#5f1220"/><path d="M8 0h7v124H8zM90 0h7v124h-7z" fill="#a8303f"/>
${person('', '#a3182c', '#eabf95', '<path d="M40 62q0 30 20 32 20-2 20-32-6 14-20 13-14 1-20-13z" fill="#8a5a2c"/><path d="M39 54q0-14 21-15 21 1 21 15-8-6-21-6t-21 6z" fill="#8a5a2c"/><path d="M36 44l-3-24 13 11 14-20 14 20 13-11-3 24q-24-9-48 0z" fill="#ffcf5c"/><path d="M60 11l14 20 13-11-3 24q-12-5-24-5z" fill="#b87a1c" opacity=".5"/><circle class="pulse" cx="60" cy="32" r="4" fill="#d8412f"/><path d="M53 78q7 4 14 0" stroke="#5a2f18" stroke-width="2.400" fill="none"/><path d="M14 124q6-24 28-34l18 12 18-12q22 10 28 34H88q-10-14-28-14t-28 14z" fill="#f8fbfb"/><path d="M34 106l2 5M46 100l2 5M74 100l-2 5M86 106l-2 5" stroke="#1d1a1a" stroke-width="3" stroke-linecap="round"/>')}`,
    },
    dagonet: {
      n: 'ดากอเนต', side: 'good', bg: ['#3d8f7a', '#f7d774'],
      d: 'ตัวตลกหลวงผู้มือไว แอบดูการ์ดของคนอื่นได้',
      pw: ['มือไว', 'แอบดูว่าผู้เล่น 1 คนที่ไปภารกิจล่าสุดส่งการ์ดอะไร'],
      say: 'ทุกคนหัวเราะเยาะข้า ไม่มีใครสังเกตว่ามือข้าอยู่ที่ไหน',
      tip: 'รอให้ภารกิจล้มก่อน แล้วดูการ์ดของคนที่น่าสงสัยที่สุดในทีม',
      art: `${[[22, 34, '#d8412f'], [60, 12, '#f8fbfb'], [98, 34, '#7a4ea0']].map(([x, y, c], i) => `<circle class="bob" style="animation-delay:${-i * .9}s;animation-duration:1.500s" cx="${x}" cy="${y}" r="7" fill="${c}"/>`).join('')}
${person('', '#d8412f', '#f2cfae', '<path d="M60 88h16q34 4 38 36H60z" fill="#f7d774"/><path d="M38 54q0-20 22-20v14q-14 0-22 6z" fill="#7a4ea0"/><path d="M82 54q0-20-22-20v14q14 0 22 6z" fill="#d8412f"/><path d="M44 42Q26 22 16 48q10-8 24 6z" fill="#7a4ea0"/><path d="M76 42q18-20 28 6-10-8-24 6z" fill="#d8412f"/><circle cx="16" cy="50" r="4.500" fill="#ffcf5c"/><circle cx="104" cy="50" r="4.500" fill="#ffcf5c"/><path d="M50 70q10 12 20 0z" fill="#fff" stroke="#7a2f1a" stroke-width="2"/><circle cx="46" cy="69" r="3.500" fill="#f08a8a"/><circle cx="74" cy="69" r="3.500" fill="#f08a8a"/><path d="M36 90l12 12 12-12 12 12 12-12-4 18H40z" fill="#f8fbfb"/>')}`,
    },
    ector: {
      n: 'เอคเตอร์', side: 'good', bg: ['#6a4a34', '#dcc7a0'], on: 'คนที่คุณเลือกอยู่ใต้โล่แล้ว',
      d: 'พ่อบุญธรรมของกษัตริย์ เอาตัวบังดาบให้คนอื่นได้',
      pw: ['โล่คุ้มภัย', 'เลือก 1 คน ถ้าคนนั้นคือเมอร์ลินและถูกมือสังหารเลือกตอนจบ เมอร์ลินจะรอด'],
      say: 'ข้าเลี้ยงกษัตริย์มาแล้วคนหนึ่ง ปกป้องเพิ่มอีกคนจะเป็นไร',
      tip: 'เลือกคนที่คุณคิดว่าเป็นเมอร์ลิน เลือกได้ครั้งเดียวและเปลี่ยนไม่ได้',
      art: `<path d="M0 124V34h26v90zM94 124V34h26v90z" fill="#4a3222"/><path d="M0 34h26v6H0zM94 34h26v6H94z" fill="#8a6a48"/>
${person('', '#5d6d72', '#dca983', '<path d="M41 52q2-18 19-18t19 18q-6-6-10-7-9 3-18 0-4 1-10 7z" fill="#e8e4d8"/><path d="M42 66q-2 26 18 30 20-4 18-30-6 9-18 8-12 1-18-8z" fill="#e8e4d8"/><path d="M54 77q6 3 12 0" stroke="#8a4b34" stroke-width="2.200" fill="none"/><path d="M46 53q5-3 10 0M64 53q5-3 10 0" stroke="#cfc9b8" stroke-width="3.500" fill="none" stroke-linecap="round"/>')}
<g class="bob"><path d="M36 92h48v14q0 18-24 26-24-8-24-26z" fill="#2458a0" stroke="#e8e4d8" stroke-width="3.500"/><path d="M60 92h24v14q0 18-24 26z" opacity=".18"/><path d="M55 96h10v26H55zM44 104h32v8H44z" fill="#e8e4d8"/></g>`,
    },
    kay: {
      n: 'เคย์', side: 'good', bg: ['#7c2f4a', '#f3b9a0'], on: 'ผู้นำถูกเปลี่ยนแล้ว',
      d: 'พ่อบ้านใหญ่ของปราสาท จัดที่นั่งใหม่ได้ตามใจ',
      pw: ['สับเปลี่ยนที่นั่ง', 'เลือก 1 คน (หรือตัวเอง) ให้เป็นผู้นำแทนทันที โต๊ะไม่รู้ว่าใครเปลี่ยน'],
      say: 'ใครจะนั่งหัวแถว เรื่องนั้นข้าเป็นคนจัด',
      tip: 'แย่งสิทธิ์จากผู้นำที่น่าสงสัยก่อนเขาเลือกทีม',
      art: `<path d="M20 124V24q12-12 22 0v100zM78 124V24q12-12 22 0v100z" fill="#4c1a2c"/>
${person('', '#3a3f47', '#edc49c', '<path d="M40 54q-2-20 20-21 22 1 20 21l-5-8-15-3-15 3z" fill="#5a3a22"/><path d="M46 48l12 2M74 46l-12 4" stroke="#5a3a22" stroke-width="3.500" stroke-linecap="round"/><path d="M54 76l12-2" stroke="#7d3a30" stroke-width="2.600" stroke-linecap="round"/><path d="M52 71q8-4 16 0" stroke="#5a3a22" stroke-width="3" fill="none"/><path d="M42 90l18 10 18-10-6 22H48z" fill="#f3e6c8"/>')}
<g class="sway" style="transform-origin:96px 78px"><circle cx="96" cy="78" r="10" fill="none" stroke="#ffcf5c" stroke-width="4"/><path d="M92 88l-5 26h6v-5h5l1-4h-5l3-16zM102 87l8 24h-6l-7-22z" fill="#ffcf5c"/></g>`,
    },
    agravain: {
      n: 'แอกราเวน', side: 'evil', bg: ['#2b2f4a', '#8f7fae'], on: 'คำท้าดวลมีผลแล้ว',
      d: 'จอมยุแยง ใส่ร้ายจนคนดีถูกกันออกจากทีม',
      pw: ['ยุแยง', 'เลือก 1 คน คนนั้นไปภารกิจรอบนี้ไม่ได้ (ประกาศเหมือนคำท้าดวลของแลนสล็อต)'],
      say: 'ข้าไม่ได้กล่าวหาใคร แค่ถามในสิ่งที่ทุกคนคิดอยู่',
      tip: 'กันคนที่โต๊ะเชื่อใจที่สุดออก แล้วทำทีว่าเป็นฝีมือแลนสล็อต',
      art: `${[0, 1, 2].map(i => `<path class="pulse" style="animation-delay:${i * .4}s" d="M${88 + i * 8} ${58 - i * 8}q10 12 0 ${24 + i * 10}" stroke="#d9c9f0" stroke-width="3" fill="none"/>`).join('')}
${person('<path d="M30 120q-2-60 30-86 32 26 30 86z" fill="#1d1f33"/>', '#4b3f72', '#dcb79a', '<path d="M39 58q-2-25 21-26 23 1 21 26-4-12-11-15-5 6-14 5-10 0-17 10z" fill="#1c1a22"/><path d="M46 55l10 1M74 53l-10 3" stroke="#1c1a22" stroke-width="2.800" stroke-linecap="round"/><path d="M53 76q8 2 14-5" stroke="#6b2a34" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M55 84q5 8 10 0z" fill="#1c1a22"/><path d="M34 96l26 14 26-14v9l-26 14-26-14z" fill="#b9a6dc"/>')}`,
    },
    vortigern: {
      n: 'วอร์ทิเกิร์น', side: 'evil', bg: ['#141b14', '#6f8f3a'], on: 'เสียงโหวตครั้งถัดไปของคุณนับเป็น 3',
      d: 'กษัตริย์ผู้ชิงบัลลังก์ ปลอมตราหลวงเก่งกว่าใคร',
      pw: ['ตราปลอม', 'เสียงโหวตครั้งถัดไปของคุณนับเป็น 3 เสียง (ประกาศเหมือนตราหลวงของอาร์เธอร์)'],
      say: 'บัลลังก์ไม่ถามว่าเจ้าได้มันมาอย่างไร',
      tip: 'ดันทีมที่มีพวกให้ผ่านในโหวตชี้ชะตา',
      art: `<g class="lurk"><path d="M14 60Q-6 20 30 12q-10 14 2 22 18-14 34-4-20 4-18 20-16-4-34 10z" fill="#3f5b22"/><circle cx="34" cy="24" r="2.400" fill="#ffcf5c"/></g>
${person('', '#2d3a1c', '#d3b392', '<path d="M40 64q-2 34 20 44 22-10 20-44-6 16-20 14-14 2-20-14z" fill="#4a4a46"/><path d="M39 56q0-16 21-16t21 16q-9-6-21-6t-21 6z" fill="#4a4a46"/><path d="M37 45l-6-20 14 8 6-16 9 14 9-14 6 16 14-8-6 20q-23-8-46 0z" fill="#8f979e"/><path d="M60 31l9-14 6 16 14-8-6 20q-11-4-23-4z" fill="#4b545b"/><path class="pulse" d="M60 34l4 5-4 5-4-5z" fill="#9be04c"/><path d="M46 56l11 2M74 56l-11 2" stroke="#2c2c2a" stroke-width="3"/>', '#6f8f3a')}`,
    },
    morgause: {
      n: 'มอร์กอส', side: 'evil', bg: ['#1f2350', '#7b4a8c'], on: 'คำสาปมีผลแล้ว',
      d: 'ราชินีแห่งออร์คนีย์ สาปให้คนพูดไม่ออก',
      pw: ['สาปเสียง', 'เลือก 1 คน เสียงของคนนั้นไม่นับในการโหวตครั้งถัดไป'],
      say: 'พูดไปเถิด คืนนี้จะไม่มีใครได้ยินเจ้า',
      tip: 'สาปคนที่ค้านทีมของพวกคุณในจังหวะที่คะแนนสูสี',
      art: `<path d="M86 14a20 20 0 1 0 10 32 17 17 0 0 1-10-32z" fill="#e8e4f4"/>
<g class="bob"><path d="M10 84q14-18 28 0-4 22-14 22T10 84z" fill="#23153a"/><path class="flame" d="M24 82q-12-12-2-28 4 6 6 4 8 14-4 24z" fill="#b06ae0"/></g>
${person('<path d="M60 18Q26 26 32 82l-10 42h76l-10-42q6-56-28-64z" fill="#2b1740"/>', '#4a2a6a', '#e9d2cc', '<path d="M38 66q-4-36 22-38 26 2 22 38-2-20-12-27-10 4-20 0-10 7-12 27z" fill="#7a2f3a"/><path d="M60 28v-12l-7 5M60 16l7 5" stroke="#c9c2e4" stroke-width="3" fill="none"/><path d="M53 74q7 5 14 0-7-3-14 0z" fill="#6a1f5c"/><path d="M46 53q5-4 10 0M64 53q5-4 10 0" stroke="#4a1a24" stroke-width="2.200" fill="none"/><path d="M50 96l10 8 10-8" stroke="#c9c2e4" stroke-width="3" fill="none"/>', '#6a3fa0')}`,
    },
    accolon: {
      n: 'แอคโคลอน', side: 'evil', bg: ['#1b2a2a', '#a8853c'],
      d: 'สายสืบของมอร์กานา คัดชื่อผู้ต้องสงสัยว่าเป็นเมอร์ลินมาให้มือสังหาร',
      pw: ['รายชื่อลับ', 'เห็นกลุ่มผู้เล่นฝ่ายดีตั้งแต่เริ่มเกม หนึ่งในนั้นคือเมอร์ลิน'],
      say: 'ในรายชื่อนี้มีพ่อมดอยู่คนหนึ่ง ที่เหลือเป็นแค่ตัวประกอบ',
      tip: 'จำท่าทีของคนในกลุ่มนี้ไว้ แล้วบอกมือสังหารในช่วงสุดท้าย',
      art: `<g class="sway"><path d="M82 60h30v44H82z" fill="#f3e6c8" transform="rotate(8 97 82)"/><path d="M88 70h16M88 78h20M86 86h16M86 94h12" stroke="#7a5138" stroke-width="2.600" transform="rotate(8 97 82)"/><circle class="pulse" cx="96" cy="87" r="9" fill="none" stroke="#d8412f" stroke-width="2.500"/></g>
${person('', '#3b3a2a', '#cf9f78', '<path d="M34 50q4-26 28-26 22 2 24 24l12 4q-34 8-70 2z" fill="#23281f"/><path d="M62 24q22 2 24 24l12 4q-18 4-36 4z" opacity=".25"/><path d="M80 28q16-14 22-6-8 2-14 14z" fill="#d8412f"/><path d="M41 60q-1-6 2-8h34q3 2 2 8" stroke="#23281f" stroke-width="3" fill="none"/><path d="M50 72q10-6 20 0-4 4-10 2-6 2-10-2z" fill="#3a2a1c"/><path d="M55 80q5 2 10-1" stroke="#7a3a28" stroke-width="2.200" fill="none"/><circle cx="70" cy="60" r="7" fill="none" stroke="#ffcf5c" stroke-width="2.400"/>')}`,
    },
    meleagant: {
      n: 'เมเลแกนต์', side: 'evil', bg: ['#3a1512', '#d99a4a'], on: 'ผู้นำถูกเปลี่ยนแล้ว',
      d: 'เจ้าชายนักลักพา ชิงตำแหน่งผู้นำได้กลางวง',
      pw: ['ชิงบัลลังก์', 'เลือก 1 คน (หรือตัวเอง) ให้เป็นผู้นำแทนทันที (ประกาศเหมือนพลังของเคย์)'],
      say: 'ข้าไม่ได้ขโมย ข้าแค่หยิบของที่ไม่มีใครเฝ้า',
      tip: 'ใช้ตอนข้อเสนอสุดท้าย เพราะทีมนั้นมักผ่านแน่นอน',
      art: `<g class="flame"><path d="M10 124q-10-40 8-62 2 16 12 18 2 30-8 44zM110 124q10-40-8-62-2 16-12 18-2 30 8 44z" fill="#e8562f"/></g>
${person('', '#5c1a16', '#e2b48c', '<path d="M39 60q-6-30 21-32 27 2 21 32-2-10-8-14l-6 4-7-6-7 6-6-4q-6 4-8 14z" fill="#e0c070"/><path d="M54 24q-4-12 6-18 10 6 6 18z" fill="#ffcf5c"/><path d="M40 42q20-9 40 0" stroke="#ffcf5c" stroke-width="4" fill="none"/><path d="M45 54l12 3M75 54l-12 3" stroke="#a8843c" stroke-width="2.800" stroke-linecap="round"/><path d="M52 74q10 7 17-3" stroke="#7a2f1a" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M58 85q2 5 4 0" fill="#e0c070"/><path d="M12 124q2-22 26-32l22 16 22-16q24 10 26 32H94L60 116l-34 8z" fill="#2b1210"/>')}`,
    },
    claudas: {
      n: 'เคลาดัส', side: 'evil', bg: ['#2a3338', '#a7b4b0'], on: 'หมอกถูกเตรียมไว้แล้ว',
      d: 'ราชาแห่งแดนรกร้าง กลบร่องรอยด้วยหมอกควัน',
      pw: ['ม่านหมอก', 'ขณะอยู่ในทีมภารกิจ ซ่อนไม่ให้โต๊ะเห็นว่ามีการ์ดล้มเหลวกี่ใบ'],
      say: 'เมื่อหมอกจาง ก็ไม่เหลือใครให้โทษแล้ว',
      tip: 'ใช้เมื่อพวกคุณอยู่ในทีมเดียวกันหลายคน',
      art: `<g class="mist" fill="#dfe8e4"><ellipse cx="30" cy="40" rx="40" ry="9" opacity=".45"/><ellipse cx="90" cy="66" rx="44" ry="10" opacity=".4"/></g>
${person('', '#54646a', '#c9b8a6', '<path d="M40 58q-4-28 20-29 24 1 20 29l-4-12q-16-6-32 0z" fill="#6f7a7c"/><path d="M36 62q24-12 48 0l-2 34q-22 12-44 0z" fill="#38464b"/><path d="M60 57q14 0 24 5l-2 34q-10 6-22 6z" opacity=".25"/><path d="M42 72q18-6 36 0M42 82q18-6 36 0" stroke="#5c6c70" stroke-width="2" fill="none"/><path d="M44 46h32l-4-10H48z" fill="#a8843c"/><circle cx="60" cy="41" r="3" fill="#dfe8e4"/>', '#e8f3f0')}
<g class="mist" style="animation-direction:alternate-reverse" fill="#dfe8e4"><ellipse cx="70" cy="112" rx="66" ry="12" opacity=".6"/></g>`,
    },
    annowre: {
      n: 'แอนนาวร์', side: 'evil', bg: ['#233a2c', '#b7d3a0'],
      d: 'แม่มดแห่งป่าอันตราย ลวงตาแม้แต่เมอร์ลิน',
      pw: ['ภาพลวง', 'ในสายตาเมอร์ลิน จะมีฝ่ายดี 1 คนดูเหมือนฝ่ายร้าย และเมอร์ลินไม่รู้ว่าเป็นคนไหน'],
      say: 'พ่อมดเชื่อสายตาตัวเองเกินไป นั่นแหละจุดอ่อน',
      tip: 'ปล่อยให้เมอร์ลินชี้คนผิดเอง คุณแค่พยักหน้าตาม',
      art: `<path d="M0 124V20l14 30-6 4 12 26-8 4 10 40zM120 124V12l-14 34 6 4-12 28 8 4-10 42z" fill="#152a1e"/>${dots([[24, 30, 2], [96, 96, 2.400], [18, 92, 2]], '#d8ff9a', 'fly')}
${person('<path d="M60 26q-34 2-30 52l-8 46h76l-8-46q4-50-30-52z" fill="#e8e4d8"/>', '#3c5a3e', '#d8d3b8', '<path d="M39 60q-4-28 21-30 25 2 21 30-4-14-12-18-9 5-18 0-8 4-12 18z" fill="#e8e4d8"/><path d="M34 44q26-18 52 0l-4 5q-22-12-44 0z" fill="#4c2c1b"/><path d="M40 40l-6-10M52 34l-3-12M68 34l3-12M80 40l6-10" stroke="#4c2c1b" stroke-width="3" stroke-linecap="round"/><path d="M54 75q6-3 12 0" stroke="#5a3a3a" stroke-width="2.400" fill="none" stroke-linecap="round"/><path d="M50 66v7M70 66v7" stroke="#6f9a5c" stroke-width="2"/>', '#5c9a3a')}
<g class="pulse"><circle cx="60" cy="108" r="12" fill="#b9f08a" opacity=".6"/></g><circle cx="60" cy="108" r="7" fill="#e9ffd0"/>`,
    },
  };
  const figure = (r, cls = '') => `<svg class="fig ${cls} r-${r}" viewBox="0 0 120 124" aria-hidden="true"><defs><linearGradient id="g-${r}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ROLE[r].bg[0]}"/><stop offset="1" stop-color="${ROLE[r].bg[1]}"/></linearGradient></defs><rect width="120" height="124" fill="url(#g-${r})"/>${ROLE[r].art}</svg>`;

  // ---------- โล่ประจำตัวผู้เล่น 15 แบบ ----------
  const SH = 'M4 3h40v25c0 14-9 21-20 26C13 49 4 42 4 28z';
  const shields = [
    ['#e9b44c', '<path d="M0 34L24 16 48 34V46L24 28 0 46z" fill="#5b2a6e"/>'],
    ['#5b2a6e', '<path d="M19 0h10v18h19v10H29v30H19V28H0V18h19z" fill="#f2f5ec"/>'],
    ['#f2f5ec', '<path d="M0 6V-6L48 40v14z" fill="#1f7a6d"/>'],
    ['#1f7a6d', '<circle cx="24" cy="24" r="8" fill="#f7d774"/><path d="M24 8v6M24 34v6M8 24h6M34 24h6M13 13l4 4M31 31l4 4M35 13l-4 4M17 31l-4 4" stroke="#f7d774" stroke-width="3" stroke-linecap="round"/>'],
    ['#f08a5d', '<path d="M12 0h8v58h-8zM28 0h8v58h-8z" fill="#3d1f14"/>'],
    ['#8fc7d9', '<path d="M24 8l12 17-12 17-12-17z" fill="#24505e"/><path d="M24 17l6 8-6 8-6-8z" fill="#f2f5ec"/>'],
    ['#3a3f47', '<path d="M31 11a14 14 0 1 0 4 22 12 12 0 0 1-4-22z" fill="#e8e4d8"/>'],
    ['#e58fa8', '<path d="M0 0h10l38 44v14H38L0 12z" fill="#6b1f3a"/><path d="M48 0H38L0 44v14h10L48 12z" fill="#6b1f3a"/>'],
    ['#c4d06a', '<path d="M0 18h48v14H0z" fill="#3e4a16"/>'],
    ['#7a5138', '<path d="M24 9l4.500 10.500L40 20.500l-8.500 7.500 2.600 11L24 33l-10 6 2.500-11L8 20.500l11.500-1z" fill="#f6dcb2"/>'],
    ['#f7d774', '<path d="M0 0h24v28H0zM24 28h24v30H24z" fill="#8a2f4b"/>'],
    ['#24505e', '<path d="M12 40V18h5v5h4v-5h6v5h4v-5h5v22z" fill="#ffb27d"/><path d="M21 40v-8h6v8z" fill="#24505e"/>'],
    ['#f2f5ec', '<path d="M24 0h24v58H24z" fill="#3a3f47"/><circle cx="24" cy="25" r="9" fill="#e9b44c"/>'],
    ['#a7d8c0', '<path d="M0 10q12-8 24 0t24 0v8q-12 8-24 0T0 18zM0 32q12-8 24 0t24 0v8q-12 8-24 0T0 40z" fill="#1c5a63"/>'],
    ['#8a2f4b', '<path d="M24 42V20M24 26q-12 0-12-12 12 0 12 12zM24 32q12 0 12-12-12 0-12 12z" stroke="#f2f5ec" stroke-width="3" fill="#f2f5ec"/>'],
  ];
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><clipPath id="shc"><path d="${SH}"/></clipPath>${shields.map(([b, o], i) => `<symbol id="sh${i}" viewBox="0 0 48 58"><g clip-path="url(#shc)"><path d="M0 0h48v58H0z" fill="${b}"/>${o}<path d="M24 0h24v58H24z" opacity=".13"/></g><path d="${SH}" fill="none" stroke="#0a2529" stroke-width="2.500"/><path d="M6.500 5.500H42" stroke="#fff" stroke-width="1.500" opacity=".6"/></symbol>`).join('')}
<symbol id="crown" viewBox="0 0 32 20"><path d="M2 18L1 5l8 6 7-10 7 10 8-6-1 13z" fill="#ffcf5c" stroke="#4d3305" stroke-width="1.800" stroke-linejoin="round"/></symbol>
<symbol id="sword" viewBox="0 0 24 24"><path d="M12 1l2.500 4v10h-5V5z" fill="#fff"/><path d="M6 15h12v2.600H6z" fill="#ffcf5c"/><path d="M10.800 17.600h2.400V23h-2.400z" fill="#fff"/></symbol>
<symbol id="mirror" viewBox="0 0 24 24"><ellipse cx="12" cy="9" rx="8" ry="8" fill="#d6f3f5" stroke="#1c5a63" stroke-width="2.500"/><path d="M10.500 17h3v6h-3z" fill="#1c5a63"/><path d="M8 8q1-4 4-4" stroke="#fff" stroke-width="2" fill="none"/></symbol>
<symbol id="spk" viewBox="0 0 24 24"><path d="M3 9v6h4l5 4.500v-15L7 9z" fill="currentColor"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18 6a8.500 8.500 0 0 1 0 12" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/></symbol>
<symbol id="mute" viewBox="0 0 24 24"><path d="M3 9v6h4l5 4.500v-15L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></symbol>
<symbol id="yes" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#0a2529" stroke-width="2"/><path d="M6.500 12.500l4 4 7-8.500" stroke="#0a2529" stroke-width="3" fill="none"/></symbol>
<symbol id="no" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#0a2529" stroke="#fff" stroke-width="2"/><path d="M7.500 7.500l9 9M16.500 7.500l-9 9" stroke="#fff" stroke-width="3"/></symbol></defs></svg>`;
  const shield = (i, cls = '') => `<svg class="sh ${cls}" aria-hidden="true"><use href="#sh${((i % 15) + 15) % 15}"/></svg>`;
  const icon = (n, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${n}"/></svg>`;

  // ---------- การ์ดภารกิจ ----------
  const card = ok => ok
    ? `<svg viewBox="0 0 80 112" aria-hidden="true"><rect width="80" height="112" rx="8" fill="#2f6fd6"/><rect x="5" y="5" width="70" height="102" rx="5" fill="#e9f3f4"/><circle cx="40" cy="50" r="21" fill="#ffcf5c"/><path d="M40 20v8M40 72v8M10 50h8M62 50h8M19 29l6 6M55 65l6 6M61 29l-6 6M25 65l-6 6" stroke="#ffb03b" stroke-width="4" stroke-linecap="round"/><path d="M40 16l5 8v44H35V24z" fill="#f8fbfb" stroke="#24505e" stroke-width="2"/><path d="M27 68h26v6H27zM37 74h6v14h-6z" fill="#24505e"/></svg>`
    : `<svg viewBox="0 0 80 112" aria-hidden="true"><rect width="80" height="112" rx="8" fill="#d8412f"/><rect x="5" y="5" width="70" height="102" rx="5" fill="#2a1420"/><path d="M40 92Q12 82 20 54q6 6 9 3-4-24 14-38 0 16 10 24 10 9 7 24-3 20-20 25z" fill="#e8562f"/><path d="M40 88q-14-6-10-22 7 3 9-10 14 12 10 22-2 8-9 10z" fill="#ffc05c"/><path d="M36 24l4-8 5 8v18l-9 6z" fill="#dfe8ea"/><path d="M27 72h26v6H27zM37 78h6v14h-6zM36 60l9-6v18h-9z" fill="#dfe8ea"/></svg>`;
  const back = `<svg viewBox="0 0 80 112" aria-hidden="true"><rect width="80" height="112" rx="8" fill="#ffb27d"/><rect x="5" y="5" width="70" height="102" rx="5" fill="#0f4a52"/><circle cx="40" cy="56" r="24" fill="none" stroke="#ffb27d" stroke-width="3"/>${[...Array(8)].map((_, i) => `<circle cx="40" cy="25" r="4" fill="#cfe5dc" transform="rotate(${i * 45} 40 56)"/>`).join('')}<path d="M40 38l4 6v18h-8V44zM30 62h20v4H30zM38 66h4v9h-4z" fill="#cfe5dc"/></svg>`;

  // ---------- ฉากของแต่ละภารกิจ ----------
  const sky = (a, b, sea) => `<defs><linearGradient id="k${a.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="M0 0h400v240H0z" fill="url(#k${a.slice(1)})"/>${sea ? `<path d="M0 170h400v70H0z" fill="${sea}"/>` : ''}`;
  const QUEST = [
    { n: 'ประภาคารในหมอก', d: 'ไฟบนเกาะดับลงกลางดึก ต้องมีคนพายเรือฝ่าหมอกไปจุดไฟอีกครั้ง', ok: 'ไฟประภาคารสว่างขึ้น เรือทุกลำกลับถึงฝั่ง', bad: 'น้ำมันตะเกียงถูกเทลงทะเลสาบ เกาะมืดสนิท',
      art: `${sky('#15434c', '#7fb5a9', '#1d5a63')}<path d="M230 178q40-26 110 0z" fill="#0d3339"/><path d="M272 166l6-80h20l6 80z" fill="#f2f5ec"/><path d="M288 86h10l6 80h-16z" fill="#a9bcb8"/><path d="M275 110h26l1.500 16h-29zM272 142h32l1 14h-34z" fill="#d8412f"/><path d="M274 70h28v16h-28zM270 70l18-16 18 16z" fill="#0d3339"/><g class="beam" style="transform-origin:288px 78px"><path d="M288 78L20 30v70z" fill="#ffe3a0" opacity=".5"/></g><circle cx="288" cy="78" r="6" fill="#fff3c4"/><g class="row"><path d="M60 186h84l-14 18H76z" fill="#6b4527"/><path d="M84 186v-18q6-8 12 0v18zM108 186v-22q6-8 12 0v22z" fill="#0a2529"/><path d="M92 176l-26 30" stroke="#d9a566" stroke-width="4"/></g><g class="mist"><ellipse cx="120" cy="168" rx="150" ry="10" fill="#dfeee4" opacity=".45"/><ellipse cx="330" cy="184" rx="130" ry="9" fill="#dfeee4" opacity=".4"/></g>` },
    { n: 'สะพานหินเก่า', d: 'ขบวนเสบียงติดอยู่อีกฝั่ง และเชือกค้ำสะพานมีรอยมีดใหม่ ๆ', ok: 'เกวียนคันสุดท้ายข้ามมาได้ เมืองมีเสบียงพอถึงฤดูหนาว', bad: 'เชือกขาดกลางทาง สะพานถล่มลงเหว',
      art: `${sky('#e9a27c', '#f6dcb2', '')}<path d="M0 240V110l70 12 40 118zM400 240V104l-76 14-34 122z" fill="#5a3a2e"/><path d="M0 110l70 12-6 14L0 126zM400 104l-76 14 6 14 70-10z" fill="#8f9e4a"/><path d="M64 126q136 60 266-6v14q-130 66-266 6z" fill="#7a5138"/><path d="M66 92q134 70 262-6M66 92v36M328 86v38M110 112v34M155 127v30M200 131v31M245 124v32M290 108v32" stroke="#3d1f14" stroke-width="3" fill="none"/><g class="cart"><path d="M150 118h52v24h-52z" fill="#f2f5ec"/><path d="M150 118q26-24 52 0z" fill="#d9c9a8"/><circle cx="162" cy="146" r="9" fill="#3d1f14"/><circle cx="190" cy="146" r="9" fill="#3d1f14"/></g><g class="bird"><path d="M250 50q8-10 14 0 6-10 14 0-8-4-14 4-6-8-14-4zM300 34q6-8 11 0 5-8 11 0-6-3-11 3-5-6-11-3z" fill="#3d1f14"/></g>` },
    { n: 'จดหมายตราครั่ง', d: 'สารลับต้องถึงมือกษัตริย์ก่อนรุ่งเช้า แต่มีใครบางคนรู้เส้นทางล่วงหน้า', ok: 'ตราครั่งยังสมบูรณ์ กษัตริย์ได้อ่านสารทันเวลา', bad: 'ซองมาถึง แต่ข้างในเป็นกระดาษเปล่า',
      art: `${sky('#1a2f4a', '#4d7f95', '')}<circle cx="320" cy="56" r="26" fill="#f2f5ec"/><path d="M0 200q100-60 200-30t200-20v90H0z" fill="#12323a"/><path d="M40 240q60-60 160-50t200-50" stroke="#d9a566" stroke-width="10" fill="none" opacity=".5"/><g class="bob"><path d="M130 84h140v90H130z" fill="#f6ead2"/><path d="M200 84h70v90h-70z" opacity=".07"/><path d="M130 84l70 52 70-52" fill="none" stroke="#b08a5a" stroke-width="4"/><circle cx="200" cy="134" r="18" fill="#b3203e"/><path d="M200 122l4 8 8 1-6 6 2 9-8-5-8 5 2-9-6-6 8-1z" fill="#f2a0ad"/></g>` },
    { n: 'ประตูเมืองทิศเหนือ', d: 'กองทัพนอกกำแพงกำลังรอ ให้ใครสักคนเปิดประตูจากข้างใน', ok: 'สลักประตูแน่นหนา ข้าศึกถอยทัพก่อนฟ้าสาง', bad: 'เสียงโซ่ดังขึ้นกลางดึก ประตูเมืองเปิดอ้า',
      art: `${sky('#3a1d2b', '#c4604a', '')}<path d="M0 240V90h24v14h20V90h24v14h20V90h24v150zM400 240V90h-24v14h-20V90h-24v14h-20V90h-24v150z" fill="#4b545b"/><path d="M112 240V60h22v16h22V60h22v16h44V60h22v16h22V60h22v180z" fill="#6d7a80"/><path d="M200 76h44V60h22v16h22V60h0v180h-88z" fill="#59666c"/><path d="M152 240v-70q48-60 96 0v70z" fill="#1c1420"/><g class="gate"><path d="M160 240v-75M180 240v-91M200 240v-99M220 240v-91M240 240v-75M152 172h96M150 196h100M150 222h100" stroke="#a07b4f" stroke-width="6"/></g><g>${[126, 266].map((x, i) => `<path class="flame" style="animation-delay:${i * .3}s" d="M${x} 140q-14-10-4-24 2 6 5 6 0-10 5-15 2 9 6 14 5 11-12 19z" fill="#ffb347"/>`).join('')}</g>` },
    { n: 'ดาบกลางทะเลสาบ', d: 'คืนสุดท้าย ดาบโผล่พ้นน้ำ ใครไปถึงก่อนจะกำหนดชะตาของอาณาจักร', ok: 'ดาบกลับคืนสู่โต๊ะกลม แสงแรกส่องลงบนผืนน้ำ', bad: 'มือที่คว้าดาบไว้ ไม่ใช่มือของพวกเรา',
      art: `${sky('#0f4a52', '#f0b48a', '#1d5a63')}<circle cx="200" cy="168" r="52" fill="#ffe3b8"/><path d="M0 170h400v70H0z" fill="#1d5a63"/><path d="M160 178h80v5h-80zM174 190h52v4h-52zM150 202h100v4H150z" fill="#ffd3a1" opacity=".7"/><g class="rise"><path d="M194 150V46l6-16 6 16v104z" fill="#f2f5ec"/><path d="M200 30l6 16v104h-6z" fill="#9fb4ba"/><path d="M176 148h48v8h-48z" fill="#e9b44c"/><path d="M196 156h8v30h-8z" fill="#6b4527"/></g><path d="M140 186q60-14 120 0-60 14-120 0z" fill="#17505a"/>` },
  ];
  const quest = i => `<svg class="qart" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${QUEST[i].art}</svg>`;

  // ---------- ฉายาสำหรับสวมบท (ทุกคนเห็น ไม่เกี่ยวกับฝ่าย) ----------
  const PERSONA = [
    ['อัศวินผู้กลัวเป็ด', 'สะดุ้งทุกครั้งที่มีคนพูดว่า "น้ำ"'],
    ['พ่อครัวหลวง', 'เปรียบเทียบทุกอย่างกับอาหาร'],
    ['กวีตกงาน', 'พูดคล้องจองอย่างน้อยหนึ่งประโยคต่อภารกิจ'],
    ['องครักษ์ขี้ลืม', 'เรียกชื่อเพื่อนผิดเป็นบางครั้ง'],
    ['นักบวชช่างสงสัย', 'ตอบคำถามด้วยคำถาม'],
    ['พ่อค้าม้า', 'ต่อรองทุกเรื่องก่อนตกลง'],
    ['ทายาทที่ปลอมตัวมา', 'เผลอออกคำสั่งกับทุกคน'],
    ['นักเดินเรือเก่า', 'พยากรณ์อากาศก่อนโหวต'],
    ['ผู้เฝ้าหอนาฬิกา', 'คอยเร่งให้ทุกคนตัดสินใจ'],
    ['หมอยาแห่งป่าลึก', 'วินิจฉัยอาการของคนที่คุณคิดว่าโกหก'],
    ['นักดาบมือซ้าย', 'อ้างถึงศึกเก่าที่ไม่มีใครเคยได้ยิน'],
    ['คนเลี้ยงนกฮูก', 'กระซิบก่อนพูดเสียงดังเสมอ'],
    ['เสมียนท้องพระคลัง', 'พูดเป็นตัวเลขและเปอร์เซ็นต์'],
    ['นักมายากลฝึกหัด', 'ทำท่าร่ายมนตร์ก่อนโหวต'],
    ['ผู้เฒ่าริมทะเลสาบ', 'ขึ้นต้นด้วย "สมัยข้ายังหนุ่มยังสาว"'],
  ];
  const SAY = ['ข้าขอสาบาน!', 'ข้าไม่ไว้ใจเจ้า', 'เชื่อข้าสักครั้ง', 'น่าสงสัยนัก…', 'ฮ่า ๆ ๆ!', 'ทำไมเงียบไป?'];

  return { ROLE, QUEST, PERSONA, SAY, defs, figure, shield, icon, card, back, quest };
})();
