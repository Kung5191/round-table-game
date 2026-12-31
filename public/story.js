// เรื่องราวก่อนเริ่มเกม (ฉาก 3D Chibi NPC แยกตาม Location), สายสัมพันธ์ของตัวละคร และบทเชื่อมระหว่างภารกิจ
const Story = (() => {
  'use strict';
  const { sin, cos, abs, min, max, PI, sqrt, atan2, hypot } = Math;
  const cl = (v, a = 0, b = 1) => min(b, max(a, v));
  const sm = v => { v = cl(v); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => a + (b - a) * t;

  // เรื่องราวเปิดเกมแบบ Dual Long Take ต่อเนื่อง (34.4 วิ: Long Take 1 + Dark Long Take 2 + ฉากปิดชื่อเกม + ซับไทย + VFX 60fps)
  const SCENES = [
    {
      t: _t('คำสาบานก่อนรุ่งสาง'), v: 'i0', loc: 'throne',
      video: 'intro/story.mp4', poster: 'intro/story_poster.webp', vDur: 34.4, vPos: '50% 45%',
      camPos: [
        [0.0, '50% 45%'],    // ดาบเอ็กซ์คาลิเบอร์กลางโต๊ะกลม
        [3.6, '66% 26%'],    // อาเธอร์ก้าวเข้ามา
        [5.0, '52% 24%'],    // อาเธอร์ชักดาบชูขึ้นฟ้า
        [8.8, '64% 24%'],    // เมอร์ลินหลังเสาหิน
        [10.8, '54% 24%'],   // เมอร์ลินเปิดวงเวทสีฟ้า
        [14.5, '50% 24%'],   // มอร์เดร็ดชักดาบฟันกลางพายุ
        [18.2, '50% 44%'],   // ดาบเอ็กซ์คาลิเบอร์จมลงใต้น้ำ
        [22.0, '50% 34%'],   // โต๊ะกลมใต้แสงเทียนและเงาใต้ฮู้ด
        [30.0, '50% 50%']    // ฉากปิดชื่อเกม Oaths Before Dawn
      ],
      subs: [
        [0.10, 3.85, _t('ณ โต๊ะกลมแห่งนี้ อัศวินทุกคนเคยสาบานว่าจะไม่มีวันทรยศ')],
        [4.75, 8.25, _t('ข้าขอสาบาน... ว่าจะปกป้องอาณาจักรนี้ด้วยชีวิตของข้า!')],
        [10.50, 14.35, _t('แต่คืนนี้... ข้าสัมผัสได้ถึงคำโกหกท่ามกลางพวกเรา')],
        [14.70, 16.05, _t('คำสาบานอันไร้ความหมาย...')],
        [16.15, 18.00, _t('คืนนี้... อาเธอร์จะต้องล่มสลาย!')],
        [18.65, 20.50, _t('ข้าจึงทิ้งตัวลงสู่ก้นทะเลสาบ...')],
        [20.60, 22.15, _t('จงพาข้ากลับมา... ให้ทันก่อนฟ้าสาง!')],
        [24.00, 26.85, _t('มองหน้าคนข้าง ๆ ให้ดี...')],
        [27.45, 30.25, _t('เพราะคนทรยศ... อาจกำลังยิ้มให้เจ้าอยู่ตอนนี้ก็ได้')]
      ],
      line: '',
      p: [[_t('ณ โต๊ะกลมแห่งนี้ อัศวินทุกคนเคยสาบานว่าจะไม่มีวันทรยศ'), 'throne']],
      cam: { yaw: 0, pitch: 0.2, dist: 3, ox: 0, oy: 0.55, oz: 0 },
      camTo: { yaw: 0, pitch: 0.2, dist: 3, ox: 0, oy: 0.55, oz: 0 },
      acts: { arthur: 'hidden', merlin: 'hidden', mordred: 'hidden' }
    }
  ];

  const parts = (s, g) => (typeof s.p === 'function' ? s.p(g) : s.p);
  const vid = (s, g) => (typeof s.v === 'function' ? s.v(g) : s.v);
  const hasVideo = i => !!SCENES[i]?.video;

  // เวลาของแต่ละฉาก = ความยาวคลิปวิดีโอ หรือเวลาเสียงเล่าจริง (ปิดเสียงก็เดินจังหวะเดียวกัน)
  function pace(i, g) {
    const s = SCENES[i] || SCENES[0];
    if (s.video) {
      const d = (s.vDur || 8.0) + .45;
      return { ms: d * 1000, d, at: [0.05], cut: [[s.loc, d]] };
    }
    const T = typeof Voice !== 'undefined' ? Voice.time(vid(s, g)) : null;
    const d = (T ? T.d : 8.5) + .85;
    return { ms: d * 1000, d, at: [0.05], cut: [[s.loc, d]] };
  }
  const reel = () => null; // ใช้ Hybrid Cinema Video + Canvas 2D 3D Stage แทน WebGL เพื่อความคมชัดและไม่จอดำทุกอุปกรณ์
  const hop = i => i;

  // สายสัมพันธ์: [อีกคน, เขาคือใครสำหรับคุณ]
  const LINK = {
    merlin: [['arthur', _t('เด็กที่คุณซ่อนไว้จนได้เป็นกษัตริย์')], ['nimue', _t('ศิษย์คนสุดท้าย')], ['morgana', _t('ศิษย์ที่ขโมยเวทของคุณไป')], ['vortigern', _t('คนที่คุณทำนายจุดจบไว้')]],
    percival: [['galahad', _t('สหายร่วมทางตามหาจอกศักดิ์สิทธิ์')], ['merlin', _t('คนที่คุณเชื่อสุดใจ')], ['morgana', _t('คนที่คุณแยกจากเมอร์ลินไม่ออก')]],
    knight: [['arthur', _t('กษัตริย์ที่คุณสาบานตนด้วย')], ['lancelot', _t('นักดาบที่คุณอยากเป็น')]],
    guinevere: [['arthur', _t('สวามี')], ['lancelot', _t('อัศวินผู้พาคุณกลับบ้าน')], ['meleagant', _t('คนที่เคยลักพาคุณ')]],
    gawain: [['arthur', _t('น้าชาย')], ['morgause', _t('มารดาที่อยู่อีกฝั่ง')], ['agravain', _t('น้องชาย')], ['mordred', _t('น้องคนเล็กที่คุณไม่เคยรู้ทัน')]],
    galahad: [['lancelot', _t('บิดา')], ['percival', _t('สหายร่วมทางตามหาจอกศักดิ์สิทธิ์')]],
    lancelot: [['nimue', _t('คนที่เลี้ยงคุณมาใต้ทะเลสาบ')], ['guinevere', _t('ราชินีที่คุณบุกไปช่วย')], ['galahad', _t('บุตรชาย')], ['claudas', _t('คนที่ยึดแผ่นดินของบิดาคุณ')]],
    nimue: [['arthur', _t('คนที่คุณมอบดาบให้')], ['lancelot', _t('เด็กที่คุณเลี้ยงมา')], ['merlin', _t('อาจารย์')], ['annowre', _t('แม่มดที่คุณเคยทำลายคาถา')]],
    bedivere: [['arthur', _t('กษัตริย์ที่คุณเสียมือให้')], ['nimue', _t('คนที่คุณต้องคืนดาบให้ในวันสุดท้าย')], ['kay', _t('เพื่อนร่วมรบรุ่นแรก')]],
    arthur: [['ector', _t('พ่อบุญธรรม')], ['kay', _t('พี่ชายบุญธรรม')], ['guinevere', _t('ราชินี')], ['nimue', _t('คนที่มอบดาบให้คุณ')], ['mordred', _t('หลานชายที่หมายบัลลังก์ของคุณ')]],
    dagonet: [['arthur', _t('เจ้านายที่ยอมให้ล้อได้')], ['kay', _t('คนที่คุณแกล้งบ่อยที่สุด')]],
    ector: [['kay', _t('บุตรชาย')], ['arthur', _t('เด็กที่คุณเลี้ยงมาเหมือนลูก')], ['merlin', _t('คนที่พาเด็กมาฝากในคืนหิมะตก')]],
    kay: [['ector', _t('บิดา')], ['arthur', _t('น้องชายบุญธรรม')], ['bedivere', _t('เพื่อนร่วมรบรุ่นแรก')], ['dagonet', _t('ตัวตลกที่คุณอยากไล่ออก')]],
    assassin: [['mordred', _t('ผู้ว่าจ้าง')], ['merlin', _t('ชื่อเดียวในบัญชีของคุณ')]],
    morgana: [['arthur', _t('น้องชายต่างบิดา')], ['merlin', _t('อาจารย์ที่คุณหักหลัง')], ['morgause', _t('พี่สาว')], ['accolon', _t('คนรักและสายสืบ')]],
    mordred: [['morgause', _t('มารดา')], ['arthur', _t('น้าชายที่นั่งบัลลังก์ของคุณ')], ['gawain', _t('พี่ชายที่เลือกอีกฝั่ง')], ['minion', _t('ลูกน้อง')]],
    oberon: [['morgana', _t('คู่แค้นเก่าแห่งแดนภูต')], ['nimue', _t('เพื่อนบ้านแห่งป่าและน้ำ')]],
    minion: [['mordred', _t('นายที่คุณไม่กล้าขัด')], ['knight', _t('เครื่องแบบที่คุณขโมยมาใส่')]],
    agravain: [['morgause', _t('มารดา')], ['gawain', _t('พี่ชายที่อยู่อีกฝั่ง')], ['lancelot', _t('คนที่คุณจ้องจับผิดมาทั้งชีวิต')]],
    vortigern: [['arthur', _t('ทายาทที่คุณคิดว่าตายไปแล้ว')], ['merlin', _t('พ่อมดที่ทำนายจุดจบของคุณ')], ['claudas', _t('พันธมิตรเก่า')]],
    morgause: [['mordred', _t('บุตรคนเล็ก ความหวังเดียว')], ['agravain', _t('บุตรที่อยู่ข้างคุณ')], ['gawain', _t('บุตรที่เลือกโต๊ะกลม')], ['morgana', _t('น้องสาว')]],
    accolon: [['morgana', _t('คนรัก')], ['arthur', _t('คนที่คุณเคยสู้ด้วยดาบที่ขโมยมา')]],
    meleagant: [['guinevere', _t('ราชินีที่คุณเคยลักพา')], ['lancelot', _t('คนที่บุกมาชิงตัวเธอคืน')]],
    claudas: [['lancelot', _t('ทายาทของแผ่นดินที่คุณยึดมา')], ['vortigern', _t('พันธมิตรเก่า')]],
    annowre: [['arthur', _t('กษัตริย์ที่คุณอยากครอบครอง')], ['nimue', _t('คนที่ทำลายคาถาของคุณ')], ['merlin', _t('พ่อมดที่คุณลวงตาได้')]],
  };

  // บทเชื่อมจากผลภารกิจก่อนหน้า 'ฉากก่อน>ฉากนี้': [ถ้าสำเร็จ, ถ้าล้มเหลว]
  const FROM = {
    '0>1': [_t('แสงประภาคารพาเรือเสบียงเข้าฝั่ง แต่ทางบกยังต้องข้ามสะพาน'), _t('เมื่อไม่มีไฟนำทาง เรือเสบียงต้องอ้อมไปขึ้นบกที่สะพานเก่า')],
    '1>2': [_t('ขบวนเสบียงข้ามมาได้ และในถุงข้าวมีสารลับซ่อนอยู่'), _t('สะพานถล่ม แต่คนนำสารว่ายน้ำหนีออกมาได้หนึ่งคน')],
    '2>3': [_t('ในซองมีแผนที่ไปวงหินกลางป่า'), _t('กระดาษเปล่าแปลว่ามีคนรู้แผน เหลือเพียงผู้เฝ้าป่าที่รู้ความจริง')],
    '3>4': [_t('ผู้เฝ้าป่าชี้ทางลับกลับเข้าเมือง'), _t('ไม่มีใครช่วยนำทาง เหลือแค่อุโมงค์เก่าที่ไม่มีใครใช้มาร้อยปี')],
    '4>5': [_t('คณะโผล่ขึ้นมาใต้หอระฆังพอดี'), _t('ทุกคนเปียกโชกและมาช้า เหลือเวลาไม่กี่นาทีก่อนเที่ยงคืน')],
    '5>6': [_t('ทั้งเมืองตื่นแล้ว และผู้เฒ่าคนหนึ่งจำได้ว่าจะสู้ข้าศึกอย่างไร'), _t('ไม่มีใครตื่นมาช่วย ต้องหาทางสู้กันเอง')],
    '6>7': [_t('ไฟมังกรอยู่ในตะเกียงแล้ว และข้าศึกมาถึงกำแพงพอดี'), _t('ควันจากถ้ำบอกตำแหน่งของทุกคน ข้าศึกมาถึงกำแพงแล้ว')],
    '7>8': [_t('ข้าศึกถอยไปแล้ว แต่มีคนในวังจุดไฟไว้ก่อนหนี'), _t('ข้าศึกทะลักเข้าเมือง ไฟลุกลามไปถึงวัง')],
    '8>9': [_t('บัลลังก์ยังปลอดภัย เหลือเพียงดาบที่รออยู่กลางน้ำ'), _t('บัลลังก์เสียไปแล้ว ความหวังสุดท้ายคือดาบกลางทะเลสาบ')],
    '2>7': [_t('สารเตือนว่าคืนนี้จะมีคนเปิดประตูเมืองจากข้างใน'), _t('กระดาษเปล่าแปลว่ามีคนรู้แผน และกองทัพมาถึงกำแพงแล้ว')],
    '7>9': [_t('ข้าศึกถอยไปแล้ว เหลือเพียงดาบที่รออยู่กลางน้ำ'), _t('เมืองกำลังลุกไหม้ ความหวังสุดท้ายคือดาบกลางทะเลสาบ')],
  };
  const omen = x => (x?.evo ? _t('เงาปีกบินตามคณะมาตลอดทาง ') : x?.egg ? _t('ใต้ผ้าคลุมของใครบางคน มีไข่ใบหนึ่งกำลังอุ่นขึ้น ') : '');
  const from = (r, len, ok) => (r ? FROM[Art.sceneAt(r - 1, len) + '>' + Art.sceneAt(r, len)][ok ? 0 : 1] + ' ' : '');

  // ชื่อตัวละครและคำเฉพาะไม่ให้ตัดกลางคำตอนขึ้นบรรทัดใหม่
  const KEEP = new RegExp([...Object.values(Art.ROLE).map(r => r.n), 'เอ็กซ์คาลิเบอร์', 'คาเมลอต', 'โต๊ะกลม', 'พี่น้อง', 'ลุกเป็นไฟ', 'บัลลังก์', 'รหัส 4 ตัว', 'ฝ่ายร้าย', 'ฝ่ายดี', 'ทะเลสาบ', 'ประภาคาร', 'อาณาจักร', 'คืนนี้', 'โขดหิน', 'รอยสกัด', 'รุ่งสาง', 'รุ่งเช้า', 'ฟ้าสาง', 'ท้องพระโรง', 'กองทัพเงา', 'ผู้เฝ้าป่า', 'ไฟมังกร', 'มังกร', 'แสงจันทร์', 'วงหิน', 'ประตูเหล็ก', 'หอระฆัง', 'ระฆัง', 'เที่ยงคืน', 'ข้าศึก', 'กษัตริย์', 'ตะเกียง', 'ขบวนเสบียง', 'กระดาษเปล่า', 'แน่นหนา', 'ศักดิ์สิทธิ์', 'ม่านหมอก', 'ล้มเหลว', 'สัตว์เทพ', 'ของวิเศษ', 'แดนภูต', 'องค์ก่อน', 'ผ้าคลุม', 'การ์ดกลางทาง', 'คำสาบาน'].sort((a, b) => b.length - a.length).join('|'), 'g');
  const nb = t => t.replace(KEEP, '<span class="nb">$&</span>');
  const N = SCENES.length;

  // ---------- 3D Chibi NPC Articulated Rig & Stage Engine (100% Canvas 2D) ----------
  const RIG = {
    arthur: { w: 234, h: 359, eyes: [[98.3, 109.5], [145.1, 109.5]], mouth: [124.0, 137.1], p: { head: { x: 18, y: 0, w: 197, h: 157, px: 121.7, py: 147.2 }, armL: { x: 0, y: 154, w: 86, h: 201, px: 77.2, py: 179.5 }, armR: { x: 152, y: 154, w: 82, h: 190, px: 156.8, py: 183.1 }, body: { x: 67, y: 143, w: 101, h: 140, px: 121.7, py: 269.2 }, legL: { x: 65, y: 265, w: 61, h: 94, px: 100.6, py: 276.4 }, legR: { x: 121, y: 265, w: 56, h: 94, px: 142.7, py: 276.4 } } },
    merlin: { w: 214, h: 332, eyes: [[96.3, 97.9], [143.4, 97.9]], mouth: [119.8, 125.5], p: { head: { x: 44, y: 0, w: 170, h: 146, px: 119.8, py: 136.1 }, armL: { x: 0, y: 19, w: 74, h: 313, px: 64.2, py: 172.6 }, armR: { x: 149, y: 142, w: 65, h: 113, px: 154.1, py: 172.6 }, body: { x: 57, y: 132, w: 109, h: 176, px: 117.7, py: 285.5 }, legL: { x: 77, y: 288, w: 44, h: 44, px: 100.6, py: 295.5 }, legR: { x: 117, y: 288, w: 45, h: 44, px: 137.0, py: 295.5 } } },
    mordred: { w: 320, h: 353, eyes: [[134.4, 107.7], [188.8, 107.7]], mouth: [163.2, 134.8], p: { head: { x: 80, y: 0, w: 166, h: 155, px: 163.2, py: 144.7 }, armL: { x: 0, y: 158, w: 121, h: 191, px: 112.0, py: 176.5 }, armR: { x: 201, y: 144, w: 119, h: 194, px: 208.0, py: 176.5 }, body: { x: 99, y: 141, w: 125, h: 137, px: 163.2, py: 264.8 }, legL: { x: 96, y: 261, w: 73, h: 92, px: 140.8, py: 271.8 }, legR: { x: 160, y: 261, w: 67, h: 92, px: 185.6, py: 271.8 } } }
  };
  const NPC_META = [
    { id: 'arthur', name: _t('อาเธอร์'), off: [-1.04, 0, 0.28], aura: '255,212,110', col: '#ffd28a' },
    { id: 'merlin', name: _t('เมอร์ลิน'), off: [1.04, 0, 0.26], aura: '105,210,255', col: '#8fd8ff', magic: true },
    { id: 'mordred', name: _t('มอร์เดร็ด'), off: [0.50, 0, -0.46], aura: '255,55,55', col: '#ff6b6b', evil: true }
  ];
  const CG_SRC = { throne: 'story/q-throne.webp', gate: 'story/q-gate.webp', lake: 'intro/bg_lake.webp' };

  const IMG = {};
  let assetsReady = null;
  const loadImg = url => new Promise(res => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = url;
  });
  function boostBg(im, mult) {
    if (!im || !im.naturalWidth) return im;
    try {
      const c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = mult - 1;
      g.drawImage(im, 0, 0);
      return c;
    } catch { return im; }
  }
  function loadAll() {
    if (assetsReady) return assetsReady;
    const urls = {
      sword: 'intro/sword.webp',
      bg_throne: 'story/q-throne.webp', bg_gate: 'story/q-gate.webp', bg_lake: 'intro/bg_lake.webp',
      fl_throne: 'intro/fl_throne.webp', fl_gate: 'intro/fl_gate.webp', fl_lake: 'intro/fl_lake.webp',
      card_sword: 'intro/card_sword.webp', card_arthur: 'live/arthur.webp?22', card_merlin: 'live/merlin.webp?22', card_mordred: 'live/mordred.webp?22'
    };
    for (const id of ['arthur', 'merlin', 'mordred']) {
      for (const k of ['head', 'body', 'armL', 'armR', 'legL', 'legR']) urls[`${id}_${k}`] = `intro/${id}_${k}.webp`;
    }
    assetsReady = Promise.all(Object.entries(urls).map(async ([k, u]) => {
      let im = await loadImg(u);
      if (k === 'bg_throne') im = boostBg(im, 1.2);
      if (k === 'bg_gate') im = boostBg(im, 1.16);
      IMG[k] = im;
    }));
    return assetsReady;
  }

  function makeCam(tx, ty, tz, yaw0, pitch0, dist0, w, h, userYaw, userPitch) {
    const asp = w / max(1, h);
    const portrait = asp < 1.1;
    const dist = dist0 * (asp < 0.72 ? 1.48 : portrait ? 1.24 : 1.0);
    const yaw = yaw0 + userYaw, pitch = cl(pitch0 + userPitch, .08, .72);
    const cx = tx + sin(yaw) * cos(pitch) * dist;
    const cy = ty + sin(pitch) * dist;
    const cz = tz + cos(yaw) * cos(pitch) * dist;
    const fx = tx - cx, fy = ty - cy, fz = tz - cz, fl = sqrt(fx * fx + fy * fy + fz * fz) || 1;
    const fwd = [fx / fl, fy / fl, fz / fl];
    const rx = -fwd[2], rz = fwd[0], rl = sqrt(rx * rx + rz * rz) || 1;
    const right = [rx / rl, 0, rz / rl];
    const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
    const fov = portrait ? min(h * .72, w * 1.48) : h * 1.15;
    const horizonY = h * (portrait ? .46 : .5) + (fwd[1] * fov) / max(.05, up[1]);
    const cyOff = portrait ? h * .46 : h * .5;
    return {
      pos: [cx, cy, cz], fwd, right, up, fov, w, h, yaw, pitch, horizonY, cyOff,
      project(x, y, z) {
        const dx = x - cx, dy = y - cy, dz = z - cz;
        const vx = dx * right[0] + dy * right[1] + dz * right[2];
        const vy = dx * up[0] + dy * up[1] + dz * up[2];
        const vz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
        if (vz <= 0.12) return null;
        const s = fov / vz;
        return { x: w / 2 + vx * s, y: cyOff - vy * s, s, z: vz };
      },
      groundAt(sx, sy) {
        const px = sx - w / 2, py = sy - cyOff;
        const rdx = fwd[0] * fov + right[0] * px - up[0] * py;
        const rdy = fwd[1] * fov + right[1] * px - up[1] * py;
        const rdz = fwd[2] * fov + right[2] * px - up[2] * py;
        if (rdy >= -1e-4) return null;
        const k = -cy / rdy;
        return [cx + rdx * k, cz + rdz * k, k * sqrt(rdx * rdx + rdy * rdy + rdz * rdz)];
      }
    };
  }

  function poly3D(ctx, cam, pts, fill, stroke, lw = 1) {
    const ps = pts.map(p => cam.project(p[0], p[1], p[2]));
    if (ps.some(p => !p)) return;
    ctx.beginPath(); ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  // แสงวงรีบนพื้น: บีบแนวตั้งแทนการตัดขอบ จะได้ไม่เห็นเป็นแถบสี่เหลี่ยม
  const pool = (ctx, x, y, r, k, fill) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, k); ctx.translate(-x, -y); ctx.fillStyle = fill; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };

  function drawBackdrop(ctx, cam, w, h, t, wts, zap, dark) {
    const hY = cl(cam.horizonY, h * .08, h * .68);
    const drawH = min(h, hY + h * .34);
    for (const k of ['throne', 'gate', 'lake']) {
      const a = wts[k], img = IMG['bg_' + k];
      if (a <= .01 || !img) continue;
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      if (!iw || !ih) continue;
      ctx.save(); ctx.globalAlpha = a;
      const sc = max((w * 1.44) / iw, (drawH * 1.24) / ih);
      const dw = iw * sc, dh = ih * sc;
      const panX = cl(.5 - cam.yaw * .32 + sin(t * .25) * .02, .02, .98);
      ctx.drawImage(img, (w - dw) * panX, (drawH - dh) * (k === 'lake' ? .22 : .26), dw, dh);
      ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (wts.throne > .05) {
      const g = ctx.createRadialGradient(w * .5, hY * .5, 8, w * .5, hY * .65, max(w, h) * .55);
      g.addColorStop(0, `rgba(255,216,142,${.24 * wts.throne * (.86 + .14 * sin(t * 4))})`);
      g.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, drawH);
      for (const [rx, rw, al] of [[-.14, .18, .12], [.0, .24, .16], [.15, .17, .11]]) {
        const cx0 = w * (.5 + rx) - cam.yaw * 28;
        const rg = ctx.createLinearGradient(cx0, 0, cx0 + w * .04, h * .82);
        rg.addColorStop(0, `rgba(220,228,255,${al * wts.throne})`);
        rg.addColorStop(.55, `rgba(255,222,152,${al * .7 * wts.throne})`);
        rg.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(cx0 - w * rw * .28, 0); ctx.lineTo(cx0 + w * rw * .28, 0);
        ctx.lineTo(cx0 + w * rw * .72, h * .82); ctx.lineTo(cx0 - w * rw * .45, h * .82);
        ctx.closePath(); ctx.fill();
      }
    }
    if (wts.gate > .05) {
      const g = ctx.createRadialGradient(w * .5, hY * .85, 10, w * .5, hY * .85, max(w, h) * .6);
      g.addColorStop(0, `rgba(255,95,38,${.42 * wts.gate * (.82 + .18 * sin(t * 9))})`); g.addColorStop(1, 'rgba(255,48,18,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, drawH);
      if (zap > 0) {
        ctx.fillStyle = `rgba(188,218,255,${.38 * wts.gate})`; ctx.fillRect(0, 0, w, drawH);
        ctx.strokeStyle = `rgba(230,244,255,${.85 * wts.gate})`; ctx.lineWidth = 2;
        ctx.beginPath();
        let lx0 = w * .22, ly0 = 0; ctx.moveTo(lx0, ly0);
        for (let s = 1; s <= 5; s++) { lx0 += (s % 2 ? 14 : -11); ly0 += hY * .18; ctx.lineTo(lx0, ly0); }
        ctx.stroke();
      }
    }
    if (wts.lake > .05) {
      const g = ctx.createRadialGradient(w * .5, hY * .38, 10, w * .5, hY * .55, max(w, h) * .6);
      g.addColorStop(0, `rgba(150,240,255,${.3 * wts.lake})`); g.addColorStop(1, 'rgba(72,185,230,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, drawH);
    }
    ctx.restore();
  }

  function drawDetailFloor3D(ctx, cam, w, h, t, wts, dark) {
    const startY = max(0, Math.floor(cam.horizonY + 4));
    const step = 2; // แถบบาง เส้นบนพื้นจึงไม่เป็นฟันเลื่อย
    const halfSpan = 3.6, far = max(1, hypot(cam.pos[0], cam.pos[2]) / 3.2); // จอแนวตั้งกล้องถอยไกล พื้นต้องทึบไกลตามไปด้วย
    // พื้นรองนอกขอบลาย: กันมุมจอโหว่และรอยต่อตรงขอบล่างของฉากหลัง
    for (const [k, c] of [['throne', '30,24,42'], ['gate', '46,26,22'], ['lake', '16,52,40']]) {
      if (wts[k] <= .02) continue; const g = ctx.createLinearGradient(0, startY, 0, startY + h * .3);
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${wts[k]})`); ctx.fillStyle = g; ctx.fillRect(0, startY, w, h - startY);
    }

    const active = ['throne', 'gate', 'lake'].filter(k => wts[k] > .02 && IMG['fl_' + k]);
    for (const k of active) {
      const img = IMG['fl_' + k], iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw || !ih) continue;
      const uScale = iw / (halfSpan * 2), vScale = ih / (halfSpan * 2);
      const baseAlpha = wts[k];

      for (let y = startY; y < h; y += step) {
        const y2 = min(h, y + step + 1);
        const gL = cam.groundAt(0, y), gR = cam.groundAt(w, y), gB = cam.groundAt(0, y2);
        if (!gL || !gR || !gB) continue;
        const dist = gL[2];
        const fade = dist < 8.6 * far ? 1 - sm((dist / far - 4.0) / 4.6) : 0;
        const al = baseAlpha * fade;
        if (al <= .02) continue;

        const u0 = (gL[0] + halfSpan) * uScale, v0 = (gL[1] + halfSpan) * vScale;
        const duX = ((gR[0] + halfSpan) * uScale - u0) / w, dvX = ((gR[1] + halfSpan) * vScale - v0) / w;
        const duY = ((gB[0] + halfSpan) * uScale - u0) / (y2 - y), dvY = ((gB[1] + halfSpan) * vScale - v0) / (y2 - y);
        const det = duX * dvY - dvX * duY;
        if (abs(det) < 1e-6) continue;
        const a = dvY / det, b = -dvX / det, c = -duY / det, d = duX / det;
        const e = -(a * u0 + c * v0), f = y - (b * u0 + d * v0);

        ctx.save();
        ctx.beginPath(); ctx.rect(0, y, w, y2 - y); ctx.clip();
        ctx.globalAlpha = al;
        ctx.transform(a, b, c, d, e, f);
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      }
    }

    const hY = cl(cam.horizonY, 0, h * .68);
    const mistG = ctx.createLinearGradient(0, hY - 22, 0, hY + h * .28);
    const mc = wts.gate > .5 ? '88,28,22' : wts.lake > .5 ? '22,92,120' : '48,40,74';
    mistG.addColorStop(0, `rgba(${mc},0)`);
    mistG.addColorStop(.44, `rgba(${mc},.48)`);
    mistG.addColorStop(1, `rgba(${mc},0)`);
    ctx.fillStyle = mistG; ctx.fillRect(0, hY - 22, w, h * .34);

    if (wts.throne > .2) {
      const seg = 28, R = .90, pts = [];
      for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2 + t * .32; pts.push([cos(a) * R, .018, sin(a) * R]); }
      poly3D(ctx, cam, pts, null, `rgba(255,224,135,${(.42 + .24 * sin(t * 4)) * wts.throne})`, 2.2);
    }
    if (wts.gate > .2) {
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const sx = ((w * .25 * i + t * (16 + i * 5)) % (w + 180)) - 90;
        const sy = hY + h * (.14 + (i % 2) * .12);
        const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 92);
        sg.addColorStop(0, `rgba(60,26,22,${.24 * wts.gate})`); sg.addColorStop(1, 'rgba(40,18,16,0)');
        pool(ctx, sx, sy, 92, .46, sg);
      }
      ctx.restore();
    }
    if (wts.lake > .2) {
      for (let r = 0; r < 3; r++) {
        const p = (t * .48 + r / 3) % 1, rad = .18 + p * .68, pts = [];
        for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; pts.push([cos(a) * rad, .018, -0.10 + sin(a) * rad]); }
        poly3D(ctx, cam, pts, null, `rgba(175,245,255,${(1 - p) * .62 * wts.lake})`, 1.9);
      }
    }
    if (dark > .02) { ctx.fillStyle = `rgba(22,4,10,${.4 * dark})`; ctx.fillRect(0, 0, w, h); } // ย้อมทั้งจอทีเดียว จะได้ไม่เห็นเส้นขอบตรงขอบฟ้า
  }

  function drawThronePillar3D(ctx, cam, wx, wz, t, side = -1) {
    const base = cam.project(wx, 0, wz), top = cam.project(wx, 2.55, wz);
    if (!base || !top) return;
    const sc = base.s * .0092;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.46)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y + 3 * sc, 36 * sc, 10 * sc, 0, 0, 7); ctx.fill();
    const pw = 24 * sc;
    const pg = ctx.createLinearGradient(base.x - pw, 0, base.x + pw, 0);
    pg.addColorStop(0, '#14111c'); pg.addColorStop(.32, '#3a3248'); pg.addColorStop(.65, '#251f31'); pg.addColorStop(1, '#100d16');
    ctx.fillStyle = pg; ctx.fillRect(base.x - pw, top.y, pw * 2, base.y - top.y);
    ctx.fillStyle = 'rgba(255,190,105,.18)';
    ctx.fillRect(side < 0 ? base.x + pw - 5 * sc : base.x - pw, top.y, 5 * sc, base.y - top.y);
    ctx.fillStyle = '#483e57'; ctx.fillRect(base.x - pw * 1.28, base.y - 14 * sc, pw * 2.56, 14 * sc);
    ctx.fillStyle = '#b9904c'; ctx.fillRect(base.x - pw * 1.18, base.y - 16 * sc, pw * 2.36, 3 * sc);

    const bTop = mix(top.y, base.y, .24), bLen = (base.y - top.y) * .54, bw = 18 * sc;
    const sway = sin(t * 2.1 + wx) * 5.5 * sc;
    ctx.fillStyle = '#d4a652'; ctx.fillRect(base.x - bw * 1.25, bTop - 3 * sc, bw * 2.5, 4 * sc);
    const bg = ctx.createLinearGradient(base.x - bw, bTop, base.x + bw, bTop + bLen);
    bg.addColorStop(0, '#7d1522'); bg.addColorStop(.55, '#590d18'); bg.addColorStop(1, '#32070e');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(base.x - bw, bTop); ctx.lineTo(base.x + bw, bTop);
    ctx.quadraticCurveTo(base.x + bw + sway * .5, bTop + bLen * .55, base.x + bw + sway, bTop + bLen * .86);
    ctx.lineTo(base.x + sway, bTop + bLen);
    ctx.lineTo(base.x - bw + sway, bTop + bLen * .86);
    ctx.quadraticCurveTo(base.x - bw + sway * .5, bTop + bLen * .55, base.x - bw, bTop);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e5bd6c'; ctx.lineWidth = max(1, 1.5 * sc); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,222,138,.78)'; ctx.lineWidth = max(1, 1.4 * sc);
    const ex = base.x + sway * .42, ey = bTop + bLen * .4;
    ctx.beginPath(); ctx.moveTo(ex, ey - 13 * sc); ctx.lineTo(ex, ey + 15 * sc);
    ctx.moveTo(ex - 7 * sc, ey - 4 * sc); ctx.lineTo(ex + 7 * sc, ey - 4 * sc); ctx.stroke();
    ctx.restore();
  }

  function drawDais3D(ctx, cam, t) {
    const seg = 28, R = .68, h1 = .14, top = [], bot = [], mid = [], ao = [];
    for (let i = 0; i < seg; i++) {
      const a = i / seg * PI * 2;
      top.push([cos(a) * R, h1, sin(a) * R]);
      mid.push([cos(a) * (R * 1.07), h1 * .46, sin(a) * (R * 1.07)]);
      bot.push([cos(a) * (R * 1.16), 0, sin(a) * (R * 1.16)]);
      ao.push([cos(a) * (R * 1.24), .004, sin(a) * (R * 1.24)]);
    }
    poly3D(ctx, cam, ao, 'rgba(6,4,12,.52)');
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg, shade = .5 + .5 * sin((i / seg) * PI * 2 + .6);
      poly3D(ctx, cam, [bot[i], bot[j], mid[j], mid[i]], `rgb(${Math.round(28 + shade * 20)},${Math.round(23 + shade * 16)},${Math.round(40 + shade * 22)})`, 'rgba(130,104,72,.32)', .7);
      poly3D(ctx, cam, [mid[i], mid[j], top[j], top[i]], `rgb(${Math.round(44 + shade * 26)},${Math.round(35 + shade * 22)},${Math.round(56 + shade * 28)})`, 'rgba(220,180,105,.42)', .9);
    }
    poly3D(ctx, cam, top, '#362d42', '#e4b966', 2);
    const inner = [];
    for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2; inner.push([cos(a) * R * .72, h1 + .004, sin(a) * R * .72]); }
    poly3D(ctx, cam, inner, '#292134', 'rgba(238,200,118,.68)', 1.4);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4 + t * .06;
      const p1 = cam.project(cos(a) * R * .28, h1 + .006, sin(a) * R * .28);
      const p2 = cam.project(cos(a) * R * .68, h1 + .006, sin(a) * R * .68);
      if (p1 && p2) { ctx.strokeStyle = 'rgba(244,208,128,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
    }
    const sTop = [], sBot = [], sR = .22, h2 = h1 + .08;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2;
      sTop.push([cos(a) * sR * .84, h2, sin(a) * sR * .84]);
      sBot.push([cos(a) * sR, h1 + .005, sin(a) * sR]);
    }
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      poly3D(ctx, cam, [sBot[i], sBot[j], sTop[j], sTop[i]], i % 2 ? '#4d415c' : '#3a3047', '#c8a056', .8);
    }
    poly3D(ctx, cam, sTop, '#564966', '#f2cf7e', 1.6);
    const p = cam.project(0, h2 + .01, 0);
    if (p) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const r = p.s * .46, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, `rgba(255,238,170,${.74 + .2 * sin(t * 4)})`);
      g.addColorStop(.45, `rgba(255,198,96,${.32 + .1 * sin(t * 4)})`);
      g.addColorStop(1, 'rgba(255,180,80,0)');
      pool(ctx, p.x, p.y, r, .6, g);
      ctx.restore();
    }
  }

  function drawBrazier3D(ctx, cam, wx, wz, t, tall = 1, col = '255,155,55') {
    const base = cam.project(wx, 0, wz), top = cam.project(wx, .74 * tall, wz);
    if (!base || !top) return;
    const sc = base.s * .0092 * tall;
    ctx.save();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = base.s * .86, gg = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, gr);
    gg.addColorStop(0, `rgba(${col},${.34 + .09 * sin(t * 8 + wx)})`);
    gg.addColorStop(.52, `rgba(${col},${.12 + .04 * sin(t * 9 + wz)})`);
    gg.addColorStop(1, `rgba(${col},0)`);
    pool(ctx, base.x, base.y, gr, .5, gg);
    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y + 2 * sc, 25 * sc, 8.5 * sc, 0, 0, 7); ctx.fill();
    const baseG = ctx.createLinearGradient(base.x - 21 * sc, 0, base.x + 21 * sc, 0);
    baseG.addColorStop(0, '#16131c'); baseG.addColorStop(.38, '#4e4558'); baseG.addColorStop(.7, '#2d2633'); baseG.addColorStop(1, '#110e15');
    ctx.fillStyle = baseG;
    ctx.beginPath(); ctx.ellipse(base.x, base.y - 2 * sc, 22 * sc, 7.2 * sc, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(base.x, base.y - 7.5 * sc, 16.5 * sc, 5.5 * sc, 0, 0, 7); ctx.fill();

    const shaftG = ctx.createLinearGradient(base.x - 14 * sc, 0, base.x + 14 * sc, 0);
    shaftG.addColorStop(0, '#14111a'); shaftG.addColorStop(.34, '#50465a'); shaftG.addColorStop(.66, '#2a2330'); shaftG.addColorStop(1, '#100d15');
    ctx.fillStyle = shaftG;
    ctx.beginPath();
    ctx.moveTo(base.x - 14 * sc, base.y - 6.5 * sc); ctx.lineTo(top.x - 8.5 * sc, top.y + 13 * sc);
    ctx.lineTo(top.x + 8.5 * sc, top.y + 13 * sc); ctx.lineTo(base.x + 14 * sc, base.y - 6.5 * sc);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,152,.24)'; ctx.lineWidth = max(1, 1.3 * sc);
    ctx.beginPath(); ctx.moveTo(base.x - 3 * sc, base.y - 8 * sc); ctx.lineTo(top.x - 2 * sc, top.y + 14 * sc); ctx.stroke();
    ctx.fillStyle = '#8b683b';
    ctx.beginPath(); ctx.ellipse(top.x, top.y + 14 * sc, 11.5 * sc, 3.6 * sc, 0, 0, 7); ctx.fill();

    const bowlG = ctx.createLinearGradient(top.x - 24 * sc, top.y, top.x + 24 * sc, top.y + 15 * sc);
    bowlG.addColorStop(0, '#1e1519'); bowlG.addColorStop(.35, '#715437'); bowlG.addColorStop(.68, '#3d2a22'); bowlG.addColorStop(1, '#161013');
    ctx.fillStyle = bowlG;
    ctx.beginPath();
    ctx.moveTo(top.x - 23 * sc, top.y + 1 * sc);
    ctx.quadraticCurveTo(top.x - 19 * sc, top.y + 15 * sc, top.x, top.y + 16.5 * sc);
    ctx.quadraticCurveTo(top.x + 19 * sc, top.y + 15 * sc, top.x + 23 * sc, top.y + 1 * sc);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4c3624';
    ctx.beginPath(); ctx.ellipse(top.x, top.y + 1 * sc, 23 * sc, 6.2 * sc, 0, 0, 7); ctx.fill();
    const embG = ctx.createRadialGradient(top.x, top.y, 1, top.x, top.y, 19 * sc);
    embG.addColorStop(0, '#fff2b0'); embG.addColorStop(.52, `rgba(${col},.95)`); embG.addColorStop(1, '#4c1409');
    ctx.fillStyle = embG;
    ctx.beginPath(); ctx.ellipse(top.x, top.y + .5 * sc, 19 * sc, 4.6 * sc, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(34,20,18,.72)'; ctx.lineWidth = max(1, 1.8 * sc);
    for (const rx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.moveTo(top.x + rx * sc, top.y + 3 * sc);
      ctx.quadraticCurveTo(top.x + rx * .85 * sc, top.y + 12 * sc, top.x + rx * .55 * sc, top.y + 15.5 * sc); ctx.stroke();
    }

    for (let smk = 0; smk < 2; smk++) {
      const p = (t * .38 + smk * .5 + abs(wx) * .2) % 1;
      const sx = top.x + sin(t * 2.4 + smk * 3 + wx) * 10 * sc, sy = top.y - (24 + p * 44) * sc;
      ctx.fillStyle = `rgba(38,28,34,${(1 - p) * .24})`;
      ctx.beginPath(); ctx.arc(sx, sy, (8 + p * 14) * sc, 0, 7); ctx.fill();
    }

    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const flh = (35 + 10 * sin(t * 15 + wz * 3)) * sc;
    const fg = ctx.createRadialGradient(top.x, top.y - flh * .36, 2, top.x, top.y - flh * .36, flh * 1.65);
    fg.addColorStop(0, `rgba(${col},.65)`); fg.addColorStop(.45, `rgba(${col},.2)`); fg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = fg; ctx.fillRect(top.x - flh * 1.7, top.y - flh * 2.06, flh * 3.4, flh * 3.4);

    for (const tg of [
      { ox: -7.5 * sc, h: flh * .72, w: 8.5 * sc, ph: 1.4 },
      { ox: 7.5 * sc, h: flh * .68, w: 8 * sc, ph: 2.9 },
      { ox: 0, h: flh * 1.04, w: 12 * sc, ph: 0 }
    ]) {
      const sway = sin(t * 13 + wx * 4 + tg.ph) * 4.2 * sc;
      const gF = ctx.createLinearGradient(top.x + tg.ox, top.y + 2 * sc, top.x + tg.ox + sway, top.y - tg.h);
      gF.addColorStop(0, 'rgba(255,248,212,.92)'); gF.addColorStop(.28, 'rgba(255,198,92,.86)');
      gF.addColorStop(.68, `rgba(${col},.68)`); gF.addColorStop(1, 'rgba(220,55,18,0)');
      ctx.fillStyle = gF;
      ctx.beginPath();
      ctx.moveTo(top.x + tg.ox - tg.w, top.y + 1 * sc);
      ctx.bezierCurveTo(top.x + tg.ox - tg.w * 1.15, top.y - tg.h * .42, top.x + tg.ox - tg.w * .25 + sway * .7, top.y - tg.h * .78, top.x + tg.ox + sway, top.y - tg.h);
      ctx.bezierCurveTo(top.x + tg.ox + tg.w * .35 + sway * .5, top.y - tg.h * .72, top.x + tg.ox + tg.w * 1.1, top.y - tg.h * .36, top.x + tg.ox + tg.w, top.y + 1 * sc);
      ctx.closePath(); ctx.fill();
    }
    for (let s = 0; s < 5; s++) {
      const p = (t * .92 + s * .2 + abs(wx) * .3) % 1;
      const sx = top.x + sin(t * 5 + s * 2.1 + wx) * 15 * sc, sy = top.y - (10 + p * 58) * sc;
      ctx.fillStyle = `rgba(255,222,128,${(1 - p) * .88})`;
      ctx.beginPath(); ctx.arc(sx, sy, max(1, (2.2 - p * 1.2) * sc), 0, 7); ctx.fill();
    }
    ctx.restore(); ctx.restore();
  }

  function drawWarBanner3D(ctx, cam, wx, wz, t, dir = 1) {
    const base = cam.project(wx, 0, wz), top = cam.project(wx, 2.05, wz);
    if (!base || !top) return;
    const sc = base.s * .0095;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y + 2 * sc, 18 * sc, 6 * sc, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3b3238'; ctx.lineWidth = max(2, 4.2 * sc);
    ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillStyle = '#8b96a6';
    ctx.beginPath(); ctx.moveTo(top.x, top.y - 16 * sc); ctx.lineTo(top.x - 5 * sc, top.y); ctx.lineTo(top.x + 5 * sc, top.y); ctx.closePath(); ctx.fill();
    const bTop = top.y + 10 * sc, bLen = (base.y - top.y) * .62, bw = 18 * sc;
    ctx.strokeStyle = '#5c4946'; ctx.lineWidth = max(1.5, 3 * sc);
    ctx.beginPath(); ctx.moveTo(top.x - bw * 1.2, bTop); ctx.lineTo(top.x + bw * 1.2, bTop); ctx.stroke();
    const wind = (sin(t * 5.2 + wx) * 8 + 10 * dir) * sc;
    const bg = ctx.createLinearGradient(top.x - bw, bTop, top.x + bw, bTop + bLen);
    bg.addColorStop(0, '#641016'); bg.addColorStop(.6, '#38090d'); bg.addColorStop(1, '#1c0508');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(top.x - bw, bTop); ctx.lineTo(top.x + bw, bTop);
    ctx.quadraticCurveTo(top.x + bw + wind * .5, bTop + bLen * .5, top.x + bw + wind, bTop + bLen * .88);
    ctx.lineTo(top.x + bw * .4 + wind * .9, bTop + bLen * .74);
    ctx.lineTo(top.x + wind * 1.05, bTop + bLen);
    ctx.lineTo(top.x - bw * .45 + wind * .85, bTop + bLen * .76);
    ctx.lineTo(top.x - bw + wind * .95, bTop + bLen * .92);
    ctx.quadraticCurveTo(top.x - bw + wind * .45, bTop + bLen * .5, top.x - bw, bTop);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,112,68,.52)'; ctx.lineWidth = max(1, 1.3 * sc); ctx.stroke();
    ctx.fillStyle = 'rgba(255,95,70,.55)';
    ctx.beginPath();
    ctx.moveTo(top.x + wind * .35, bTop + bLen * .22); ctx.lineTo(top.x + 8 * sc + wind * .45, bTop + bLen * .42);
    ctx.lineTo(top.x + wind * .5, bTop + bLen * .6); ctx.lineTo(top.x - 8 * sc + wind * .45, bTop + bLen * .42);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawBarricade3D(ctx, cam, wx, wz, dir = 1) {
    const b = cam.project(wx, 0, wz); if (!b) return;
    const sc = b.s * .0098;
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(0,0,0,.58)';
    ctx.beginPath(); ctx.ellipse(-6 * sc, 5 * sc, 56 * sc, 14 * sc, .08, 0, 7); ctx.fill();
    const drawStake = (x0, y0, x1, y1, w2) => {
      const ang = atan2(y1 - y0, x1 - x0), len = hypot(x1 - x0, y1 - y0);
      ctx.save(); ctx.translate(x0 * sc, y0 * sc); ctx.rotate(ang);
      const L = len * sc, H = w2 * sc;
      const wg = ctx.createLinearGradient(0, -H * .6, 0, H * .6);
      wg.addColorStop(0, '#9a5d38'); wg.addColorStop(.45, '#4b2b1b'); wg.addColorStop(1, '#1a0e09');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, -H * .48); ctx.lineTo(L * .82, -H * .38); ctx.lineTo(L, 0);
      ctx.lineTo(L * .82, H * .38); ctx.lineTo(0, H * .48); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa6b5';
      ctx.beginPath(); ctx.moveTo(L * .8, -H * .36); ctx.lineTo(L, 0); ctx.lineTo(L * .8, H * .36); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffc17d';
      ctx.beginPath(); ctx.moveTo(L * .82, -H * .28); ctx.lineTo(L, 0); ctx.lineTo(L * .82, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    drawStake(-36, -2, 8, -50, 7.5); drawStake(-8, -2, 34, -48, 7.5); drawStake(26, -2, -24, -46, 7.5);
    const bg = ctx.createLinearGradient(0, -28 * sc, 0, -16 * sc);
    bg.addColorStop(0, '#a0603a'); bg.addColorStop(.5, '#472818'); bg.addColorStop(1, '#1a0d08');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-42 * sc, -27 * sc, 84 * sc, 10 * sc, 3 * sc); ctx.fill();
    for (const bx of [-22, 0, 22]) {
      ctx.fillStyle = '#2b2f37'; ctx.fillRect((bx - 3.5) * sc, -28.5 * sc, 7 * sc, 13 * sc);
      ctx.fillStyle = 'rgba(255,172,96,.42)'; ctx.fillRect((bx - 3.5) * sc, -28.5 * sc, 7 * sc, 2.2 * sc);
    }
    ctx.strokeStyle = '#383e48'; ctx.lineWidth = max(1.2, 2.4 * sc); ctx.setLineDash([3 * sc, 2.5 * sc]);
    ctx.beginPath(); ctx.moveTo(-22 * sc, -18 * sc); ctx.quadraticCurveTo(0, -6 * sc, 22 * sc, -18 * sc); ctx.stroke();
    ctx.setLineDash([]);
    drawStake(-26, 2, 22, -56, 8); drawStake(16, 2, -14, -54, 8);
    ctx.restore();
  }

  function drawShoreRock3D(ctx, cam, wx, wz, side = -1) {
    const b = cam.project(wx, 0, wz); if (!b) return;
    const sc = b.s * .0115;
    ctx.save(); ctx.translate(b.x, b.y);
    const eg = ctx.createRadialGradient(0, 2 * sc, 6 * sc, 0, 2 * sc, 56 * sc);
    eg.addColorStop(0, 'rgba(18,34,26,.55)'); eg.addColorStop(1, 'rgba(18,34,26,0)');
    pool(ctx, 0, 2 * sc, 58 * sc, .4, eg);
    for (const sl of [{ dx: -14 * side, dy: 2, rx: 24, ry: 8.5 }, { dx: 16 * side, dy: 3, rx: 20, ry: 7.5 }, { dx: 0, dy: -1, rx: 32, ry: 10 }]) {
      ctx.fillStyle = '#243536';
      ctx.beginPath(); ctx.ellipse(sl.dx * sc, (sl.dy + 3.5) * sc, sl.rx * sc, sl.ry * sc, 0, 0, 7); ctx.fill();
      const sg = ctx.createLinearGradient(0, (sl.dy - sl.ry) * sc, 0, (sl.dy + sl.ry) * sc);
      sg.addColorStop(0, '#8ba6a4'); sg.addColorStop(.55, '#59706e'); sg.addColorStop(1, '#364948');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.ellipse(sl.dx * sc, sl.dy * sc, sl.rx * sc, sl.ry * sc, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(195,235,235,.32)'; ctx.lineWidth = max(1, 1.1 * sc); ctx.stroke();
    }
    const rx0 = -side * 34 * sc;
    ctx.fillStyle = '#284546'; ctx.beginPath(); ctx.ellipse(rx0, 5 * sc, 13 * sc, 6 * sc, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f6e5c'; ctx.beginPath(); ctx.ellipse(rx0 - side * 2 * sc, 3 * sc, 9 * sc, 4 * sc, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawReeds3D(ctx, cam, wx, wz, t) {
    const b = cam.project(wx, 0, wz); if (!b) return;
    const sc = b.s * .0095;
    ctx.save(); ctx.translate(b.x, b.y);
    for (let i = -3; i <= 3; i++) {
      const h2 = (38 + abs(i * 11 % 22)) * sc, sway = sin(t * 2.2 + i * .9 + wx) * 7 * sc + i * 5 * sc;
      ctx.strokeStyle = i % 2 ? '#1f4e48' : '#2d6c5d'; ctx.lineWidth = max(1, 2.2 * sc);
      ctx.beginPath(); ctx.moveTo(i * 4.5 * sc, 0); ctx.quadraticCurveTo(i * 5 * sc + sway * .4, -h2 * .5, sway, -h2); ctx.stroke();
      if (abs(i) <= 1) {
        ctx.fillStyle = '#4f3528';
        ctx.beginPath(); ctx.ellipse(sway * .9, -h2 * .86, 2.6 * sc, 7.5 * sc, sway * .008, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLotus3D(ctx, cam, wx, wz, t) {
    const bob = sin(t * 2.4 + wx * 3 + wz * 2) * .018;
    const b = cam.project(wx, bob, wz); if (!b) return;
    const sc = b.s * .0072;
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 26 * sc);
    g.addColorStop(0, `rgba(255,232,148,${.52 + .18 * sin(t * 4 + wx)})`);
    g.addColorStop(.5, 'rgba(120,235,255,.2)'); g.addColorStop(1, 'rgba(80,200,255,0)');
    pool(ctx, 0, 0, 26 * sc, .55, g);
    ctx.restore();
    ctx.fillStyle = '#1e5b4a'; ctx.beginPath(); ctx.ellipse(0, 2 * sc, 15 * sc, 5.5 * sc, 0, 0, 7); ctx.fill();
    for (const [ang, col] of [[-.5, '#d6f4ff'], [.5, '#d6f4ff'], [-.22, '#f5fcff'], [.22, '#f5fcff'], [0, '#fff7d6']]) {
      ctx.save(); ctx.rotate(ang); ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, -5 * sc, 4.2 * sc, 8.5 * sc, 0, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#ffe588'; ctx.beginPath(); ctx.arc(0, -5 * sc, 3.2 * sc, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawLakeCrystal3D(ctx, cam, wx, wz, t, scale = 1) {
    const b = cam.project(wx, 0, wz); if (!b) return;
    const sc = b.s * .0092 * scale;
    ctx.save(); ctx.translate(b.x, b.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(0, 6 * sc, 1, 0, 8 * sc, 38 * sc);
    rg.addColorStop(0, `rgba(110,238,255,${.45 + .15 * sin(t * 3.5 + wx)})`); rg.addColorStop(1, 'rgba(60,180,230,0)');
    pool(ctx, 0, 8 * sc, 40 * sc, .5, rg);
    ctx.restore();
    const rockG = ctx.createLinearGradient(0, -14 * sc, 0, 12 * sc);
    rockG.addColorStop(0, '#36696c'); rockG.addColorStop(.55, '#1b3a40'); rockG.addColorStop(1, '#0c1f26');
    ctx.fillStyle = rockG; ctx.beginPath(); ctx.ellipse(0, 0, 34 * sc, 15 * sc, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(130,220,210,.22)'; ctx.beginPath(); ctx.ellipse(-5 * sc, -5 * sc, 21 * sc, 8 * sc, -.12, 0, 7); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const r = 52 * sc, g = ctx.createRadialGradient(0, -26 * sc, 0, 0, -26 * sc, r);
    g.addColorStop(0, `rgba(130,244,255,${.62 + .22 * sin(t * 3.5 + wx)})`); g.addColorStop(1, 'rgba(70,195,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-r, -26 * sc - r, r * 2, r * 2);
    ctx.restore();
    for (const [dx, h2, w2, ang] of [[-11, 34, 7.5, -.26], [12, 29, 7, .28], [0, 50, 9.5, .04]]) {
      ctx.save(); ctx.translate(dx * sc, -4 * sc); ctx.rotate(ang);
      ctx.fillStyle = '#38b6d9'; ctx.beginPath(); ctx.moveTo(-w2 * sc, 0); ctx.lineTo(-w2 * .55 * sc, -h2 * .72 * sc); ctx.lineTo(0, -h2 * sc); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8ef0ff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h2 * sc); ctx.lineTo(w2 * .55 * sc, -h2 * .72 * sc); ctx.lineTo(w2 * sc, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(-1.4 * sc, -4 * sc); ctx.lineTo(0, -h2 * .96 * sc); ctx.lineTo(2.4 * sc, -h2 * .66 * sc); ctx.lineTo(1.2 * sc, -4 * sc); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawWillowVines(ctx, w, h, t, al) {
    if (al <= .02) return;
    ctx.save(); ctx.globalAlpha = al * .82;
    const drawSide = side => {
      for (let i = 0; i < 6; i++) {
        const x0 = side < 0 ? w * (.018 + i * .034) : w * (.982 - i * .034);
        const len = h * (.2 + (i % 3) * .11), sw = sin(t * 1.4 + i * 1.1) * 14;
        ctx.strokeStyle = '#0d2529'; ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(x0, -4); ctx.quadraticCurveTo(x0 + sw * .5, len * .5, x0 + sw, len); ctx.stroke();
        for (let k = 1; k < 8; k++) {
          const f = k / 8, lx = x0 + sw * f * f, ly = len * f;
          ctx.fillStyle = k % 2 ? '#18423f' : '#26615b';
          ctx.beginPath(); ctx.ellipse(lx + (k % 2 ? 4.5 : -4.5), ly, 6, 2.2, (k % 2 ? .58 : -.58), 0, 7); ctx.fill();
          if (k % 3 === 0) {
            ctx.fillStyle = 'rgba(155,240,245,.32)';
            ctx.beginPath(); ctx.ellipse(lx + (k % 2 ? 3.5 : -3.5), ly - .6, 3.5, 1, (k % 2 ? .58 : -.58), 0, 7); ctx.fill();
          }
        }
      }
    };
    drawSide(-1); drawSide(1);
    ctx.restore();
  }

  function drawArticulatedChibi(ctx, cam, npc, wx, wy, wz, act, t, u, speaking, loc, dark) {
    const base = cam.project(wx, wy, wz); if (!base) return;
    const H = base.s * 0.96; if (H < 8) return;
    const R = RIG[npc.id], S = H / R.h;
    if (!IMG[npc.id + '_head']) return;

    const br = sin(t * 2.8 + wx * 3);
    const talkWave = speaking ? abs(sin(t * 16)) * (.55 + .45 * sin(t * 6.5)) : 0;
    const blink = ((t + wx * 1.9) % 3.8) < .11;

    let hop = 0, bodyLean = 0, bodySx = 1, bodySy = 1 + .022 * br, alpha = 1;
    let headRot = .03 * sin(t * 2.1), headY = -2 * br, headSx = 1, headSy = 1;
    let armLRot = .05 * br, armLY = 0, armRRot = -.05 * br, armRY = 0;
    let legLRot = 0, legLY = 0, legRRot = 0, legRY = 0;

    const walking = (act === 'walkHero' || act === 'walkBetray' || act === 'walkShock') && u < .32;
    if (walking) {
      alpha = sm(u / .1);
      const st = sin(t * 13 + wx), st2 = cos(t * 13 + wx);
      hop = abs(st) * H * .09; bodyLean = .08 + .04 * st;
      bodySy = 1 + .05 * abs(st); bodySx = 1 / sqrt(bodySy);
      legLRot = .38 * st; legLY = -max(0, st2) * 14;
      legRRot = -.38 * st; legRY = -max(0, -st2) * 14;
      armLRot = -.24 * st; armRRot = .28 * st; headRot = .06 * st;
    } else if (act === 'walkHero' || act === 'heroTalk') {
      const b = abs(sin(t * 6.2));
      hop = b * H * .065; bodyLean = -.05 + .03 * sin(t * 3.5);
      bodySy = 1 + .05 * b; bodySx = 1 / sqrt(bodySy);
      armLRot = .42 + .18 * sin(t * 5.4); armLY = -12 - 6 * b;
      armRRot = -.18 - .14 * sin(t * 4.2);
      headRot = -.06 + .08 * sin(t * 4.5); headY = -4 * b;
      legLRot = .08 * b; legRRot = -.08 * b;
    } else if (act === 'portalCast') {
      alpha = sm(u / .22);
      const wv = sin(t * 4.2);
      hop = H * (.055 * (.5 + .5 * sin(t * 3.2)) + (1 - sm(u / .26)) * .22);
      bodyLean = .03 * wv; armLRot = .24 + .15 * wv; armLY = -14;
      armRRot = -.32 - .24 * sin(t * 5.6); armRY = -8;
      headRot = .06 * sin(t * 3.1); legLRot = .06 * wv; legRRot = -.06 * wv;
    } else if (act === 'cast') {
      const wv = sin(t * 4.2);
      hop = H * .05 * (.5 + .5 * sin(t * 3.2)); bodyLean = .03 * wv;
      armLRot = .2 + .12 * wv; armLY = -10; armRRot = -.28 - .18 * sin(t * 5);
    } else if (act === 'walkBetray' || act === 'betrayTalk') {
      const sw = sin(t * 4.8);
      bodyLean = .07 + .03 * sw; armLRot = .32 + .22 * sw; armLY = -8;
      armRRot = -.25 - .16 * cos(t * 5.4); headRot = -.11 + .06 * sin(t * 3.4);
      legLRot = .08; legRRot = -.08;
    } else if (act === 'walkShock') {
      const sh = cl(1 - (u - .32) * 1.4);
      hop = abs(sin(t * 11)) * H * .07 * sh; bodyLean = -.08 * sh;
      armLRot = .3 * sh; armRRot = -.3 * sh; headRot = .07 * sin(t * 14) * sh;
    } else if (act === 'tense') {
      const q = sin(t * 8); bodyLean = .06;
      armLRot = .14 + .06 * q; armRRot = -.12 - .05 * q; headRot = -.05 + .04 * sin(t * 2.8);
    } else if (act === 'nod') {
      headRot = .1 * sin(t * 3.8); headY = 4 * max(0, sin(t * 3.8));
    }

    if (speaking) { headSy = 1 + .035 * talkWave; headSx = 1 - .022 * talkWave; }

    ctx.save(); ctx.globalAlpha = alpha;
    const sh = cam.project(wx, wy + 0.01, wz);
    if (sh) {
      const k = 1 - cl(hop / (H * .3)) * .35;
      if (npc.evil && dark > .25) {
        const mg = ctx.createRadialGradient(sh.x, sh.y, 2, sh.x, sh.y, H * .58);
        mg.addColorStop(0, `rgba(140,12,24,${.65 * dark})`);
        mg.addColorStop(.6, `rgba(28,4,12,${.42 * dark})`); mg.addColorStop(1, 'rgba(20,4,10,0)');
        pool(ctx, sh.x, sh.y, H * .6, .5, mg);
      }
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, H * .32 * k, H * .1 * k, 0, 0, 7); ctx.fill();
      if (walking) {
        for (let pf = 0; pf < 3; pf++) {
          const p = (t * 2.4 + pf * .33) % 1;
          ctx.fillStyle = loc === 'lake' ? `rgba(175,242,255,${(1 - p) * .45})` : `rgba(235,212,175,${(1 - p) * .38})`;
          ctx.beginPath(); ctx.arc(sh.x + (pf - 1) * H * .14 - p * H * .12, sh.y - p * H * .12, H * (.03 + p * .05), 0, 7); ctx.fill();
        }
      }
      if (speaking || act === 'portalCast' || act === 'cast') {
        const rad = .38 + .04 * sin(t * 6), pts = [];
        for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + t * 1.4; pts.push([wx + cos(a) * rad, wy + .02, wz + sin(a) * rad]); }
        poly3D(ctx, cam, pts, `rgba(${npc.aura},.18)`, `rgba(${npc.aura},${speaking ? .95 : .6})`, speaking ? 2.4 : 1.5);
      }
    }

    ctx.translate(base.x, base.y - hop);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const envCol = loc === 'gate' ? '255,115,52' : loc === 'lake' ? '125,235,255' : npc.aura;
    const gr = ctx.createRadialGradient(0, -H * .48, 0, 0, -H * .48, H * .62);
    const alA = speaking ? .45 : (npc.magic || npc.evil ? .24 : .12);
    gr.addColorStop(0, `rgba(${speaking || npc.evil ? npc.aura : envCol},${alA})`);
    gr.addColorStop(1, `rgba(${envCol},0)`);
    ctx.fillStyle = gr; ctx.fillRect(-H * .62, -H * 1.1, H * 1.24, H * 1.24);
    ctx.restore();

    ctx.scale(S, S);
    const ox = -R.w / 2, oy = -R.h;
    const drawPart = (key, rot, dx = 0, dy = 0, sx2 = 1, sy2 = 1) => {
      const m = R.p[key], im = IMG[`${npc.id}_${key}`]; if (!im || !m) return;
      ctx.save(); ctx.translate(ox + m.px + dx, oy + m.py + dy); ctx.rotate(rot); ctx.scale(sx2, sy2);
      ctx.drawImage(im, m.x - m.px, m.y - m.py); ctx.restore();
    };
    drawPart('legL', legLRot, 0, legLY); drawPart('legR', legRRot, 0, legRY);
    ctx.save();
    const wp = R.p.body;
    ctx.translate(ox + wp.px, oy + wp.py); ctx.rotate(bodyLean); ctx.scale(bodySx, bodySy); ctx.translate(-(ox + wp.px), -(oy + wp.py));
    drawPart('armR', armRRot, 0, armRY); drawPart('body', 0, 0, 0); drawPart('armL', armLRot, 0, armLY);
    const hm = R.p.head;
    ctx.save(); ctx.translate(ox + hm.px, oy + hm.py + headY); ctx.rotate(headRot); ctx.scale(headSx, headSy);
    ctx.drawImage(IMG[npc.id + '_head'], hm.x - hm.px, hm.y - hm.py);
    if (blink) {
      ctx.fillStyle = '#f3ceb6'; ctx.strokeStyle = '#38221a'; ctx.lineWidth = 3.2;
      for (const [ex, ey] of R.eyes) {
        const lx = ex - hm.px, ly = ey - hm.py;
        ctx.beginPath(); ctx.ellipse(lx, ly, 16, 13, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(lx - 14, ly + 2); ctx.quadraticCurveTo(lx, ly + 7, lx + 14, ly + 2); ctx.stroke();
      }
    }
    if (speaking && talkWave > .22) {
      const mx = R.mouth[0] - hm.px, my = R.mouth[1] - hm.py;
      ctx.fillStyle = '#7e2a30'; ctx.strokeStyle = '#3a1a18'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(mx, my + 2, 7.5, 2.2 + talkWave * 5.2, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f29494'; ctx.beginPath(); ctx.ellipse(mx, my + 3.5 + talkWave * 1.5, 4.5, 1.8, 0, 0, 7); ctx.fill();
    }
    if (npc.evil && (act === 'walkBetray' || act === 'betrayTalk')) {
      const [ex, ey] = R.eyes[1], lx = ex - hm.px, ly = ey - hm.py;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const r = 14 + 5 * sin(t * 11), g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 2.2);
      g.addColorStop(0, 'rgba(255,35,45,.9)'); g.addColorStop(1, 'rgba(255,35,45,0)');
      ctx.fillStyle = g; ctx.fillRect(lx - r * 2.2, ly - r * 2.2, r * 4.4, r * 4.4);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(lx, ly, r * 1.9, 2.5, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.restore(); ctx.restore(); ctx.restore();

    // ป้ายชื่อกำกับเหนือหัว NPC ตอนกำลังพูด (แบบคลีน ไม่มีไอคอน)
    if (speaking && alpha > .6) {
      const top = cam.project(wx, wy + 1.08, wz);
      if (top) {
        ctx.save(); ctx.translate(top.x, top.y - 4 + sin(t * 6) * 2.2);
        ctx.font = '700 12px var(--ui), sans-serif';
        const tw = ctx.measureText(npc.name).width, pw = max(50, tw + 20);
        ctx.fillStyle = npc.evil ? 'rgba(122,23,20,.92)' : 'rgba(255,246,228,.95)';
        ctx.strokeStyle = npc.col; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.roundRect(-pw / 2, -13, pw, 22, 11); ctx.fill(); ctx.stroke();
        ctx.fillStyle = npc.evil ? '#ffd8cf' : '#12282b';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(npc.name, 0, -1.5); ctx.restore();
      }
    }
  }

  function drawExcalibur3D(ctx, cam, wx, wy, wz, t, sink, reflect = false) {
    const swordImg = IMG.sword; if (!swordImg) return;
    const p = cam.project(wx, wy, wz); if (!p) return;
    const H = p.s * 1.15; if (H < 10) return;
    const W = H * (swordImg.naturalWidth / swordImg.naturalHeight);
    const hover = sink > 0 ? 0 : sin(t * 2.6) * H * .032, spinX = .74 + .26 * abs(cos(t * 1.4));

    ctx.save(); ctx.translate(p.x, p.y - hover);
    if (reflect) {
      const refH = H * .64, strips = 12, iw = swordImg.naturalWidth, ih = swordImg.naturalHeight;
      for (let s = 0; s < strips; s++) {
        const f0 = s / strips, f1 = (s + 1) / strips, dy = f0 * refH, dh = (f1 - f0) * refH + .8;
        const wave = sin(t * 6.5 + s * 1.15) * (2.2 + f0 * 5.5);
        ctx.save();
        ctx.globalAlpha = (.38 - f0 * .28) * (1 - sink * .48);
        ctx.translate(wave, dy - sink * H * .18);
        ctx.scale(spinX * (1 + f0 * .14), -1);
        ctx.drawImage(swordImg, 0, ih * (1 - f1), iw, ih * (f1 - f0), -W / 2, -dh, W, dh);
        ctx.restore();
      }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const r = H * .74, gr = ctx.createRadialGradient(0, -H * .48, 0, 0, -H * .48, r);
    gr.addColorStop(0, 'rgba(255,238,170,.85)'); gr.addColorStop(.38, 'rgba(130,220,255,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.fillRect(-r, -H * .48 - r, r * 2, r * 2);
    ctx.translate(0, -H * .52);
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3 + t * .35;
      ctx.fillStyle = `rgba(255,232,165,${.14 * (1 - sink * .7)})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cos(a) * r, sin(a) * r); ctx.lineTo(cos(a + .14) * r, sin(a + .14) * r); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    ctx.save(); ctx.beginPath(); ctx.rect(-W * 1.5, -H * 1.4, W * 3, H * 1.42); ctx.clip();
    ctx.translate(0, sink * H * .88); ctx.scale(spinX, 1);
    ctx.drawImage(swordImg, -W / 2, -H, W, H);
    const sweep = ((t * .7) % 1.8) - .3;
    if (sweep > 0 && sweep < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const sy = -H * (1 - sweep), sg = ctx.createRadialGradient(0, sy, 0, 0, sy, W * .45);
      sg.addColorStop(0, 'rgba(255,255,240,.92)'); sg.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = sg; ctx.fillRect(-W * .5, sy - W * .45, W, W * .9);
      ctx.restore();
    }
    ctx.restore();

    if (sink > .02) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const rp = (t * .85 + i / 3) % 1;
        ctx.strokeStyle = `rgba(175,244,255,${(1 - rp) * .88})`; ctx.lineWidth = 2.6 * (1 - rp) + .6;
        ctx.beginPath(); ctx.ellipse(0, 2, H * (.12 + .46 * rp), H * (.04 + .14 * rp), 0, 0, 7); ctx.stroke();
      }
      for (let d = 0; d < 8; d++) {
        const dp = (t * 1.2 + d * .13) % 1, dx = (d - 3.5) * W * .18 * (1 + dp * .6), dy = -sin(dp * PI) * H * .26;
        ctx.fillStyle = `rgba(195,248,255,${(1 - dp) * .85})`;
        ctx.beginPath(); ctx.arc(dx, dy, max(1.2, H * .022 * (1 - dp * .5)), 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ---------- ตัวเรนเดอร์ 3D Stage + คลิปวิดีโอ Google Flow + Cinema Motion & VFX 60fps ----------
  const RT = { raf: 0, fxRaf: 0, cv: null, fxCv: null, vwEl: null, vidEl: null, vidSrc: '', soundOn: true, onEnd: null, preEl: null, preUrl: '', subTxt: '', idx: -1, loc: '', t0: 0, dur: 8.5, t: 0, prev: 0, locW: { throne: 1, gate: 0, lake: 0 }, dark: 0, yaw: 0, pitch: 0 };
  const FX_P = Array.from({ length: 42 }, (_, i) => ({ x: (i * .6180339) % 1, y: (i * .381966 + .17) % 1, s: .45 + ((i * 19) % 10) / 10, sp: .5 + ((i * 31) % 12) / 12, ph: i * 1.37 }));

  function stop() {
    if (RT.raf) { cancelAnimationFrame(RT.raf); RT.raf = 0; }
    if (RT.fxRaf) { cancelAnimationFrame(RT.fxRaf); RT.fxRaf = 0; }
    if (RT.vidEl) {
      try { RT.vidEl.pause(); RT.vidEl.removeAttribute('src'); RT.vidEl.load(); } catch {}
      RT.vidEl = null;
    }
    if (RT.vwEl) { RT.vwEl.style.transform = ''; RT.vwEl = null; }
    RT.cv = null; RT.fxCv = null; RT.vidSrc = ''; RT.subTxt = ''; RT.onEnd = null; RT.idx = -1; RT.loc = ''; RT.yaw = 0; RT.pitch = 0;
  }

  function syncAudio(on) {
    RT.soundOn = !!on;
    const v = RT.vidEl;
    if (!v || !v.isConnected) return;
    const demo = !!v.closest('.scr');
    v.muted = demo || !RT.soundOn;
    const um = v.closest('.story.st3d')?.querySelector('.st3d-um');
    if (um) um.hidden = true;
    if (!demo && RT.soundOn && v.paused && v.getAttribute('src')) {
      v.play().catch(() => {
        v.muted = true;
        v.play().catch(() => {});
        if (um) um.hidden = false;
      });
    }
  }

  function preloadVideo(url) {
    if (!url || RT.preUrl === url) return;
    RT.preUrl = url;
    try {
      if (!RT.preEl) {
        RT.preEl = document.createElement('video');
        RT.preEl.muted = true;
        RT.preEl.playsInline = true;
        RT.preEl.preload = 'auto';
      }
      RT.preEl.src = url;
      RT.preEl.load();
    } catch {}
  }

  function bindOrbit(cv) {
    if (cv._stBound) return;
    cv._stBound = true;
    let down = false, lx = 0, ly = 0;
    cv.addEventListener('pointerdown', e => {
      if (cv.closest('.scr')) return;
      down = true; lx = e.clientX; ly = e.clientY;
      try { cv.setPointerCapture(e.pointerId); } catch {}
    });
    cv.addEventListener('pointermove', e => {
      if (!down) return;
      RT.yaw = cl(RT.yaw + (e.clientX - lx) * .0075, -1.1, 1.1);
      RT.pitch = cl(RT.pitch + (e.clientY - ly) * .005, -.06, .38);
      lx = e.clientX; ly = e.clientY;
    });
    cv.addEventListener('pointerup', () => { down = false; });
    cv.addEventListener('pointercancel', () => { down = false; });
  }

  // แสงฟุ้งรอบหนัง: ย่อเฟรมปัจจุบันเหลือจิ๋วแล้วให้ CSS เบลอ วาดวินาทีละ 8 ครั้งพอ
  let ambAt = 0;
  function ambient(vid, now) {
    if (now - ambAt < 125 || vid.readyState < 2) return; ambAt = now;
    const c = vid.closest('.story.st3d')?.querySelector('.st3d-amb'); if (!c) return;
    try { c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height); } catch { /* */ }
  }
  // หมุนหนังให้เต็มจอมือถือแนวตั้ง (เครื่องที่ล็อกการหมุนไว้ก็ดูแนวนอนได้)
  function bindRot(btn) {
    if (!btn || btn._stBound) return; btn._stBound = true;
    btn.addEventListener('click', e => { e.stopPropagation(); RT.rot = !RT.rot; const r = btn.closest('.story'); r.classList.toggle('rot', RT.rot); btn.querySelector('span').textContent = RT.rot ? _t('ย่อกลับ') : _t('ดูเต็มจอ'); });
  }

  function bindVideo(vid, umBtn) {
    if (vid._stBound) return;
    vid._stBound = true;
    vid.addEventListener('timeupdate', () => {
      const cue = SCENES[RT.idx];
      if (!cue?.video) return;
      const root = vid.closest('.story.st3d');
      const t = vid.currentTime;
      const d = (isFinite(vid.duration) && vid.duration > 0) ? vid.duration : (cue.vDur || RT.dur || 37.2);
      const u = cl(t / d);
      const bar = root?.querySelector('.st3d-bar i');
      if (bar) bar.style.width = `${(((RT.idx + u) / N) * 100).toFixed(2)}%`;
      // ท้ายหนัง: วางตราเกมเล่มใหม่และคำโปรยตามภาษาทับตราเดิมที่ฝังในวิดีโอ (จอมืดตั้งแต่วินาทีที่ 30.05)
      root?.querySelector('.st3d-end')?.classList.toggle('on', t > 30.06);
      // ซับไทยจับเวลาอัตโนมัติสำหรับวิดีโอยาวเรื่องเดียว
      if (cue.subs?.length) {
        const hit = cue.subs.find(x => t >= x[0] && t < x[1]);
        const txt = hit ? hit[2] : '';
        if (txt !== RT.subTxt) {
          RT.subTxt = txt;
          const p = root?.querySelector('.st3d-sub p');
          if (p) { p.innerHTML = txt ? nb(txt) : ''; p.classList.toggle('off', !txt); }
        }
      }
    });
    vid.addEventListener('ended', () => {
      if (vid.closest('.scr')) return;
      const cue = SCENES[RT.idx];
      if (cue?.video && RT.onEnd) RT.onEnd();
    });
    if (umBtn && !umBtn._stBound) {
      umBtn._stBound = true;
      umBtn.addEventListener('click', e => {
        e.stopPropagation();
        vid.muted = false;
        umBtn.hidden = true;
        vid.play().catch(() => {});
      });
    }
  }

  // ลูป Motion Rig + VFX 60fps ทับวิดีโอ + ฉากปิดชื่อเกม Oaths Before Dawn (34.4 วิ)
  function drawVfx(now) {
    const vid = RT.vidEl, fx = RT.fxCv, vw = RT.vwEl;
    if (!vid || !fx || !vw || !vid.isConnected || !SCENES[RT.idx]?.video) { RT.fxRaf = 0; return; }
    RT.fxRaf = requestAnimationFrame(drawVfx);
    const cue = SCENES[RT.idx], t = vid.currentTime || 0, rt = now * .001; ambient(vid, now);
    const dpr = min(devicePixelRatio || 1, 2), w = fx.clientWidth || 480, h = fx.clientHeight || 270;
    if (fx.width !== Math.round(w * dpr) || fx.height !== Math.round(h * dpr)) { fx.width = Math.round(w * dpr); fx.height = Math.round(h * dpr); }
    const ctx = fx.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // ควบคุมฉากปิดชื่อเกม Oaths Before Dawn
    const ttl = vid.closest('.story.st3d')?.querySelector('.st3d-title');
    if (ttl && cue.titleAt) {
      const show = t >= cue.titleAt[0], fading = t >= cue.titleAt[1];
      ttl.classList.toggle('on', show);
      ttl.classList.toggle('out', fading);
    }

    // ช่วงของ Dual Long Take 34.4 วิ: 0=ดาบ, 1=อาเธอร์, 2=เมอร์ลิน, 3=มอร์เดร็ดฟัน, 4=ใต้น้ำทะเลสาบ, 5=คนทรยศ, 6=ชื่อเกม
    const seg = t < 4.4 ? 0 : t < 8.6 ? 1 : t < 14.5 ? 2 : t < 18.2 ? 3 : t < 22.0 ? 4 : t < 30.45 ? 5 : 6;
    const starts = [0, 4.4, 8.6, 14.5, 18.2, 22.0, 30.45], ends = [4.4, 8.6, 14.5, 18.2, 22.0, 30.45, 34.4];
    const u = cl((t - starts[seg]) / max(.1, ends[seg] - starts[seg]));

    // ภาพนิ่งเต็มเฟรม ขยับเฉพาะจังหวะกระแทก จะได้ไม่มีขอบภาพหาย
    let sc = 1, tx = 0, ty = 0, shake = 0, flash = 0, pulse = 0;

    if (seg === 1 && t >= 5.15 && t <= 5.85) { const k = 1 - (t - 5.15) / .7; shake = k * 5.0; flash = k * .22; }
    else if (seg === 2 && t >= 11.0 && t <= 12.1) { flash = sin(((t - 11.0) / 1.1) * PI) * .18; }
    else if (seg === 3 && t >= 16.3 && t <= 17.35) { const k = 1 - (t - 16.3) / 1.05; shake = k * 7.2; flash = k * k * .38; }
    else if (seg === 4 && t >= 18.5 && t <= 19.6) { const k = sin(((t - 18.5) / 1.1) * PI); shake = k * 3.2; flash = k * .20; }
    else if (seg === 5) {
      const beat = (t - 22.4) % 1.25;
      if (beat >= 0 && beat < .28) { pulse = sin((beat / .28) * PI); sc += pulse * .01; }
    } else if (seg === 6 && t >= 30.50 && t <= 31.35) {
      flash = Math.pow(1 - (t - 30.50) / .85, 2) * .28;
    }

    if (shake > 0) {
      tx += (sin(now * .09) + cos(now * .17)) * shake;
      ty += (cos(now * .11) - sin(now * .19)) * shake * .7;
    }
    vw.style.transform = shake > .05 || sc > 1.0005 ? `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${sc.toFixed(4)})` : 'none';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (seg === 6) {
      // แสงรุ่งสางสีทองอุ่น + สะเก็ดไฟทองลอยหลังชื่อเกม Oaths Before Dawn
      const haloA = (t >= 33.75 ? max(0, (34.4 - t) / .65) : min(1, (t - 30.45) / .7)) * (.24 + .05 * sin(rt * 2.2));
      const hg = ctx.createRadialGradient(w * .5, h * .48, 0, w * .5, h * .48, max(w, h) * .48);
      hg.addColorStop(0, `rgba(255,212,130,${haloA.toFixed(2)})`);
      hg.addColorStop(.55, `rgba(180,110,45,${(haloA * .35).toFixed(2)})`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, w, h);
      const fadeEnd = t >= 33.75 ? max(0, (34.4 - t) / .65) : 1;
      for (let i = 0; i < 34; i++) {
        const p = FX_P[i], px = ((p.x + sin(rt * .7 + p.ph) * .03 + 1) % 1) * w, py = ((p.y - rt * .065 * p.sp + 10) % 1) * h;
        const a = (.28 + .46 * sin(rt * 2.6 + p.ph)) * fadeEnd, r = (1.1 + p.s * 1.9) * 2.8;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,232,165,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    } else if (seg <= 1) {
      for (let i = 0; i < 28; i++) {
        const p = FX_P[i], px = ((p.x + rt * .026 * p.sp) % 1) * w, py = ((p.y - rt * .034 * p.sp + 10) % 1) * h;
        const a = .24 + .4 * sin(rt * 2.3 + p.ph), r = (1.1 + p.s * 1.9) * 2.6;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,236,175,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    } else if (seg === 2) {
      for (let i = 0; i < 34; i++) {
        const p = FX_P[i], px = ((p.x + sin(rt * .6 * p.sp + p.ph) * .04 + 1) % 1) * w, py = ((p.y - rt * .055 * p.sp + 10) % 1) * h;
        const a = .3 + .48 * sin(rt * 3.1 + p.ph), r = (1.2 + p.s * 2.1) * 3;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(170,240,255,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(65,175,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    } else if (seg === 3) {
      ctx.strokeStyle = 'rgba(205,222,248,0.28)'; ctx.lineWidth = 1.1;
      for (let r = 0; r < 30; r++) {
        const rx = ((r * 43 - rt * 195) % (w + 80) + w + 80) % (w + 80) - 40, ry = ((r * 67 + rt * 560) % (h + 60)) - 30;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20); ctx.stroke();
      }
      for (let i = 0; i < 24; i++) {
        const p = FX_P[i], px = ((p.x + rt * .08 * p.sp + sin(rt * 3 + p.ph) * .02) % 1) * w, py = ((p.y - rt * .12 * p.sp + 10) % 1) * h;
        const a = .42 + .42 * sin(rt * 4 + p.ph), r = (1.3 + p.s * 2.0) * 2.8;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,138,76,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,40,20,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    } else if (seg === 4) {
      for (let i = 0; i < 30; i++) {
        const p = FX_P[i], px = ((p.x + sin(rt * .8 + p.ph) * .03 + 1) % 1) * w, py = ((p.y - rt * .06 * p.sp + 10) % 1) * h;
        const a = .3 + .44 * sin(rt * 2.4 + p.ph), r = (1.4 + p.s * 2.2) * 3;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(145,248,255,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(60,210,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const p = FX_P[i], px = ((p.x + sin(rt * .9 + p.ph) * .02 + 1) % 1) * w, py = ((p.y - rt * .042 * p.sp + 10) % 1) * h;
        const a = .22 + .36 * sin(rt * 2.8 + p.ph), r = (1.1 + p.s * 1.5) * 2.6;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,195,110,${a.toFixed(2)})`); g.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
      }
    }
    if (flash > .01) {
      ctx.fillStyle = seg === 4 || seg === 2 ? `rgba(150,245,255,${flash.toFixed(2)})` : seg === 3 ? `rgba(255,190,185,${flash.toFixed(2)})` : `rgba(255,232,170,${flash.toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
    if (pulse > .02) {
      const vg = ctx.createRadialGradient(w * .5, h * .45, w * .18, w * .5, h * .5, max(w, h) * .72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(120,12,18,${(pulse * .42).toFixed(2)})`);
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }
  }

  function drawFrame(now) {
    const cv = RT.cv;
    if (!cv || !cv.isConnected) { stop(); return; }
    if (SCENES[RT.idx]?.video) { RT.raf = 0; return; }
    RT.raf = requestAnimationFrame(drawFrame); // จองเฟรมถัดไปก่อนวาด เฟรมเดียวพลาดจะได้ไม่ค้างทั้งเรื่อง
    const dt = cl((now - (RT.prev || now)) / 1000, 0, .05); // เครื่องช้า เวลาเฟรมแรกอาจย้อนหลังได้ ห้ามติดลบ
    RT.prev = now;
    RT.t += dt;

    const cue = SCENES[RT.idx] || SCENES[0];
    const u = cl((now - RT.t0) / (RT.dur * 1000));
    const wr = 1 - Math.exp(-dt * 4.5);
    for (const k of ['throne', 'gate', 'lake']) RT.locW[k] += ((cue.loc === k ? 1 : 0) - RT.locW[k]) * wr;
    RT.dark += ((cue.dark ? 1 : 0) - RT.dark) * wr;
    const zap = cue.loc === 'gate' && ((RT.t % 3.1) < .08 || ((RT.t % 3.1) > .14 && (RT.t % 3.1) < .2)) ? 1 : 0;

    const dpr = min(devicePixelRatio || 1, 2), w = cv.clientWidth || 480, h = cv.clientHeight || 270;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#091a20'; ctx.fillRect(0, 0, w, h);

    const eu = sm(u);
    const cam = makeCam(
      mix(cue.cam.ox, cue.camTo.ox, eu), mix(cue.cam.oy, cue.camTo.oy, eu), mix(cue.cam.oz, cue.camTo.oz, eu),
      mix(cue.cam.yaw, cue.camTo.yaw, eu), mix(cue.cam.pitch, cue.camTo.pitch, eu), mix(cue.cam.dist, cue.camTo.dist, eu),
      w, h, RT.yaw, RT.pitch
    );

    drawBackdrop(ctx, cam, w, h, RT.t, RT.locW, zap, RT.dark);
    drawDetailFloor3D(ctx, cam, w, h, RT.t, RT.locW, RT.dark);

    const items = [];
    const push3D = (x, y, z, fn) => { const p = cam.project(x, y, z); if (p) items.push({ z: p.z, draw: fn }); };

    if (cue.loc === 'throne') {
      push3D(-2.32, 0, -1.55, () => drawThronePillar3D(ctx, cam, -2.32, -1.55, RT.t, -1));
      push3D(2.32, 0, -1.55, () => drawThronePillar3D(ctx, cam, 2.32, -1.55, RT.t, 1));
      push3D(0, .05, .05, () => drawDais3D(ctx, cam, RT.t));
      for (const [bx, bz, tl] of [[-1.65, -.78, 1.04], [1.65, -.78, 1.04], [-1.96, .62, .9], [1.96, .62, .9]]) {
        push3D(bx, 0, bz, () => drawBrazier3D(ctx, cam, bx, bz, RT.t, tl, '255,172,72'));
      }
    } else if (cue.loc === 'gate') {
      push3D(-1.95, 0, -1.32, () => drawWarBanner3D(ctx, cam, -1.95, -1.32, RT.t, 1));
      push3D(1.95, 0, -1.32, () => drawWarBanner3D(ctx, cam, 1.95, -1.32, RT.t, -1));
      for (const [bx, bz] of [[-1.36, -.65], [1.36, -.65]]) {
        push3D(bx, 0, bz, () => drawBrazier3D(ctx, cam, bx, bz, RT.t, 1.24, '255,88,32'));
      }
      push3D(-1.55, 0, .74, () => drawBarricade3D(ctx, cam, -1.55, .74, 1));
      push3D(1.55, 0, .74, () => drawBarricade3D(ctx, cam, 1.55, .74, -1));
    } else if (cue.loc === 'lake') {
      drawShoreRock3D(ctx, cam, -1.12, 0.42, -1);
      drawShoreRock3D(ctx, cam, 1.12, 0.42, 1);
      for (const [rx, rz] of [[-1.68, .55], [1.68, .55], [-1.52, -.12], [1.52, -.12]]) push3D(rx, 0, rz, () => drawReeds3D(ctx, cam, rx, rz, RT.t));
      for (const [cx, cz, s2] of [[-1.62, .12, .96], [1.62, .12, .96], [-1.05, -.38, .82], [1.05, -.38, .82]]) push3D(cx, 0, cz, () => drawLakeCrystal3D(ctx, cam, cx, cz, RT.t, s2));
      for (const [lx, lz] of [[-.48, .34], [.50, .30], [-.56, -.44], [.56, -.46]]) push3D(lx, 0, lz, () => drawLotus3D(ctx, cam, lx, lz, RT.t));
    }

    if (cue.loc === 'throne' || cue.loc === 'lake') {
      const swY = cue.loc === 'lake' ? .04 : .22, swZ = cue.loc === 'lake' ? -.10 : 0, sink = cue.loc === 'lake' ? sm(u) : 0;
      push3D(0, swY, swZ, () => drawExcalibur3D(ctx, cam, 0, swY, swZ, RT.t, sink, cue.loc === 'lake'));
    }

    NPC_META.forEach(npc => {
      const act = cue.acts[npc.id]; if (act === 'hidden') return;
      let ox = npc.off[0], oy = 0, oz = npc.off[2];
      if (cue.loc === 'lake') { ox = npc.id === 'arthur' ? -1.12 : 1.12; oy = .01; oz = .42; }
      else if (cue.loc === 'gate') { ox = 0; oz = 0.06; }
      if ((act === 'walkHero' || act === 'walkBetray' || act === 'walkShock') && u < .32) {
        const k = sm(u / .32);
        ox = mix(npc.id === 'mordred' ? -.95 : ox * 1.65, ox, k);
        oz = mix(oz + .48, oz, k);
      }
      push3D(ox, oy, oz, () => drawArticulatedChibi(ctx, cam, npc, ox, oy, oz, act, RT.t, u, cue.spk === npc.id, cue.loc, RT.dark));
    });

    items.sort((a, b) => b.z - a.z);
    items.forEach(it => it.draw());

    drawWillowVines(ctx, w, h, RT.t, RT.locW.lake);

    ctx.save();
    if (RT.locW.gate > .2) {
      ctx.strokeStyle = `rgba(195,212,235,${.28 * RT.locW.gate})`; ctx.lineWidth = 1.1;
      for (let r = 0; r < 26; r++) {
        const rx = ((r * 47 + RT.t * 190) % (w + 60)) - 30, ry = ((r * 73 + RT.t * 520) % (h + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 16); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const ang = i * 1.9 + RT.t * .45, rad = .62 + (i % 4) * .58, py = ((RT.t * .38 + i * .17) % 1) * 1.85;
      const pp = cam.project(cos(ang) * rad, py, sin(ang) * rad); if (!pp) continue;
      ctx.globalAlpha = sin(PI * (py / 1.85)) * .85;
      ctx.fillStyle = cue.loc === 'gate' ? (i % 2 ? '#ff6a3a' : '#ffd27a') : cue.loc === 'lake' ? (i % 3 ? '#a5ecff' : '#ffe89c') : '#ffe29c';
      ctx.beginPath(); ctx.arc(pp.x, pp.y, max(1.2, pp.s * .014), 0, 7); ctx.fill();
    }
    ctx.restore();

    const vig = ctx.createRadialGradient(w * .5, h * .46, max(w, h) * .24, w * .5, h * .5, max(w, h) * .72);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(4,8,14,.42)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);

    const bar = cv.parentElement?.querySelector('.st3d-bar i');
    if (bar) bar.style.width = `${(((RT.idx + u) / N) * 100).toFixed(2)}%`;
  }

  function mount(soundOn, onEnd) {
    if (soundOn !== undefined) RT.soundOn = !!soundOn;
    if (typeof onEnd === 'function') RT.onEnd = onEnd;
    const root = document.querySelector('.story.st3d');
    if (!root) { stop(); return; }
    const cv = root.querySelector('canvas.st3d-cv'); if (!cv) return;
    const vid = root.querySelector('video.st3d-vid');
    const vw = root.querySelector('.st3d-vw');
    const fx = root.querySelector('canvas.st3d-fx');
    const um = root.querySelector('.st3d-um');
    const idx = +(root.dataset.i || 0), dur = +(root.dataset.d || 8.5);
    const cue = SCENES[idx] || SCENES[0], demo = !!root.closest('.scr');
    if (!cue.video) { loadAll(); bindOrbit(cv); }
    if (vid) bindVideo(vid, um);
    bindRot(root.querySelector('.st3d-rot'));
    if (!demo && SCENES[idx + 1]?.video) preloadVideo(SCENES[idx + 1].video);

    if (RT.cv !== cv) {
      RT.cv = cv; RT.prev = performance.now(); RT.yaw = 0; RT.pitch = 0;
      RT.locW = { throne: cue.loc === 'throne' ? 1 : 0, gate: cue.loc === 'gate' ? 1 : 0, lake: cue.loc === 'lake' ? 1 : 0 };
      RT.dark = cue.dark ? 1 : 0;
      RT.loc = '';
    }
    const isNew = RT.idx !== idx;
    if (isNew) {
      RT.idx = idx; RT.t0 = performance.now(); RT.dur = dur; RT.subTxt = '';
    }

    if (cue.video && vid) {
      root.classList.add('has-vid');
      if (RT.raf) { cancelAnimationFrame(RT.raf); RT.raf = 0; }
      RT.vwEl = vw; RT.fxCv = fx;
      if (RT.vidEl !== vid || RT.vidSrc !== cue.video || isNew) {
        RT.vidEl = vid; RT.vidSrc = cue.video;
        vid.poster = cue.poster || '';
        vid.loop = demo;
        vid.muted = demo || !RT.soundOn;
        if (um) um.hidden = true;
        if (vid.getAttribute('src') !== cue.video) vid.src = cue.video;
        try { vid.currentTime = 0; } catch {}
        const p = vid.play();
        if (p && p.catch) {
          p.catch(() => {
            vid.muted = true;
            vid.play().catch(() => {});
            if (!demo && RT.soundOn && um) um.hidden = false;
          });
        }
      }
      if (!RT.fxRaf && vw && fx) RT.fxRaf = requestAnimationFrame(drawVfx);
      return;
    }

    root.classList.remove('has-vid');
    if (RT.fxRaf) { cancelAnimationFrame(RT.fxRaf); RT.fxRaf = 0; }
    if (um) um.hidden = true;
    if (vid && !vid.paused) { try { vid.pause(); } catch {} }
    if (!RT.raf) { RT.prev = performance.now(); RT.raf = requestAnimationFrame(drawFrame); }
  }

  // สร้าง HTML หน้าเรื่องราวแบบหนังยาวต่อเนื่อง: ไม่มีกรอบข้อความ ไม่มีการ์ดบทบาท ไม่มีปุ่มกดเปลี่ยนฉาก เหลือเฉพาะซับไทยแบบหนังโรง + VFX 60fps
  function view(i, g, ctrl = '') {
    const idx = cl(i | 0, 0, N - 1), s = SCENES[idx], T = pace(idx, g);
    const pct = ((idx / N) * 100).toFixed(2);
    const curSub = s.subs?.length ? RT.subTxt : s.line;
    return _t`<div class="story st3d${s.video ? ' has-vid' : ''}${s.video && RT.rot ? ' rot' : ''} tolling" data-k="st" data-i="${idx}" data-d="${T.d.toFixed(2)}" role="dialog" aria-modal="true" aria-label="เรื่องราว">
  <canvas class="st3d-cv" data-k="st3d-cv"></canvas>
  <canvas class="st3d-amb" data-k="st3d-amb" width="32" height="18" aria-hidden="true"></canvas>
  <div class="st3d-vw" data-k="st3d-vw"><video class="st3d-vid" data-k="st3d-vid" playsinline webkit-playsinline preload="auto"></video></div>
  <canvas class="st3d-fx" data-k="st3d-fx" aria-hidden="true"></canvas>
  <div class="st3d-vig" aria-hidden="true"></div>
  <button class="st3d-um" data-k="st3d-um" type="button" hidden>แตะเปิดเสียงคลิป</button>
  <div class="st3d-end" data-k="st3d-end"><h2><img class="logo" src="logo.webp" alt="" width="408" height="708"></h2><em>ก่อนรุ่งสาง ใครจะได้ดาบ</em></div>
  <div class="st3d-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
  <div class="st3d-sub" aria-live="polite"><p data-k="ln-${idx}"${curSub ? '' : ' class="off"'}>${curSub ? nb(curSub) : ''}</p></div>
  ${ctrl}
  <button class="st3d-rot" data-k="st3d-rot" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.500" y="9" width="14" height="9.500" rx="1.500"/><path d="M13 4.500c4.200 0 7.500 2.600 7.500 7M18 10l2.500 2.200L22.600 9.600"/></svg><span>${RT.rot ? _t('ย่อกลับ') : _t('ดูเต็มจอ')}</span></button>
</div>`;
  }

  const warm = () => {
    if (SCENES[0]?.poster) { const im = new Image(); im.src = SCENES[0].poster; }
    else loadAll();
  };
  // สายสัมพันธ์ของตัวละครหนึ่งตัว: ถ้ารู้รายชื่อตัวละครในเกม คนที่อยู่ในเกมจะขึ้นก่อน
  const links = (r, cast) => { const l = LINK[r].map(([o, t]) => [o, t, cast ? cast.includes(o) : true]).sort((a, b) => b[2] - a[2]); return `<ul class="kin">${l.map(([o, t, on]) => `<li class="${on ? '' : 'out'}">${Art.figure(o)}<span><b>${Art.ROLE[o].n}</b>${t}${cast && !on ? _t(' <small>ไม่อยู่ในเกมนี้</small>') : ''}</span></li>`).join('')}</ul>`; };

  return { hop, omen, SCENES, LINK, FROM, from, N, pace, reel, parts, vid, hasVideo, syncAudio, view, mount, stop, links, warm, nb };
})();
