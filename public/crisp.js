// ความคมของภาพเคลื่อนไหว: เริ่มที่ความละเอียดจอจริง แล้วลดเฉพาะเครื่องที่วาดไม่ทันจริง ๆ
// ลดแล้วต้องลื่นขึ้นจริงถึงจะคงไว้ ถ้าไม่ลื่นขึ้น (เช่นโหมดประหยัดแบตของ iPhone ที่ล็อกไว้ 30 ภาพต่อวินาที) จะคืนความคมให้
const Crisp = (() => {
  'use strict';
  const D = () => Math.min(devicePixelRatio || 1, 3), low = () => (D() >= 2 ? 1.5 : .8), know = {}, fixed = {};
  const start = (kind, cap = 3) => Math.min(D(), cap, know[kind] || 9);
  function watch(me, kind, size) {
    const F = []; let prev = 0, was = null;
    return now => {
      const d = now - prev; prev = now; if (fixed[kind] || document.hidden || !(d > 0 && d < 200)) return; F.push(d); if (F.length < 45) return;
      const m = F.sort((a, b) => a - b)[22]; F.length = 0;
      if (was) { if (m > was.m * .86) { me.q = know[kind] = was.q; fixed[kind] = true; was = null; return size(); } was = null; }
      if (m > 27 && me.q > low()) { was = { q: me.q, m }; me.q = know[kind] = Math.max(low(), me.q * .78); size(); }
    };
  }
  return { start, watch, get known() { return { ...know, fixed: { ...fixed } }; } };
})();
