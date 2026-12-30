// ภาพตัวละครมีชีวิต: ภาพวาด 1 ใบ + แผนที่การเคลื่อนไหว 1 ใบ ต่อตัวละคร วาดด้วย WebGL (ไม่ใช้ไลบรารี)
// ภาพอยู่ใน live/<ชื่อ>.webp (1200×1800) แผนที่อยู่ใน live/<ชื่อ>-m.webp: แดง=ตัวคน เขียว=ส่วนที่พลิ้ว น้ำเงิน=ส่วนที่เรืองแสง
// ปรับเอฟเฟกต์ที่ตาราง FX ด้านล่าง ส่วนแผนที่สร้างใหม่ได้ด้วย tools/portraits
// ฉากภารกิจใช้วิธีเดียวกัน: live/q-<ฉาก>.webp (1800×1200) แผนที่ แดง=ใกล้ไกล เขียว=ผิวน้ำ (หรือระฆังที่แกว่ง) น้ำเงิน=แสงไฟ ปรับที่ตาราง SCENE
const Live = (() => {
  'use strict';
  // ใบหน้า: [ตาซ้าย, ตาขวา, คาง, แสงที่ภาพเปล่งออกจากจอ]  ตา = [x, y, ครึ่งกว้าง, มุมเอียง, เปลือกบน, เปลือกล่าง] เป็นสัดส่วนของภาพ
  const FACE = {
    arthur: [[0.5494,0.1832,0.0236,0.242,0.0101,0.0014],[0.6442,0.197,0.0185,0.23,0.008,0.0028],[0.576,0.304],0.118],
    merlin: [[0.4643,0.1783,0.0183,0.01,0.0055,0.0066],[0.5512,0.1722,0.0244,-0.092,0.0089,0.0047],[0.533,0.282],0.178],
    percival: [[0.4156,0.2175,0.0152,-0.089,0.005,0.012],[0.5106,0.2085,0.0283,-0.192,0.0114,0.0055],[0.47,0.305],0.308],
    lancelot: [[0.4367,0.1497,0.0158,0.032,0.0058,0.0043],[0.5322,0.144,0.0262,-0.198,0.0067,0.0054],[0.49,0.244],0.248],
    guinevere: [[0.4896,0.1962,0.0246,0.251,0.0128,0.0033],[0.5871,0.2049,0.0193,0.061,0.0101,0.0057],[0.523,0.302],0.204],
    galahad: [[0.4581,0.2012,0.0228,0.273,0.0119,0.0083],[0.5558,0.2091,0.0247,-0.054,0.0088,0.0083],[0.5,0.303],0.521],
    gawain: [[0.4169,0.1693,0.0153,-0.038,0.0057,0.0024],[0.4981,0.1634,0.0205,-0.136,0.0093,0.0014],[0.464,0.251],0.386],
    bedivere: [[0.4968,0.1422,0.0223,0.197,0.0066,0.0049],[0.5719,0.1487,0.015,0.272,0.0052,0.006],[0.534,0.234],0.107],
    kay: [[0.4601,0.1504,0.0193,0.095,0.009,0.0007],[0.5448,0.1533,0.016,0.032,0.006,0.0022],[0.506,0.249],0.047],
    ector: [[0.4766,0.1598,0.0176,0.109,0.0073,0.0021],[0.5522,0.1668,0.0145,0.15,0.0059,0.0028],[0.512,0.265],0.172],
    dagonet: [[0.5004,0.1826,0.0286,0.374,0.0096,0.0071],[0.6039,0.2102,0.023,0.454,0.0098,0.005],[0.517,0.284],0.14],
    nimue: [[0.4934,0.161,0.0158,0.424,0.0083,0.0055],[0.5693,0.1774,0.0211,0.175,0.0092,0.0083],[0.486,0.262],0.22],
    knight: [[0.473,0.1894,0.0248,0.252,0.0075,0.0053],[0.5756,0.1998,0.0214,0.036,0.0077,0.0059],[0.508,0.276],0.297],
    mordred: [[0.4879,0.154,0.027,0.363,0.0075,0.0049],[0.5719,0.1776,0.0228,0.434,0.0072,0.0041],[0.489,0.259],0.032],
    morgana: [[0.4141,0.1774,0.0119,0.156,0.0044,0.0094],[0.4906,0.172,0.02,-0.316,0.0092,0.0044],[0.478,0.266],0.038],
    assassin: [[0.5667,0.146,0.0217,0.324,0.0066,0.008],[0.6498,0.1565,0.0163,0.155,0.0059,0.0074],[0.59,0.243],0.032],
    oberon: [[0.424,0.2046,0.0128,-0.261,0.0041,0.0038],[0.5046,0.1884,0.0237,-0.333,0.0075,0.0031],[0.493,0.297],0.116],
    agravain: [[0.4928,0.1432,0.0201,0.359,0.008,0.0069],[0.5792,0.1543,0.0147,0.173,0.0041,0.0071],[0.511,0.243],0.03],
    accolon: [[0.5253,0.1522,0.0271,0.279,0.0081,0.0033],[0.6146,0.1656,0.0147,0.031,0.0072,0.0104],[0.538,0.254],0.099],
    morgause: [[0.5395,0.1774,0.0261,0.315,0.0091,0.0052],[0.6205,0.19,0.0145,0.062,0.0074,0.0064],[0.559,0.276],0.045],
    meleagant: [[0.5033,0.202,0.0217,0.288,0.0074,0.0024],[0.5897,0.2153,0.0164,0.195,0.0044,0.0019],[0.531,0.296],0.027],
    claudas: [[0.5467,0.1676,0.023,0.226,0.0072,0.0033],[0.6286,0.1754,0.0157,0.058,0.0063,0.0043],[0.572,0.274],0.08],
    vortigern: [[0.3766,0.1938,0.0182,-0.047,0.0068,0.0042],[0.4573,0.1907,0.0171,-0.101,0.0085,0.0013],[0.431,0.28],0.045],
    annowre: [[0.5126,0.2174,0.0286,0.352,0.0083,0.0069],[0.6126,0.2295,0.0209,-0.048,0.0074,0.0075],[0.522,0.328],0.047],
    minion: [[0.4834,0.1836,0.0267,0.421,0.0105,0.0092],[0.5823,0.2088,0.0168,0.243,0.0074,0.0073],[0.507,0.272],0.035],
  };

  // เอฟเฟกต์ประจำตัว
  //  ray  = ลำแสง [x, y, สี, แรง]        fog = หมอก [สี, แรง]      eye = ตาเรืองแสง [สี, แรง]   halo = แสงรอบส่วนที่เรืองแสง [สี, แรง]
  //  fl   = แสงไฟวูบวาบ                   bolt = ฟ้าแลบ [สี]        sw = แรงลม                    fw = ความไหลของส่วนที่เรืองแสง
  //  p    = อนุภาค [ชนิด, การเคลื่อนที่, สี, จำนวน, ขนาด, หน้า/หลังตัว (0 หลัง 1 หน้า)]
  const FX = {
    arthur: { ray: [0, 0, 'ffcf7a', .5], sw: 1, p: [['ember', 'rise', 'ffb347 ffe08a ff8a3c', 22, .008, .5], ['dust', 'float', 'ffe6b0', 18, .006, .6]] },
    merlin: { eye: ['7fd4ff', .55], halo: ['4aa8ff', 1], sw: 1.1, fw: .7, p: [['star', 'orbit', 'bfe6ff ffffff 7cc4ff', 20, .022, .5], ['rune', 'orbit', '6fc3ff', 7, .035, .4], ['dust', 'float', '9ed6ff', 16, .007, .5]] },
    percival: { ray: [.05, 0, 'fff0b8', .5], sw: 1.15, p: [['leaf', 'wind', '8fc24a b9dc6a 5f9a3a', 11, .03, .6], ['dust', 'float', 'fff3c4', 22, .006, .5]] },
    lancelot: { halo: ['7fc0ff', .8], sw: 1, fw: 1, p: [['drop', 'orbit', 'cfeaff ffffff', 20, .012, .6], ['dust', 'rise', 'a8d8ff', 14, .006, .4]] },
    guinevere: { ray: [.18, 0, 'ffd89a', .5], sw: 1, p: [['petal', 'fall', 'ffc4dc ffe1ec f79ac0', 15, .02, .6], ['dust', 'float', 'ffe3b0', 16, .006, .5]] },
    galahad: { ray: [.1, 0, 'fff3cf', .45], halo: ['fff0c0', .5], sw: .8, fw: .5, p: [['star', 'float', 'fff7d8 ffe9a8', 16, .024, .6], ['dust', 'rise', 'fff2c8', 18, .006, .5]] },
    gawain: { ray: [.15, .1, 'ffd06a', .6], halo: ['ff9a2e', .75], sw: 1.3, fw: .8, p: [['ember', 'rise', 'ff9a2e ffd257 ff6a1f', 30, .009, .6]] },
    bedivere: { fog: ['b8d4e0', .5], halo: ['cfe6f5', .5], sw: 1.1, p: [['dust', 'float', 'd8ecf5', 26, .006, .6], ['star', 'float', 'bfe8ee', 5, .02, .3]] },
    kay: { fl: 1, halo: ['ff7a2a', .9], sw: .8, fw: 1.3, p: [['ember', 'rise', 'ff5a2a ffb04a ff3a1f', 28, .008, .6]] },
    ector: { ray: [.08, 0, 'ffe2a6', .48], sw: .9, p: [['dust', 'float', 'ffe9b8 ffd98a', 32, .006, .6]] },
    dagonet: { fl: .5, halo: ['ffb04a', .9], sw: 1.3, fw: 1.2, p: [['star', 'float', 'd9a8ff ffd76a c07cff', 18, .022, .6], ['conf', 'fall', 'c084fc fbbf24 f472b6 fff1b8', 12, .012, .6]] },
    nimue: { fog: ['a8dcea', .4], halo: ['8fe4ff', .9], sw: 1, fw: 1, p: [['orb', 'rise', 'd8f8ff 8fe4ff', 16, .012, .5], ['drop', 'float', 'd0f4ff', 12, .009, .6]] },
    knight: { ray: [.1, 0, 'fff4d8', .4], halo: ['4aa0ff', .8], sw: .9, fw: .9, p: [['streak', 'wind', '6fb4ff bfe0ff', 6, .11, .5], ['dust', 'float', 'ffffff', 20, .005, .5]] },
    mordred: { eye: ['ff2a2a', .9], bolt: ['ff5a5a'], halo: ['ff2a2a', .8], sw: 1.2, fw: .6, p: [['ember', 'rise', 'ff3a2a ff7a3a b81414', 30, .009, .6]] },
    morgana: { eye: ['c060ff', .8], fog: ['6a3ab0', .35], halo: ['a040ff', 1], sw: 1, fw: 1.3, p: [['feather', 'fall', '1a1430 241a40', 7, .045, .6], ['star', 'rise', 'd090ff ff7ae0', 16, .018, .5]] },
    assassin: { eye: ['ff2038', .95], fog: ['4a5068', .6], sw: 1, p: [['smoke', 'rise', '0a0a12', 9, .16, .5], ['ember', 'rise', 'ff2a3a', 9, .006, .6]] },
    oberon: { ray: [0, 0, 'b8ffb0', .32], eye: ['ffe04a', .6], fog: ['8fd0a0', .4], halo: ['b080ff', .9], sw: 1, fw: .6, p: [['fly', 'flit', 'a86cff c79bff 8a5cff', 5, .042, .6], ['orb', 'float', 'a8ffa0 e0ffb0', 18, .008, .6]] },
    agravain: { eye: ['ff5a5a', .5], halo: ['ff2020', .9], fog: ['505868', .3], sw: 1, p: [['dust', 'fall', 'c8d0dc', 22, .005, .5], ['ember', 'rise', 'ff3030', 8, .006, .4]] },
    accolon: { eye: ['ff3a6a', .7], halo: ['ff2a5a', .9], sw: 1.3, fw: .9, p: [['ember', 'wind', 'ff4a6a 7a8aff ff8aa0', 26, .008, .6], ['streak', 'wind', 'ff5a8a 8a90ff', 4, .1, .4]] },
    morgause: { eye: ['ff3050', .6], fl: .5, fog: ['a02038', .4], halo: ['ffa040', .9], sw: .9, fw: 1.2, p: [['petal', 'fall', 'b0102a d8203a 7a0a1c', 14, .024, .6], ['dust', 'float', 'ffd08a', 14, .006, .5]] },
    meleagant: { eye: ['ff7a1a', .8], fl: 1, halo: ['ff6a1a', .9], sw: 1.2, fw: 1.4, p: [['ember', 'rise', 'ff7a1a ffc04a ff4a10', 36, .009, .6], ['smoke', 'rise', '14100e', 5, .2, .1]] },
    claudas: { ray: [.25, 0, 'ffcf70', .5], eye: ['ffc030', .5], fl: .3, halo: ['ffb040', .8], sw: .8, fw: 1, p: [['dust', 'float', 'ffd98a ffc050', 32, .007, .6]] },
    vortigern: { eye: ['ff1a1a', 1], fl: .7, fog: ['7a0a10', .45], halo: ['ff1a10', 1], sw: 1.4, fw: 1.5, p: [['ember', 'rise', 'ff2a1a ff6a3a 9a0808', 32, .009, .6], ['smoke', 'rise', '180406', 5, .18, .2]] },
    annowre: { eye: ['f060ff', .8], fog: ['2f9a78', .5], halo: ['4affc0', .8], sw: 1, fw: 1.4, p: [['orb', 'rise', 'ff5ad8 5affc8 ffa0f0', 20, .009, .6], ['star', 'float', 'ff8af0', 6, .02, .5]] },
    minion: { eye: ['ff3a28', .9], fog: ['56607c', .6], sw: 1.2, p: [['ember', 'rise', 'ff4a28 ff8a4a', 16, .007, .6], ['dust', 'float', 'a8b4cc', 12, .005, .5]] },
  };
  // ฉากภารกิจ
  //  foc = จุดกำเนิดแสงตอนสำเร็จ [x, y]   cy = จุดกลางแนวตั้งที่ห้ามโดนตัด   cam = กล้องแพนจาก x ไป x (shot, up = แนวนอนและแนวตั้งในหนังเปิดเกม)   in = กล้องเดินหน้าแทนการถอย   w = คลื่นน้ำ (ติดลบ = ผ้าพลิ้ว)   beam = จุดลำแสงหมุน
  //  burn = ตอนล้มเหลวไฟลุกแรงขึ้น (ฉากอื่นไฟจะดับ)   zap = ฟ้าผ่าตอนล้มเหลว
  const SCENE = {
    light: { foc: [.57, .08], cam: [.33, .57], shot: [.25, .57], up: [.72, .3], cy: 0.34, w: 1.2, zap: 1, beam: [.545, .1], fog: ['8fb4c4', .3], halo: ['ffc46a', 1], fw: .3, p: [['streak', 'wind', 'bcd6e4 dfeef6', 9, .07, 1], ['dust', 'wind', 'dcecf4 ffffff', 24, .005, 1], ['ember', 'rise', 'ffd27a ffe9b0', 9, .006, 1]] },
    bridge: { foc: [.5, .42], cam: [.36, .57], cy: 0.42, ray: [.655, .06, 'bcd4ff', .34], fog: ['9fb6d0', .6], halo: ['ffb866', 1], fw: .3, fl: .3, p: [['leaf', 'wind', '6a4a2e 8a5a30 4a3424', 9, .014, 1], ['dust', 'float', 'cfe0ff', 24, .005, 1]] },
    letter: { foc: [.47, .73], cam: [.24, .47], cy: 0.6, fog: ['5a6a90', .16], halo: ['ffb050', 1], fw: .8, fl: 1, p: [['dust', 'float', 'ffd9a0 bcd0ff', 34, .005, 1]] },
    forest: { foc: [.51, .4], cam: [.36, .51], cy: 0.48, ray: [.515, 0, '9fe0ff', .4], fog: ['8fd0d8', .5], halo: ['5ad0ff', 1], fw: .2, p: [['orb', 'float', 'ffe08a ffd070 fff3c0', 26, .008, 1], ['fly', 'flit', '7ad8ff a8b0ff', 3, .026, 1]] },
    tunnel: { foc: [.5, .5], cam: [.5, .5], cy: 0.54, in: 1, w: .8, ray: [.5, .42, 'bfe0ff', .34], fog: ['a8c4d8', .5], halo: ['ffb45a', 1], fw: .8, fl: .8, p: [['dust', 'float', 'cfe4ff ffdca8', 30, .005, 1]] },
    bell: { foc: [.5, .4], cam: [.62, .5], cy: 0.42, ray: [.815, .16, 'cfe2ff', .3], fog: ['7088b8', .25], halo: ['ffc878', 1], fw: .2, p: [['feather', 'fall', 'ffffff e4ecfc', 13, .024, 1], ['dust', 'float', 'dfe8ff', 20, .005, 1]] },
    dragon: { foc: [.46, .62], cam: [.4, .6], shot: [.44, .665], cy: .56, burn: 1, fog: ['5aa0b0', .2], halo: ['ff8a3a', 1], fw: 1.5, fl: 1, p: [['ember', 'rise', 'ff9a3a ffd070 ff6a24', 42, .007, 1], ['smoke', 'rise', '2a1c18', 4, .2, 1]] },
    gate: { foc: [.5, .62], cam: [.5, .5], cy: 0.48, in: 1, burn: 1, fog: ['6a7684', .6], halo: ['ff9a40', 1], fw: .4, fl: 1, p: [['ember', 'wind', 'ff9a4a ffc070 ff6a30', 34, .006, 1], ['smoke', 'wind', '12161c', 5, .07, 1]] },
    throne: { w: -1, foc: [.5, .43], cam: [.36, .5], up: [.62, .5], cy: 0.42, burn: 1, ray: [.5, .22, 'b8a8ff', .42], fog: ['6a64a8', .3], halo: ['ff9a50', 1], fw: 1, fl: .9, p: [['ember', 'rise', 'ff9a4a ffc890', 24, .006, 1], ['dust', 'float', 'cabfff ffe0b0', 22, .005, 1]] },
    // หน้าแรก: ภาพสามคนในโถงบัลลังก์ ตัวละครนิ่งและคมชัด (ผู้ใช้ขอ) ขยับเฉพาะวงอักขระ แสงเทียน ฝุ่น และสะเก็ดไฟ  hz = จัดกรอบให้หัวไม่โดนตัด  ring = วงอักขระที่หมุนอยู่หลังตัวละคร [x, y, รัศมี, ความสว่าง]
    home: { w: 0, foc: [.5, .3], cam: [.5, .5], hz: 1, ring: [.4926, .404, .166, .95], ray: [.5, .1, 'e8d0ff', .3], fog: ['5a3c38', .34], halo: ['ffb050', 1], fw: .45, fl: .85, p: [['ember', 'rise', 'ff9a4a ffd070 ff6a30', 34, .005, 1], ['dust', 'float', 'ffe0b0 fff0d0', 30, .004, 1], ['star', 'float', '9ed0ff ffe6b0', 5, .012, 1]] },
    lake: { foc: [.5, .5], cam: [.5, .5], cy: 0.5, in: 1, w: .9, fog: ['c8b8e0', .42], halo: ['fff0c0', 1], fw: .25, p: [['orb', 'float', 'ffe08a 9ab8ff fff4d0', 24, .007, 1], ['star', 'float', 'ffffff', 6, .014, 1]] },
  };
  // ชิ้นส่วนที่ตัดแยกจากฉากหลัง (live/q-<ฉาก>-s.webp): [ตำแหน่งในแผ่นชิ้นส่วน u, v, กว้าง, สูง,  ตำแหน่งบนภาพ x, y, กว้าง, สูง]
  const SPR = {
    light: { ship: [0,0,.25977,1,.17556,.61417,.14778,.30083] },
    bridge: { w1: [0,0,.17188,1,.31889,.34,.09778,.11], w2: [.1748,0,.17383,.95455,.48667,.34917,.09889,.105], g3: [.35156,0,.07031,.70455,.63389,.38,.04,.0775], g1: [.4248,0,.0625,.68182,.27889,.365,.03556,.075], g2: [.49023,0,.06543,.68182,.45444,.37333,.03722,.075], h1: [.55859,0,.0957,.67424,.40556,.3725,.05444,.07417], h2: [.65723,0,.09277,.62879,.56944,.38167,.05278,.06917], r2: [.75293,0,.03906,.40909,.65222,.5575,.02222,.045], r1: [.79492,0,.04688,.39394,.62,.52583,.02667,.04333] },
    letter: { raven: [0,0,.87891,1,.44167,.28517,.125,.18833] },
    forest: { f1: [0,0,.16406,1,.30722,.6925,.09333,.22667], f2: [.16699,0,.11523,.69853,.39556,.6625,.06556,.15833], f3: [.28516,0,.08203,.5,.44944,.645,.04667,.11333] },
    tunnel: { bars: [0,0,.29199,1,.41611,.33583,.16611,.19333], figs: [.29492,0,.21094,.93534,.41333,.6075,.12,.18083] },
    bell: { bell: [0,0,.6416,.71727,.30778,.1325,.365,.54333], d9b: [.64453,0,.25781,.37954,0,.6275,.14667,.2875], d4: [0,.72057,.12695,.18042,.64167,.33667,.07222,.13667], d7: [.12988,.72057,.1543,.16172,.65556,.64417,.08778,.1225], d6: [.28711,.72057,.15625,.14961,.74167,.55417,.08889,.11333], d0: [.44629,.72057,.14844,.14411,.25278,.49417,.08444,.10917], d1: [.59766,.72057,.11914,.11991,.26556,.35667,.06778,.09083], d3: [.71973,.72057,.11914,.11441,.58944,.23667,.06778,.08667], d8: [.8418,.72057,.10449,.10231,.32278,.6525,.05944,.0775], d9: [0,.90429,.05566,.09571,.57611,.66667,.03167,.0725], d5: [.05859,.90429,.08008,.06931,.67556,.51083,.04556,.0525], d2: [.1416,.90429,.05859,.05391,.33278,.3025,.03333,.04083] },
    dragon: { eye: [0,0,.58594,1,.64683,.47697,.08333,.09167] },
    gate: { dl: [0,0,.11816,1,.43167,.34583,.06722,.32], dr: [.12109,0,.11621,1,.50222,.34583,.06611,.32] },
    throne: { who: [0,0,.46094,1,.46722,.77167,.06556,.15833] },
    lake: { sw: [0,0,.13281,1,.46167,.22167,.07556,.395], rf: [.13574,0,.06543,.6097,.48056,.605,.03722,.24083] },
  };
  // ท่าของแต่ละชิ้น  c = { t: เวลาเดินต่อเนื่อง, a: วินาทีตั้งแต่ฉากขึ้น, r: วินาทีหลังเผยผล, ok, bad, film: อยู่ในหนังเปิดเกม }
  // คืนรายการ [ชื่อชิ้น, { x, y = เลื่อน, r = หมุน, sx, sy = ยืดหด, px, py = จุดหมุนในชิ้น 0..1, a = ความทึบ, lo, hi = เส้นตัดแนวน้ำ }]
  const { sin, cos, abs, min, max, floor, PI } = Math, sm = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); }, out = v => 1 - (1 - min(1, max(0, v))) ** 3;
  const drop = v => (v <= 0 ? 0 : v < .32 ? (v / .32) ** 2 : 1 - .1 * abs(sin((v - .32) * 11)) * Math.exp(-(v - .32) * 6)); // หล่นแล้วกระแทก
  const ACT = {
    light: c => [['ship', { x: .008 * sin(c.t * .55) + (c.film ? .012 * c.a : 0), y: .012 * sin(c.t * 1.25), r: .06 * sin(c.t * 1.05 + .4) + .02 * sin(c.t * 2.3), py: .86 }]],
    bridge: c => {
      const go = min(c.a, 12) * (c.film ? .014 : .005), fall = c.bad ? max(0, c.r - .2) : 0;
      return [...['g1', 'w1', 'h1', 'g2', 'h2', 'g3', 'w2'].map((n, i) => { const w = n[0] === 'w', f = n === 'w2' ? fall : 0; return [n, { x: go + f * .02, y: -.0026 * (w ? .4 : 1) * abs(sin(c.t * 5.2 + i * 1.3)) + f * f * .55, r: (w ? .007 * sin(c.t * 5 + i) : .022 * sin(c.t * 2.6 + i)) + f * .9, py: f ? .5 : 1 }]; }),
        ...['r1', 'r2', 'r1', 'r2'].slice(0, c.film || c.bad ? 4 : 2).map((n, i) => { const q = (c.t * (c.film ? .55 : .3) + i * .29) % 1 * 1.7; return [n, { x: .006 * i - .01, y: -.07 + .5 * q * q, r: q * (i % 2 ? 3 : -2.4), a: min(1, q / .08) * (1 - max(0, q - 1.1) / .6) }]; })];
    },
    letter: c => { const n = c.film ? (c.a > .75 ? 1 : 0) : floor(c.t / 3.3) % 2, hop = c.film ? max(0, 1 - abs(c.a - .75) / .16) : max(0, 1 - abs(c.t % 3.3 - .08) / .16); return [['raven', { sx: n ? -1 : 1, y: -.018 * sin(hop * PI / 2), r: (n ? -1 : 1) * .035 * max(0, sin(c.t * 2.1)) ** 6, px: .6, py: .9 }]]; },
    forest: c => { const p = min(c.a, 14) * (c.film ? .17 : .02), a = c.bad ? 1 - .9 * sm(c.r / 2.2) : 1; return [['f3', .03, .035, 2], ['f2', .055, .065, 1], ['f1', .085, .095, 0]].map(([n, x, y, i]) => [n, { x: x * p, y: -y * p - .0035 * abs(sin(c.t * 3.6 + i * 1.1)), r: .02 * sin(c.t * 3.6 + i), sx: 1 - .3 * p, sy: 1 - .3 * p, py: 1, a }]); },
    tunnel: c => { const p = min(c.a, 12) * (c.film ? .1 : .014), d = .15 * (c.film ? drop(c.a - .55) : c.bad ? drop(c.r) : 0); return [['bars', { sy: 1 + d / .188, py: 0 }], ['figs', { y: -.03 * p - .003 * abs(sin(c.t * 3.1)), sx: 1 - .22 * p, sy: 1 - .22 * p, py: 1 }]]; },
    bell: c => {
      const b = c.film ? c.a : c.ok ? c.r : 0, sw = c.film ? .14 * sin(c.a * 2.7) * min(1, c.a / .25) : c.ok ? .12 * sin(c.r * 2.5) * Math.exp(-c.r * .16) : c.bad ? 0 : .012 * sin(c.t * 1.7);
      return [['bell', { r: sw, py: .02 }], ...['d2', 'd5', 'd9', 'd8', 'd3', 'd1', 'd0', 'd6', 'd7', 'd4', 'd9b'].map((n, i) => { const q = SPR.bell[n], big = n === 'd9b', dx = big ? .5 : (q[4] + q[6] / 2 - .49) * 1.5, dy = big ? -.3 : -.22 - .12 * (i % 3), v = b * .16 + b * b * .13; return [n, { x: dx * v + .004 * sin(c.t * .9 + i), y: dy * v + .006 * sin(c.t * 1.3 + i * 2), r: .08 * sin(c.t * .8 + i), sy: 1 - (b ? .42 : .2) * (.5 + .5 * sin(c.t * (b ? 13 : 7) + i * 2)), sx: 1 + (big ? b * .12 : 0), a: 1 - sm((b - 1.8) / 1.4) }]; })];
    },
    dragon: c => { const o = c.film ? sm((c.a - 1.15) / .22) : c.bad ? sm((c.r - .3) / .35) : 0, bl = o && !c.film && (c.t % 2.9) < .13 ? .15 : 1; return o ? [['eye', { sy: .15 + .85 * o * bl, a: o }]] : []; },
    gate: c => { const o = c.film ? sm((c.a - .35) / 1.35) : c.bad ? sm((c.r - .1) / 1.7) : 0, j = (c.film || c.bad) && o < 1 ? .0008 * sin(c.t * 60) : 0; return [['dl', { sx: 1 - .72 * o, px: .035, x: j }], ['dr', { sx: 1 - .72 * o, px: .955, x: -j }]]; },
    throne: c => { const p = c.film ? c.a / 2.1 : min(1, c.a / 11); return [['who', { y: -.17 * p - .004 * abs(sin(c.t * 3.4)), r: .018 * sin(c.t * 3.4), sx: 1.25 - .3 * p, sy: 1.25 - .3 * p, py: 1, a: min(1, c.a / .35) * (c.ok ? 1 - sm(c.r / 1.4) : 1) }]]; },
    lake: c => { const o = .41 * rise(c); return [['rf', { y: -o, lo: .607 }], ['sw', { y: o, hi: .609 }]]; },
  };
  // ดาบ: 1 = จมอยู่ใต้น้ำ 0 = ขึ้นมาเต็มเล่ม
  const rise = c => (c.film ? 1 - out((c.a - .35) / 2.1) : c.bad ? sm((c.r - .1) / 1.9) : c.ok || c.r >= 0 || c.res ? 0 : 1 - out((c.a - .5) / 2.6));
  const KIND = ['dust', 'ember', 'petal', 'leaf', 'feather', 'fly', 'star', 'drop', 'rune', 'streak', 'smoke', 'orb', 'conf'];
  const SOLID = { petal: 1, leaf: 1, feather: 1, smoke: 1, conf: 1, fly: .5 };
  const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // ---------- ตัวแรเงา ----------
  const VS = 'attribute vec2 a;uniform vec4 uC;uniform vec4 uBox;varying vec2 q;void main(){vec2 p=(a-uBox.xy)/uBox.zw;q=uC.xy+a*uC.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
  // q = พิกัดบนภาพ: x 0..1, y 0..1.5
  const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const FS = `precision highp float;varying vec2 q;uniform sampler2D uTex,uMask;
uniform float uT,uGain,uPow,uIn,uK,uSw,uFw,uFl,uZap,uBr;uniform vec2 uPar,uChin,uFace;uniform vec4 uE0,uE1,uLid,uRay,uFog,uGlow,uHalo;uniform vec3 uRayC;
${NOISE}
vec2 S(vec2 p){return vec2(p.x,p.y/1.5);}
vec2 lid(vec2 p,vec4 e,vec2 h){vec2 d=p-e.xy;float s=sin(e.w),c=cos(e.w);vec2 l=vec2(d.x*c+d.y*s,-d.x*s+d.y*c);float u=l.x/(e.z*1.12);if(abs(u)>1.)return p;float ar=1.-u*u,U=-h.x*ar,L=h.y*ar,A=U-e.z*.62*ar;if(l.y<A||l.y>L)return p;
float V=mix(U,L,uK*.94),y=l.y<V?A+(l.y-A)*(U-A)/(V-A+1e-6):U+(l.y-V)*(L-U)/(L-V+1e-6);l.y=y;return e.xy+vec2(l.x*c-l.y*s,l.x*s+l.y*c);}
float shade(vec2 p,vec4 e,vec2 h){vec2 d=p-e.xy;float s=sin(e.w),c=cos(e.w);vec2 l=vec2(d.x*c+d.y*s,-d.x*s+d.y*c);float u=l.x/(e.z*1.12),ar=max(0.,1.-u*u),L=h.y*ar;return smoothstep(.0,.5,ar)*exp(-pow((l.y-L)/(e.z*.16),2.));}
float eye(vec2 p,vec4 e){vec2 d=p-e.xy;float s=sin(e.w),c=cos(e.w);vec2 l=vec2(d.x*c+d.y*s,-d.x*s+d.y*c)/e.z;return exp(-dot(l*vec2(1.1,1.9),l*vec2(1.1,1.9))*1.3)+.35*exp(-dot(l*vec2(.35,.9),l*vec2(.35,.9)));}
void main(){vec2 p=q;float soft=texture2D(uMask,S(p),4.).r;
p+=uPar*(soft-.45)*.03;
float b=.5+.5*sin(uT*1.45),br=b*b*(3.-2.*b)*uBr;
float up=smoothstep(1.5,uChin.y+.1,p.y);p.y+=br*.0065*up*mix(.35,1.,soft);
p.x-=(p.x-uChin.x)*br*.012*smoothstep(.34,.0,abs(p.y-uChin.y-.3))*soft;
vec2 pv=uChin+vec2(0.,.07);float hw=(1.-smoothstep(uChin.y-.03,uChin.y+.14,p.y))*(1.-smoothstep(.2,.42,length((p-uFace)*vec2(1.,.85))));
float an=(.014*sin(uT*.62)+.007*sin(uT*1.13+1.))*uBr-uPar.x*.012;an*=hw;vec2 r=p-pv;p=pv+vec2(r.x*cos(an)-r.y*sin(an),r.x*sin(an)+r.y*cos(an));
vec3 m=texture2D(uMask,S(p)).rgb;
float ph=dot(q,vec2(5.2,-6.4)),g=.72+.28*sin(uT*.41);
p+=vec2(sin(uT*1.3+ph)+.5*sin(uT*2.27+ph*1.7),.42*sin(uT*1.72+ph*1.3))*m.g*uSw*g*(.0095+.012*uPow);
float en=texture2D(uMask,S(p)).b;
p+=(vec2(ns(q*15.+vec2(0.,uT*1.5)),ns(q*15.+vec2(7.,uT*1.5)))-.5)*.017*en*uFw;
vec2 z=p;if(uK>.001){z=lid(p,uE0,uLid.xy);z=lid(z,uE1,uLid.zw);}
vec3 c=texture2D(uTex,S(z)).rgb;
if(uK>.001)c*=1.-.5*uK*max(shade(p,uE0,uLid.xy),shade(p,uE1,uLid.zw));
m=texture2D(uMask,S(p)).rgb;float bl=texture2D(uMask,S(p),3.).b,bg=1.-m.r;
float tr=smoothstep(.5,.95,ns(q*vec2(8.,8.)-vec2(uT*.35,uT*1.25))),pu=.5+.5*sin(uT*2.1+q.y*9.);
c+=c*m.b*(.22*pu+.75*tr)*(1.+uPow*1.5);c+=uHalo.rgb*bl*uHalo.a*(.13+.12*pu+.1*uFl*ns(vec2(uT*7.,3.)))*(1.+uPow*2.);
if(uRay.w>.0){vec2 d=q-uRay.xy+vec2(.04,.12);float a=atan(d.x,d.y),l=length(d);float ry=smoothstep(.42,.95,.62*ns(vec2(a*15.+uT*.07,uT*.09))+.38*ns(vec2(a*37.-uT*.1,4.+uT*.06))+.12);c+=uRayC*ry*exp(-l*1.25)*uRay.w*(1.-.72*m.r)*(.85+.15*sin(uT*.7));}
if(uFog.a>.0){float f=.6*ns(q*vec2(2.4,4.6)+vec2(uT*.09,uT*.02))+.4*ns(q*vec2(5.5,9.)-vec2(uT*.13,0.));f=smoothstep(.38,.85,f)*smoothstep(.35,1.45,q.y);c=mix(c,uFog.rgb*(.55+.45*f),f*uFog.a*(1.-.62*m.r));}
c*=1.+uFl*.13*(ns(vec2(uT*6.3,1.))-.5)*(.5+.5*c.r);
if(uGlow.a>.0){float k=(eye(p,uE0)+eye(p,uE1))*(1.-uK)*(.62+.38*sin(uT*1.9)+uPow);c+=uGlow.rgb*k*uGlow.a*.36;}
c+=uZap*uGlow.rgb*(.16+.5*bg);
float gp=fract(uT/6.5)*3.4-.6,gl=smoothstep(.09,.0,abs(dot(q,vec2(.8,.5))-gp)),lu=max(c.r,max(c.g,c.b));c+=c*gl*smoothstep(.42,.95,lu)*.42*m.r;
if(uPow>.0){float l=length(q-uFace-vec2(0.,.16));c+=uHalo.rgb*uPow*(.42*exp(-l*2.4)+.5*bg*exp(-pow((l-(1.-uPow)*1.5)*7.,2.)));}
c=c*uGain;c=mix(c,vec3(1.,.97,.92),uIn);gl_FragColor=vec4(c,1.);}`;
  // ฉากภารกิจ: q = พิกัดบนภาพ x 0..1, y 0..0.667   uRes = [ล้มเหลว, สำเร็จ, วินาทีหลังเผยผล, ไฟลุกแรงขึ้นไหม]
  const FQ = `precision highp float;varying vec2 q;uniform sampler2D uTex,uMask;
uniform float uT,uIn,uFw,uFl,uZap,uW,uGm,uEx,uLb;uniform vec2 uPar,uFoc;uniform vec3 uBeam;uniform vec4 uFog,uHalo,uRay,uRes,uRg;uniform vec3 uRayC;uniform sampler2D uRing;
${NOISE}
vec2 S(vec2 p){return vec2(p.x,p.y*1.5);}
void main(){vec2 p=q;float d=texture2D(uMask,S(p),2.).r;p=q+uPar*(d-.45)*.034;d=texture2D(uMask,S(p),2.).r;p=q+uPar*(d-.45)*.034;
float g=texture2D(uMask,S(p)).g;
if(uW<.0)p.x+=(sin(uT*1.5+q.y*17.+q.x*23.)+.5*sin(uT*2.7+q.y*31.))*g*g*.0042*-uW;
else if(g>.01){float k=g*uW*(.35+1.3*smoothstep(.35,.667,q.y));p+=vec2((ns(vec2(q.x*7.,q.y*52.-uT*1.1))-.5)*.016+(ns(vec2(q.x*24.+uT*.5,q.y*90.))-.5)*.006,(ns(vec2(q.x*13.+uT*.45,q.y*30.+uT*.8))-.5)*.010)*k;}
float en=texture2D(uMask,S(p)).b;p+=(vec2(ns(q*26.+vec2(0.,uT*1.7)),ns(q*26.+vec2(7.,uT*1.7)))-.5)*.011*en*uFw;
vec3 c=texture2D(uTex,S(p),uLb).rgb,m=texture2D(uMask,S(p)).rgb;m.b*=uGm;float bl=texture2D(uMask,S(p),3.5).b*uGm,far=1.-m.r,L=length((q-uFoc)*vec2(1.,1.15));
float fl=1.+uFl*.34*(ns(vec2(uT*5.7,floor(q.x*7.)*3.1))-.5)+uFl*.16*(ns(vec2(uT*13.,2.))-.5),pu=.5+.5*sin(uT*1.7+q.x*11.),out_=uRes.x*(1.-uRes.w);
c+=c*m.b*(.16*pu+.24*fl)*(1.+uRes.y*.4+uRes.x*uRes.w*1.4);c*=mix(1.,fl,m.b*.7);c+=uHalo.rgb*bl*uHalo.a*(.10+.10*fl)*(1.+uRes.y*.6+uRes.x*uRes.w*2.);
if(uRay.w>.0){vec2 e=q-uRay.xy+vec2(0.,.06);float a=atan(e.x,e.y),l=length(e),ry=smoothstep(.42,.95,.62*ns(vec2(a*13.+uT*.07,uT*.09))+.38*ns(vec2(a*31.-uT*.1,4.+uT*.06))+.12);c+=uRayC*ry*smoothstep(.03,.2,l)*exp(-l*2.6)*uRay.w*(.35+.65*far)*(1.-out_*.8);}
if(uW>.0&&g>.01){float gl=smoothstep(.72,.98,ns(vec2(q.x*95.+uT*.5,q.y*430.-uT*2.6)))*smoothstep(.45,.8,ns(vec2(q.x*9.-uT*.2,q.y*30.+uT*.4)));c+=(c*1.9+vec3(.03,.05,.07))*gl*g*.5;}
if(uRg.w>.0){vec2 e=(q+uPar*-.010-uRg.xy)/uRg.z;float l=length(e),bh=1.-smoothstep(.4,.72,m.r),a=l>.785?uT*.045:-uT*.03,k=0.;if(l<1.)k=texture2D(uRing,vec2(e.x*cos(a)-e.y*sin(a),e.x*sin(a)+e.y*cos(a))*.5+.5).r;float w=.72+.28*sin(uT*1.15+atan(e.x,e.y)*2.);c+=(vec3(1.,.76,.34)*k*w*1.15+vec3(1.,.62,.24)*(.17*exp(-l*l*1.6)+.16*exp(-pow((l-.88)*7.,2.))))*bh*uRg.w;}
float f=.6*ns(q*vec2(3.2,7.)+vec2(uT*.07,uT*.015))+.4*ns(q*vec2(8.,15.)-vec2(uT*.11,0.));f=smoothstep(.36,.86,f)*smoothstep(.12,.55,q.y)*(.4+.6*far);c=mix(c,uFog.rgb*(.42+.4*f)*(1.-.35*uRes.x),f*uFog.a*(.55+.35*uRes.x));
if(uBeam.z>.0){vec2 e=q-uBeam.xy;float l=length(e),wd=abs(uBeam.z-1.)*2.-1.,sgn=wd<0.?-1.:1.,ax=e.x*sgn;float cn=smoothstep(.24,.0,abs(e.y+.03*ax)/(ax+.02))*step(0.,ax)*smoothstep(.0,.03,ax);c+=vec3(1.,.78,.42)*cn*exp(-l*2.2/max(.12,abs(wd)))*.55*(.35+.65*far)*(1.-out_);}
if(uRes.x>.0){float k=uRes.x,lu=dot(c,vec3(.3,.55,.15));c*=1.-k*m.b*.86*(1.-uRes.w);c=mix(c,vec3(lu)*vec3(.62,.56,.72),k*.55*(1.-m.b*uRes.w));c*=1.-k*.16;
float ed=smoothstep(.18,.62,length((q-vec2(.5,.33))*vec2(.9,1.25)));c+=vec3(.30,.02,.03)*k*ed*(.75+.25*sin(uT*2.4));c+=c*vec3(.9,.25,.05)*m.b*k*uRes.w*fl;c+=uZap*vec3(.5,.55,.75)*(.25+.75*far);}
if(uRes.y>.0){float k=uRes.y,wv=exp(-pow((L-uRes.z*.55)*7.,2.))*exp(-uRes.z*.9);vec3 w=vec3(1.,.82,.5);c+=w*k*(.15*exp(-L*4.2)+.055*exp(-L*1.2))*(.5+.5*far);c+=w*wv*(.4+.45*far);c*=1.+.22*k;c=mix(c,c*vec3(1.12,1.03,.86),k);
vec2 e=q-uFoc;float a=atan(e.x,e.y),ry=smoothstep(.4,1.,ns(vec2(a*9.+uT*.12,uT*.13))+.1);c+=w*ry*smoothstep(.04,.26,L)*exp(-L*2.8)*k*.26*(.35+.65*far);}
c=mix(c,.78+.22*(1.-exp(-(c-.78)/.3)),step(.78,c));
c+=uEx*vec3(1.,.97,.9)*(.35+.65*far);
gl_FragColor=vec4(c*uIn,1.);}`;
  // วางชิ้นส่วนลงบนฉากหลัง และแถบสีเรียบ
  const SV = 'attribute vec2 a;attribute vec2 u;attribute vec3 k;varying vec2 v;varying vec3 w;varying float y;void main(){v=u;w=k;y=a.y;gl_Position=vec4(a*2.-1.,0.,1.);}', SF = 'precision mediump float;varying vec2 v;varying vec3 w;varying float y;uniform sampler2D uTex;void main(){vec4 c=texture2D(uTex,v);gl_FragColor=c*w.x*smoothstep(w.y-.004,w.y+.004,y)*smoothstep(w.z+.004,w.z-.004,y);}';
  const LV = 'attribute vec2 a;uniform vec2 uS;void main(){gl_Position=vec4(a.x/uS.x*2.-1.,1.-a.y/uS.y*2.,0.,1.);}', LF = 'precision mediump float;uniform vec4 uCol;void main(){gl_FragColor=vec4(uCol.rgb*uCol.a,uCol.a);}';
  const PV = 'attribute vec2 a;attribute vec2 u;attribute vec4 c;attribute vec4 k;uniform vec4 uC;uniform vec4 uBox;varying vec2 q,v;varying vec4 vc,vk;void main(){q=a;v=u;vc=c;vk=k;vec2 s=(a-uC.xy)/uC.zw;vec2 p=(s-uBox.xy)/uBox.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
  const PF = `precision highp float;varying vec2 q,v;varying vec4 vc,vk;uniform sampler2D uMask;uniform float uGain;
${NOISE}
void main(){float t=floor(vk.x+.5),r=length(v),a=0.;vec3 c=vc.rgb;vec2 w=v;
if(t<.5)a=exp(-r*r*5.)*(1.-smoothstep(.8,1.,r));
else if(t<1.5){a=exp(-dot(v*vec2(2.6,1.3),v*vec2(2.6,1.3))*3.2);c=mix(c,vec3(1.,.95,.8),smoothstep(.55,1.,a));a*=1.2;}
else if(t<2.5){w=v;w.x*=1.35;float d=length(vec2(w.x,w.y+.18*(1.-w.x*w.x)))-.72+.22*smoothstep(.25,.0,abs(w.x))*step(0.,w.y);a=smoothstep(.06,-.06,d);c*=.78+.34*(.5-.5*v.y)+.12*exp(-w.x*w.x*30.);}
else if(t<3.5){float h=.36*(1.-v.y*v.y),d=abs(v.x)-h*(.9+.1*sin(v.y*3.));a=smoothstep(.05,-.04,d)*step(abs(v.y),1.);c*=.72+.4*step(0.,v.x)+.5*exp(-v.x*v.x*600.);}
else if(t<4.5){float x=v.x-.12*sin(v.y*2.),h=.2*sqrt(max(0.,1.-v.y*v.y))*(.75+.25*v.y);a=smoothstep(.04,-.02,abs(x)-h)*(.82+.18*sin((v.y+abs(x)*1.4)*46.));c+=vec3(.34,.3,.5)*(exp(-x*x*900.)+.35*smoothstep(-.02,.0,abs(x)-h*.85));}
else if(t<5.5){vec2 z=vec2(abs(v.x)/max(.12,vk.z),v.y+.05);float u1=z.x*.80-z.y*.60,b1=z.x*.60+z.y*.80,u2=z.x*.62+z.y*.78,b2=-z.x*.78+z.y*.62;
float d1=abs(b1-.04*u1)-.46*sqrt(max(0.,u1))*(1.-u1*.62)*step(u1,1.05),d2=abs(b2+.05*u2)-.42*sqrt(max(0.,u2))*(1.-u2*.95)*step(u2,.82);float d=min(u1<0.?1.:d1,u2<0.?1.:d2),u=d1<d2?u1:u2,bb=d1<d2?b1:b2;
a=smoothstep(.04,-.02,d);vec3 k=mix(vec3(1.,.96,1.),c,smoothstep(.0,.55,u));k*=1.-.62*smoothstep(-.1,-.01,d);k*=1.-.3*smoothstep(.75,1.,abs(sin(bb*22./(u+.35))));k+=.55*exp(-pow((d+.055)*34.,2.))*step(.6,sin(u*34.+bb*20.));c=k;
float bd=smoothstep(.06,.02,abs(v.x))*step(abs(v.y+.02),.4);c=mix(c,vec3(.16,.08,.24),bd);a=max(a,bd);a=max(a,.2*exp(-r*r*2.6));}
else if(t<6.5){vec2 z=abs(v);a=exp(-z.x*13.)*exp(-z.y*2.6)*(1.-z.y)+exp(-z.y*13.)*exp(-z.x*2.6)*(1.-z.x)+.7*exp(-r*r*26.);a=max(0.,a);c=mix(c,vec3(1.),smoothstep(.5,1.2,a));}
else if(t<7.5){float d=length(v*vec2(1.,.92))-.66;a=.28*smoothstep(.05,-.05,d)+.85*smoothstep(.16,.0,abs(d))+1.1*exp(-dot(v-vec2(-.24,-.28),v-vec2(-.24,-.28))*42.);}
else if(t<8.5){float d=abs(r-.8),n=vk.w,s=1.;for(int i=0;i<3;i++){float an=float(i)*2.0944+n;vec2 e=vec2(cos(an),sin(an));s=min(s,abs(dot(v,e)-.36));}a=exp(-d*26.)+.8*exp(-s*30.)*step(r,.78)+.25*exp(-r*r*3.);}
else if(t<9.5){a=exp(-pow(v.y*4.2+.5*(v.x*v.x-.4),2.)*4.)*smoothstep(1.,.2,abs(v.x))*.8;}
else if(t<10.5){a=smoothstep(1.,.0,r)*(.35+.65*ns(v*2.2+vk.w))*.62;}
else if(t<11.5){a=.75*exp(-r*r*3.4)+.8*exp(-r*r*26.);c=mix(c,vec3(1.),exp(-r*r*22.));}
else{a=step(abs(v.x),.8*max(.15,abs(vk.z)))*step(abs(v.y),.5);c*=.7+.5*abs(vk.z);}
float m=texture2D(uMask,vec2(q.x,q.y/1.5)).r;a*=vc.a*(1.-(1.-vk.y)*m);gl_FragColor=vec4(c*a*uGain,a*step(1.5,t)*step(t,4.5)+a*step(9.5,t)*step(t,10.5)+a*step(11.5,t)+a*.85*step(4.5,t)*step(t,5.5));}`;

  let gl, cv, P1, P2, P3, P4, P5, B1, B2, B3, fb = null, two = false, live = null, ok = true;
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES) - 1; i >= 0; i--) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
    return { p, u, a };
  };
  function init() {
    if (gl) return true;
    if (!ok) return false;
    try {
      cv = document.createElement('canvas'); cv.className = 'lv'; cv.style.width = cv.style.height = '100%'; cv.setAttribute('aria-hidden', 'true');
      const o = { alpha: true, antialias: true, stencil: true, depth: false, premultipliedAlpha: true, powerPreference: 'default' };
      gl = cv.getContext('webgl2', o); two = !!gl; gl = gl || cv.getContext('webgl', o);
      if (!gl) throw Error(_t('ไม่มี WebGL'));
      P1 = prog(VS, FS); P2 = prog(PV, PF); P3 = prog(VS, FQ); P4 = prog(SV, SF); P5 = prog(LV, LF); fb = null; B3 = gl.createBuffer(); B1 = gl.createBuffer(); B2 = gl.createBuffer();
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (e.target === cv) fell(); });
    } catch (e) { console.warn('Live:', e.message); gl = null; ok = ++fail < 4 && !!lost.length; }
    return !!gl;
  }
  let lost = [], fail = 0;
  // เครื่องวาดหลุด: โชว์ภาพนิ่งแทน แล้วเปิดเครื่องวาดใหม่  สลับแอปแล้วหลุดเป็นเรื่องปกติ หลุดรัว ๆ ทั้งที่เปิดหน้าอยู่จึงจะเลิกใช้
  function fell() {
    const m = live, back = () => { if (!live && m?.el.isConnected) mount(m.el, m.spec, m.o); };
    stop(); gl = null; tex.clear(); cv.remove(); m?.el.classList.remove('on');
    if (document.hidden) return document.addEventListener('visibilitychange', () => setTimeout(back, 200), { once: true });
    const now = Date.now(); lost = lost.filter(t => now - t < 60000); lost.push(now); ok = lost.length < 4; setTimeout(back, 400);
  }
  // บางเครื่องหลุดโดยไม่แจ้ง ภาพจะว่างทั้งแผ่น จึงสุ่มดูสีบนจอหลังฉากขึ้นและหลังกลับจากแอปอื่น
  function blank() {
    if (gl.isContextLost()) return true; const c = new Uint8Array(4);
    return [[.5, .5], [.3, .7], [.7, .7], [.5, .85], [.5, .3], [.25, .4]].every(([x, y]) => { gl.readPixels(cv.width * x | 0, cv.height * y | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); return !(c[0] | c[1] | c[2] | c[3]); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && live) live.chk = performance.now() + 400; });

  // ---------- ภาพ ----------
  // ฉากเปลี่ยนภาพแล้ว เลขต่อท้ายกันเครื่องที่จำภาพชุดเก่าไว้
  const NEW = r => (r[1] === '-' ? '?19' : ''), src = (r, big) => `${big ? 'live' : 'story'}/${r}.webp${NEW(r)}`, msk = r => `live/${r}-m.webp${NEW(r)}`, cutt = r => `live/${r}-s.webp${NEW(r)}`;
  const pics = new Map(), tex = new Map();
  const pic = u => { if (!pics.has(u)) pics.set(u, new Promise((y, n) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => y(i)); i.onerror = () => { pics.delete(u); n(Error(u)); }; i.src = u; })); return pics.get(u); };
  const warm = (r, big = true) => { if (FACE[r]) { pic(src(r, big)).catch(() => {}); pic(msk(r)).catch(() => {}); } };
  function upload(u, img, mask) {
    const t = gl.createTexture(); let s = img;
    if (mask === true) { s = document.createElement('canvas'); s.width = s.height = 512; s.getContext('2d').drawImage(img, 0, 0, 512, 512); }
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const al = mask === 's' ? gl.RGBA : gl.RGB; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, al === gl.RGBA);
    gl.texImage2D(gl.TEXTURE_2D, 0, al, al, gl.UNSIGNED_BYTE, s); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const mip = mask === true || two; if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    tex.set(u, t); return t;
  }
  async function need(u, mask) { const i = await pic(u); if (!gl) throw Error(_t('หาย')); if (tex.has(u)) { const t = tex.get(u); tex.delete(u); tex.set(u, t); return t; } return upload(u, i, mask); }
  function trim(keep, cap = 12) { for (const [u, t] of tex) { if (tex.size <= cap) break; if (!keep.has(u)) { gl.deleteTexture(t); tex.delete(u); } } }

  // ---------- การแบ่งช่องแบบหน้าเว็บตูน ----------
  // คืนรายการ [รูปหลายเหลี่ยม 4 มุม] หน่วยพิกเซลหน้าจอ ช่องแรกคือตัวเอก
  function split(n, w, h, row) { // row = เรียงข้างกันเสมอ (หน้าแรก: เว้นกลางจอไว้ให้ตราชื่อเกม)
    if (n < 2) return [[[0, 0], [w, 0], [w, h], [0, h]]];
    const g = Math.max(3, Math.min(w, h) * .009), tall = !row && w < h * 1.02;
    const rows = tall ? ({ 2: [[1.12, [0]], [1, [1]]], 3: [[1.25, [0]], [1, [1, 2]]], 4: [[1.3, [0]], [1, [1, 2, 3]]], 5: [[.9, [1, 2]], [1.2, [0]], [.9, [3, 4]]] })[n] : [[1, n === 2 ? [0, 1] : n === 3 ? [1, 0, 2] : n === 4 ? [2, 0, 1, 3] : [3, 1, 0, 2, 4]]];
    const out = [], H = rows.reduce((s, r) => s + r[0], 0), sl = w * .035; let y = 0;
    rows.forEach(([k, ids], i) => {
      const y0 = y / H * h, y1 = (y + k) / H * h, d0 = i ? (i % 2 ? sl : -sl) : 0, d1 = i < rows.length - 1 ? ((i + 1) % 2 ? sl : -sl) : 0; y += k;
      const top = x => y0 + (i ? g / 2 : 0) + d0 * (.5 - x / w) * 2, bot = x => y1 - (i < rows.length - 1 ? g / 2 : 0) + d1 * (.5 - x / w) * 2;
      const W = ids.reduce((s, j) => s + (j ? 1 : 1.35), 0), t = Math.min((y1 - y0) * .1, w / ids.length * .22); let x = 0;
      ids.forEach((id, j) => {
        const a = x / W * w, b = (x += id ? 1 : 1.35) / W * w, la = j ? t * (j % 2 ? 1 : -1) : 0, lb = j < ids.length - 1 ? t * ((j + 1) % 2 ? 1 : -1) : 0, ga = j ? g / 2 : 0, gb = j < ids.length - 1 ? g / 2 : 0;
        const X = [a + la + ga, b + lb - gb, b - lb - gb, a - la + ga]; out[id] = [[X[0], top(X[0])], [X[1], top(X[1])], [X[2], bot(X[2])], [X[3], bot(X[3])]];
      });
    });
    return out;
  }
  // กรอบภาพ: ให้ใบหน้าอยู่ตำแหน่งที่ต้องการในช่องเสมอ
  function frame(p, r, zoom) {
    const xs = p.map(a => a[0]), ys = p.map(a => a[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, f = FACE[r], fx = (f[0][0] + f[1][0]) / 2, fy = (f[0][1] + f[1][1]) / 2 * 1.5;
    const s = Math.max(w, h / 1.5) * zoom, one = zoom < 1.2, ay = w > h * 1.15 ? .44 : one ? .3 : .36;
    const ox = Math.min(0, Math.max(w - s, w * .5 - fx * s)), oy = Math.min(0, Math.max(h - s * 1.5, h * ay - fy * s));
    return { s, x: x0 + ox, y: y0 + oy, cx: x0 + w / 2, cy: y0 + h * ay };
  }

  // ---------- อนุภาค ----------
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  function brood(r, few, set = FX[r].p) {
    const q = rnd(r.length * 7919 + r.charCodeAt(0) * 104729 + r.charCodeAt(1) * 31), out = [];
    for (const [k, mv, cols, n, size, side] of set) {
      const C = cols.split(' ').map(rgb), N = Math.max(2, Math.round(n * few));
      for (let i = 0; i < N; i++) { const front = i / N < side, near = front && i % 7 === 3 && !['smoke', 'rune', 'streak', 'fly'].includes(k); out.push({ k: KIND.indexOf(k), n: k, mv, c: C[i % C.length], s: size * (.6 + q() * .9) * (near ? 2.6 : 1), a: near ? .45 : 1, z: front ? 1 : 0, x: q(), y: q(), v: .55 + q() * .9, w: q() * 6.28, e: q(), solid: SOLID[k] || 0 }); }
    }
    return out;
  }
  const V = new Float32Array(200 * 6 * 12), QX = [-1, 1, 1, -1, -1, 1], QY = [-1, -1, 1, -1, 1, 1];
  // tall = ความสูงของฉาก (เทียบกับความกว้าง) เมื่อเป็นฉากภารกิจ
  function dots(me, r, L, t, pow, tall) {
    const f = tall ? [[9, 9], [9, 9]] : FACE[r], cx = (f[0][0] + f[1][0]) / 2, cy = (f[0][1] + f[1][1]) * .75 + .05, sin = Math.sin, cos = Math.cos, m1 = (a, b) => ((a % b) + b) % b; let n = 0;
    for (const o of L) {
      if (n >= 200) break;
      let x, y, a = o.a, s = o.s, rot = 0, flap = 1; const v = o.v;
      if (o.mv === 'rise') { const u = m1(o.y + t * v * (o.n === 'smoke' ? .035 : .085) * (1 + pow * 2), 1); y = 1.56 - u * 1.66; x = o.x * 1.1 - .05 + sin(t * v * 1.1 + o.w) * .035 + sin(u * 5 + o.w) * .04; a *= Math.min(1, u * 6) * Math.min(1, (1 - u) * 2.2); rot = o.n === 'ember' ? sin(t * v + o.w) * .7 : t * .1 * v; if (o.n === 'ember') { a *= .65 + .35 * sin(t * 6 * v + o.w); s *= 1 - u * .35; } }
      else if (o.mv === 'fall') { const u = m1(o.y + t * v * .06, 1); y = -.08 + u * 1.7; x = m1(o.x + t * .018 * v + sin(t * v * .8 + o.w) * .06, 1.16) - .08; rot = o.w + t * v * .7; flap = cos(t * v * 1.9 + o.w); a *= Math.min(1, u * 8) * Math.min(1, (1 - u) * 8); if (o.n === 'feather') { rot = .9 * sin(t * v * .9 + o.w) + o.w * .25; flap = 1; } }
      else if (o.mv === 'wind') { const u = m1(o.x + t * v * (o.n === 'streak' ? .16 : .075) * (1 + pow), 1); x = -.14 + u * 1.28; y = o.y * 1.4 + .05 + sin(u * 6.28 + o.w) * .07 + u * .12; rot = o.n === 'streak' ? .16 * sin(u * 6.28 + o.w) + .1 : o.w + t * v * 1.2; flap = cos(t * v * 2.1 + o.w); a *= Math.min(1, u * 7) * Math.min(1, (1 - u) * 7); }
      else if (o.mv === 'orbit') { const g = o.w + t * v * .16, R = .3 + o.x * .24; x = .5 + cos(g) * R; y = .82 + sin(g) * R * .9 + (o.y - .5) * .7 + sin(t * v + o.w) * .02; a *= o.n === 'rune' ? .4 + .35 * sin(t * v + o.w) : .45 + .55 * Math.abs(sin(t * v * 1.1 + o.w)); rot = o.n === 'rune' ? t * .25 * v : 0; }
      else if (o.mv === 'flit') { x = o.x + sin(t * .23 * v + o.w) * .2 + sin(t * .71 * v) * .05; y = .15 + o.y * 1.1 + cos(t * .29 * v + o.w) * .16 + sin(t * 1.7 + o.w) * .02; rot = .45 * sin(t * .5 + o.w); flap = .25 + .75 * Math.abs(sin(t * (5 + v * 2) + o.w)); }
      else { x = o.x * 1.06 - .03 + sin(t * .17 * v + o.w) * .06; y = o.y * 1.5 + cos(t * .21 * v + o.w * 2) * .06; const g = .5 + .5 * sin(t * (.8 + v) + o.w); a *= .2 + .8 * g * g; if (o.n === 'star') s *= .5 + .6 * g; }
      if (pow > 0) { const k = (1 - pow) * 1.1 * v, g = o.w; x += cos(g) * k * pow * .5; y += sin(g) * k * pow * .5; a = Math.min(1.3, a + pow * .5); s *= 1 + pow * .6; }
      if (o.z) { const g = Math.hypot(x - cx, (y - cy) * .8) / (.15 + s); a *= Math.min(1, Math.max(0, g * g * 1.25 - .55)); } // ไม่บังใบหน้า
      if (tall) { y *= tall / 1.5; s *= Math.max(.5, Math.min(1.25, 560 / me.w)); }
      const sx = o.n === 'streak' ? s : o.n === 'petal' || o.n === 'leaf' ? s * (.3 + .7 * Math.abs(flap)) : s, sy = o.n === 'streak' ? s * .3 : s, c = cos(rot), d = sin(rot);
      for (let i = 0; i < 6; i++) { const b = (n * 6 + i) * 12, X = QX[i] * sx, Y = QY[i] * sy; V[b] = x + X * c - Y * d; V[b + 1] = y + X * d + Y * c; V[b + 2] = QX[i]; V[b + 3] = QY[i]; V[b + 4] = o.c[0]; V[b + 5] = o.c[1]; V[b + 6] = o.c[2]; V[b + 7] = a; V[b + 8] = o.k; V[b + 9] = tall ? 1 : o.z; V[b + 10] = flap; V[b + 11] = o.w; }
      n++;
    }
    return n * 6;
  }

  // ---------- วาด ----------
  const ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
  function draw(me, now, still) {
    const t = still ?? (now - me.t0) / 1000, W = me.w, H = me.h, k = cv.width / W;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.stencilMask(255); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST);
    const lx = me.px += (me.tx - me.px) * .07, ly = me.py += (me.ty - me.py) * .07;
    if (me.film) return drawFilm(me, t, still, lx, ly);
    me.pan.forEach((o, i) => { if (o.tx) (o.sc ? drawScene : drawChar)(me, o, now, still, lx, ly, null, i); });
  }
  // ตัวละคร 1 ช่อง  f = จังหวะจากหนังเปิดเกม { a: วินาที, pow, zoom, T }
  function drawChar(me, o, now, still, lx, ly, f, i) {
      const t = f ? f.T : still ?? (now - me.t0) / 1000, W = me.w, H = me.h;
      const u = f ? f.a : still !== undefined ? 9 : (now - o.at) / 1000, x = FX[o.r], fc = FACE[o.r], T = t + i * 3.7;
      const pow = f ? f.pow : me.pow ? Math.max(0, 1 - Math.max(0, u - .35) / 1.7) * Math.min(1, Math.max(0, u) / .35) : 0;
      const z = (f ? f.zoom : me.zoom) * (1 + .13 * (1 - ease(u / 1.5)) + .05 * pow + .012 * Math.sin(T * .23)), F = frame(o.poly, o.r, z), dx = f ? 0 : me.pan.length > 1 ? (1 - ease(u / .8)) * W * .12 * (i % 2 ? 1 : -1) : 0;
      const C = [-(F.x + dx) / F.s, -F.y / F.s, 1 / F.s, 1 / F.s];
      // กะพริบตา
      if (still === undefined && t > o.bk + .19) { o.bk = t + (o.dbl ? .12 : 1.9 + Math.random() * 3.6); o.dbl = !o.dbl && Math.random() < .18; }
      const b = still !== undefined ? me.shut || 0 : t < o.bk ? 0 : Math.sin(Math.min(1, (t - o.bk) / .19) * Math.PI) ** .7;
      const zc = t % 5.3, zap = x.bolt && still === undefined && (zc < .07 || zc > .16 && zc < .26) ? 1 - (zc % .16) * 3 : 0;
      gl.stencilFunc(gl.ALWAYS, i + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      const p = P1, U = p.u; gl.useProgram(p.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, B1); const q = o.poly; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]]), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(p.a.a); gl.vertexAttribPointer(p.a.a, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tx); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.mk);
      gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uMask, 1); gl.uniform4f(U.uC, ...C); gl.uniform4f(U.uBox, 0, 0, W, H);
      gl.uniform1f(U.uT, T); gl.uniform1f(U.uGain, o.gain); gl.uniform1f(U.uPow, pow); gl.uniform1f(U.uIn, still !== undefined ? 0 : Math.max(0, 1 - u / .5) * .9); gl.uniform1f(U.uK, b);
      gl.uniform1f(U.uSw, x.sw || 1); gl.uniform1f(U.uFw, x.fw || .5); gl.uniform1f(U.uFl, x.fl || 0); gl.uniform1f(U.uZap, zap); gl.uniform1f(U.uBr, 1);
      gl.uniform2f(U.uPar, lx + .35 * Math.sin(T * .31), ly + .2 * Math.sin(T * .27 + 1)); gl.uniform2f(U.uChin, fc[2][0], fc[2][1] * 1.5); gl.uniform2f(U.uFace, (fc[0][0] + fc[1][0]) / 2, (fc[0][1] + fc[1][1]) * .75);
      const E = (n, e) => gl.uniform4f(n, e[0], e[1] * 1.5, e[2], e[3]); E(U.uE0, fc[0]); E(U.uE1, fc[1]); gl.uniform4f(U.uLid, fc[0][4], fc[0][5], fc[1][4], fc[1][5]);
      const col = (n, c) => gl.uniform4f(n, ...(c ? [...rgb(c[0]), c[1]] : [0, 0, 0, 0]));
      col(U.uFog, x.fog); col(U.uGlow, x.eye || (x.bolt && [x.bolt[0], 0])); col(U.uHalo, x.halo || (x.ray ? [x.ray[2], .5] : ['ffffff', .4]));
      gl.uniform4f(U.uRay, x.ray?.[0] || 0, (x.ray?.[1] || 0) * 1.5, 0, x.ray?.[3] || 0); gl.uniform3f(U.uRayC, ...rgb(x.ray?.[2] || '000000'));
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      spray(dots(me, o.r, o.bits, T, pow), i, C, W, H, o.gain);
  }
  // อนุภาค ตัดขอบตามช่อง
  function spray(n, i, C, W, H, gain) {
      if (!n) return;
      gl.stencilFunc(gl.EQUAL, i + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      const s = P2; gl.useProgram(s.p); gl.bindBuffer(gl.ARRAY_BUFFER, B2); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, n * 12), gl.DYNAMIC_DRAW);
      [['a', 2, 0], ['u', 2, 2], ['c', 4, 4], ['k', 4, 8]].forEach(([a, c, of]) => { gl.enableVertexAttribArray(s.a[a]); gl.vertexAttribPointer(s.a[a], c, gl.FLOAT, false, 48, of * 4); });
      gl.uniform1i(s.u.uMask, 1); gl.uniform4f(s.u.uC, ...C); gl.uniform4f(s.u.uBox, 0, 0, W, H); gl.uniform1f(s.u.uGain, gain);
      gl.drawArrays(gl.TRIANGLES, 0, n);
      for (const a of ['u', 'c', 'k']) if (s.a[a] !== P1.a.a) gl.disableVertexAttribArray(s.a[a]);
  }

  // ฉากภารกิจ: กล้องเคลื่อนช้า ๆ น้ำไหว ไฟวูบ แล้วเปลี่ยนแสงตามผลภารกิจ
  // วางฉากหลังกับชิ้นส่วนที่ขยับลงภาพเดียวก่อน แล้วค่อยใส่แสง น้ำ หมอก ทับทั้งภาพ
  const SB = new Float32Array(24 * 6 * 7);
  function compose(o, c, px) {
    const w = min(1800, max(600, px)), q = (w > 1500 ? 1800 : w > 1050 ? 1350 : 900);
    if (!fb || fb.w !== q) {
      if (fb) { gl.deleteFramebuffer(fb.f); gl.deleteTexture(fb.t); }
      const t = gl.createTexture(), f = gl.createFramebuffer(), h = q / 1.5; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, q, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); fb = { f, t, w: q, h };
    }
    let n = 0; const quad = (P, uv, a, lo, hi) => { for (const j of [0, 1, 2, 0, 2, 3]) { const b = n++ * 7; SB[b] = P[j][0]; SB[b + 1] = P[j][1]; SB[b + 2] = uv[j][0]; SB[b + 3] = uv[j][1]; SB[b + 4] = a; SB[b + 5] = lo; SB[b + 6] = hi; } };
    const U4 = [[0, 0], [1, 0], [1, 1], [0, 1]]; quad(U4, U4, 1, -1, 2);
    if (o.cu) for (const [k, m] of ACT[o.sc](c)) {
      const [u, v, uw, uh, x, y, w2, h2] = SPR[o.sc][k], px2 = m.px ?? .5, py = m.py ?? .5, X = x + px2 * w2 + (m.x || 0), Y = y + py * h2 + (m.y || 0), cr = cos(m.r || 0), sr = sin(m.r || 0), sx = m.sx ?? 1, sy = m.sy ?? 1;
      if ((m.a ?? 1) <= .004 || n > 130) continue;
      quad(U4.map(([a, b]) => { const ex = (a - px2) * w2 * sx * 1.5, ey = (b - py) * h2 * sy; return [X + (ex * cr - ey * sr) / 1.5, Y + ex * sr + ey * cr]; }), U4.map(([a, b]) => [u + a * uw, v + b * uh]), m.a ?? 1, m.lo ?? -1, m.hi ?? 2);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb.f); gl.viewport(0, 0, fb.w, fb.h); gl.disable(gl.STENCIL_TEST); gl.useProgram(P4.p); gl.uniform1i(P4.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ARRAY_BUFFER, B3); gl.bufferData(gl.ARRAY_BUFFER, SB.subarray(0, n * 7), gl.DYNAMIC_DRAW);
    [['a', 2, 0], ['u', 2, 2], ['k', 3, 4]].forEach(([a, c2, of]) => { gl.enableVertexAttribArray(P4.a[a]); gl.vertexAttribPointer(P4.a[a], c2, gl.FLOAT, false, 28, of * 4); });
    gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, o.tx); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.enable(gl.BLEND);
    if (n > 6) { gl.bindTexture(gl.TEXTURE_2D, o.cu); gl.drawArrays(gl.TRIANGLES, 6, n - 6); }
    for (const a of ['u', 'k']) if (P4.a[a] !== P1.a.a) gl.disableVertexAttribArray(P4.a[a]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.STENCIL_TEST);
  }
  // f = จังหวะจากหนังเปิดเกม { a: วินาทีในฉาก, d: ความยาว, T, first }
  function drawScene(me, o, now, still, lx, ly, f, id = 0) {
    const x = SCENE[o.sc], W = me.w, H = me.h, u = f ? f.a : still !== undefined ? 9 : (now - o.at) / 1000, T = f ? f.T + 20 : still ?? u + 20, smooth = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const since = me.res ? (still !== undefined ? (me.fin ? 3 : -1) : u - me.res[1]) : -1, rk = smooth(since / 1.1), bad = me.res && me.res[0] === 'bad' ? rk : 0, ok = me.res && me.res[0] === 'ok' ? rk : 0;
    const k = me.res ? 1 : f ? min(1, .08 + .92 * f.a / f.d) : 1 - (1 - Math.min(1, u / 9)) ** 2.2, C0 = { t: T, a: u, r: since, ok: !!ok, bad: !!bad, film: !!f, res: !!me.res }, hit0 = bad && since < .5 && still === undefined ? (.5 - since) * 2 : 0, hit = f ? f.hit || 0 : hit0;
    const z = (f ? (x.in ? 1.05 + .2 * k : 1.26 - .16 * k) + .09 * Math.exp(-u * 7) : x.in ? 1.04 + .13 * k : 1.18 - .12 * k) + .05 * ok * (1 - Math.exp(-since)) + .008 * Math.sin(T * .3), S0 = Math.max(W, H * 1.5) * z;
    const wide = x.hz && W > H * 1.05, s0 = x.hz ? Math.max(W, H * 1.5) * (wide ? 1.08 : 1) : S0, s = s0;
    const cm = f && x.shot || x.cam, cx = cm[0] + (cm[1] - cm[0]) * (f && x.shot ? sm(f.a / f.d * 1.25) : k) + (x.hz ? 0 : .012 * Math.sin(T * .21)), ox = Math.min(0, Math.max(W - s, W / 2 - cx * s)) + hit * Math.sin(T * 71) * 5, oy = Math.min(0, Math.max(H - s / 1.5, x.hz ? (wide ? .03 * H - .142 * s / 1.5 : 0) : H / 2 - (f && x.up ? x.up[0] + (x.up[1] - x.up[0]) * sm(f.a / f.d * 1.25) : x.cy ?? .5) * s / 1.5)) + hit * Math.cos(T * 83) * 5;
    const C = [-ox / s, -oy / s, 1 / s, 1 / s], p = P3, U = p.u, q = o.poly; if (!x.hz) compose(o, C0, s * cv.width / W); gl.useProgram(p.p);
    gl.stencilFunc(gl.ALWAYS, id + 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.bindBuffer(gl.ARRAY_BUFFER, B1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]]), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(p.a.a); gl.vertexAttribPointer(p.a.a, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.hz ? o.tx : fb.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.mk);
    gl.uniform1i(U.uTex, 0); gl.uniform1i(U.uMask, 1); gl.uniform4f(U.uC, ...C); gl.uniform4f(U.uBox, 0, 0, W, H);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.rg || o.mk); gl.uniform1i(U.uRing, 2); gl.activeTexture(gl.TEXTURE1); gl.uniform4f(U.uRg, ...(o.rg ? [x.ring[0], x.ring[1] / 1.5, x.ring[2], x.ring[3] * smooth((u - .6) / 1.6)] : [0, 0, 1, 0]));
    const zap = f ? f.zap || 0 : bad && x.zap && still === undefined && (since < .1 || since > .2 && since < .34 || since > 2.1 && since < 2.2) ? 1 : 0;
    gl.uniform1f(U.uT, T); gl.uniform1f(U.uIn, f ? (f.first ? smooth(u / .5) : 1) * (f.dim ?? 1) : still !== undefined ? 1 : smooth(u / .7)); gl.uniform1f(U.uFw, x.fw || 0); gl.uniform1f(U.uFl, x.fl || 0); gl.uniform1f(U.uZap, zap); gl.uniform1f(U.uW, x.w || 0);
    gl.uniform1f(U.uGm, o.sc === 'lake' ? 1 - rise(C0) : 1); gl.uniform1f(U.uEx, f ? f.ex || 0 : 0); gl.uniform3f(U.uBeam, x.beam?.[0] || 0, (x.beam?.[1] || 0) / 1.5, x.beam ? (T * .16) % 2 + .0001 : 0);
    if (x.hz) gl.uniform2f(U.uPar, 0, 0); else gl.uniform2f(U.uPar, lx + .7 * Math.sin(T * .24), ly + .35 * Math.sin(T * .19 + 1)); gl.uniform1f(U.uLb, x.hz ? -.7 : 0); gl.uniform2f(U.uFoc, x.foc[0], x.foc[1] / 1.5);
    const col = (n, c) => gl.uniform4f(n, ...(c ? [...rgb(c[0]), c[1]] : [0, 0, 0, 0])); col(U.uFog, x.fog); col(U.uHalo, x.halo);
    gl.uniform4f(U.uRay, x.ray?.[0] || 0, (x.ray?.[1] || 0) / 1.5, 0, x.ray?.[3] || 0); gl.uniform3f(U.uRayC, ...rgb(x.ray?.[2] || '000000')); gl.uniform4f(U.uRes, bad, ok, Math.max(0, since), x.burn ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    spray(dots(me, o.r, ok ? [...o.bits, ...o.gold] : o.bits, T, 0, H / W), id, [0, 0, 1 / W, 1 / W], W, H, f ? f.dim ?? 1 : still !== undefined ? 1 : smooth(u / 1.2) * (1 - .35 * bad));
  }

  // ---------- หนังเปิดเกม ----------
  // spec = "f:light-2.4,bridge-1.9,...,faces-2.6,lake-5" แต่ละช็อตตัดเข้าด้วยแถบเฉียงแบบหน้าเว็บตูน
  // BEAT = ความยาวเดิมที่ท่าทางและเสียงของแต่ละฉากถูกแต่งไว้ ถ้าฉากยาวกว่านี้ ทุกอย่างในฉากจะเดินช้าลงตามสัดส่วน
  const BEAT = { light: 3.1, bridge: 2.1, letter: 1.9, forest: 1.9, tunnel: 1.9, bell: 2.2, dragon: 2.2, gate: 2.1, throne: 2, faces: 2.9, lake: 5.4 };
  const WIPE = .95, CAST = ['arthur', 'merlin', 'morgana', 'assassin', 'guinevere'];
  function flat(poly, c, a) { gl.useProgram(P5.p); gl.bindBuffer(gl.ARRAY_BUFFER, B3); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...poly[0], ...poly[1], ...poly[2], ...poly[0], ...poly[2], ...poly[3]]), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(P5.a.a); gl.vertexAttribPointer(P5.a.a, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(P5.u.uS, live.w, live.h); gl.uniform4f(P5.u.uCol, ...c, a); gl.stencilFunc(gl.ALWAYS, 9, 255); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  // รูปแถบเฉียงของการตัดฉากแบบที่ k เมื่อเปิดไป q (0..1)
  function wipe(k, q, W, H, g = 0) {
    const sl = min(W, H) * .16;
    if (k % 4 === 0) { const e = -sl - g + (W + sl * 2) * q + g; return [[-W, 0], [e + sl, 0], [e - sl, H], [-W, H]]; }
    if (k % 4 === 1) { const e = H + sl + g - (H + sl * 2) * q - g; return [[0, e + sl * .6], [W, e - sl * .6], [W, H * 2], [0, H * 2]]; }
    if (k % 4 === 2) { const e = W + sl + g - (W + sl * 2) * q - g; return [[e + sl, 0], [W * 2, 0], [W * 2, H], [e - sl, H]]; }
    const w = (W / 2 + sl * 1.2) * q + g; return [[W / 2 - w + sl * q, 0], [W / 2 + w + sl * q, 0], [W / 2 + w - sl * q, H], [W / 2 - w - sl * q, H]];
  }
  function drawFilm(me, T, still, lx, ly) {
    const F = me.film, W = me.w, H = me.h, full = [[0, 0], [W, 0], [W, H], [0, H]]; T = min(T, F.end - .001);
    let i = F.shots.findIndex(x => T < x.s + x.d); while (i > 0 && !F.shots[i].on) i--;
    const cur = F.shots[i]; if (!cur.on) return; F.load?.(i);
    const shot = (x, n, poly, id) => {
      const a = (T - x.s) / x.g, last = n === F.shots.length - 1, beat = Math.exp(-a * 4) * (n ? 1 : 0);
      // ช็อตตัวละคร: คนเดียวเต็มจอ กล้องค่อย ๆ เข้าหา  หลายคนแบ่งช่องแล้วเลื่อนเข้ามาทีละคน
      if (x.cast) { const m = x.pan.length, P = m > 1 ? split(m, W, W < H ? H * .74 : H) : [poly], len = x.d, pw = x.pow ? max(0, 1 - abs(a - len * .52) / (len * .36)) : 0, inn = n % 2 === 0; if (m > 1) flat(poly, [.02, .045, .07], 1); x.pan.forEach((o, j) => { const e = m > 1 ? out((a - .05 - j * .28) / .5) : 1; if (!o.tx || e <= 0) return; const side = j % 2 ? 1 : -1; o.poly = m > 1 ? P[j].map(([X, Y]) => [X + side * W * 1.1 * (1 - e), Y]) : poly; const z = m > 1 ? 1.32 + .08 * a / len : inn ? 1.02 + .24 * a / len : 1.27 - .22 * a / len; drawChar(me, o, 0, still, lx, ly, { a: 2 + a, T: T + j * 1.7, pow: pw, zoom: z }, id + j + 1); }); return; }
      if (x.k !== 'faces') { const o = x.pan[0]; o.poly = poly; const zap = o.sc === 'light' && (a > .5 && a < .58 || a > .68 && a < .86) ? 1 : 0, slam = o.sc === 'tunnel' ? max(0, 1 - abs(a - .87) * 5) : o.sc === 'bridge' ? .22 : o.sc === 'dragon' ? sm((a - 1.15) / .2) * .35 : 0; drawScene(me, o, 0, still, lx, ly, { a, d: x.d / x.g, T, first: !n, zap, hit: beat * .22 + slam + zap * .6, ex: beat * .2 + (o.sc === 'gate' ? .10 * sm((a - .5) / 1.2) : 0) + (last ? .5 * max(0, 1 - abs(a - 1.75) * 2.6) : 0), dim: last ? 1 - .28 * sm((a - 2.3) / .8) : 1 }, id); return; }
      flat(full, [.016, .094, .106], 1);
      const P = split(5, W, H), pow = max(0, 1 - abs(a - 1.62) / .5) * .42;
      x.pan.forEach((o, j) => { const e = out((a - .05 - j * .11) / .34), side = j % 2 ? 1 : -1; if (!o.tx || e <= 0) return; o.poly = P[j].map(([X, Y]) => [X + side * W * 1.15 * (1 - e), Y]); drawChar(me, o, 0, still, lx, ly, { a: 3 + a, T: T + j, pow, zoom: 1.45 + .05 * a }, id + j + 1); });
    };
    const a = T - cur.s, q = sm(a / WIPE);
    if (i && a < WIPE && F.shots[i - 1].on) {
      shot(F.shots[i - 1], i - 1, full, 0); flat(wipe(i - 1, q, W, H, min(W, H) * .035 * (1 - q * .6)), [1, .97, .9], 1); shot(cur, i, wipe(i - 1, q, W, H), 10);
    } else shot(cur, i, full, 0);
  }


  function stop() { if (!live) return; cancelAnimationFrame(live.raf); live.ro?.disconnect(); live.io?.disconnect(); live = null; }

  const gain = r => Math.min(1.75, Math.max(.5, (.09 / FACE[r][3]) ** .4545));
  // spec: "arthur" · "merlin,nimue,gawain" (แบ่งช่อง) · ลงท้ายด้วย ! = กำลังใช้พลัง
  // o.even = ปรับความสว่างให้ใกล้กันทุกตัว (ตอนเล่นเป็นวง แสงจากจอจะได้ไม่บอกบทบาท)  o.still = หยุดภาพที่เวลา (วินาที)
  // เปลี่ยนขนาดผืนผ้าใบแล้วภาพจะถูกล้าง จึงเปลี่ยนเฉพาะเมื่อขนาดต่างจริง และต้องวาดซ้ำทันที ไม่งั้นจอวาบดำ
  const fit = me => { const w = Math.round(me.w * me.q), h = Math.round(me.h * me.q); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h; };
  function mount(el, spec, o = {}) {
    stop();
    if (!init()) return false;
    if (spec.startsWith('f:')) return mountFilm(el, spec, o);
    const sc = spec.startsWith('s:') ? spec.split(':') : null, pow = spec.endsWith('!'), ids = sc ? ['q-' + sc[1]] : spec.replace('!', '').split(',').filter(r => FACE[r]), n = ids.length; if (!n || sc && !SCENE[sc[1]]) return false;
    const still = o.still ?? (calm() ? 2.4 : undefined), big = n < 2;
    const me = live = { el, spec, o, see: true, w: 1, h: 1, t0: performance.now(), px: 0, py: 0, tx: 0, ty: 0, pow, shut: o.shut, zoom: n > 3 ? 1.75 : n > 1 ? 1.45 : 1.07, raf: 0, q: Math.min(devicePixelRatio || 1, 2) };
    if (sc && sc[2]) me.res = [sc[2], Number(sc[3]) || 0];
    me.pan = ids.map((r, i) => sc ? { r, sc: sc[1], bits: brood(r, 1, SCENE[sc[1]].p), gold: brood(r, 1, [['dust', 'rise', 'ffe6a8 fff6dc ffcf70', 34, .006, 1], ['star', 'rise', 'fff0c0', 8, .016, 1]]), poly: null, gain: 1, tx: null, at: 0 } : ({ r, bits: brood(r, n > 1 ? .55 : 1), poly: null, bk: 1.3 + i * .8 + Math.random() * .6, gain: o.even ? gain(r) : 1, tx: null, at: 0 }));
    cv.style.opacity = 0; el.append(cv);
    const size = () => { me.w = el.clientWidth || 300; me.h = el.clientHeight || 300; fit(me); split(n, me.w, me.h, !!el.closest('.hero')).forEach((p, i) => { me.pan[i].poly = p; }); if (me.pan[0].tx) draw(me, performance.now(), still); };
    const keep = new Set(ids.flatMap(r => [src(r, big), msk(r), cutt(r)]).concat('ui/runes.webp'));
    me.ready = Promise.all(me.pan.map((p, i) => Promise.all([need(src(p.r, big)), need(msk(p.r), true), p.sc && SPR[p.sc] ? need(cutt(p.r), 's') : null, p.sc && SCENE[p.sc].ring ? need('ui/runes.webp') : null]).then(([a, b, c, d]) => { if (live !== me) return; p.rg = d; p.tx = a; p.mk = b; p.cu = c; p.at = performance.now() + i * 170; if (!i) { me.t0 = performance.now(); me.chk = me.t0 + 1800; } cv.style.opacity = 1; el.classList.add('on'); if (still !== undefined) { draw(me, performance.now(), still); if (me.res) setTimeout(() => { me.fin = 1; if (live === me) draw(me, performance.now(), still); }, me.res[1] * 1000); } }))).then(() => { if (live === me) trim(keep); }).catch(() => {});
    let slow = 0, cnt = 0, prev = 0;
    const loop = now => {
      if (live !== me) return;
      if (!el.isConnected) return stop();
      if (!document.hidden && me.see) {
        draw(me, now); if (now > me.chk) { me.chk = Infinity; if (blank()) return fell(); }
        // เครื่องช้าลดความละเอียดให้เอง
        const d = now - prev; prev = now; if (d < 200) { slow += d > 26 ? 1 : 0; if (++cnt >= 50) { if (slow > 30 && me.q > .8) { me.q = Math.max(.8, me.q * .78); size(); } slow = cnt = 0; } }
      }
      me.raf = requestAnimationFrame(loop);
    };
    el.style.touchAction = 'pan-y';
    el.onpointermove = e => { const b = el.getBoundingClientRect(); me.tx = ((e.clientX - b.left) / b.width - .5) * 2; me.ty = ((e.clientY - b.top) / b.height - .5) * 1.2; };
    el.onpointerleave = el.onpointercancel = el.onpointerup = () => { me.tx = me.ty = 0; };
    me.ro = new ResizeObserver(size); me.ro.observe(el); size(); me.io = new IntersectionObserver(l => { me.see = l[l.length - 1].isIntersecting; }); me.io.observe(el);
    if (still === undefined) me.raf = requestAnimationFrame(loop);
    return true;
  }
  function mountFilm(el, spec, o = {}) {
    let s = 0; const shots = spec.slice(2).split(',').map(x => { const [k0, d] = x.split('-'), pow = k0.endsWith('!'), k = k0.replace('!', ''), who = k.split('+').filter(r => FACE[r]), y = who.length ? { k, d: +d, g: 1, s, on: false, cast: 1, pow, pan: who.map(r => ({ r, big: who.length < 3, bits: brood(r, who.length > 1 ? .5 : .9), bk: 1.2, gain: 1, tx: null })) } : { k, d: +d, g: +d / BEAT[k], s, on: false, pan: (k === 'faces' ? CAST : ['q-' + k]).map(r => k === 'faces' ? { r, bits: brood(r, .4), bk: 1, gain: 1, tx: null } : { r, sc: k, bits: brood(r, 1, SCENE[k].p), gold: [], gain: 1, tx: null }) }; s += +d; return y; });
    const me = live = { el, spec, o, see: true, w: 1, h: 1, t0: performance.now(), px: 0, py: 0, tx: 0, ty: 0, raf: 0, q: Math.min(devicePixelRatio || 1, 2), pan: [], zoom: 1, film: { shots, end: s } }, still = o.still;
    // โหลดภาพล่วงหน้า 2 ช็อต แล้วคืนหน่วยความจำของช็อตที่ผ่านไปแล้ว
    let got = -1; const get = i => { const x = shots[i]; if (!x || x.p) return x?.p; return x.p = Promise.all(x.pan.map(p => Promise.all([need(src(p.r, !!p.sc || p.big)), need(msk(p.r), true), p.sc && SPR[p.sc] ? need(cutt(p.r), 's') : null]).then(([a, b, c]) => { p.tx = a; p.mk = b; p.cu = c; }))).then(() => { x.on = true; }); };
    me.film.load = i => { if (i <= got) return; got = i; get(i + 1)?.catch(() => {}); get(i + 2)?.catch(() => {}); if (still === undefined) { const keep = new Set(shots.slice(Math.max(0, i - 1), i + 3).flatMap(x => x.pan.flatMap(p => [src(p.r, !!p.sc || p.big), msk(p.r), cutt(p.r)]))); trim(keep, 0); shots.forEach((x, j) => { if (j < i - 1 || j > i + 2) { x.on = false; x.p = null; } }); } };
    // ข้ามไปวินาทีที่ต้องการ (ใช้กับเรื่องราวที่กดข้ามฉากได้) รอภาพพร้อมก่อนค่อยเดินต่อ
    me.seek = T => { let i = shots.findIndex(x => T < x.s + x.d - .001); if (i < 0) i = shots.length - 1; const k = me.sk = (me.sk || 0) + 1, w = [i, i + 1].filter(j => shots[j] && !shots[j].on), go = () => { if (k !== me.sk || live !== me) return false; got = i - 1; me.t0 = performance.now() - T * 1000; return true; }; if (!w.length) return Promise.resolve(go()); return Promise.all(w.map(j => { shots[j].p = null; return get(j); })).then(go); };
    cv.style.opacity = 0; el.append(cv);
    const size = () => { me.w = el.clientWidth || 300; me.h = el.clientHeight || 300; fit(me); if (me.up && still === undefined) draw(me, performance.now()); };
    me.at = T => draw(me, 0, T); me.all = () => Promise.all(shots.map((_, i) => get(i)));
    me.ready = Promise.all([get(0), get(1)]).then(() => { if (live !== me) return; me.up = true; me.t0 = performance.now(); cv.style.opacity = 1; el.classList.add('on'); if (still !== undefined) return; let slow = 0, cnt = 0, prev = 0; const loop = now => { if (live !== me) return; if (!el.isConnected) return stop(); draw(me, now); if (now > me.chk) { me.chk = Infinity; if (gl.isContextLost()) return fell(); } const d = now - prev; prev = now; if (d < 200) { slow += d > 26 ? 1 : 0; if (++cnt >= 40) { if (slow > 24 && me.q > .8) { me.q = Math.max(.8, me.q * .75); size(); } slow = cnt = 0; } } me.raf = requestAnimationFrame(loop); }; me.raf = requestAnimationFrame(loop); });
    me.ro = new ResizeObserver(size); me.ro.observe(el); size(); return true;
  }
  const warmScene = k => { if (SCENE[k]) { pic(src('q-' + k, true)).catch(() => {}); pic(msk('q-' + k)).catch(() => {}); if (SPR[k]) pic(cutt('q-' + k)).catch(() => {}); } };
  const warmFilm = l => l.forEach(k => k === 'faces' ? CAST.forEach(r => warm(r, false)) : warmScene(k));
  // ภาพนิ่งของฉากภารกิจ
  const still = (k, cls = '') => `<img class="qart ${cls}" src="${src('q-' + k, false)}" alt="">`;
  // เอียงเครื่องแล้วภาพมีมิติ (เครื่องที่อนุญาตให้อ่านเซนเซอร์)
  addEventListener('deviceorientation', e => { if (live && e.gamma != null) { live.tx = Math.max(-1, Math.min(1, e.gamma / 28)); live.ty = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 40)); } });

  // ภาพนิ่งที่ใช้ระหว่างรอ และบนเครื่องที่ไม่มี WebGL
  const poster = (spec, even) => { const ids = spec.replace('!', '').split(','); return `<div class="pans n${ids.length}">${ids.map(r => `<img src="${src(r, false)}" alt="" style="object-position:${Math.round((FACE[r][0][0] + FACE[r][1][0]) * 50)}% ${ids.length > 1 ? 14 : 0}%${even ? `;filter:brightness(${gain(r).toFixed(2)})` : ''}">`).join('')}</div>`; };
  return { mount, stop, warm, warmScene, warmFilm, calm, poster, still, FACE, FX, SCENE, BEAT, get ok() { return ok; }, get can() { return init(); }, get now() { return live; } };
})();
