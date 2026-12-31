// ตำราแห่งรุ่งสาง: คู่มือเกมเต็มเล่ม แบ่งเป็นบท การ์ดทุกใบมีหน้าของตัวเอง
// ตัวเลขทุกตัว (โอกาสจั่ว ราคา ของดรอป) คำนวณจาก engine.js จึงตรงกับกติกาจริงเสมอ  แก้คำอธิบายได้ที่ CARD และ BEAST
const Codex = (() => {
  'use strict';
  const E = Engine, { ROLE, QUEST, figure } = Art, LV = [_t('ง่าย'), _t('ปานกลาง'), _t('ยาก'), _t('ยากมาก')];
  // how = กลไกละเอียด  good/evil = มุมของแต่ละฝ่าย  ex = ตัวอย่าง  vs = เจอกับใบอื่นแล้วเกิดอะไร
  const CARD = {
    shield: {
      how: _t('โล่ 1 ใบลบการ์ดล้มเหลวได้ 1 ใบ เกมใช้โล่กันการ์ดล้มเหลวของคนในทีมก่อน ถ้ายังเหลือจึงใช้กันหลุมพราง วางพร้อมกันหลายใบได้ ทุกใบมีผล'),
      good: _t('วางเมื่อทีมมีคนที่คุณยังไม่แน่ใจ หรือเมื่อเหลือภารกิจให้ล้มอีกครั้งเดียว'),
      evil: _t('อย่าวางตอนพวกคุณอยู่ในทีม เพราะโล่จะลบการ์ดของพวกเดียวกัน เก็บไว้ใช้จ่ายในร้านค้าคุ้มกว่า'),
      ex: _t('ทีมมีการ์ดล้มเหลว 1 ใบ และมีโล่ 1 ใบ ภารกิจสำเร็จ แต่ทั้งโต๊ะเห็นว่ามีการ์ดถูกลบ จึงรู้ว่าในทีมมีคนทรยศ'),
      vs: [['pit', _t('โล่ที่เหลือจากการกันการ์ดล้มเหลว กันหลุมพรางให้ได้')], ['mirror', _t('โล่กลายเป็นหลุมพราง')], ['rust', _t('โล่ใช้ไม่ได้')], ['seal', _t('โล่ไม่มีผล')]],
    },
    key: {
      how: _t('กับดักทุกใบที่วางในภารกิจนี้ไม่มีผล ทั้งหลุมพราง หมอกหนา ตาข่าย กุญแจไม่ลบการ์ดล้มเหลวของคนในทีม'),
      good: _t('วางเมื่อโต๊ะเจอกับดักบ่อย หรือเมื่อทีมที่ไว้ใจได้กำลังออกเดินทาง จะได้รู้แน่ว่าถ้าล้มคือมีคนทรยศจริง'),
      evil: _t('ใช้ปลดหมอกหรือตาข่ายที่จะทำร้ายแผนของพวกคุณเอง'),
      ex: _t('มีหลุมพราง 1 ใบ ตาข่าย 1 ใบ และกุญแจ 1 ใบ กับดักทั้งสองถูกปลด ผลภารกิจขึ้นกับการ์ดของคนในทีมล้วน ๆ'),
      vs: [['pit', _t('หลุมพรางถูกปลด')], ['fog', _t('หมอกจาง ทุกคนเห็นจำนวนการ์ดล้มเหลว')], ['net', _t('ไม่มีใครติดตาข่าย')], ['rust', _t('กุญแจกับสนิมหักล้างกัน สองใบนี้ไม่มีผลทั้งคู่ กับดักใบอื่นยังทำงาน')], ['seal', _t('กุญแจไม่มีผล')]],
    },
    bread: {
      how: _t('คนในทีมจั่วการ์ดเพิ่มคนละ 1 ใบ วางเสบียง 2 ใบ ทีมจั่ว 2 รอบ คนที่ถือการ์ดเต็มมือแล้วจะไม่ได้จั่ว'),
      good: _t('ส่งให้ทีมที่คุณเชื่อใจ การ์ดในมือฝ่ายดียิ่งมาก ยิ่งแก้เกมได้ช่วงท้าย'),
      evil: _t('วางเมื่อพวกคุณอยู่ในทีม จะได้กับดักไปใช้ต่อ'),
      ex: _t('ทีม 3 คนมีเสบียง 1 ใบ ทั้งสามคนได้การ์ดใหม่คนละใบก่อนภารกิจถัดไป'),
      vs: [['rust', _t('เสบียงเสีย ไม่มีใครได้จั่ว')], ['seal', _t('เสบียงไม่มีผล')]],
    },
    pit: {
      how: _t('นับเป็นการ์ดล้มเหลวเพิ่ม 1 ใบ แม้ไม่มีใครในทีมทรยศ โต๊ะ 5–15 คนล้มได้ด้วยใบเดียว โต๊ะ 16 คนขึ้นไปต้องมีการ์ดล้มเหลวรวมกัน 2 ใบ'),
      good: _t('ใช้ล้มทีมที่คุณมั่นใจว่ามีคนทรยศหลายคน แต่ต้องรับผลว่าฝ่ายร้ายได้แต้ม ส่วนใหญ่ควรเก็บไว้จ่ายร้านค้า'),
      evil: _t('อาวุธที่ดีที่สุดตอนพวกคุณไม่ได้อยู่ในทีม โต๊ะจะหันไปสงสัยคนในทีมกันเอง'),
      ex: _t('ทีมมีแต่ฝ่ายดี ส่งการ์ดสำเร็จครบทุกใบ แต่มีหลุมพราง 1 ใบ ภารกิจล้ม ทั้งโต๊ะเห็นว่าล้มเพราะหลุมพราง'),
      vs: [['shield', _t('โล่ที่เหลือใช้กันหลุมพรางได้')], ['grail', _t('จอกที่เหลือใช้กันหลุมพรางได้')], ['key', _t('หลุมพรางถูกปลด')], ['mirror', _t('หลุมพรางกลายเป็นโล่')], ['seal', _t('หลุมพรางไม่มีผล')]],
    },
    fog: {
      how: _t('ทั้งโต๊ะรู้แค่ว่าภารกิจสำเร็จหรือล้มเหลว ไม่มีใครเห็นว่ามีการ์ดล้มเหลวกี่ใบ หมอกไม่เปลี่ยนผลของภารกิจ'),
      good: _t('แทบไม่มีเหตุผลให้วาง เพราะเบาะแสหายไป เอาไปแลกของในร้านค้าดีกว่า'),
      evil: _t('วางเมื่อพวกคุณอยู่ในทีมเดียวกันหลายคน โต๊ะจะนับไม่ได้ว่ามีคนทรยศกี่คน'),
      ex: _t('ทีม 4 คนส่งการ์ดล้มเหลว 2 ใบ มีหมอก 1 ใบ โต๊ะรู้แค่ว่าล้มเหลว ไม่รู้ว่ามีคนทรยศสองคน'),
      vs: [['key', _t('หมอกจางหายไป')], ['seal', _t('หมอกไม่มีผล')]],
    },
    net: {
      how: _t('สุ่มคนในทีม 1 คนต่อตาข่าย 1 ใบ คนนั้นไปภารกิจถัดไปไม่ได้ แต่ยังโหวต เป็นผู้นำ และวางการ์ดกลางทางได้ หลายใบสุ่มคนไม่ซ้ำกัน'),
      good: _t('วางตอนทีมที่ออกไปมีคนน่าสงสัยเยอะ โอกาสโดนคนทรยศจะสูง'),
      evil: _t('วางตอนทีมเป็นฝ่ายดีล้วน คนที่โต๊ะไว้ใจจะต้องพักในภารกิจสำคัญ'),
      ex: _t('ทีม 3 คนเจอตาข่าย 1 ใบ เกมสุ่มได้คนหนึ่งในสามคนนั้น ภารกิจถัดไปผู้นำเลือกคนนั้นไม่ได้'),
      vs: [['key', _t('ตาข่ายถูกปลด')], ['seal', _t('ตาข่ายไม่มีผล')]],
    },
    rust: {
      how: _t('การ์ดเสริมทุกใบและจอกศักดิ์สิทธิ์ใช้ไม่ได้ และถ้าภารกิจสำเร็จ หีบสมบัติจะเปิดไม่ออก รอบนี้ไม่มีใครได้สมบัติ'),
      good: _t('ใช้ปิดโล่ของฝ่ายร้ายที่พยายามปกปิดพวก แต่ต้องแลกกับการอดสมบัติ'),
      evil: _t('วางคู่กับการ์ดล้มเหลวของพวกคุณ โล่และจอกของฝ่ายดีจะช่วยไม่ทัน'),
      ex: _t('มีคนวางโล่ 2 ใบเพื่อช่วยทีม แต่มีสนิม 1 ใบ โล่ทั้งสองใช้ไม่ได้ การ์ดล้มเหลวใบเดียวก็ล้มภารกิจ'),
      vs: [['shield', _t('โล่ใช้ไม่ได้')], ['bread', _t('เสบียงเสีย')], ['grail', _t('จอกใช้ไม่ได้')], ['key', _t('กุญแจกับสนิมหักล้างกัน ไม่มีผลทั้งคู่')], ['seal', _t('สนิมไม่มีผล')]],
    },
    seal: {
      how: _t('การ์ดเสริม กับดัก และเวทใบอื่นที่วางในภารกิจนี้ไม่มีผลทั้งหมด สมบัติและสัตว์เทพผนึกไม่ได้'),
      good: _t('วางเมื่อทีมที่ไว้ใจได้ออกเดินทาง ตัดทั้งหลุมพรางและตาข่ายในใบเดียว'),
      evil: _t('วางเมื่อพวกคุณอยู่ในทีม โล่และกุญแจของฝ่ายดีจะช่วยอะไรไม่ได้'),
      ex: _t('มีโล่ หลุมพราง และผนึกเวทอย่างละใบ โล่กับหลุมพรางไม่ทำงาน ผลขึ้นกับการ์ดของคนในทีมเท่านั้น'),
      vs: [['shield', _t('ไม่มีผล')], ['pit', _t('ไม่มีผล')], ['mirror', _t('ไม่มีผล')], ['grail', _t('สมบัติยังทำงานตามปกติ')]],
    },
    mirror: {
      how: _t('โล่ทุกใบทำงานเหมือนหลุมพราง และหลุมพรางทุกใบทำงานเหมือนโล่ วางกระจก 2 ใบจะกลับไปกลับมาจนเหมือนไม่มีกระจก'),
      good: _t('วางเมื่อเดาว่าจะมีหลุมพราง หลุมจะกลายเป็นโล่ช่วยทีม'),
      evil: _t('วางเมื่อเดาว่าฝ่ายดีจะส่งโล่มาช่วย โล่จะกลายเป็นหลุมทันที'),
      ex: _t('มีโล่ 1 ใบ และกระจก 1 ใบ โล่กลายเป็นหลุมพราง ภารกิจที่ควรสำเร็จจึงล้ม'),
      vs: [['shield', _t('กลายเป็นหลุมพราง')], ['pit', _t('กลายเป็นโล่')], ['seal', _t('กระจกไม่มีผล')]],
    },
    wind: {
      how: _t('ภารกิจถัดไป เกมสุ่มผู้นำคนใหม่จากทั้งโต๊ะ ไม่ซ้ำผู้นำคนเดิม แทนการวนตามที่นั่ง'),
      good: _t('วางเมื่อผู้นำคนต่อไปคือคนที่คุณสงสัย'),
      evil: _t('วางเมื่อผู้นำคนต่อไปคือคนที่โต๊ะเชื่อใจ'),
      ex: _t('ตามลำดับแล้วคนถัดไปจะได้เป็นผู้นำ แต่มีลมเปลี่ยนทิศ มงกุฎจึงไปตกกับอีกคนหนึ่ง'),
      vs: [['crown', _t('ถ้าวางพร้อมกัน มงกุฎทองคำชนะ คนวางมงกุฎได้เป็นผู้นำ')], ['seal', _t('ลมไม่มีผล')]],
    },
    snare: {
      how: _t('ถ้ามีคนในทีมซ่อนไข่ ลูกสัตว์ หรือร่างเทพไว้ สัตว์ 1 ตัวจะย้ายมาอยู่ในมือคุณ โต๊ะเห็นแค่ว่ามีคนวางบ่วง เจ้าของเดิมรู้ว่าสัตว์หาย แต่ไม่รู้ว่าใครเอาไป'),
      good: _t('วางหลังจากโต๊ะรู้ว่ามีคนเจอไข่ และคนกลุ่มนั้นกำลังออกไปภารกิจอีกครั้ง'),
      evil: _t('ร่างเทพของฝ่ายดีคือภัยใหญ่ที่สุดของพวกคุณ บ่วงคือทางแก้'),
      ex: _t('คนในทีมซ่อนลูกมังกรทองไว้ คุณวางบ่วง ลูกมังกรทองย้ายมาอยู่ในมือคุณเงียบ ๆ'),
      vs: [['seal', _t('บ่วงไม่มีผล')]], only: _t('มีเฉพาะระดับยากมาก เกม 10 รอบ'),
    },
    grail: {
      how: _t('ลบการ์ดล้มเหลวได้ถึง 2 ใบ ทำงานเหมือนโล่ 2 ใบ ส่วนที่เหลือใช้กันหลุมพรางได้ ผนึกเวทปิดจอกไม่ได้'),
      good: _t('เก็บไว้ใช้ในภารกิจตัดสิน หรือภารกิจที่ทีมใหญ่จนเลี่ยงคนทรยศไม่ได้'),
      evil: _t('ได้มาแล้วเก็บเงียบไว้ อย่าให้ถึงมือฝ่ายดี หรือใช้จ่ายในร้านค้าแทนการ์ด 2 ใบ'),
      ex: _t('ทีมมีการ์ดล้มเหลว 2 ใบ จอก 1 ใบลบได้หมด ภารกิจพลิกกลับมาสำเร็จ'),
      vs: [['rust', _t('จอกใช้ไม่ได้')], ['pit', _t('ส่วนที่เหลือของจอกกันหลุมพรางได้')], ['seal', _t('ผนึกปิดจอกไม่ได้')]],
    },
    lamp: {
      how: _t('ทั้งโต๊ะเห็นชื่อคนวางการ์ดกลางทางทุกใบในภารกิจนี้ รวมถึงชื่อคนวางตะเกียงด้วย'),
      good: _t('วางเมื่อคาดว่าจะมีกับดัก คนวางหลุมพรางจะถูกเปิดโปงทันที'),
      evil: _t('ถ้าโต๊ะรู้ว่ามีคนถือตะเกียง ระวังการวางกับดัก หรือวางการ์ดดีเพื่อสร้างภาพ'),
      ex: _t('มีหลุมพรางและโล่อย่างละใบ พอตะเกียงสว่าง ทุกคนเห็นว่าใครวางหลุมพราง ใครวางโล่'),
      vs: [['seal', _t('ผนึกปิดตะเกียงไม่ได้')]],
    },
    blade: {
      how: _t('การ์ดล้มเหลวของคนในทีมที่ยังเหลืออยู่ นับเป็นสองเท่า ถ้าไม่มีการ์ดล้มเหลวเลย ดาบไม่มีผล หลุมพรางไม่ถูกคูณ'),
      good: _t('แทบไม่มีเหตุผลให้วาง ใช้จ่ายในร้านค้าแทนการ์ด 2 ใบได้'),
      evil: _t('ใช้ในภารกิจที่ต้องมีการ์ดล้มเหลว 2 ใบ คนทรยศคนเดียวก็ล้มได้'),
      ex: _t('ภารกิจที่ 8 ต้องมีการ์ดล้มเหลว 2 ใบ ในทีมมีคนทรยศคนเดียวส่งมา 1 ใบ แต่มีดาบต้องสาป นับเป็น 2 ใบ ภารกิจล้ม'),
      vs: [['shield', _t('โล่ลบการ์ดล้มเหลวก่อน แล้วดาบค่อยคูณส่วนที่เหลือ')], ['seal', _t('ผนึกปิดดาบไม่ได้')]],
    },
    crown: {
      how: _t('คนวางได้เป็นผู้นำภารกิจถัดไปทันที ทุกคนจึงรู้ว่าคุณเป็นคนวาง'),
      good: _t('ใช้ก่อนภารกิจตัดสิน เพื่อเลือกทีมที่คุณเชื่อใจเอง'),
      evil: _t('ใช้ในช่วงที่โต๊ะยังเชื่อใจคุณ แล้วพาพวกเข้าทีม'),
      ex: _t('คุณวางมงกุฎในภารกิจที่ 7 ภารกิจที่ 8 คุณได้เลือกทีม แม้ยังไม่ถึงตาคุณ'),
      vs: [['wind', _t('มงกุฎทองคำชนะลมเปลี่ยนทิศ')], ['seal', _t('ผนึกปิดมงกุฎไม่ได้')]],
    },
  };
  const BEAST = {
    egg: { t: _t('ไข่สัตว์เทพ'), p: 'egg0', s: _t('ฟักเองก่อนภารกิจหน้า'), how: _t('ได้จากรังในดินแดนสัตว์เทพ มีแค่คนได้ที่รู้ตัว ทั้งโต๊ะรู้แค่ว่าในทีมนั้นมีคนเจอไข่ ไข่วางกลางทางไม่ได้และใช้จ่ายไม่ได้ พอขึ้นภารกิจถัดไปจะฟักเป็นลูกสัตว์เอง') },
    cub: { t: _t('ลูกสัตว์เทพ'), p: 'cub0', s: _t('การ์ดกลางทางใบอื่นทุกใบไม่มีผล รวมสมบัติ'), how: _t('วางเมื่อไร ทุกใบที่คนอื่นวางในภารกิจนั้นไม่ทำงานเลย ทั้งโล่ กับดัก เวท และสมบัติ ใช้ได้ 1 ครั้ง ถ้าเก็บไว้แล้วพาไปภารกิจในดินแดนสัตว์เทพอีกครั้ง จะกลายเป็นร่างเทพ') },
    god: { t: _t('ร่างเทพ'), p: 'god0', s: _t('สั่งผลภารกิจได้เลย ว่าจะสำเร็จหรือล้มเหลว'), how: _t('วางตอนที่คุณไม่ได้ไปภารกิจ แล้วเลือกผลเอง คำสั่งนี้อยู่เหนือการ์ดทุกใบในภารกิจ ใช้ได้ 1 ครั้ง ถ้ามีร่างเทพสองตัวสั่งสวนกัน คำสั่งจะหักล้างกันแล้วนับการ์ดตามปกติ') },
  };
  const KINDS = {
    aid: [_t('การ์ดเสริม'), _t('ช่วยทีมที่กำลังเดินทาง ลบการ์ดล้มเหลว ปลดกับดัก และเติมการ์ดในมือ')],
    magic: [_t('การ์ดเวท'), _t('เปลี่ยนกติกาของภารกิจนั้น ปิดการ์ดใบอื่น กลับผล ย้ายผู้นำ และจับสัตว์เทพ')],
    trap: [_t('การ์ดกับดัก'), _t('ขัดขวางทีม ทำให้ภารกิจล้ม ซ่อนเบาะแส จับคนพัก และทำลายการช่วยเหลือ')],
    gold: [_t('สมบัติ'), _t('ของวิเศษของกษัตริย์องค์ก่อน แรงกว่าการ์ดทั่วไป ผนึกไม่ได้ และได้มาจากผู้นำที่ภารกิจสำเร็จเท่านั้น')],
  };
  const svg = p => `<svg class="cxi" viewBox="0 0 32 32" aria-hidden="true">${p}</svg>`;
  const IC = {
    now: svg('<path d="M5 24V11l6 5 5-9 5 9 6-5v13z"/><path d="M5 27h22"/>'), how: svg('<path d="M8 5h15v17a5 5 0 0 1-5 5H9a4 4 0 0 1-4-4h14"/><path d="M12 10h7M12 14h7M12 18h5"/>'),
    role: svg('<path d="M16 4c6 0 9 4 9 10 0 7-4 14-9 14S7 21 7 14C7 8 10 4 16 4z"/><path d="M10 14c2-1 4-1 5 1M22 14c-2-1-4-1-5 1M13 22h6"/>'), land: svg('<path d="M3 26l8-15 5 8 4-6 9 13z"/><path d="M9 15l2 2 2-2"/>'),
    sys: svg('<path d="M16 13v14M11 27h10M13 13h6v-1a3 3 0 0 0-6 0z"/><path d="M16 9c-2-2 0-4 0-6 2 2 3 4 0 6z"/>'),
  };
  const CH = [['now', _t('เกมนี้')], ['how', _t('วิธีเล่น')], ['role', _t('ตัวละคร')], ['aid', _t('เสริม')], ['magic', _t('เวท')], ['trap', _t('กับดัก')], ['gold', _t('สมบัติ')], ['beast', _t('สัตว์เทพ')], ['land', _t('แมพ')], ['sys', _t('ระบบเกม')]];
  const face = c => (IC[c] ? IC[c] : Road.pic({ aid: 'shield', magic: 'seal', trap: 'pit', gold: 'crown', beast: 'god0' }[c]));
  const of = t => Object.keys(CARD).filter(k => E.KIND[k] === t);

  // โอกาสจั่วของการ์ด k ในระดับ lv โต๊ะ n คน เกม len รอบ
  const rate = (k, lv, n, len) => { const o = E.LEVEL[lv], w = { ...E.mix(n, o.pack, len), ...(o.deep && len === 10 ? { snare: 4 } : {}) }, t = Object.values(w).reduce((a, b) => a + b, 0); return w[k] ? Math.round(w[k] / t * 100) : 0; };
  const table = (h, r) => `<table class="cxt"><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody><tr>${r.map(x => `<td>${x}</td>`).join('')}</tr></tbody></table>`;
  function source(k, n, len) {
    if (E.KIND[k] !== 'gold') return _t`<p>จั่วต้นภารกิจ โอกาสต่อการจั่ว 1 ครั้งในโต๊ะ ${n} คน เกม ${len} รอบ</p>${table(LV, LV.map((_, l) => { const v = rate(k, l, n, len); return v ? v + '%' : _t('ไม่มี'); }))}`;
    const at = E.LOOT.findIndex(l => l.includes(k)), d = QUEST.map((q, i) => { const x = (E.dropOf(i, 2) || []).find(x => x[1] === k); return x ? [x[0], q.n] : null; }).filter(Boolean).sort((a, b) => b[0] - a[0]);
    return _t`<p>เปิดจากหีบเมื่อภารกิจสำเร็จ มีตั้งแต่ระดับ${LV[at]}ขึ้นไป โอกาสต่างกันตามสถานที่</p><ul class="cxd">${d.slice(0, 5).map(([v, t]) => `<li><i style="width:${v}%"></i><span>${t}</span><b>${v}%</b></li>`).join('')}</ul>`;
  }
  const plate = (k, id, at = '') => `<button class="cxc" id="cx-${id}" data-a="cx" data-v="${id}" ${at}><span class="cxbig">${Road.face(k)}</span><small>${Road.I(k)[1]}</small></button>`;
  // ภาพเปิดบทอยู่ที่ ui/ch-<บท>.webp
  const head = (t, d, ch) => `<header class="cxh ${ch ? 'art h-' + ch : ''}"><div><h2>${t}</h2>${d ? `<p>${d}</p>` : ''}</div></header>`;

  function card(k, n, len) {
    const c = CARD[k], t = E.KIND[k], l = of(t), i = l.indexOf(k), nx = l[(i + 1) % l.length], pv = l[(i - 1 + l.length) % l.length], w = E.worth(k);
    return _t`<article class="cxo ${t}" data-k="cx-${k}"><button class="link cxb" data-a="cx" data-v="${t}">‹ ${KINDS[t][0]}ทั้งหมด</button>
<div class="cxtop"><div class="cxbig">${Road.face(k)}</div><div><h2>${Road.I(k)[0]}</h2><p class="lead">${Road.I(k)[1]}</p><dl class="cxn"><div><dt>ราคาในร้านค้า</dt><dd>${E.PRICE[k]} ใบ</dd></div><div><dt>ใช้จ่ายแทน</dt><dd>${w} ใบ</dd></div></dl>${c.only ? `<p class="only">${c.only}</p>` : ''}</div></div>
<section><h3>ทำงานอย่างไร</h3><p>${c.how}</p></section>
<section class="two"><div class="g"><h3>ถ้าคุณอยู่ฝ่ายดี</h3><p>${c.good}</p></div><div class="e"><h3>ถ้าคุณอยู่ฝ่ายร้าย</h3><p>${c.evil}</p></div></section>
<section><h3>ตัวอย่าง</h3><p>${c.ex}</p></section>
<section><h3>เมื่อเจอกับการ์ดใบอื่น</h3><ul class="cxv">${c.vs.map(([q, s]) => `<li><button data-a="cx" data-v="${E.KIND[q]}:${q}" aria-label="${Road.I(q)[0]}">${Road.pic(q)}</button><span><b>${Road.I(q)[0]}</b>${s}</span></li>`).join('')}</ul></section>
<section><h3>หาได้จากไหน</h3>${source(k, n, len)}</section>
<nav class="row2"><button class="btn alt" id="cx-pv" data-a="cx" data-v="${t}:${pv}">${Road.I(pv)[0]}</button><button class="btn alt" id="cx-nx" data-a="cx" data-v="${t}:${nx}">${Road.I(nx)[0]}</button></nav></article>`;
  }

  const beasts = () => _t`${head(_t('สัตว์เทพ'), _t('มีเฉพาะระดับยากมาก เกม 10 รอบ เจอยาก แต่ตัวเดียวพลิกได้ทั้งเกม'), 'beast')}
<div class="cxevo">${['egg', 'cub', 'god'].map((k, i) => `${i ? '<i aria-hidden="true"></i>' : ''}<section class="beast"><span class="cxa">${(k === 'egg' ? ['egg'] : [0, 1, 2].map(j => Duel.KBN(k + j))).map(n => `<span class="em kbx">${Road.spr(n, k === 'egg' ? 'gate' : 'live')}</span>`).join('')}</span><h3>${BEAST[k].t}</h3><p class="lead">${BEAST[k].s}</p><p>${BEAST[k].how}</p></section>`).join('')}</div>
<section class="cxs"><h3>เข้าดินแดนสัตว์เทพอย่างไร</h3><p>ก่อนภารกิจที่ 4 (${Road.LAND[3][0]}) และภารกิจที่ 7 (${Road.LAND[6][0]}) ทุกคนยื่นการ์ดในมือแย่งสิทธิ์เข้าพร้อมกัน ใครยื่นมากที่สุดได้ที่นั่งในทีมแน่นอน โต๊ะไม่ถึง 10 คนได้ 1 ที่ โต๊ะ 10–19 คนได้ 2 ที่ โต๊ะ 20 คนขึ้นไปได้ 3 ที่ คนที่แพ้ได้การ์ดคืนครบ</p><p>โอกาสเจอไข่เริ่มที่ ${Math.round(E.EGG[0] * 100)}% ยิ่งทั้งโต๊ะยื่นการ์ดมาก โอกาสยิ่งสูง ไม่เกิน ${Math.round(E.EGG[2] * 100)}% ถ้ารังว่าง ทีมได้การ์ดปลอบใจคนละ 1 ใบ</p><p>คนที่ชนะสิทธิ์เข้ามีโอกาสได้ไข่มากกว่าคนอื่นในทีม 3 เท่า</p></section>
<section class="cxs"><h3>สายพันธุ์</h3><ul class="cxv"><li><span class="cxa">${Road.pic('god2')}</span><span><b>${Road.I('god2')[0]}</b>พบที่${Road.LAND[3][0]} 67%</span></li><li><span class="cxa">${Road.pic('god0')}</span><span><b>${Road.I('god0')[0]}</b>พบที่${Road.LAND[6][0]} 67%</span></li><li><span class="cxa">${Road.pic('god1')}</span><span><b>${Road.I('god1')[0]}</b>หายากกว่า พบได้ทั้งสองที่ 33%</span></li></ul><p>ทุกสายพันธุ์มีพลังเท่ากัน ต่างกันที่หน้าตา</p></section>
<section class="cxs"><h3>แย่งสัตว์ของคนอื่น</h3><p>วาง${Road.I('snare')[0]}ตอนที่คนซ่อนสัตว์ออกไปภารกิจ สัตว์จะย้ายมาอยู่กับคุณ</p><button class="btn alt" id="cx-sn" data-a="cx" data-v="magic:snare">อ่านหน้า${Road.I('snare')[0]}</button></section>`;

  function lands(n, len, pack) {
    const sz = E.sizes(n, len);
    return `${head(_t`แมพ ${sz.length} ภารกิจ`, _t`โต๊ะ ${n} คน เกม ${len} รอบ ภารกิจเดินทางตามคืนเดียว ตั้งแต่หัวค่ำถึงรุ่งสาง`)}<img class="cxmap" src="map/world.webp?21" alt=""><div class="cxl">${sz.map((k, r) => {
      const s = Art.sceneAt(r, len), q = QUEST[s], f = Duel.FOE[q.k], need = E.failsNeeded(n, r, len), deep = pack > 2;
      return _t`<section data-k="ld${r}"><div class="cxp">${Live.still(q.k)}<img src="${Trek.src(Duel.img(q.k))}" alt=""><i>${r + 1}</i></div><div><h3>${q.n}</h3><p>${q.d}</p><p><b>${f[0]}</b> ${f[1]}</p><p class="cxm">ไป ${k} คน ล้มเมื่อมีการ์ดล้มเหลว ${need} ใบ${deep && E.shopOpen(r, len) ? _t(' มีร้านค้าเปิดก่อนภารกิจนี้') : ''}${deep && len === 10 && r in E.LAND ? _t` เป็นดินแดนสัตว์เทพ (${Road.LAND[r][0]})` : ''}</p>${Road.drops(s) || _t('<p class="cxm">ภารกิจตัดสิน ไม่มีของดรอป</p>')}</div></section>`;
    }).join('')}</div>`;
  }

  const WHO = { ban: _t('ใช้ตอนต้นภารกิจ'), look: _t('ใช้ตอนต้นภารกิจ'), cmp: _t('ใช้ตอนต้นภารกิจ'), guard: _t('ใช้ตอนต้นภารกิจ'), lead: _t('ใช้ตอนต้นภารกิจ'), curse: _t('ใช้ตอนต้นภารกิจ'), card: _t('ใช้ได้หลังจบภารกิจแรก'), x3: _t('ใช้พร้อมการโหวต'), purge: _t('ใช้ตอนอยู่ในทีม พร้อมส่งการ์ด'), hide: _t('ใช้ตอนอยู่ในทีม พร้อมส่งการ์ด') };
  // ตัวละคร: หน้าแรกเป็นสารบัญรูปย่อ แล้วหน้าละ 1 ตัว ภาพใหญ่
  const roles = (cast, classic) => {
    const S = [[_t('ฝ่ายดี'), E.GOOD, 'good'], [_t('ฝ่ายร้าย'), E.BAD, 'evil']].map(([t, l, s]) => [t, cast ? l.filter(r => cast.includes(r)) : l, s]), n = r => (cast ? cast.filter(q => q === r).length : 1), num = r => (n(r) > 1 ? ` ×${n(r)}` : '');
    return `${head(cast ? _t('ตัวละครในเกมนี้') : _t('25 ตัวละคร'), cast ? _t('มีใครอยู่บ้างทุกคนรู้เหมือนกัน แต่ไม่รู้ว่าใครเป็นใคร') : _t('สุ่มใหม่ทุกเกม และคุมแต้มพลังของสองฝ่ายให้สูสี แตะรูปเพื่อเปิดหน้าของตัวนั้น'))}${S.map(([t, L, s]) => `<h3 class="cxside ${s}">${t} ${L.length}${_t(' ตัว')}</h3><div class="cri ${s}">${L.map(r => `<button id="ci-${r}" data-a="crj" data-v="${r}">${figure(r)}<span>${ROLE[r].n}${num(r)}</span></button>`).join('')}</div>`).join('')}${S.map(([t, L, s]) => L.map(r => { const a = E.ACTIVE[r]; return _t`<section class="crp ${s}" id="cr-${r}"><div class="crf"><img src="live/${r}.webp?22" alt="" loading="lazy"><i>${t}</i></div><h2>${ROLE[r].n}${num(r)}</h2>${classic ? `<p>${ROLE[r].d}</p>` : `<strong>${ROLE[r].pw[0]}</strong><p>${ROLE[r].pw[1]}</p><em>${a ? _t`1 ครั้งต่อเกม ${WHO[a.k]}` : _t('พลังติดตัว ทำงานเอง')}</em>`}<blockquote>${ROLE[r].say}</blockquote><div class="crb"><button class="link" id="cb-${r}" data-a="cxp0">‹ สารบัญตัวละคร</button><button class="link" id="cs-${r}" data-a="show" data-v="${r}">ดูเคลื่อนไหว ›</button></div></section>`; }).join('')).join('')}`;
  };

  const SYS = () => [
    [_t('จังหวะพลัง'), _t('ต้นภารกิจ ทุกคนเปิดการ์ดพลังพร้อมกัน ทั้งคนที่มีและไม่มีพลังให้กด โต๊ะจึงดูไม่ออกว่าใครใช้ เลือกใช้หรือยังไม่ใช้ก็ได้ พลังที่กดใช้เองมี 1 ครั้งต่อเกม ฉากและเสียงของพลังไม่ขึ้นให้ใครเห็น เฉลยทั้งหมดอยู่ใน “เฉลยทั้งคืน” หลังจบเกม')],
    [_t('การ์ดในมือ'), _t`เริ่มเกมได้ ${E.HAND[0]} ใบ จั่วเพิ่มภารกิจละ 1 ใบ ถือได้ไม่เกิน ${E.HAND[1]} ใบ ไม่นับสมบัติและสัตว์เทพ วางได้ภารกิจละ 1 ใบ เฉพาะตอนที่คุณไม่ได้อยู่ในทีม`],
    [_t('ลำดับการทำงานของการ์ด'), _t('เกมสับการ์ดกลางทางรวมกันแล้วเปิดทุกใบ ลูกสัตว์เทพข่มทุกใบก่อน ตามด้วยผนึกเวท กุญแจกับสนิม และกระจกกลับด้าน จากนั้นโล่กับจอกลบการ์ดล้มเหลว ดาบต้องสาปคูณส่วนที่เหลือ แล้วบวกหลุมพราง สุดท้ายถ้ามีร่างเทพสั่งผล ให้ใช้คำสั่งนั้น')],
    [_t('แรงฮึด'), _t('ตั้งแต่ภารกิจที่ 2 เกมดูคะแนนก่อนเริ่มทุกภารกิจ ถ้าฝ่ายดีใกล้ชนะกว่า ทีมภารกิจนั้นใหญ่ขึ้น 1 คน ฝ่ายร้ายแทรกตัวง่ายขึ้น ถ้าฝ่ายร้ายใกล้ชนะกว่า ทีมเล็กลง 1 คน ฝ่ายดีเลือกคนไว้ใจได้ง่ายขึ้น คะแนนห่างเท่ากันใช้จำนวนปกติ ทุกคนเห็นตัวเลขเดียวกันบนโต๊ะ ปิดได้ในหน้าตั้งค่า')],
    [_t('เปิดระบบทีละอย่าง'), _t('สำหรับวงที่เล่นครั้งแรก ระดับง่าย ภารกิจที่ 1 มีแค่เลือกทีม โหวต และการ์ดลับ ภารกิจที่ 2 เปิดการ์ดกลางทาง ภารกิจที่ 3 เปิดหีบสมบัติ เกมนี้ยังไม่มีแรงฮึดและกระจกแห่งทะเลสาบ เปิดหรือปิดได้ในหน้าตั้งค่า')],
    [_t('หีบสมบัติ'), _t('ภารกิจสำเร็จเมื่อไร ผู้นำรอบนั้นต้องมอบสมบัติให้คนอื่น 1 คน โต๊ะ 16 คนขึ้นไป 2 คน เก็บไว้เองไม่ได้ มีแค่คนรับที่รู้ว่าได้อะไร ภารกิจสุดท้ายไม่มีหีบ')],
    [_t('ร้านค้ากลางคืน'), _t('มีเฉพาะระดับยากมาก เปิดก่อนภารกิจที่ 2, 6, 8 และ 10 ของเกม 10 รอบ หรือก่อนภารกิจที่ 2 และ 4 ของเกม 5 รอบ มีของ 3 ใบ ราคา 2, 3 และ 4–5 ใบ ทุกคนยื่นราคาลับพร้อมกัน จ่ายด้วยการ์ดใบไหนก็ได้ สมบัติมีค่าเท่า 2 ใบ ใครจ่ายมากกว่าได้ไป คนแพ้ได้การ์ดคืนครบ')],
    [_t('ข้อเสนอ 5 ครั้ง'), _t('ถ้าโต๊ะโหวตไม่ผ่าน 5 ครั้งติดกันในภารกิจเดียว ฝ่ายร้ายชนะทันที ข้อเสนอที่ 5 จึงมักต้องยอมให้ผ่าน')],
    [_t('มือสังหารทายตัว'), _t('ฝ่ายดีทำภารกิจสำเร็จครบแล้วยังไม่ชนะ มือสังหารได้ทายตัวเมอร์ลิน 1 ครั้ง ทายถูกฝ่ายร้ายพลิกกลับมาชนะ')],
    [_t('กระจกแห่งทะเลสาบ'), _t('ระดับง่าย โต๊ะ 7 คนขึ้นไป เลือกเปิดได้ในหน้าตั้งค่า คนถือกระจกส่องดูฝ่ายของผู้เล่น 1 คน แล้วกระจกจะย้ายไปอยู่กับคนนั้น จะบอกโต๊ะจริงหรือไม่จริงก็ได้')],
    [_t('จิบิและความมอมแมม'), _t('ชุดของจิบิสุ่มใหม่ทุกเกม ไม่เกี่ยวกับบทบาทลับ ยิ่งไปภารกิจมาหลายครั้ง จิบิยิ่งมอมแมม ดูได้ว่าใครออกเดินทางบ่อย')],
    [_t('จอกลาง'), _t('เปิด /tv บนทีวี PC หรือ iPad เพื่อโชว์แผนที่ โต๊ะ ผลโหวต และฉากต่อสู้ ไม่มีข้อมูลลับของใคร')],
    [_t('หลุดจากเกม'), _t('เกมต่อกลับให้เอง ที่นั่งและบทบาทอยู่ครบ ถ้าเปลี่ยนเครื่อง ให้ใส่รหัสห้องเดิมแล้วเลือกชื่อตัวเอง หัวห้องจะยืนยันให้')],
  ];

  // c = { ch, id }  x = { n, len, lv, cast, classic, how, opts }
  function view(c, x) {
    const ch = c.ch, L = CH.filter(q => q[0] !== 'now' || x.cast), body = CARD[c.id] ? card(c.id, x.n, x.len)
      : ch === 'now' ? `${roles(x.cast, x.classic)}<div class="opts">${x.opts}</div>`
        : ch === 'role' ? roles() : ch === 'beast' ? beasts() : ch === 'land' ? lands(x.n, x.len, x.lv)
          : KINDS[ch] ? `${head(...KINDS[ch], ch)}<div class="cxg">${of(ch).map(k => plate(k, `${ch}:${k}`)).join('')}</div>`
            : ch === 'sys' ? _t`${head(_t('ระบบเกม'), '')}<div class="cxsys">${SYS().map(([t, d]) => `<section><h3>${t}</h3><p>${d}</p></section>`).join('')}</div><section class="cxs"><h3>ระดับความยาก</h3>${x.levels}</section>`
              : `${head(_t('วิธีเล่น'), '')}${x.how}`;
    // เล่มหนังสือ: lay() แบ่งเนื้อหาเป็นหน้า ๆ หลังวาด (จอกว้าง = สองหน้าคู่ มือถือ = หน้าเดียว)
    return _t`<div class="codex" role="dialog" aria-modal="true" aria-label="ตำราแห่งรุ่งสาง"><header class="cxbar"><h1>ตำราแห่งรุ่งสาง</h1>${x.langs ? x.langs(1) : ''}<button id="b-x" data-a="close" aria-label="ปิดคู่มือ">ปิด</button></header><nav class="cxnav" aria-label="บทในคู่มือ">${L.map(([k, t]) => `<button id="cn-${k}" data-a="cx" data-v="${k}" aria-pressed="${ch === k}">${face(k)}<span>${t}</span></button>`).join('')}</nav><main class="cxbook"><i class="cxedge" aria-hidden="true"></i><div class="cxsheet"><div class="cxpage" data-k="pg-${ch}-${c.id || ''}">${body}</div><footer class="cxfoot"><button id="cx-l" data-a="cxt" data-v="-1" aria-label="หน้าก่อน">‹</button><span id="cxno"></span><button id="cx-r" data-a="cxt" data-v="1" aria-label="หน้าถัดไป">›</button></footer></div><div class="cxcover" data-k="cover" aria-hidden="true"></div></main></div>`;
  }

  // ---------- แบ่งหน้า ----------
  // เกมแบ่งหน้าเอง ไม่ใช้คอลัมน์ของ CSS เพราะ Safari วาดการ์ดในคอลัมน์พลาด (ใบขวากระพริบหรือหาย) และบางรุ่นไม่แบ่งหน้าให้เลย
  const $ = q => document.querySelector('#ov ' + q), mq = q => matchMedia(q).matches, flat = () => mq('(max-height:560px)'), wide = () => mq('(min-width:900px) and (min-aspect-ratio:1/1)');
  const ATOM = '.cxh,.cxc,.cxr button,.cxl>section,.cxevo section,.cxv li,.cxtop,.two,.cxt,.cxd,.opts,.cxo nav,.cri,.crp,.rules li,img,svg,canvas,table,button,dl,summary,h1,h2,h3,h4,p', HEAD = 'h2,h3,summary,.cxcap,.cxside,.cxevo>i', WHOLE = 'img,svg,canvas,table,button,summary,h1,h2,h3,h4,p,.cxh,.cxc,.cri,.crp,details:not([open])';
  const bot = el => el.getBoundingClientRect().bottom, top = el => el.getBoundingClientRect().top;
  // เปลือกของกล่องเดิม สำหรับเนื้อหาส่วนที่ล้นไปหน้าใหม่
  const shell = w => { let c = w.cloneNode(false); if (w.nodeName === 'DETAILS') { c = document.createElement('div'); c.className = w.className; } c.removeAttribute('id'); c.removeAttribute('data-k'); if (w.nodeName === 'OL') c.style.counterReset = 'r ' + (w.children.length + (+w.dataset.from || 0)); if (w.nodeName === 'OL') c.dataset.from = w.children.length + (+w.dataset.from || 0); c.classList.add('cont'); return c; };
  // ย่อหน้ายาวที่เหลือที่ไม่พอ: ตัดตรงต้นบรรทัดแรกที่ล้น คืนส่วนที่เหลือ  ต้องเหลืออย่างน้อยสองบรรทัดทั้งสองฝั่ง
  function slice(p, lim) {
    const T = [], w = document.createTreeWalker(p, 4), r = document.createRange(); let n = 0; while (w.nextNode()) { T.push([w.currentNode, n]); n += w.currentNode.length; } if (!n) return null;
    const at = k => { let i = T.length - 1; while (T[i][1] > k) i--; return [T[i][0], k - T[i][1]]; }, box = k => { const [t, o] = at(k); r.setStart(t, o); r.setEnd(t, o + 1); const q = r.getClientRects(); return q[q.length - 1] || r.getBoundingClientRect(); };
    const lh = parseFloat(getComputedStyle(p).lineHeight) || 28, P = p.getBoundingClientRect(); lim = Math.min(lim, P.bottom - lh * 1.6); let lo = 0, hi = n - 1; while (lo < hi) { const m = lo + hi >> 1, b = box(m); if (b.height && b.bottom > lim) hi = m; else lo = m + 1; }
    if (box(lo).top - P.top < lh * 1.6) return null; const [t, o] = at(lo), q = shell(p); r.setStart(t, o); r.setEnd(p, p.childNodes.length); q.append(r.extractContents()); return q;
  }
  // ต่อเนื้อหาที่เคยแบ่งไว้กลับเป็นผืนเดียว ก่อนแบ่งใหม่ให้พอดีจอ
  function join(f) { if (f.dataset.cut) { (f.cuts || []).reverse().forEach(([a, b]) => { a.append(...b.childNodes); b.remove(); }); [...f.children].forEach(g => g.replaceWith(...g.childNodes)); f.normalize(); } f.cuts = []; f.removeAttribute('data-cut'); }
  function split(f) {
    join(f); const two = wide(), kids = [...f.children]; f.replaceChildren(); let pg, lim, n = 0, st = [], end = false, pad = 0;
    const page = () => { pg?.classList.remove('on'); pg = document.createElement('div'); pg.className = `pg on${two && n % 2 ? ' r' : ''}`; f.append(pg); n++; lim = bot(pg) + .5 - pad; return pg; };
    const heads = el => { const l = []; for (let q = el.previousElementSibling; q && q.matches(HEAD); q = q.previousElementSibling) l.unshift(q); return l; };
    // ของที่ต้องย้ายไปหน้าใหม่ด้วยกัน: ใบที่อยู่แถวเดียวกัน และหัวข้อที่นำหน้า
    const mates = el => { const l = [], y = top(el); let q = el.previousElementSibling; while (q && Math.abs(top(q) - y) < 3 && el.parentNode !== pg) { l.unshift(q); q = q.previousElementSibling; } return [...heads(l[0] || el), ...l]; };
    const first = (el, l) => { for (let x = l[0] || el; x !== pg; x = x.parentNode) { let q = x.previousElementSibling; while (q && q.matches(HEAD)) q = q.previousElementSibling; if (q) return false; } return true; };
    function fresh(carry) {
      const L = []; for (let i = st.length - 1; i > 0; i--) { const w = st[i]; carry.forEach(x => x.remove()); const lone = !w.children.length; L[i] = [w, lone, carry]; carry = lone ? [...heads(w), w] : []; }
      carry.forEach(x => x.remove()); let box = page(); box.append(...carry); const S = [box];
      for (let i = 1; i < L.length; i++) { const [w, lone, l] = L[i], c = lone ? w : shell(w); if (!lone) { f.cuts.push([w, c]); box.append(c); } c.append(...l); S.push(box = c); } st = S;
    }
    function put(el) {
      const d = st.length, here = () => st[d - 1]; if (end || el.matches('.crp') && pg.children.length) { end = false; fresh([]); } here().append(el);
      if (el.matches('.cxh.art')) { end = true; return; } if (bot(el) <= lim) return;
      const open = () => { const ks = [...el.children], b = parseFloat(getComputedStyle(el).paddingBottom) || 0; el.replaceChildren(); st.push(el); pad += b; lim -= b; ks.forEach(put); pad -= b; lim += b; st.length = d; }, box = el.children.length && !el.matches(WHOLE) && ![...el.childNodes].some(x => x.nodeType === 3 && x.data.trim());
      if (box && !el.matches(ATOM)) return open();
      const cut = () => { const q = el.nodeName === 'P' && slice(el, lim); if (!q) return false; f.cuts.push([el, q]); fresh([]); put(q); return true; };
      if (cut()) return; const l = mates(el); if (!first(el, l)) { fresh([...l, el]); if (bot(el) <= lim || cut()) return; } if (box) return open();
      pg.classList.add('sc'); // ชิ้นเดียวสูงกว่าหน้ากระดาษ (จอเล็กมาก) ให้หน้านั้นเลื่อนได้
    }
    st = [page()]; kids.forEach(put);
  }
  // จัดหน้าให้พอดีจอ แล้วเปิดหน้าที่กำลังอ่าน  c.p = -1 หมายถึงหน้าสุดท้าย (ย้อนมาจากบทถัดไป)
  function lay(c) {
    const f = $('.cxpage'); if (!f || !c) return 0;
    if (flat()) { join(f); c.n = 1; c.p = 0; }
    else {
      let on = 0; document.fonts?.forEach(x => { on += x.status === 'loaded'; }); const key = `${f.clientWidth}x${f.clientHeight}x${on}${wide() ? 'w' : ''}d${f.querySelectorAll('details[open]').length}`;
      if (f.dataset.cut !== key) { split(f); f.dataset.cut = key; } const P = [...f.children], k = wide() ? 2 : 1; c.n = Math.max(1, Math.ceil(P.length / k)); c.p = c.p < 0 ? c.n - 1 : Math.min(c.p || 0, c.n - 1); P.forEach((g, i) => g.classList.toggle('on', Math.floor(i / k) === c.p));
    }
    const no = $('#cxno'); if (no) no.textContent = c.n > 1 ? _t`หน้า ${c.p + 1} จาก ${c.n}` : ''; return c.n;
  }
  // หน้าที่มี el อยู่ (ใช้ตอนอ่านออกเสียงทีละข้อ และสารบัญตัวละคร)
  const pageOf = el => { const g = el.closest('.pg'); return !g || flat() ? -1 : Math.floor([...g.parentNode.children].indexOf(g) / (wide() ? 2 : 1)); };
  // ---------- พลิกหน้า ----------
  // แผ่นกระดาษที่พลิก: ถ่ายหน้าเดิมกับหน้าใหม่ไว้ แล้วหมุนรอบสันหนังสือ  dir 1 = ไปข้างหน้า -1 = ย้อนกลับ
  function turn(dir, change) {
    const S = $('.cxsheet'); if (!S || !dir || matchMedia('(prefers-reduced-motion:reduce)').matches || flat()) return change();
    document.querySelectorAll('.cxturn').forEach(x => x.remove());
    const snap = () => { const k = $('.cxsheet').cloneNode(true); k.querySelectorAll('.pg:not(.on)').forEach(x => x.remove()); k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); k.querySelectorAll('button').forEach(x => { x.tabIndex = -1; }); return k; };
    const r = S.getBoundingClientRect(), two = r.width > 760 && r.width > r.height, a = snap(); change(); const T = $('.cxsheet'); if (!T) return; const b = snap(), box = document.createElement('div');
    box.className = `cxturn ${two ? 'sp' : 'sg'} ${dir > 0 ? 'tf' : 'tb'}`; box.setAttribute('aria-hidden', 'true'); box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    const side = (c, k) => { const d = document.createElement('div'); d.className = c; if (k) d.append(k); return d; }, leaf = side('leaf');
    // สองหน้าคู่: ครึ่งที่ยังไม่ถูกทับต้องเป็นหน้าเดิมจนกว่าแผ่นจะลง  หน้าเดียว: ย้อนกลับ = แผ่นใหม่พลิกมาทับแผ่นเดิม
    if (two) { box.append(side('hold ' + (dir > 0 ? 'l' : 'r'), a.cloneNode(true))); leaf.append(side('lf ' + (dir > 0 ? 'r' : 'l'), a), side('lb ' + (dir > 0 ? 'l' : 'r'), b)); }
    else { if (dir < 0) box.append(side('hold', a)); leaf.append(side('lf', dir > 0 ? a : b), side('lb blank')); }
    box.append(leaf); document.body.append(box); leaf.addEventListener('animationend', () => box.remove()); setTimeout(() => box.remove(), 1200);
  }
  return { view, lay, turn, pageOf, CH, KINDS, CARD, face, of };
})();
