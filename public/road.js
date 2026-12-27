// การ์ดกลางทาง: ชื่อ คำอธิบาย หน้าตาการ์ด และจังหวะเปิดการ์ด (กติกาอยู่ใน engine.js)
const Road = (() => {
  'use strict';
  const TYPE = { aid: 'เสริม', trap: 'กับดัก', magic: 'เวท', gold: 'สมบัติ', beast: 'สัตว์เทพ' };
  // [ชื่อ, ผลของการ์ด, ลำดับในภาพ map/road.webp]
  const INFO = {
    shield: ['โล่พิทักษ์', 'ลบการ์ดล้มเหลว 1 ใบ', 0], key: ['กุญแจวิเศษ', 'กับดักทุกใบที่เปิดไม่มีผล', 14], bread: ['เสบียง', 'คนในทีมจั่วการ์ดเพิ่มคนละ 1 ใบ', 1],
    pit: ['หลุมพราง', 'นับเป็นการ์ดล้มเหลวเพิ่ม 1 ใบ แม้ไม่มีใครทรยศ', 2], fog: ['หมอกหนา', 'ไม่มีใครรู้ว่ามีการ์ดล้มเหลวกี่ใบ', 3], net: ['ตาข่าย', 'สุ่ม 1 คนในทีมให้พักภารกิจหน้า', 4],
    rust: ['สนิมต้องสาป', 'โล่ จอก และกุญแจใช้ไม่ได้ ภารกิจนี้อดหีบสมบัติ', 15],
    seal: ['ผนึกเวท', 'การ์ดกลางทางใบอื่นไม่มีผล', 5], mirror: ['กระจกกลับด้าน', 'โล่กลายเป็นหลุมพราง หลุมพรางกลายเป็นโล่', 6], wind: ['ลมเปลี่ยนทิศ', 'สุ่มผู้นำคนใหม่ในภารกิจหน้า', 7], snare: ['บ่วงจับสัตว์', 'ถ้ามีคนในทีมซ่อนสัตว์เทพ สัตว์จะมาเป็นของคุณ', 16],
    grail: ['จอกศักดิ์สิทธิ์', 'ลบการ์ดล้มเหลวได้ถึง 2 ใบ', 8], lamp: ['ตะเกียงวิญญาณ', 'เผยชื่อคนวางการ์ดทุกใบที่เปิด', 9], blade: ['ดาบต้องสาป', 'การ์ดล้มเหลวทุกใบนับสองเท่า', 10], crown: ['มงกุฎทองคำ', 'คนวางได้เป็นผู้นำภารกิจหน้า', 11],
  };
  // สัตว์เทพ (ภาพ map/beast.webp แถวละ 4): ไข่ → ลูกสัตว์ → ร่างเทพ  เลขท้าย = สายพันธุ์
  const SP = ['มังกรทอง', 'ฟีนิกซ์', 'จิ้งจอกเก้าหาง'], BABY = ['ลูกมังกรทอง', 'ลูกฟีนิกซ์', 'ลูกจิ้งจอกเทพ'], BEAST = {};
  SP.forEach((n, i) => { BEAST['egg' + i] = ['ไข่สัตว์เทพ', 'จะฟักเองก่อนภารกิจหน้า', 0]; BEAST['cub' + i] = [BABY[i], 'การ์ดกลางทางใบอื่นทุกใบไม่มีผล รวมสมบัติ', 1 + i]; BEAST['god' + i] = [n, 'สั่งผลภารกิจได้เลย ว่าจะสำเร็จหรือล้มเหลว', 5 + i]; });
  const I = k => INFO[k] || BEAST[k];
  // ดินแดนสัตว์เทพ ตามเลขภารกิจ: [ชื่อ, เรื่องเล่า, สีแสงปากทาง]
  const LAND = { 3: ['วงหินสัตว์เทพ', 'ผู้เฝ้าป่าปิดรังนี้ไว้ตั้งแต่กษัตริย์องค์แรก คืนนี้ดาบจมน้ำ วงหินจึงเปิดออกเอง', '120,235,255'], 6: ['รังใต้ถ้ำมังกร', 'มังกรเฒ่านอนทับรังสัตว์เทพไว้ทั้งชีวิต ทางเข้าแคบ คนที่ใจถึงที่สุดเท่านั้นที่ได้เข้าก่อน', '255,170,70'] };
  let size = 0; // จำนวนคนในโต๊ะ ใช้บอกโอกาสจั่ว (โต๊ะเล็กกับโต๊ะใหญ่ใช้กองไม่เหมือนกัน)
  const eggs = () => `${Math.round(Engine.EGG[0] * 100)}–${Math.round(Engine.EGG[2] * 100)}%`;
  // ชุดการ์ดของระดับที่กำลังเล่น (0 ง่าย 1 ปานกลาง 2 ครบ) คู่มือ เรทจั่ว และของดรอปแสดงเฉพาะที่มีจริงในเกมนั้น
  let pk = 2, len = 5; const keys = () => Object.keys(INFO).filter(k => Engine.PACK[pk].includes(k) || Engine.LOOT[pk].includes(k) || k === 'snare' && pk > 1), kind = k => Engine.kindOf(k);
  const at4 = i => `<i class="em" style="background-position:${(i % 4 * 100 / 3).toFixed(2)}% ${(Math.floor(i / 4) * 25).toFixed(2)}%"></i>`, beast = i => `<i class="em be" style="background-position:${(i % 4 * 100 / 3).toFixed(2)}% ${i > 3 ? 100 : 0}%"></i>`, pic = k => (INFO[k] ? at4(INFO[k][2]) : beast(BEAST[k][2])), chest = `<div class="chest">${at4(12)}${at4(13)}</div>`;
  // แถวในมือ (กดเลือกได้) และแถวในคู่มือ
  const RATE = k => { const w = { ...Engine.mix(size || 8, pk, len), ...(pk > 1 ? { snare: 2 } : {}) }, t = Object.values(w).reduce((a, b) => a + b, 0); return w[k] ? Math.round(w[k] / t * 100) : 0; };
  // ของที่ดรอปในแมพ s: แถวไอคอนพร้อมเปอร์เซ็นต์
  // ไอคอนของดรอปแบบย่อสำหรับป้ายบนแผนที่ เรียงจากเรทสูงไปต่ำ
  const mini = s => { const d = Engine.dropOf(s, pk); return d ? d.sort((a, b) => b[0] - a[0]).slice(0, 2).map(([v, k]) => `<span class="dp">${pic(k)}${v}%</span>`).join('') : ''; };
  const drops = s => { const d = Engine.dropOf(s, pk); return d ? `<div class="drops">${d.sort((a, b) => b[0] - a[0]).map(([v, k]) => `<span>${pic(k)}<b>${v}%</b><small>${I(k)[0]}</small></span>`).join('')}</div>` : ''; };
  const row = (k, at = '') => `<${at ? 'button' : 'div'} class="rw ${kind(k)}" ${at}>${pic(k)}<span><b>${I(k)[0]}</b><em>${TYPE[kind(k)]}</em><small>${I(k)[1]}${!at && RATE(k) ? ` (จั่วได้ ${RATE(k)}%)` : ''}</small></span></${at ? 'button' : 'div'}>`;
  const face = k => `<div class="rf ${kind(k)}"><em>${TYPE[kind(k)]}</em>${pic(k)}<b>${I(k)[0]}</b></div>`;
  // การ์ดใบเล็กที่กดได้ (ในมือ บนชั้นร้านค้า) และช่องอ่านผลของใบที่เลือก
  const tile = (k, at, tag = '') => `<button class="tl" ${at}><span class="rf ${kind(k)}"><em>${TYPE[kind(k)]}</em>${pic(k)}<b>${I(k)[0]}</b></span>${tag}</button>`;
  const read = (k, none) => `<p class="rd1" data-k="rd-${k || ''}">${k ? `<b>${I(k)[0]}</b> ${I(k)[1]}` : none}</p>`;
  const purse = (H, u, on) => H.map((k, j) => { const w = Engine.worth(k); return tile(k, `id="py${j}" data-a="pay" data-v="${j}" aria-pressed="${u.pay.includes(j)}" ${on && w ? '' : 'disabled'} aria-label="จ่ายด้วย ${I(k)[0]}"`, w > 1 ? '<i class="pr x2">มีค่า 2 ใบ</i>' : w ? '' : '<i class="pr x2">ใช้จ่ายไม่ได้</i>'); }).join('') || '<p>ไม่มีการ์ดเลย</p>';
  // แย่งสิทธิ์เข้าดินแดนสัตว์เทพ: ยื่นการ์ดกี่ใบก็ได้ คนยื่นมากสุดได้เข้าแน่นอน
  function gate(v, u, left) {
    const { p, pv } = v, H = pv.hand, L = LAND[p.R], val = u.pay.reduce((a, j) => a + Engine.worth(H[j]), 0), cub = H.find(k => /^cub/.test(k));
    return `<div class="full land l${p.R}" role="dialog" aria-modal="true" aria-label="${L[0]}"><div class="hide shop gate"><h2>${L[0]}</h2><p class="lore">${L[1]}</p><div class="nestling">${beast(0)}</div>
<h3>ยื่นการ์ดแย่งสิทธิ์เข้า</h3><div class="purse">${purse(H, u, true)}</div><p>${cub ? `<b>${I(cub)[0]}ของคุณจะกลายเป็นร่างเทพ ถ้าได้เข้าที่นี่</b> ` : ''}ยื่นมากสุด ${p.gate.m} คนได้ไปแน่นอน แพ้ได้การ์ดคืน ยิ่งทั้งโต๊ะแย่งกัน ยิ่งมีโอกาสเจอไข่ (${eggs()})</p><button class="btn wide" id="b-bid" data-a="bid" ${val ? '' : 'disabled'}>${val ? `แย่งเข้าด้วย ${val} ใบ` : 'เลือกการ์ดที่จะยื่น'}</button><button class="btn alt wide" id="b-nobid" data-a="nobid">ไม่แย่งรอบนี้</button>${left}</div></div>`;
  }
  // ผลจากรัง: ได้ไข่ วิวัฒนาการ หรือรังว่าง (ทั้งโต๊ะรู้แค่ว่าเกิดขึ้น ไม่รู้ว่าเป็นของใคร)
  function nest(x) {
    const T = x.evo ? 'สัตว์เทพวิวัฒนาการแล้ว' : x.egg ? 'พบไข่สัตว์เทพ' : 'รังว่างเปล่า';
    const D = x.evo ? `มี${x.evo > 1 ? ` ${x.evo} คน` : 'ใครบางคน'}ในทีมซ่อนร่างเทพไว้${x.egg ? ' และอีกคนได้ไข่ใบใหม่' : ''} ระวังให้ดี ร่างเทพสั่งผลภารกิจได้` : x.egg ? 'หนึ่งในทีมซ่อนไข่ไว้ใต้ผ้าคลุม และไม่ยอมบอกใคร' : 'แม่สัตว์เทพย้ายรังไปแล้ว ทีมเก็บของวิเศษในรังมาได้คนละใบ';
    return `<div class="nestling nbig ${x.evo ? 'evo' : x.egg ? 'has' : 'none'}">${beast(0)}${x.evo ? beast(4) : ''}</div><h2>${T}</h2><p>${D}</p>`;
  }
  // ร้านค้าประมูล: เลือกของ 1 ใบ แล้วเลือกการ์ดในมือที่จะจ่าย
  function shop(v, u, left) {
    const { p, pv } = v, S = p.shop.c, H = pv.hand, c = S[u.g], cost = c && Engine.PRICE[c], val = u.pay.reduce((a, j) => a + Engine.worth(H[j]), 0);
    return `<div class="full" role="dialog" aria-modal="true" aria-label="ร้านค้าประมูล"><div class="hide shop"><h2>ร้านค้ากลางคืน</h2><p class="lore">พ่อค้าแดนภูตไม่รับเหรียญ รับแต่ของวิเศษ</p><div class="shelf">${S.map((k, i) => tile(k, `id="wr${i}" data-a="ware" data-v="${i}" aria-pressed="${u.g === i}" aria-label="${INFO[k][0]} ราคา ${Engine.PRICE[k]} ใบ"`, `<i class="pr">${Engine.PRICE[k]} ใบ</i>`)).join('')}</div>${read(c, 'แตะการ์ดที่อยากได้ แล้วจ่ายด้วยการ์ดในมือ')}
<h3>การ์ดในมือ ${H.length} ใบ</h3><div class="purse">${purse(H, u, c)}</div>
<p>${c ? `จ่ายแล้ว ${val} จากขั้นต่ำ ${cost} ใบ ถ้ามีคนยื่นใบเดียวกัน คนจ่ายมากกว่าได้ไป แพ้ก็ได้การ์ดคืน` : 'ยื่นราคาลับพร้อมกันทั้งโต๊ะ ไม่มีใครรู้ว่าใครซื้อ'}</p><button class="btn wide" id="b-bid" data-a="bid" ${c && val >= cost ? '' : 'disabled'}>${c && val >= cost ? `ยื่นประมูลด้วย ${val} ใบ` : 'ยื่นประมูล'}</button><button class="btn alt wide" id="b-nobid" data-a="nobid">ไม่ซื้อรอบนี้</button>${left}</div></div>`;
  }
  // ดูการ์ดในมือได้ทุกเมื่อ และรู้ผลประมูลจากตรงนี้
  function mine(pv, open, back) {
    const d = pv.deal, H = pv.hand;
    return `<div class="full" role="dialog" aria-modal="true" aria-label="การ์ดของฉัน"><div class="hide draw">${open ? `<h2>การ์ดของฉัน</h2>${lostBeast(pv.snag)}${d ? `<div class="got">${d.ok ? `ประมูลได้ ${INFO[d.c][0]}` : `มีคนจ่ายมากกว่า ไม่ได้ ${INFO[d.c][0]} การ์ดยังอยู่ครบ`}</div>` : ''}<div class="hand">${H.map(k => row(k)).join('') || '<p>ยังไม่มีการ์ด</p>'}</div><button class="btn wide" id="b-x" data-a="close">ปิด</button>` : `<h2>การ์ดของฉัน</h2><button class="cardback" id="dk" data-a="flipMine" aria-label="แตะเพื่อเปิดดู">${back}</button><p>บังจอ แล้วแตะการ์ด</p><button class="link" id="b-x" data-a="close">ปิด</button>`}</div></div>`;
  }
  const STEP = 1.5, at = i => .7 + i * STEP, lead = x => (x && x.rd && x.rd.c.length ? 1.05 + x.rd.c.length * STEP + (x.rd.c.some(k => /^god/.test(k)) ? 1.1 : 0) : 0); // วินาทีที่ใช้เปิดการ์ดกลางทางก่อนนับการ์ดภารกิจ
  // ฉากเปิดการ์ดกลางทาง
  function show(p, x, back, esc) {
    const { rd } = x, T = lead(x); if (!T) return '';
    const dud = i => rd.off && rd.off[i], say = (k, i) => (dud(i) ? (rd.x ? 'ถูกผนึก ไม่มีผล' : k === 'key' ? 'สนิมกัดจนใช้ไม่ได้' : k === 'rust' ? 'ถูกกุญแจแก้ไปแล้ว' : kind(k) === 'trap' ? 'ถูกปลดแล้ว ไม่มีผล' : 'โดนสนิมขัดขวาง ไม่มีผล') : k === 'net' && rd.hurt >= 0 ? `${esc(p.P[rd.hurt].n)} พักภารกิจหน้า` : k === 'crown' && rd.heir >= 0 ? `${esc(p.P[rd.heir].n)} เป็นผู้นำภารกิจหน้า` : /^god/.test(k) ? (rd.will < 0 ? 'สั่งสวนกัน จึงหักล้างกันเอง' : `สั่งให้ภารกิจ${rd.will ? 'สำเร็จ' : 'ล้มเหลว'}`) : I(k)[1]);
    return `<div class="rdx" style="--o:${(T - .3).toFixed(2)}s"><i>มีคนวางการ์ดกลางทาง ${rd.n} ใบ${rd.n > rd.c.length ? ` เปิด ${rd.c.length} ใบ` : ''}</i><div class="rl">${rd.c.map((k, i) => `<div class="rcx ${dud(i) ? 'void' : ''}" style="--t:${at(i).toFixed(2)}s"><div class="tn">${back}${face(k)}</div><p>${say(k, i)}${rd.by ? `<b>${esc(p.P[rd.by[i]].n)} เป็นคนวาง</b>` : ''}</p></div>`).join('')}</div></div>`;
  }
  const fx = (x, team) => (x.rd ? x.rd.c.map((k, i) => ({ t: +(at(i) + .3).toFixed(2), k: x.rd.m ? { shield: 'pit', pit: 'shield' }[k] || k : k, off: x.rd.off?.[i] ? 1 : 0, who: k === 'net' ? team.indexOf(x.rd.hurt) : -1, ...(/^god/.test(k) ? { ok: x.rd.will } : {}) })) : []);
  // ข้อความสรุปในแผงผลและบันทึก
  function text(p, x, esc) {
    const r = x.rd; if (!r) return '';
    if (!r.n) return x.fl ? 'ร่างเทพพลิกผลภารกิจ' : 'ไม่มีใครวางการ์ดกลางทาง';
    const a = [`การ์ดกลางทางที่เปิด: ${r.c.map((k, i) => I(k)[0] + (r.off?.[i] ? ' (ไม่มีผล)' : '') + (r.by ? ` ของ ${esc(p.P[r.by[i]].n)}` : '')).join(', ')} (มีคนวาง ${r.n} ใบ)`];
    if (r.g > 0) a.push(`ลบการ์ดล้มเหลวไป ${r.g} ใบ`); if (r.pg > 0) a.push('โล่กันหลุมพรางไว้ได้'); if (r.d > 0) a.push(`นับการ์ดล้มเหลวเพิ่มอีก ${r.d}`); if (r.nb && x.ok) a.push('สนิมกัดหีบสมบัติจนเปิดไม่ได้'); if (x.fl) a.push('ร่างเทพพลิกผลภารกิจ');
    if (r.hurt >= 0) a.push(`${esc(p.P[r.hurt].n)} ติดตาข่าย พักภารกิจหน้า`);
    return a.filter(Boolean).join(' ');
  }
  // จั่วการ์ดต้นภารกิจ: คว่ำไว้ก่อน แตะแล้วค่อยเห็น
  // ไข่ที่ฟักแล้วและลูกสัตว์ที่กลายเป็นร่างเทพ โชว์เป็นใบเดียวพร้อมเอฟเฟกต์
  const grown = got => got.filter((k, i) => !(/^(egg|cub)/.test(k) && got.slice(i + 1).some(q => /^(cub|god)/.test(q))));
  const bigDraw = (k, won) => { const g = /^god/.test(k), n = +k[3]; if (won) return `<div class="full" role="dialog" aria-modal="true" aria-label="${I(k)[0]}"><div class="hide draw grow ${g ? 'god' : ''}"><h2>บ่วงของคุณจับได้</h2><div class="hatch won">${beast(BEAST[k][2])}</div><div class="late" style="--d:.5s"><b>${I(k)[0]}</b><p>${I(k)[1]}</p><p class="dim">เจ้าของเดิมรู้แค่ว่าสัตว์หายไป ไม่รู้ว่าใครเอาไป</p></div><button class="btn wide" id="b-dr" data-a="drawn">ซ่อนไว้ใต้ผ้าคลุม</button></div></div>`; return `<div class="full" role="dialog" aria-modal="true" aria-label="${I(k)[0]}"><div class="hide draw grow ${g ? 'god' : ''}"><h2 class="late" style="--d:1.7s">${g ? 'วิวัฒนาการเป็นร่างเทพ' : 'ไข่ฟักแล้ว'}</h2><div class="hatch">${beast(g ? 1 + n : 0)}${beast(4)}${beast(g ? 5 + n : 1 + n)}</div><div class="late" style="--d:1.9s"><b>${I(k)[0]}</b><p>${I(k)[1]}</p><p class="dim">${g ? 'วางบนเส้นทางเมื่อไรก็ได้ตอนที่คุณไม่ได้ไปภารกิจ แล้วเลือกผลเอง' : 'พาเข้าดินแดนสัตว์เทพอีกครั้ง จะกลายเป็นร่างเทพ'}</p></div><button class="btn wide" id="b-dr" data-a="drawn">ซ่อนไว้ใต้ผ้าคลุม</button></div></div>`; };
  const lostBeast = s => (s?.lost ? `<div class="got">${I(s.lost)[0]}ของคุณถูกบ่วงจับไปแล้ว</div>` : '');
  const drawBox = (got0, open, back, snag) => { const got = grown(got0), b = got.find(k => /^(cub|god)/.test(k)), won = b && snag?.got && b.slice(3) === snag.got.slice(3); return open && b ? bigDraw(b, won && b === snag.got) + (got.length > 1 ? `<div class="alsogot">และได้ ${got.filter(k => k !== b).map(k => I(k)[0]).join(', ')}</div>` : '') : drawBox1(got, open, back, snag); };
  const drawBox1 = (got, open, back, snag) => `<div class="full" role="dialog" aria-modal="true" aria-label="จั่วการ์ด"><div class="hide draw">${open ? `<h2>${got.some(k => kind(k) === 'gold') ? 'คุณได้สมบัติ' : 'การ์ดใหม่ของคุณ'}</h2>${lostBeast(snag)}<div class="rl up">${got.map((k, i) => `<div class="rcx" data-n="${got.length}" style="--t:${(.1 + i * .28).toFixed(2)}s"><div class="tn">${back}${face(k)}</div><p>${I(k)[1]}</p></div>`).join('')}</div><p>ใช้ได้เมื่อคุณไม่ได้อยู่ในทีมภารกิจ</p><button class="btn wide" id="b-dr" data-a="drawn">เก็บเข้ามือ</button>` : `<h2>จั่วการ์ด${got.length > 1 ? ` ${got.length} ใบ` : ''}</h2><button class="cardback deck" id="dk" data-a="flipDraw" aria-label="แตะเพื่อเปิดการ์ด"><i>${back}</i><i>${back}</i>${back}</button><p>บังจอ แล้วแตะกองการ์ด</p>`}</div></div>`;
  return { set n(v) { size = v; }, set pk(v) { pk = v; }, set len(v) { len = v > 5 ? 10 : 5; }, get KEYS() { return keys(); }, eggs, drops, mini, drawBox, gate, nest, LAND, beast, I, chest, tile, read, shop, mine, INFO, TYPE, kind, pic, row, face, lead, at, show, fx, text };
})();
