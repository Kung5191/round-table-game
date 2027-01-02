// การ์ดกลางทาง: ชื่อ คำอธิบาย หน้าตาการ์ด และจังหวะเปิดการ์ด (กติกาอยู่ใน engine.js)
const Road = (() => {
  'use strict';
  const TYPE = { aid: _t('เสริม'), trap: _t('กับดัก'), magic: _t('เวท'), gold: _t('สมบัติ'), beast: _t('สัตว์เทพ') };
  // [ชื่อ, ผลของการ์ด, ลำดับในภาพ map/road.webp]
  const INFO = {
    shield: [_t('โล่พิทักษ์'), _t('ลบการ์ดล้มเหลว 1 ใบ'), 0], key: [_t('กุญแจวิเศษ'), _t('กับดักทุกใบไม่มีผล'), 14], bread: [_t('เสบียง'), _t('คนในทีมจั่วการ์ดเพิ่มคนละ 1 ใบ'), 1],
    pit: [_t('หลุมพราง'), _t('นับเป็นการ์ดล้มเหลวเพิ่ม 1 ใบ แม้ไม่มีใครทรยศ'), 2], fog: [_t('หมอกหนา'), _t('ไม่มีใครรู้ว่ามีการ์ดล้มเหลวกี่ใบ'), 3], net: [_t('ตาข่าย'), _t('สุ่ม 1 คนในทีมให้พักภารกิจหน้า'), 4],
    rust: [_t('สนิมต้องสาป'), _t('โล่ จอก และกุญแจใช้ไม่ได้ ภารกิจนี้อดหีบสมบัติ'), 15],
    seal: [_t('ผนึกเวท'), _t('การ์ดกลางทางใบอื่นไม่มีผล'), 5], mirror: [_t('กระจกกลับด้าน'), _t('โล่กลายเป็นหลุมพราง หลุมพรางกลายเป็นโล่'), 6], wind: [_t('ลมเปลี่ยนทิศ'), _t('สุ่มผู้นำคนใหม่ในภารกิจหน้า'), 7], snare: [_t('บ่วงจับสัตว์'), _t('ถ้ามีคนในทีมซ่อนสัตว์เทพ สัตว์จะมาเป็นของคุณ'), 16],
    grail: [_t('จอกศักดิ์สิทธิ์'), _t('ลบการ์ดล้มเหลวได้ถึง 2 ใบ'), 8], lamp: [_t('ตะเกียงวิญญาณ'), _t('เผยชื่อคนวางการ์ดทุกใบ'), 9], blade: [_t('ดาบต้องสาป'), _t('การ์ดล้มเหลวทุกใบนับสองเท่า'), 10], crown: [_t('มงกุฎทองคำ'), _t('คนวางได้เป็นผู้นำภารกิจหน้า'), 11],
  };
  // สัตว์เทพที่ขยับได้บนหน้าเว็บ: ท่าต่าง ๆ อยู่ใน awe.css (.kb-*) กรอบเป็นสี่เหลี่ยมจัตุรัส เท้าอยู่ขอบล่าง
  const spr = (nm, how) => { const [w, h, g, t, l, r] = Duel.KB[nm], bh = 1 - g - t, hs = Math.min(.98, 1.16 / ((r - l) * w / (bh * h))), H = hs / bh, W = H * w / h, p = v => (v * 100).toFixed(1) + '%'; return `<i class="kb kb-${how} n-${nm}" aria-hidden="true" style="width:${p(W)};height:${p(H)};left:${p(.5 - (l + r) / 2 * W)};bottom:${p(.01 - g * H)};background-image:url(map/kb-${nm}.webp)"></i>`; };
  // สัตว์เทพ (ภาพ map/beast.webp แถวละ 4): ไข่ → ลูกสัตว์ → ร่างเทพ  เลขท้าย = สายพันธุ์
  const SP = [_t('มังกรทอง'), _t('ฟีนิกซ์'), _t('จิ้งจอกเก้าหาง')], BABY = [_t('ลูกมังกรทอง'), _t('ลูกฟีนิกซ์'), _t('ลูกจิ้งจอกเทพ')], BEAST = {};
  SP.forEach((n, i) => { BEAST['egg' + i] = [_t('ไข่สัตว์เทพ'), _t('จะฟักเองก่อนภารกิจหน้า'), 0]; BEAST['cub' + i] = [BABY[i], _t('การ์ดกลางทางใบอื่นทุกใบไม่มีผล รวมสมบัติ'), 1 + i]; BEAST['god' + i] = [n, _t('สั่งผลภารกิจได้เลย ว่าจะสำเร็จหรือล้มเหลว'), 5 + i]; });
  const I = k => INFO[k] || BEAST[k];
  // ดินแดนสัตว์เทพ ตามเลขภารกิจ: [ชื่อ, เรื่องเล่า, สีแสงปากทาง]
  const LAND = { 3: [_t('วงหินสัตว์เทพ'), _t('ผู้เฝ้าป่าปิดรังนี้ไว้ตั้งแต่กษัตริย์องค์แรก คืนนี้ดาบจมน้ำ วงหินจึงเปิดออกเอง'), '120,235,255'], 6: [_t('รังใต้ถ้ำมังกร'), _t('มังกรเฒ่านอนทับรังสัตว์เทพไว้ทั้งชีวิต ทางเข้าแคบ คนที่ใจถึงที่สุดเท่านั้นที่ได้เข้าก่อน'), '255,170,70'] };
  let size = 0; // จำนวนคนในโต๊ะ ใช้บอกโอกาสจั่ว (โต๊ะเล็กกับโต๊ะใหญ่ใช้กองไม่เหมือนกัน)
  const eggs = () => `${Math.round(Engine.EGG[0] * 100)}–${Math.round(Engine.EGG[2] * 100)}%`;
  // ชุดการ์ดของระดับที่กำลังเล่น (0 ง่าย 1 ปานกลาง 2 ครบ) คู่มือ เรทจั่ว และของดรอปแสดงเฉพาะที่มีจริงในเกมนั้น
  let pk = 2, len = 5; const keys = () => Object.keys(INFO).filter(k => Engine.PACK[pk].includes(k) || Engine.LOOT[pk].includes(k) || k === 'snare' && pk > 1), kind = k => Engine.kindOf(k);
  const at4 = i => `<i class="em" style="background-position:${(i % 4 * 100 / 3).toFixed(2)}% ${(Math.floor(i / 4) * 25).toFixed(2)}%"></i>`, beast = i => `<i class="em be" style="background-position:${(i % 4 * 100 / 3).toFixed(2)}% ${i > 3 ? 100 : 0}%"></i>`, pic = k => (INFO[k] ? at4(INFO[k][2]) : beast(BEAST[k][2])), chest = `<div class="chest">${at4(12)}${at4(13)}</div>`;
  // แถวในมือ (กดเลือกได้) และแถวในคู่มือ
  const RATE = k => { const w = { ...Engine.mix(size || 8, pk, len), ...(pk > 1 ? { snare: 4 } : {}) }, t = Object.values(w).reduce((a, b) => a + b, 0); return w[k] ? Math.round(w[k] / t * 100) : 0; };
  // ของที่ดรอปในแมพ s: แถวไอคอนพร้อมเปอร์เซ็นต์
  // ไอคอนของดรอปแบบย่อสำหรับป้ายบนแผนที่ เรียงจากเรทสูงไปต่ำ
  const mini = s => { const d = Engine.dropOf(s, pk); return d ? d.sort((a, b) => b[0] - a[0]).slice(0, 2).map(([v, k]) => `<span class="dp">${pic(k)}${v}%</span>`).join('') : ''; };
  const drops = s => { const d = Engine.dropOf(s, pk); return d ? `<div class="drops">${d.sort((a, b) => b[0] - a[0]).map(([v, k]) => `<span>${pic(k)}<b>${v}%</b><small>${I(k)[0]}</small></span>`).join('')}</div>` : ''; };
  const row = (k, at = '', more = '') => `<${at ? 'button' : 'div'} class="rw ${kind(k)}" ${at}>${pic(k)}<span><b>${I(k)[0]}</b><em>${TYPE[kind(k)]}</em><small>${I(k)[1]}${!at && RATE(k) ? _t` (จั่วได้ ${RATE(k)}%)` : ''}</small>${more}</span></${at ? 'button' : 'div'}>`;
  const face = k => `<div class="rf ${kind(k)}"><em>${TYPE[kind(k)]}</em>${pic(k)}<b>${I(k)[0]}</b></div>`;
  // การ์ดใบเล็กที่กดได้ (ในมือ บนชั้นร้านค้า) และช่องอ่านผลของใบที่เลือก
  const tile = (k, at, tag = '') => `<button class="tl" ${at}><span class="rf ${kind(k)}"><em>${TYPE[kind(k)]}</em>${pic(k)}<b>${I(k)[0]}</b></span>${tag}</button>`;
  // ผลของการ์ด ต่อด้วยตัวอย่างการใช้จากคู่มือ
  const exam = k => { const e = typeof Codex !== 'undefined' && Codex.CARD[k.replace(/\d$/, '')]?.ex; return e ? `<p class="exm"><i>${_t('ตัวอย่างการใช้')}</i> ${e}</p>` : ''; };
  const read = (k, none) => (k ? `<div class="rd2" data-k="rd-${k}"><b>${I(k)[0]}</b> ${I(k)[1]}${exam(k)}</div>` : `<p class="rd1" data-k="rd-">${none}</p>`);
  const purse = (H, u, on) => H.map((k, j) => { const w = Engine.worth(k); return tile(k, _t`id="py${j}" data-a="pay" data-v="${j}" aria-pressed="${u.pay.includes(j)}" ${on && w ? '' : 'disabled'} aria-label="จ่ายด้วย ${I(k)[0]}"`, w > 1 ? _t('<i class="pr x2">มีค่า 2 ใบ</i>') : w ? '' : _t('<i class="pr x2">ใช้จ่ายไม่ได้</i>')); }).join('') || _t('<p>ไม่มีการ์ดเลย</p>');
  // แย่งสิทธิ์เข้าดินแดนสัตว์เทพ: ยื่นการ์ดกี่ใบก็ได้ คนยื่นมากสุดได้เข้าแน่นอน
  function gate(v, u, left) {
    const { p, pv } = v, H = pv.hand, L = LAND[p.R], val = u.pay.reduce((a, j) => a + Engine.worth(H[j]), 0), cub = H.find(k => /^cub/.test(k));
    return _t`<div class="full land l${p.R}" role="dialog" aria-modal="true" aria-label="${L[0]}"><div class="hide shop gate"><h2>${L[0]}</h2>${left}<p class="lore">${L[1]}</p><div class="nestling">${spr('egg', 'gate')}</div>
<h3>ยื่นการ์ดแย่งสิทธิ์เข้า</h3><div class="purse">${purse(H, u, true)}</div><p>${cub ? _t`<b>${I(cub)[0]}ของคุณจะกลายเป็นร่างเทพ ถ้าได้เข้าที่นี่</b> ` : ''}ยื่นมากสุด ${p.gate.m} คนได้ไปแน่นอน แพ้ได้การ์ดคืน ยิ่งทั้งโต๊ะแย่งกัน ยิ่งมีโอกาสเจอไข่ (${eggs()})</p><button class="btn wide" id="b-bid" data-a="bid" ${val ? '' : 'disabled'}>${val ? _t`แย่งเข้าด้วย ${val} ใบ` : _t('เลือกการ์ดที่จะยื่น')}</button><button class="btn alt wide" id="b-nobid" data-a="nobid">ไม่แย่งรอบนี้</button></div></div>`;
  }
  // ผลจากรัง: ได้ไข่ วิวัฒนาการ หรือรังว่าง (ทั้งโต๊ะรู้แค่ว่าเกิดขึ้น ไม่รู้ว่าเป็นของใคร)
  function nest(x) {
    const T = x.evo ? _t('สัตว์เทพวิวัฒนาการแล้ว') : x.egg ? _t('พบไข่สัตว์เทพ') : _t('รังว่างเปล่า');
    const D = x.evo ? _t`มี${x.evo > 1 ? _t` ${x.evo} คน` : _t('ใครบางคน')}ในทีมซ่อนร่างเทพไว้${x.egg ? _t(' และอีกคนได้ไข่ใบใหม่') : ''} ระวังให้ดี ร่างเทพสั่งผลภารกิจได้` : x.egg ? _t('หนึ่งในทีมซ่อนไข่ไว้ใต้ผ้าคลุม และไม่ยอมบอกใคร') : _t('แม่สัตว์เทพย้ายรังไปแล้ว ทีมเก็บของวิเศษในรังมาได้คนละใบ');
    return `<div class="nestling nbig ${x.evo ? 'evo' : x.egg ? 'has' : 'none'}">${spr('egg', x.evo ? 'evo' : x.egg ? 'has' : 'none')}</div><h2>${T}</h2><p>${D}</p>`;
  }
  // ร้านค้าประมูล: เลือกของ 1 ใบ แล้วเลือกการ์ดในมือที่จะจ่าย
  function shop(v, u, left) {
    const { p, pv } = v, S = p.shop.c, H = pv.hand, c = S[u.g], cost = c && Engine.PRICE[c], val = u.pay.reduce((a, j) => a + Engine.worth(H[j]), 0);
    return _t`<div class="full" role="dialog" aria-modal="true" aria-label="ร้านค้าประมูล"><div class="hide shop"><h2>ร้านค้ากลางคืน</h2>${left}<p class="lore">พ่อค้าแดนภูตไม่รับเหรียญ รับแต่ของวิเศษ</p><div class="shelf">${S.map((k, i) => tile(k, _t`id="wr${i}" data-a="ware" data-v="${i}" aria-pressed="${u.g === i}" aria-label="${INFO[k][0]} ราคา ${Engine.PRICE[k]} ใบ"`, _t`<i class="pr">${Engine.PRICE[k]} ใบ</i>`)).join('')}</div>${read(c, _t('แตะการ์ดที่อยากได้ แล้วจ่ายด้วยการ์ดในมือ'))}
<h3>การ์ดในมือ ${H.length} ใบ</h3><div class="purse">${purse(H, u, c)}</div>
<p>${c ? _t`จ่ายแล้ว ${val} จากขั้นต่ำ ${cost} ใบ ถ้ามีคนยื่นใบเดียวกัน คนจ่ายมากกว่าได้ไป แพ้ก็ได้การ์ดคืน` : _t('ยื่นราคาลับพร้อมกันทั้งโต๊ะ ไม่มีใครรู้ว่าใครซื้อ')}</p><button class="btn wide" id="b-bid" data-a="bid" ${c && val >= cost ? '' : 'disabled'}>${c && val >= cost ? _t`ยื่นประมูลด้วย ${val} ใบ` : _t('ยื่นประมูล')}</button><button class="btn alt wide" id="b-nobid" data-a="nobid">ไม่ซื้อรอบนี้</button></div></div>`;
  }
  // ดูการ์ดในมือได้ทุกเมื่อ และรู้ผลประมูลจากตรงนี้
  function mine(pv, open, back) {
    const d = pv.deal, H = pv.hand;
    return _t`<div class="full" role="dialog" aria-modal="true" aria-label="การ์ดของฉัน"><div class="hide draw">${open ? _t`<h2>การ์ดของฉัน</h2>${lostBeast(pv.snag)}${d ? `<div class="got">${d.ok ? _t`ประมูลได้ ${INFO[d.c][0]}` : _t`มีคนจ่ายมากกว่า ไม่ได้ ${INFO[d.c][0]} การ์ดยังอยู่ครบ`}</div>` : ''}<div class="hand">${H.map(k => row(k, '', exam(k))).join('') || _t('<p>ยังไม่มีการ์ด</p>')}</div><button class="btn wide" id="b-x" data-a="close">ปิด</button>` : _t`<h2>การ์ดของฉัน</h2><button class="cardback" id="dk" data-a="flipMine" aria-label="แตะเพื่อเปิดดู">${back}</button><p>บังจอ แล้วแตะการ์ด</p><button class="link" id="b-x" data-a="close">ปิด</button>`}</div></div>`;
  }
  // การ์ดทุกใบที่วางเปิดหมด ใบเหมือนกันซ้อนเป็นกองเดียว (×2) กองยิ่งมาก ยิ่งเปิดเร็วขึ้น ฉากจึงไม่ยาวเกินไปในโต๊ะใหญ่
  // คืน { g: กอง, at: วินาทีที่แต่ละกองเปิด, lead: วินาทีที่ใช้ทั้งหมดก่อนนับการ์ดภารกิจ, v: ความเร็วของเอฟเฟกต์ }
  function plan(x) {
    const rd = x && x.rd, m = new Map(); if (!rd || !rd.c.length) return { g: [], at: [], lead: 0, v: 1 };
    rd.c.forEach((k, i) => { const off = rd.off?.[i] ? 1 : 0, q = k + off; if (!m.has(q)) m.set(q, { k, off, i: [] }); m.get(q).i.push(i); });
    const g = [...m.values()], step = Math.min(1.5, 6.4 / g.length);
    return { g, at: g.map((_, i) => .7 + i * step), lead: 1.05 + g.length * step + (g.length > 3 ? .7 : 0) + (rd.c.some(k => /^god/.test(k)) ? 1.1 : 0), v: Math.min(2.2, 1.5 / step) };
  }
  const lead = x => plan(x).lead, hurts = rd => rd.hurts || (rd.hurt >= 0 ? [rd.hurt] : []);
  // ฉากเปิดการ์ดกลางทาง
  function show(p, x, back, esc) {
    const { rd } = x, P = plan(x), T = P.lead, many = P.g.length > 3; if (!T) return '';
    const nm = l => [...new Set(l)].map(i => esc(p.P[i].n)).join(', ');
    // ผลที่ต้องบอกเสมอ (ใบที่ไม่มีผล คนที่โดนตาข่าย ผู้นำใหม่ คำสั่งร่างเทพ) ถ้ากองเยอะจะไม่ขึ้นคำอธิบายทั่วไป
    const note = ({ k, off }) => (off ? (many ? _t('ไม่มีผล') : rd.x ? _t('ถูกผนึก ไม่มีผล') : rd.c.some(c => /^cub/.test(c)) ? _t('ลูกสัตว์เทพข่มไว้ ไม่มีผล') : k === 'key' ? _t('สนิมกัดจนใช้ไม่ได้') : k === 'rust' ? _t('ถูกกุญแจแก้ไปแล้ว') : kind(k) === 'trap' ? _t('ถูกปลดแล้ว ไม่มีผล') : _t('โดนสนิมขัดขวาง ไม่มีผล')) : k === 'net' && hurts(rd).length ? _t`${nm(hurts(rd))} พักภารกิจหน้า` : k === 'crown' && rd.heir >= 0 ? _t`${esc(p.P[rd.heir].n)} นำภารกิจหน้า` : /^god/.test(k) ? (rd.will < 0 ? _t('สั่งสวนกัน จึงหักล้างกันเอง') : _t`สั่งให้ภารกิจ${rd.will ? _t('สำเร็จ') : _t('ล้มเหลว')}`) : '');
    return _t`<div class="rdx" style="--o:${(T - .3).toFixed(2)}s"><i>มีคนวางการ์ดกลางทาง ${rd.n} ใบ</i><div class="rl ${many ? 'many' : ''}" style="--k:${P.g.length > 8 ? 5 : P.g.length > 4 && P.g.length < 7 ? 3 : 4}">${P.g.map((q, j) => `<div class="rcx ${q.off ? 'void' : ''}" style="--t:${P.at[j].toFixed(2)}s"><div class="tn">${back}${face(q.k)}${q.i.length > 1 ? `<u>×${q.i.length}</u>` : ''}</div><p>${many ? `<b>${I(q.k)[0]}</b>${note(q)}` : note(q) || I(q.k)[1]}${rd.by ? `<b>${many ? _t('ของ ') : ''}${nm(q.i.map(i => rd.by[i]))}${many ? '' : _t(' เป็นคนวาง')}</b>` : ''}</p></div>`).join('')}</div></div>`;
  }
  const fx = (x, team) => { const P = plan(x); return P.g.flatMap((q, j) => (q.k === 'net' && !q.off ? hurts(x.rd) : [-1]).map(w => ({ t: +(P.at[j] + .3).toFixed(2), v: +P.v.toFixed(2), k: x.rd.m ? { shield: 'pit', pit: 'shield' }[q.k] || q.k : q.k, off: q.off, who: team.indexOf(w), ...(/^god/.test(q.k) ? { ok: x.rd.will } : {}) }))); };
  // ข้อความสรุปในแผงผลและบันทึก
  function text(p, x, esc) {
    const r = x.rd; if (!r) return '';
    if (!r.n) return x.fl ? _t('ร่างเทพพลิกผลภารกิจ') : _t('ไม่มีใครวางการ์ดกลางทาง');
    const nm = l => [...new Set(l)].map(i => esc(p.P[i].n)).join(', ');
    const a = [_t`การ์ดกลางทาง ${r.n} ใบ: ${plan(x).g.map(q => I(q.k)[0] + (q.i.length > 1 ? _t` ${q.i.length} ใบ` : '') + (q.off ? _t(' (ไม่มีผล)') : '') + (r.by ? _t` ของ ${nm(q.i.map(i => r.by[i]))}` : '')).join(', ')}`];
    if (r.g > 0) a.push(_t`ลบการ์ดล้มเหลวไป ${r.g} ใบ`); if (r.pg > 0) a.push(_t('โล่กันหลุมพรางไว้ได้')); if (r.d > 0) a.push(_t`นับการ์ดล้มเหลวเพิ่มอีก ${r.d}`); if (r.nb && x.ok) a.push(_t('สนิมกัดหีบสมบัติจนเปิดไม่ได้')); if (x.fl) a.push(_t('ร่างเทพพลิกผลภารกิจ'));
    if (hurts(r).length) a.push(_t`${nm(hurts(r))} ติดตาข่าย พักภารกิจหน้า`);
    return a.filter(Boolean).join(' ');
  }
  // จั่วการ์ดต้นภารกิจ: คว่ำไว้ก่อน แตะแล้วค่อยเห็น
  // ไข่ที่ฟักแล้วและลูกสัตว์ที่กลายเป็นร่างเทพ โชว์เป็นใบเดียวพร้อมเอฟเฟกต์
  const grown = got => got.filter((k, i) => !(/^(egg|cub)/.test(k) && got.slice(i + 1).some(q => /^(cub|god)/.test(q))));
  const bigDraw = (k, won) => { const g = /^god/.test(k), n = +k[3]; if (won) return _t`<div class="full" role="dialog" aria-modal="true" aria-label="${I(k)[0]}"><div class="hide draw grow ${g ? 'god' : ''}"><h2>บ่วงของคุณจับได้</h2><div class="hatch won">${spr(Duel.KBN(k), 'live')}</div><div class="late" style="--d:.5s"><b>${I(k)[0]}</b><p>${I(k)[1]}</p><p class="dim">เจ้าของเดิมรู้แค่ว่าสัตว์หายไป ไม่รู้ว่าใครเอาไป</p></div><button class="btn wide" id="b-dr" data-a="drawn">ซ่อนไว้ใต้ผ้าคลุม</button></div></div>`; return _t`<div class="full" role="dialog" aria-modal="true" aria-label="${I(k)[0]}"><div class="hide draw grow ${g ? 'god' : ''}"><h2 class="late" style="--d:1.7s">${g ? _t('วิวัฒนาการเป็นร่างเทพ') : _t('ไข่ฟักแล้ว')}</h2><div class="hatch">${g ? spr(Duel.KBN('cub' + n), 'curl') : spr('egg', 'crack')}${spr(Duel.KBN(k), g ? 'rise' : 'born')}</div><div class="late" style="--d:1.9s"><b>${I(k)[0]}</b><p>${I(k)[1]}</p><p class="dim">${g ? _t('วางบนเส้นทางเมื่อไรก็ได้ตอนที่คุณไม่ได้ไปภารกิจ แล้วเลือกผลเอง') : _t('พาเข้าดินแดนสัตว์เทพอีกครั้ง จะกลายเป็นร่างเทพ')}</p></div><button class="btn wide" id="b-dr" data-a="drawn">ซ่อนไว้ใต้ผ้าคลุม</button></div></div>`; };
  const lostBeast = s => (s?.lost ? _t`<div class="got">${I(s.lost)[0]}ของคุณถูกบ่วงจับไปแล้ว</div>` : '');
  const drawBox = (got0, open, back, snag, bar = '') => { const got = grown(got0), b = got.find(k => /^(cub|god)/.test(k)), won = b && snag?.got && b.slice(3) === snag.got.slice(3); return open && b ? bigDraw(b, won && b === snag.got) + (got.length > 1 ? _t`<div class="alsogot">และได้ ${got.filter(k => k !== b).map(k => I(k)[0]).join(', ')}</div>` : '') : drawBox1(got, open, back, snag, bar); };
  const drawBox1 = (got, open, back, snag, bar) => _t`<div class="full" role="dialog" aria-modal="true" aria-label="จั่วการ์ด"><div class="hide draw">${open ? _t`<h2>${got.some(k => kind(k) === 'gold') ? _t('คุณได้สมบัติ') : _t('การ์ดใหม่ของคุณ')}</h2>${bar}${lostBeast(snag)}<div class="rl up">${got.map((k, i) => `<div class="rcx" data-n="${got.length}" style="--t:${(.1 + i * .28).toFixed(2)}s"><div class="tn">${back}${face(k)}</div><p>${I(k)[1]}</p></div>`).join('')}</div>${got.length === 1 ? exam(got[0]) : ''}<p>ใช้ได้เมื่อคุณไม่ได้อยู่ในทีมภารกิจ</p><button class="btn wide" id="b-dr" data-a="drawn">เก็บเข้ามือ</button>` : _t`<h2>จั่วการ์ด${got.length > 1 ? _t` ${got.length} ใบ` : ''}</h2><button class="cardback deck" id="dk" data-a="flipDraw" aria-label="แตะเพื่อเปิดการ์ด"><i>${back}</i><i>${back}</i>${back}</button><p>บังจอ แล้วแตะกองการ์ด</p>`}</div></div>`;
  return { spr, set n(v) { size = v; }, get n8() { return Math.min(30, Math.max(5, size || 8)); }, set pk(v) { pk = v; }, set len(v) { len = v > 5 ? 10 : 5; }, get KEYS() { return keys(); }, eggs, drops, mini, drawBox, gate, nest, LAND, beast, I, chest, tile, read, shop, mine, INFO, TYPE, kind, pic, row, face, plan, lead, show, fx, text };
})();
