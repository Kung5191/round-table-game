// เรื่องราวก่อนเริ่มเกม สายสัมพันธ์ของตัวละคร และบทเชื่อมระหว่างภารกิจ (ภาพตัวละครใน story/ ถ่ายจากโมเดล 3D ฉากหลังเป็น SVG วาดเอง)
const Story = (() => {
  'use strict';
  const INK = '#14121d';
  const p = (d, f, s = 6, x = '') => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${s}" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
  const sky = (id, ...c) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient></defs><path d="M0 0h1200v1000H0z" fill="url(#${id})"/>`;
  const rays = (x, y, n, c, o = .5, cls = 'st-ray') => `<g class="${cls}" style="transform-origin:${x}px ${y}px" fill="${c}" opacity="${o}">${Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, b = a + 3.1416 / n; return `<path d="M${x} ${y}L${(x + 1500 * Math.cos(a)).toFixed(0)} ${(y + 1500 * Math.sin(a)).toFixed(0)}L${(x + 1500 * Math.cos(b)).toFixed(0)} ${(y + 1500 * Math.sin(b)).toFixed(0)}z"/>`; }).join('')}</g>`;
  // เมฆม้วนและคลื่นแบบภาพพิมพ์
  const cloud = (x, y, k, c, c2, cls = 'st-drift') => `<g transform="translate(${x} ${y}) scale(${k})"><g class="${cls}">${p('M-150 0q-46 0-46-34t46-34q4-46 52-46 20-40 66-30 40-26 72 8 54-6 60 40 52 0 52 46t-52 50z', c)}<path d="M-104-34q26-34 52-8t-14 34q-22 0-20-18M22-52q32-40 62-8t-16 40q-26 0-22-20" fill="none" stroke="${c2}" stroke-width="9" stroke-linecap="round"/></g></g>`;
  const waves = (y, rows, a, b) => `<g class="st-wave">${Array.from({ length: rows }, (_, r) => Array.from({ length: 13 }, (_, i) => { const x = i * 100 - (r % 2 ? 50 : 0), yy = y + r * 44; return `<g><circle cx="${x}" cy="${yy + 50}" r="56" fill="${r % 2 ? a : b}" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="${yy + 50}" r="38" fill="none" stroke="#f3fbff" stroke-width="7"/><circle cx="${x}" cy="${yy + 50}" r="20" fill="#f3fbff" opacity=".85"/></g>`; }).join('')).join('')}</g>`;
  const fire = (x, y, k, i = 0) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="flame" style="animation-delay:${-i * .17}s">${p('M0 0c-58 0-78-48-52-92 6 20 18 22 24 18-14-52 18-84 40-122 2 40 40 58 46 96 8-6 10-18 8-30 34 44 34 130-66 130z', '#ef4b23')}<path d="M0-6c-34 0-44-30-26-54 6 10 12 10 14 6-4-28 10-44 20-60 4 28 28 40 26 72-2 24-14 36-34 36z" fill="#ffc83d"/></g></g>`;
  const pine = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M-12 0h24v-40h-24z', '#3a2a24')}${p('M0-300l-62 96h30l-56 84h36l-54 84h212l-54-84h36l-56-84h30z', c)}</g>`;
  const tower = (x, y, w, h, c, r) => p(`M${x} ${y}v-${h}h${w}v${h}z`, c) + p(`M${x - 14} ${y - h}h${w + 28}l-${w / 2 + 14}-${w * 1.05}z`, r) + `<path d="M${x + w / 2 - 9} ${y - h + 34}h18v34h-18z" fill="#ffd778" stroke="${INK}" stroke-width="4"/>`;
  const hill = (y, h, c) => p(`M-20 1010V${y}q160-${h} 330-${h * .3}t300-${h * .5}q170-60 300 ${h * .1}t310-${h * .4}V1010z`, c);
  const table = (y, k = 1) => `<g transform="translate(600 ${y}) scale(${k})">${p('M-470 0a470 128 0 0 0 940 0v44a470 128 0 0 1-940 0z', '#7a4a22')}<ellipse rx="470" ry="128" fill="#c98f4f" stroke="${INK}" stroke-width="7"/><ellipse rx="360" ry="94" fill="#dcaa6c" stroke="#8a5a2c" stroke-width="6"/>${Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return `<path d="M${(360 * Math.cos(a)).toFixed(0)} ${(94 * Math.sin(a)).toFixed(0)}L${(470 * Math.cos(a)).toFixed(0)} ${(128 * Math.sin(a)).toFixed(0)}" stroke="#8a5a2c" stroke-width="5"/>`; }).join('')}</g>`;
  const sword = (x, y, k, up = 1) => `<g transform="translate(${x} ${y}) scale(${k} ${k * up})">${p('M-15 0v-250l15-40 15 40V0z', '#f8fbff', 5)}<path d="M0-284l15 34V0H0z" fill="#a9bdd0"/>${p('M-62 0h124v22H-62z', '#f0b93a', 5)}${p('M-11 22h22v66h-22z', '#274a9a', 5)}<circle cy="100" r="15" fill="#f0b93a" stroke="${INK}" stroke-width="5"/></g>`;
  const banner = (x, c, d) => `<g class="sway" style="transform-origin:50% 0">${p(`M${x} 60h110v300l-55-52-55 52z`, c)}<path d="M${x + 55} 120l22 44 46 6-34 32 8 48-42-24" fill="none"/><circle cx="${x + 55}" cy="170" r="30" fill="${d}" stroke="${INK}" stroke-width="5"/></g>`;

  // cast: [ตัวละคร, ตำแหน่งซ้าย %, ความสูง %, กลับด้าน, ลำดับชั้น]
  const SCENES = [
    {
      t: 'บัลลังก์ที่ถูกชิง', x: 'วอร์ติเกิร์นชิงบัลลังก์ด้วยตราปลอม คลอดัสยึดแดนใต้ แผ่นดินลุกเป็นไฟ และทายาทตัวจริงหายไปในคืนเดียว', fx: 'ember',
      cast: [['vortigern', 60, 92, 0, 3], ['claudas', 24, 76, 1, 2]],
      bg: () => sky('g1', '#23101e', '#7a1c1c', '#f0702c') + rays(600, 520, 18, '#ffb347', .22) + `<circle cx="600" cy="330" r="150" fill="#f7c65a" stroke="${INK}" stroke-width="7"/>` + tower(430, 640, 90, 250, '#4a2430', '#2a1420') + tower(690, 640, 90, 290, '#4a2430', '#2a1420') + tower(540, 640, 130, 330, '#5a2c34', '#2a1420') + tower(170, 680, 80, 180, '#3a1c28', '#1f1018') + tower(950, 680, 80, 200, '#3a1c28', '#1f1018') + [[420, 640, 1], [560, 420, .7], [700, 640, 1.2], [810, 560, .8], [330, 660, .8], [180, 640, .9], [980, 640, 1]].map((a, i) => fire(...a, i)).join('') + cloud(300, 170, 1, '#3a1a26', '#8a3038') + cloud(930, 210, 1.1, '#3a1a26', '#8a3038') + hill(700, 90, '#2a1018'),
    },
    {
      t: 'เด็กที่ถูกซ่อน', x: 'เมอร์ลินอุ้มทารกคนนั้นฝ่าหิมะไปฝากเอกเตอร์ เลี้ยงคู่กับเคย์เหมือนพี่น้อง ไม่มีใครรู้ว่าเด็กชื่ออาเธอร์คือใคร', fx: 'snow',
      cast: [['ector', 72, 80, 1, 2], ['merlin', 34, 92, 0, 3]],
      bg: () => sky('g2', '#12204a', '#33508e', '#a9c4e6') + `<circle cx="640" cy="250" r="140" fill="#fdf6dc" stroke="${INK}" stroke-width="7"/><circle cx="596" cy="220" r="22" fill="#eadfb4"/><circle cx="690" cy="290" r="30" fill="#eadfb4"/>` + cloud(380, 300, .9, '#e9f1fb', '#7f9cce') + cloud(900, 210, 1, '#e9f1fb', '#7f9cce') + hill(560, 120, '#5b78ae') + [[120, 760, 1.1], [300, 700, .9], [450, 660, .7], [820, 680, .9], [980, 740, 1.1], [1120, 790, 1.2]].map(([x, y, k]) => pine(x, y, k, '#23406c')).join('') + `<g transform="translate(700 700)">${p('M-90 0v-90h180v90z', '#8a5a3c')}${p('M-116-86l116-84 116 84z', '#f4f8ff')}<path d="M-20 0v-54h40V0z" fill="#ffd778" stroke="${INK}" stroke-width="5"/></g>` + hill(760, 60, '#f1f6fd'),
    },
    {
      t: 'ดาบจากทะเลสาบ', x: 'สิบหกปีต่อมา นิมูเอส่งดาบขึ้นจากน้ำให้อาเธอร์ วอร์ติเกิร์นพ่ายแพ้ เบดิเวียร์เสียมือไปข้างหนึ่งในศึกนั้น แต่ไม่เคยเสียใจ', fx: 'drop',
      cast: [['bedivere', 20, 74, 0, 1], ['nimue', 80, 82, 0, 2], ['arthur', 48, 94, 0, 3]],
      bg: () => sky('g3', '#2f79c4', '#9ad6ee', '#ffe9c4') + rays(600, 470, 22, '#fffbe8', .5) + `<circle cx="600" cy="470" r="130" fill="#fff3c4" stroke="${INK}" stroke-width="7"/>` + cloud(260, 220, 1.1, '#ffffff', '#6fb4e4') + cloud(930, 260, 1.2, '#ffffff', '#6fb4e4') + p('M-20 600q150-150 300-40 90-60 190 40v60H-20zM1220 600q-150-160-310-40-90-50-180 40v60h490z', '#4d8f9e') + waves(610, 7, '#1f63b4', '#2f86d8'),
    },
    {
      t: 'โต๊ะที่ไม่มีหัวโต๊ะ', x: 'กวินิเวียร์นำโต๊ะกลมมาเป็นของหมั้น แลนสล็อต กาเวน เพอร์ซิวัล และกาลาฮัดมานั่งล้อมวง ทุกคนสาบานว่าจะไม่ทรยศกัน', fx: 'petal',
      cast: [['percival', 10, 66, 0, 1], ['galahad', 92, 66, 0, 1], ['lancelot', 27, 80, 0, 2], ['gawain', 72, 80, 0, 2], ['guinevere', 50, 88, 0, 3]],
      bg: () => sky('g4', '#f7d99a', '#fbeccb', '#e9b86a') + rays(600, 380, 20, '#ffffff', .45) + [140, 330, 830, 1020].map(x => p(`M${x} 760V90h56v670z`, '#e8d3ae') + p(`M${x - 16} 90h88v34h-88z`, '#cfae74')).join('') + banner(215, '#1f4e9e', '#f0bd2e') + banner(445, '#b0173c', '#f6cf5c') + banner(655, '#1e7a5f', '#f6cf5c') + banner(890, '#1f4e9e', '#f0bd2e') + p('M-20 640h1240v380H-20z', '#b98348') + table(730, .92),
    },
    {
      t: 'สายเลือดที่ถูกลืม', x: 'แต่พี่สาวสองคนของอาเธอร์ไม่เคยให้อภัย มอร์กานาขโมยเวทของเมอร์ลิน ส่วนมอร์กอสเลี้ยงมอร์เดร็ดมาเพื่อวันเดียว คือวันที่บัลลังก์ว่าง', fx: 'feather',
      cast: [['morgause', 80, 82, 1, 2], ['morgana', 22, 82, 0, 2], ['mordred', 50, 94, 0, 3]],
      bg: () => sky('g5', '#160f2e', '#43206e', '#a83a78') + rays(600, 420, 16, '#e879f9', .16) + `<path class="bolt" d="M420 0l-60 190h70l-90 230 190-270h-76l80-150zM840 0l-40 150h60l-60 200 150-240h-64l60-110z" fill="#fff" stroke="#c026d3" stroke-width="6"/>` + cloud(300, 210, 1.3, '#2b1a4e', '#7c4bc4') + cloud(900, 180, 1.4, '#2b1a4e', '#7c4bc4') + cloud(620, 120, 1, '#3a2466', '#9d6be0') + `<g transform="translate(600 660)">${p('M-130 60v-330l60-70 70-60 70 60 60 70V60z', '#3a1f58')}${p('M-84 60v-240q84-96 168 0V60z', '#7a1030')}<circle cy="-232" r="24" fill="#f0bd2e" stroke="${INK}" stroke-width="6"/></g>` + hill(690, 70, '#1c1038'),
    },
    {
      t: 'ใบหน้าที่จำไม่ได้', x: 'แอคโคลอนเคยขโมยดาบ เมเลียแกนต์เคยลักพาราชินี แอนโนร์ลวงตาได้แม้แต่พ่อมด คืนนี้พวกเขากลับมาพร้อมมือสังหาร ในใบหน้าใหม่', fx: 'ember',
      cast: [['accolon', 14, 72, 0, 1], ['annowre', 90, 72, 0, 1], ['meleagant', 73, 82, 0, 2], ['assassin', 40, 94, 0, 3]],
      bg: () => sky('g6', '#0b0a14', '#2a1020', '#6e1420') + `<circle cx="600" cy="330" r="190" fill="#d6262e" stroke="${INK}" stroke-width="8"/>` + cloud(330, 300, 1.2, '#17131f', '#4a3040') + cloud(890, 360, 1.3, '#17131f', '#4a3040') + cloud(620, 150, .9, '#17131f', '#4a3040') + [70, 250, 850, 1030].map((x, i) => `<g transform="translate(${x} 780)">${p(`M0 0v-${250 + (i % 2) * 40}h100V0h-18v-90H18V0z`, '#1b1420')}</g>`).join('') + p('M-20 700h1240v320H-20z', '#1a0d14') + table(760, .95),
    },
    {
      t: 'คืนที่ดาบจมหาย', x: 'ก่อนเที่ยงคืน ดาบจมกลับลงทะเลสาบ ไฟประภาคารดับ ถ้าภารกิจสำเร็จ 3 ใน 5 ก่อนรุ่งสาง ดาบจะกลับมา ถ้าล้มเหลว 3 ครั้ง อาณาจักรจะล่ม', fx: 'mist', cast: [],
      bg: () => sky('g7', '#0a1a30', '#164a6a', '#2f8a94') + `<circle cx="600" cy="190" r="86" fill="#eef6ea" stroke="${INK}" stroke-width="6"/>` + cloud(330, 210, 1, '#24506a', '#7fc4cf') + cloud(900, 170, 1.1, '#24506a', '#7fc4cf') + p('M-20 460q120-90 250-30t230 30zM1220 460q-140-110-270-30t-240 30z', '#0f3346') + `<g transform="translate(400 452)">${p('M-26 0l8-120h36l8 120z', '#d9dfe4')}${p('M-24-120h48v-26h-48z', '#39424e')}${p('M-30-146h60l-30-34z', '#b0302c')}</g>` + `<path d="M0 456h1200v560H0z" fill="#0c3a56"/><g opacity=".34">${waves(436, 12, '#0f4766', '#14567a')}</g>` + `<g class="st-sink">${rays(600, 640, 14, '#9fe8ff', .22, 'st-ray')}${sword(600, 560, 1.15, -1)}</g>` + `` + `<g fill="none" stroke="#cdeef4" stroke-width="5" opacity=".7"><ellipse cx="600" cy="520" rx="150" ry="18"/><ellipse cx="600" cy="520" rx="240" ry="30" opacity=".5"/></g>`,
    },
    {
      t: 'คืนนี้ที่โต๊ะกลม', fx: 'mist', all: 1, cast: [],
      x: g => g ? `มี ${g.P.length} คนนั่งล้อมโต๊ะตัวเดียวกัน ${g.ne} คนในนั้นคือคนทรยศ และหนึ่งในใบหน้าเหล่านี้คือคุณ` : 'ทุกคนนั่งล้อมโต๊ะตัวเดียวกัน บางคนในนั้นคือคนทรยศ และหนึ่งในใบหน้าเหล่านี้จะเป็นคุณ',
      bg: () => sky('g8', '#082a2f', '#17545c', '#0c3a40') + rays(600, 460, 24, '#dcaa6c', .16) + `<circle cx="600" cy="460" r="560" fill="#8a5a2c" stroke="${INK}" stroke-width="9"/><circle cx="600" cy="460" r="520" fill="#c98f4f" stroke="#7a4a22" stroke-width="7"/><circle cx="600" cy="460" r="430" fill="#dcaa6c" stroke="#8a5a2c" stroke-width="6"/>`,
    },
  ];

  // สายสัมพันธ์: [อีกคน, เขาคือใครสำหรับคุณ]
  const LINK = {
    merlin: [['arthur', 'เด็กที่คุณซ่อนไว้จนได้เป็นกษัตริย์'], ['nimue', 'ศิษย์คนสุดท้าย'], ['morgana', 'ศิษย์ที่ขโมยเวทของคุณไป'], ['vortigern', 'คนที่คุณทำนายจุดจบไว้']],
    percival: [['galahad', 'สหายร่วมทางตามหาจอกศักดิ์สิทธิ์'], ['merlin', 'คนที่คุณเชื่อสุดใจ'], ['morgana', 'คนที่คุณแยกจากเมอร์ลินไม่ออก']],
    knight: [['arthur', 'กษัตริย์ที่คุณสาบานตนด้วย'], ['lancelot', 'นักดาบที่คุณอยากเป็น']],
    guinevere: [['arthur', 'สวามี'], ['lancelot', 'อัศวินผู้พาคุณกลับบ้าน'], ['meleagant', 'คนที่เคยลักพาคุณ']],
    gawain: [['arthur', 'น้าชาย'], ['morgause', 'มารดาที่อยู่อีกฝั่ง'], ['agravain', 'น้องชาย'], ['mordred', 'น้องคนเล็กที่คุณไม่เคยรู้ทัน']],
    galahad: [['lancelot', 'บิดา'], ['percival', 'สหายร่วมทางตามหาจอกศักดิ์สิทธิ์']],
    lancelot: [['nimue', 'คนที่เลี้ยงคุณมาใต้ทะเลสาบ'], ['guinevere', 'ราชินีที่คุณบุกไปช่วย'], ['galahad', 'บุตรชาย'], ['claudas', 'คนที่ยึดแผ่นดินของบิดาคุณ']],
    nimue: [['arthur', 'คนที่คุณมอบดาบให้'], ['lancelot', 'เด็กที่คุณเลี้ยงมา'], ['merlin', 'อาจารย์'], ['annowre', 'แม่มดที่คุณเคยทำลายคาถา']],
    bedivere: [['arthur', 'กษัตริย์ที่คุณเสียมือให้'], ['nimue', 'คนที่คุณต้องคืนดาบให้ในวันสุดท้าย'], ['kay', 'เพื่อนร่วมรบรุ่นแรก']],
    arthur: [['ector', 'พ่อบุญธรรม'], ['kay', 'พี่ชายบุญธรรม'], ['guinevere', 'ราชินี'], ['nimue', 'คนที่มอบดาบให้คุณ'], ['mordred', 'หลานชายที่หมายบัลลังก์ของคุณ']],
    dagonet: [['arthur', 'เจ้านายที่ยอมให้ล้อได้'], ['kay', 'คนที่คุณแกล้งบ่อยที่สุด']],
    ector: [['kay', 'บุตรชาย'], ['arthur', 'เด็กที่คุณเลี้ยงมาเหมือนลูก'], ['merlin', 'คนที่พาเด็กมาฝากในคืนหิมะตก']],
    kay: [['ector', 'บิดา'], ['arthur', 'น้องชายบุญธรรม'], ['bedivere', 'เพื่อนร่วมรบรุ่นแรก'], ['dagonet', 'ตัวตลกที่คุณอยากไล่ออก']],
    assassin: [['mordred', 'ผู้ว่าจ้าง'], ['merlin', 'ชื่อเดียวในบัญชีของคุณ']],
    morgana: [['arthur', 'น้องชายต่างบิดา'], ['merlin', 'อาจารย์ที่คุณหักหลัง'], ['morgause', 'พี่สาว'], ['accolon', 'คนรักและสายสืบ']],
    mordred: [['morgause', 'มารดา'], ['arthur', 'น้าชายที่นั่งบัลลังก์ของคุณ'], ['gawain', 'พี่ชายที่เลือกอีกฝั่ง'], ['minion', 'ลูกน้อง']],
    oberon: [['morgana', 'คู่แค้นเก่าแห่งแดนภูต'], ['nimue', 'เพื่อนบ้านแห่งป่าและน้ำ']],
    minion: [['mordred', 'นายที่คุณไม่กล้าขัด'], ['knight', 'เครื่องแบบที่คุณขโมยมาใส่']],
    agravain: [['morgause', 'มารดา'], ['gawain', 'พี่ชายที่อยู่อีกฝั่ง'], ['lancelot', 'คนที่คุณจ้องจับผิดมาทั้งชีวิต']],
    vortigern: [['arthur', 'ทายาทที่คุณคิดว่าตายไปแล้ว'], ['merlin', 'พ่อมดที่ทำนายจุดจบของคุณ'], ['claudas', 'พันธมิตรเก่า']],
    morgause: [['mordred', 'บุตรคนเล็ก ความหวังเดียว'], ['agravain', 'บุตรที่อยู่ข้างคุณ'], ['gawain', 'บุตรที่เลือกโต๊ะกลม'], ['morgana', 'น้องสาว']],
    accolon: [['morgana', 'คนรัก'], ['arthur', 'คนที่คุณเคยสู้ด้วยดาบที่ขโมยมา']],
    meleagant: [['guinevere', 'ราชินีที่คุณเคยลักพา'], ['lancelot', 'คนที่บุกมาชิงตัวเธอคืน']],
    claudas: [['lancelot', 'ทายาทของแผ่นดินที่คุณยึดมา'], ['vortigern', 'พันธมิตรเก่า']],
    annowre: [['arthur', 'กษัตริย์ที่คุณอยากครอบครอง'], ['nimue', 'คนที่ทำลายคาถาของคุณ'], ['merlin', 'พ่อมดที่คุณลวงตาได้']],
  };

  // บทเชื่อมจากผลภารกิจก่อนหน้า: [ถ้าสำเร็จ, ถ้าล้มเหลว]
  const FROM = [null,
    ['แสงประภาคารพาเรือเสบียงเข้าฝั่ง แต่ทางบกยังต้องข้ามสะพาน', 'เมื่อไม่มีไฟนำทาง เรือเสบียงต้องอ้อมไปขึ้นบกที่สะพานเก่า'],
    ['ขบวนเสบียงข้ามมาได้ และในถุงข้าวมีสารลับซ่อนอยู่', 'สะพานถล่ม แต่คนนำสารว่ายน้ำหนีออกมาได้หนึ่งคน'],
    ['สารเตือนว่าคืนนี้จะมีคนเปิดประตูเมืองจากข้างใน', 'กระดาษเปล่าแปลว่ามีคนรู้แผน และกองทัพมาถึงกำแพงแล้ว'],
    ['ข้าศึกถอยไปแล้ว เหลือเพียงดาบที่รออยู่กลางน้ำ', 'เมืองกำลังลุกไหม้ ความหวังสุดท้ายคือดาบกลางทะเลสาบ'],
  ];

  // ชื่อตัวละครและคำเฉพาะไม่ให้ตัดกลางคำตอนขึ้นบรรทัดใหม่
  const KEEP = new RegExp([...Object.values(Art.ROLE).map(r => r.n), 'โต๊ะกลม', 'พี่น้อง', 'ลุกเป็นไฟ', 'บัลลังก์', 'รหัส 4 ตัว', 'ฝ่ายร้าย', 'ฝ่ายดี', 'ทะเลสาบ', 'ประภาคาร', 'อาณาจักร', 'คืนนี้'].sort((a, b) => b.length - a.length).join('|'), 'g');
  const nb = t => t.replace(KEEP, '<span class="nb">$&</span>');
  const N = SCENES.length, MS = [7400, 7000, 7400, 7400, 7600, 7600, 8000, 7000];
  const img = r => `story/${r}.webp`;
  const bits = (k, n = 16) => `<div class="st-fx ${k}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;animation-delay:${(-(i * .73) % 6).toFixed(2)}s;--s:${(.6 + (i * 37 % 10) / 12).toFixed(2)}"></i>`).join('')}</div>`;
  // หนึ่งฉาก: g = สถานะเกมที่ทุกคนเห็น (ไม่มีก็ได้ เมื่อเปิดดูจากหน้าแรก)
  function view(i, g, ctrl = '') {
    const s = SCENES[i], faces = s.all ? [...new Set(g ? g.cast : Object.keys(LINK))] : [];
    return `<div class="story" data-k="st" role="dialog" aria-modal="true" aria-label="เรื่องราว"><div class="st-sc" data-k="s${i}"><svg class="st-bg" viewBox="0 0 1200 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s.bg()}</svg>${bits(s.fx)}
<div class="st-cast">${s.cast.map(([r, x, h, f, z], j) => `<img src="${img(r)}" alt="" style="left:${x}%;height:${h}%;z-index:${z};--f:${f ? -1 : 1};--from:${x < 45 ? '-60%' : x > 55 ? '60%' : '0%'};animation-delay:${(.15 + (3 - z) * .22).toFixed(2)}s,${(1 + j * .4).toFixed(1)}s">`).join('')}${faces.length ? `<div class="st-all" style="--w:${faces.length <= 9 ? 28 : faces.length <= 16 ? 21 : 16.4};--v:${faces.length <= 9 ? 25 : faces.length <= 16 ? 21 : 16.5}">${faces.map((r, j) => `<span style="animation-delay:${(.2 + j * .06).toFixed(2)}s">${Art.figure(r)}</span>`).join('')}</div>` : ''}</div>
<div class="st-txt"><h2>${s.t}</h2><p>${nb(typeof s.x === 'function' ? s.x(g) : s.x)}</p></div></div>
<div class="st-bars" aria-hidden="true">${SCENES.map((_, j) => `<i class="${j < i ? 'full' : j === i ? 'now' : ''}" data-k="${j}${j === i ? 'n' : ''}"><b style="animation-duration:${MS[j]}ms"></b></i>`).join('')}</div>
<button class="st-tap l" id="st-p" data-a="stPrev" aria-label="ฉากก่อนหน้า" ${i ? '' : 'disabled'}></button><button class="st-tap r" id="st-n" data-a="stNext" aria-label="ฉากถัดไป"></button>${ctrl}</div>`;
  }
  const warm = () => { for (const r of new Set(SCENES.flatMap(s => s.cast.map(c => c[0])))) new Image().src = img(r); };
  // สายสัมพันธ์ของตัวละครหนึ่งตัว: ถ้ารู้รายชื่อตัวละครในเกม คนที่อยู่ในเกมจะขึ้นก่อน
  const links = (r, cast) => { const l = LINK[r].map(([o, t]) => [o, t, cast ? cast.includes(o) : true]).sort((a, b) => b[2] - a[2]); return `<ul class="kin">${l.map(([o, t, on]) => `<li class="${on ? '' : 'out'}">${Art.figure(o)}<span><b>${Art.ROLE[o].n}</b>${t}${cast && !on ? ' <small>ไม่อยู่ในเกมนี้</small>' : ''}</span></li>`).join('')}</ul>`; };
  return { SCENES, LINK, FROM, N, MS, view, links, warm, nb };
})();
