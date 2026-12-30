// ความขลังของหน้าจอ: ฝุ่นทองกับสะเก็ดไฟลอย แสงเทียนไหว และควันดำตอนเปลี่ยนหน้า
// เหมือนกันทุกเครื่องเสมอ ไม่รู้ว่าใครเป็นบทบาทอะไร (เล่นเป็นวง คนข้าง ๆ เห็นจอ) ท่าอื่นอยู่ใน awe.css
const Awe = (() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, add = (t, id, h = '') => { const e = document.createElement(t); e.id = id; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; document.body.append(e); return e; };
  if (calm) return { veil() {} };
  add('div', 'glow'); const cv = add('canvas', 'aura'), veil = add('div', 'veil', '<i></i><i></i>'), x = cv.getContext('2d');
  const R = Math.random, dot = (n, stops) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(0, 0, n, n); return c; };
  const GOLD = dot(24, [[0, '#fff3c8'], [.22, '#ffd980cc'], [1, '#ffb84000']]), FIRE = dot(28, [[0, '#fff0c0'], [.2, '#ffb050'], [.45, '#ff6a2088'], [1, '#ff4a1000']]);
  let W = 0, H = 0, P = [], prev = 0, clean = true;
  const born = (p, first) => { p.fire = p.i % 4 === 0; p.x = R(); p.y = first ? R() : 1.04; p.s = p.fire ? 3.5 + R() * 4 : 3.5 + R() * 5.5; p.v = p.fire ? .06 + R() * .07 : .008 + R() * .016; p.w = .3 + R() * .9; p.f = R() * 7; p.a = p.fire ? .72 : .2 + R() * .32; return p; };
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; const n = Math.round(Math.min(44, Math.max(18, W * H / 24000))); while (P.length < n) P.push(born({ i: P.length }, 1)); P.length = n; };
  // หนัง แมพ และฉากต่อสู้มีสะเก็ดไฟของตัวเองอยู่แล้ว พักไว้ให้เครื่องไม่หนัก
  const busy = () => document.hidden || document.querySelector('#ov .story,#ov .film,#ov .cut.res,#ov .cut.map,#ov .cxbook');
  const loop = now => {
    requestAnimationFrame(loop); if (now - prev < 32) return; const d = Math.min(.1, (now - prev) / 1000), t = now / 1000; prev = now;
    if (busy()) { if (!clean) { x.clearRect(0, 0, W, H); clean = true; } return; }
    x.clearRect(0, 0, W, H); clean = false;
    for (const p of P) {
      p.y -= p.v * d; if (p.y < (p.fire ? .25 : -.04)) born(p);
      const X = (p.x + Math.sin(t * p.w + p.f) * (p.fire ? .012 : .02)) * W, Y = p.y * H, k = p.fire ? Math.min(1, (p.y - .25) * 3) * (.6 + .4 * Math.sin(t * 9 + p.f)) : .45 + .55 * Math.sin(t * p.w * 1.7 + p.f), s = p.s * (p.fire ? 1.15 : 1);
      if (k <= 0) continue; x.globalAlpha = p.a * k; x.drawImage(p.fire ? FIRE : GOLD, X - s, Y - s, s * 2, s * 2);
    }
    x.globalAlpha = 1;
  };
  size(); addEventListener('resize', size); requestAnimationFrame(loop);
  // ควันดำ: หน้าใหม่ค่อย ๆ โผล่จากควัน ไม่บังการกดปุ่ม
  let run = [];
  const smoke = soft => {
    run.forEach(a => a.cancel()); const [a, b] = veil.children, o = { duration: soft ? 850 : 1250, easing: 'cubic-bezier(.3,.1,.4,1)', fill: 'none' };
    if (!veil.animate) return;
    run = [veil.animate([{ opacity: 1, visibility: 'visible' }, { opacity: soft ? .7 : .92, offset: .25 }, { opacity: 0, visibility: 'visible' }], o),
      a.animate([{ transform: 'scale(1.05) translate(0,2%)' }, { transform: 'scale(1.7) translate(-9%,-10%) rotate(5deg)' }], o), b.animate([{ transform: 'scale(1.1) rotate(180deg)' }, { transform: 'scale(1.8) translate(8%,9%) rotate(173deg)' }], o)];
  };
  return { veil: smoke };
})();
