// หน้าจอและการเชื่อมต่อฝั่งผู้เล่น
{
  'use strict';
  const NAME = 'Oaths Before Dawn', VERSION = '1.12.0';
  const E = Engine, { ROLE, PERSONA, SAY, figure, shield, icon, sceneAt, questAt } = Art;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // จอกลาง: เปิดด้วยที่อยู่ /tv เก็บข้อมูลแยกจากหน้าเล่นปกติ เครื่องเดียวจึงเปิดได้ทั้งหน้าต่างเล่นและหน้าต่างจอกลาง
  const WALL = /\/tv$/.test(location.pathname), KEY = WALL ? 'rt.tv.' : 'rt.';
  const load = k => { try { return JSON.parse(localStorage.getItem(KEY + k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว */ } };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  $('defs').innerHTML = Art.defs;

  // ---------- ภาพเคลื่อนไหว ----------
  // ตัวละครและฉากภารกิจ = ภาพวาดมีชีวิต (live.js) เครื่องที่ไม่รองรับจะเห็นภาพนิ่งแทน
  // เล่นเป็นวง: ปรับแสงจากจอให้ใกล้กันทุกบทบาท คนนั่งข้าง ๆ จะได้ไม่เดาจากแสงที่ส่องหน้า
  const even = () => S.mode === 'net' && S.scr === 'game';
  const live = (spec, cls = '') => `<div class="gl lvb ${cls}" data-k="${spec}" data-gl="c:${spec}">${Live.poster(spec, even())}</div>`;
  // ฉากภารกิจ: res = '' หรือ 'ok:วินาที' / 'bad:วินาที' ที่แสงจะเปลี่ยนตามผล
  const scene = (k, res = '') => `<div class="gl scn" data-k="${k + res}" data-gl="s:${k}${res ? ':' + res : ''}">${Live.still(k, res && !Live.ok ? res.split(':')[0] : '')}</div>`;
  const LEN = p => p.o.len || 5;
  function mount3() {
    const el = $('ov').querySelector('.gl') || (last.ov ? null : $('app').querySelector('.phone .gl, .hero .gl, .stg .gl'));
    if (!el) return Live.stop();
    const g = el.dataset.gl;
    if (el.on3 === g && (!Live.ok || Live.now?.el === el)) return;
    el.on3 = g; Live.mount(el, g.startsWith('c:') ? g.slice(2) : g, { even: g[0] === 'c' && even() });
    if (el.classList.contains('st-film')) { (Live.now?.film ? Live.now.ready : Promise.reject()).then(() => taleGo(), () => { U.reel = null; taleGo(); render(); }); return; }
    if (g[0] === 'f') (Live.now ? Live.now.ready : Promise.reject()).then(() => filmGo(el), () => filmEnd());
  }

  // แมพและจิบิ: ข้อมูลอยู่ใน data-tk ถ้าเปลี่ยนแค่รายชื่อคนที่ส่งการ์ดแล้ว ไม่ต้องเริ่มใหม่
  function mountTrek() {
    const el = $('ov').querySelector('.tk') || (last.ov ? null : $('app').querySelector('.stg .tk, .wmap .tk')); if (!el) return Trek.stop();
    const j = el.dataset.tk; if (el.onT === j && Trek.now?.el === el) return;
    const d = JSON.parse(j); if (Trek.now?.el === el && el.onK === el.dataset.k) { el.onT = j; if (d.mode === 'map') Trek.now.swap(d); else Trek.now.d.done = d.done; return; }
    el.on3 = 1; el.onT = j; el.onK = el.dataset.k; el.replaceChildren(); const m = Trek.mount(el, d), c = U.cut;
    if (c && ['go', 'see'].includes(c.k)) m.ready.then(() => { if (U.cut !== c) return; const P = m.plan; sfx(c.k === 'go' ? 'trek' : 'see', c.k === 'go' ? { GO: P.GO, walk: P.walk, f: P.f, flash: P.flash, end: P.end, iris: P.iris, jumps: P.jumps, n: d.team.length, r: sceneAt(c.r, LEN(view().p)) } : 0); clearTimeout(cutT); cutT = setTimeout(endCut, (P ? P.total : SEE) * 1000); el.closest('.cut')?.classList.add('go'); }, () => { if (U.cut === c) endCut(); });
  }
  const SEE = 3.5, crew = p => p.T.map(i => ({ i, n: p.P[i].n })), tkBox = (k, d) => `<div class="tk" data-k="${k}" data-tk="${esc(JSON.stringify(d))}"></div>`;
  const past = p => p.res.map((x, r) => [questAt(r, LEN(p)).k, x.ok]);

  // ---------- สถานะ ----------
  const S = { scr: 'home', mode: '', G: null, n: 7, o: null, auto: true, story: load('story') !== false, name: load('name') || '', g: load('sex') || '', code: '', tv: false };
  const U = { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, until: 0, tg: [], news: 0, line: [], pass: -1, dn: 0, dl: 0, arm: 0, st: -1, ask: -1, res: false };
  const N = { ws: null, on: false, url: '', st: null, try: 0, ready: null, at: 0, heard: 0, lost: 0, tried: false, pend: null };
  let cid = load('cid');
  if (!cid) { const a = new Uint8Array(15); crypto.getRandomValues(a); cid = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); save('cid', cid); }

  // มุมมองเดียวกันทั้งโหมดซ้อมและโหมดห้อง
  function view() {
    if (S.mode === 'solo' && S.G) return { p: E.pub(S.G), pv: E.priv(S.G, 0), me: 0, host: true, off: [], sub: [], cov: [], asks: [], left: 0, d: S.draft || [], code: '' };
    if (S.mode === 'demo') return Demo.view();
    if (S.mode === 'net' && N.st) return N.st;
    return null;
  }

  // ---------- เสียง ----------
  // เวอร์ชัน 1.0.1: ก่อนหน้านี้แตะปุ่มลำโพงตอนเสียงยังไม่ตื่นจะกลายเป็นปิดเสียงค้างไว้ จึงล้างค่าปิดที่ค้างให้ 1 ครั้ง
  if (!load('fix101')) { for (const k of ['snd.net', 'snd.solo', 'voice', 'coach']) if (load(k) === false) localStorage.removeItem(KEY + k); save('fix101', 1); }
  // นั่งเล่นด้วยกัน จึงให้เสียงออกจากเครื่องเดียว: จอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง เครื่องอื่นเปิดเองได้
  const sndKey = () => (S.mode === 'net' ? 'snd.net' : 'snd.solo');
  function wantSound() {
    const own = load(sndKey());
    if (own !== null) return own;
    if (S.mode !== 'net') return true;
    return !!N.st && (N.st.me < 0 || N.st.host && !N.st.ears); // ears = จอกลางที่เสียงดังอยู่จริง จอกลางที่ยังไม่มีใครแตะเปิดเสียง ไม่นับ
  }
  let asked = 0, awake = false; // awake = เสียงตื่นอยู่แล้วตอนเริ่มแตะ
  function sfx(name, arg) {
    Sound.on = wantSound();
    if (!Sound.play(name, arg) && Sound.on && !Sound.ready() && Date.now() - asked > 20000 && !document.hidden) { asked = Date.now(); toast(_t('แตะจอ 1 ครั้งเพื่อเปิดเสียง')); }
  }
  // กดปุ่มไหน ปุ่มนั้นขยับ (จอสัมผัสไม่มีเมาส์ให้ชี้)
  document.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (!b || b.disabled) return; b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 750); }, { passive: true });
  for (const t of ['pointerdown', 'touchend', 'keydown', 'click']) document.addEventListener(t, () => { if (t === 'pointerdown' || t === 'keydown') awake = Sound.ready(); Sound.on = wantSound(); if (Sound.on) Sound.unlock(t !== 'pointerdown'); }, { capture: true, passive: true });
  // จอกลางบอกเซิร์ฟเวอร์ว่าเสียงดังอยู่หรือไม่ ถ้ายังไม่ดัง เครื่องหัวห้องจะเล่นเสียงแทน
  function ear() { if (S.mode !== 'net' || !N.st || N.st.me >= 0 || !N.on) return; const e = wantSound() && Sound.ready(); if (e !== N.ear) { N.ear = e; tell({ t: 'ear', v: e ? 1 : 0 }); } }
  Sound.changed = () => { ear(); if (S.scr === 'demo') Demo.act.wake(); else { if (U.st >= 0 && !U.stSpoke) taleWake(); render(); } };
  // เสียงเล่าเรื่อง: พูดเมื่อเครื่องนี้เป็นเครื่องที่เปิดเสียงอยู่ และเปิด "เสียงเล่า" ไว้
  const wantVoice = () => load('voice') !== false && wantSound();
  function speak(l, wait = 0) { l = [].concat(l).filter(k => Voice.has(k)); if (!l.length || !wantVoice()) return 0; howStop(); Sound.on = wantSound(); return Sound.say(l.map(Voice.url), wait) ? Voice.len(l) : 0; }
  // ---------- เสียงสอนเล่น ----------
  // โค้ชในเกม: ช่วงที่เจอครั้งแรกของเกมอธิบายแบบยาว เปิดไว้จนกว่าผู้เล่นจะกดปิด
  const coach = () => load('coach') !== false;
  function teach(k, wait) { Sound.on = wantSound(); if (!Sound.on || !Sound.say([Voice.url(k)], wait)) return 0; U.till = Date.now() + (wait + Voice.len(k)) * 1000; return Voice.len(k); }
  // พูดทันทีที่ผู้เล่นกด: รอเครื่องเสียงตื่นได้เกือบ 2 วินาที (แตะครั้งแรกบนมือถือ)  live() = ยังอยู่ขั้นเดิมไหม
  function talk(k, live, start, fail, n = 0) { if (!live()) return; Sound.unlock(false, true); if (Sound.say([Voice.url(k)], .05, { start, fail, force: true })) return; if (n < 10) setTimeout(() => talk(k, live, start, fail, n + 1), 180); else fail?.(); }
  // รอไฟล์เสียงมาถึงก่อน ไม่เกิน max วินาที เน็ตช้าภาพจะได้ไม่เดินหนีเสียง
  const got = (k, max) => Promise.race([Sound.load(Voice.url(k)).catch(() => {}), new Promise(y => setTimeout(y, max * 1000))]);
  // เครื่องที่ออกเสียง โหลดเสียงของช่วงถัดไปมารอไว้ทีละไฟล์
  let stocked = '';
  function stock(p) {
    const k = p && S.mode + S.code + p.R + p.o.road; if (!p || S.mode === 'demo' || k === stocked || !wantVoice()) return; stocked = k;
    const q = p.o.road ? 'quest' : 'questc', n = LEN(p), a = sceneAt(p.R, n), b = p.R + 1 < n ? sceneAt(p.R + 1, n) : -1;
    const l = p.R ? [] : ['d' + a, 'c-reveal', 'c-power', 'c-propose', 'c-vote', 'pass', 'deny', 'c-' + q, 'ok', 'bad', 'c-result', ...(p.o.road ? ['chest', 'c-gift'] : []), ...(p.o.deep ? ['c-shop'] : []), 'power', 'propose', 'vote', q];
    if (b >= 0) l.push(`l${a}-${b}-1`, `l${a}-${b}-0`); if (p.R === 1 && p.o.deep) l.push('shop', 'land', 'c-land', 'egg', 'none', 'evo'); if (p.o.step) l.push(...([['new1'], ['new2', 'chest', 'c-quest', 'c-gift', 'quest']][p.R] || [])); else if (!p.R && p.o.grit) l.push('grit1', 'grit2'); if (p.R === 2) l.push('last', 'stab', 'c-aim', 'good', 'evil');
    l.filter(Voice.has).reduce((w, x) => w.then(() => Sound.raw(Voice.url(x)).catch(() => {})), Promise.resolve());
  }
  // วิธีเล่น: ฟังทีละข้อหรือทั้งหมด ข้อที่กำลังพูดจะสว่างขึ้น
  let howT;
  const howIds = len => ['h1', 'h2', 'h3', 'h4', len > 5 ? 'h5' : 'h5-5', ...(len > 5 ? ['h6'] : []), 'h7', 'h8-' + len, 'h9'];
  function howStop() { clearTimeout(howT); if (!U.how) return; U.how = null; Sound.hush(); }
  function howGo(l, i) {
    clearTimeout(howT); if (i >= l.length) { howStop(); return render(); }
    const me = U.how = { l, i }, next = s => { clearTimeout(howT); howT = setTimeout(() => U.how === me && howGo(l, i + 1), s * 1000); };
    render(); next(Voice.len(l[i]) + 18); talk(l[i], () => U.how === me, s => U.how === me && next(s + .35), () => U.how === me && next(Voice.len(l[i])));
    if (l[i + 1]) Sound.load(Voice.url(l[i + 1])).catch(() => {});
    if (l.length > 1) setTimeout(() => { const el = document.querySelector('#ov .rules .rdn'), p = el ? Codex.pageOf(el) : -1; if (p >= 0 && p !== U.cx.p) { const c = U.cx; Codex.turn(Math.sign(p - c.p), () => { c.p = p; Codex.lay(c); }); } else if (p < 0) el?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }, 60);
  }
  // คำอธิบายช่วงเดียวกันพูดแค่ 2 ครั้งแรกของเกม คนเล่นเป็นแล้วจะได้ไม่รำคาญ
  const guide = (k, wait = 0, times = 2) => { const c = (U.said ||= {}); c[k] = (c[k] || 0) + 1; return c[k] === 1 && coach() && Voice.has('c-' + k) ? teach('c-' + k, wait) : c[k] > times ? 0 : speak(k, wait); };
  const voiceOpt = () => { const on = load('voice') !== false; return _t`<button class="opt" id="o-voc" data-a="voice" aria-pressed="${on}">${icon('spk', 'lg')}<span>เสียงเล่าเรื่อง<small>${on ? _t('เปิดอยู่') : _t('ปิดอยู่')}</small></span></button>`; };
  const coachOpt = () => { const on = coach(); return _t`<button class="opt" id="o-coa" data-a="coach" aria-pressed="${on}">${icon('spk', 'lg')}<span>เสียงสอนเล่น<small>${on ? _t('อธิบายทุกขั้นครั้งแรก') : _t('ปิดอยู่')}</small></span></button>`; };
  const soundOpt = () => coachOpt() + voiceOpt() + (() => { const on = wantSound(); return _t`<button class="opt" id="o-snd" data-a="sound" aria-pressed="${on}">${icon(on ? 'spk' : 'mute', 'lg')}<span>เสียงเครื่องนี้<small>${on ? _t('เปิดอยู่') : _t('ปิดอยู่')}</small></span></button>`; })();

  // ---------- โหมดซ้อม ----------
  let botT;
  function soloStart() {
    const P = [{ n: S.name.trim().slice(0, 12) || _t('คุณ'), b: 0, g: S.g }, ...E.bots(S.n - 1, [S.name.trim()])];
    S.G = E.create(P, { ...S.o, story: S.story }); S.pace = null; S.draft = []; S.mode = 'solo'; S.scr = 'game'; resetUi(); keep(); render(); soloBots();
  }
  function soloBots() {
    clearTimeout(botT);
    const G = S.G;
    if (S.mode !== 'solo' || !G || G.ph === 'over') return;
    const wait = (sec, fn) => { botT = setTimeout(() => { if (S.G === G && S.mode === 'solo') fn(); }, sec * 1000); };
    if (U.cut) return wait(.3, soloBots); // รอฉากคั่นจบก่อน แล้วค่อยเริ่มคิด
    if (holding()) return;
    if (Date.now() < (U.till || 0) && ['propose', 'gift', 'stab'].includes(G.ph)) return wait(.3, soloBots); // รอโค้ชอธิบายขั้นนี้จบก่อน บอทจึงค่อยเลือก
    // บอทคิดพร้อมกันแล้วทยอยตอบเหมือนคน (จังหวะอยู่ที่ pacer ใน engine.js)
    const bots = G.P.map((_, i) => i).slice(1), pace = S.pace ||= E.pacer(), now = Date.now() / 1000, chat = p => { if (Math.random() < p) speech(1 + Math.floor(Math.random() * (G.P.length - 1)), Math.floor(Math.random() * 6)); };
    const act = a => { const q = G.q; if (E.apply(G, a.i, a.k, a.v) && ['power', 'bid'].includes(a.k)) pace.again(a.i, Date.now() / 1000); if (G.q !== q) S.draft = []; if (G.ph === 'propose') chat(.5); keep(); render(); soloBots(); }; // วาดก่อน จะได้รู้ว่ามีฉากคั่นไหม แล้วค่อยเริ่มนับเวลาคิด
    if (G.ph === 'propose' && G.L) {
      const l = pace.lead(G, now, 0, () => E.step(G, bots)); if (!l) return;
      if (l.act) return act(l.act);
      if (l.pick) { S.draft = l.pick; if (l.pick.length === 1) chat(.3); render(); return soloBots(); }
      return wait(l.wait, soloBots);
    }
    const n = pace.next(G, bots, now); wait(n ? n.wait : 1.2, () => { if (U.cut) return soloBots(); const a = E.step(G, n ? [n.i] : bots); if (a) act(a); });
  }
  // ซ้อมกับบอท: ถ้าคุณมีพลังที่ใช้ได้ตอนนี้ ผู้นำบอทจะรอให้คุณตัดสินใจก่อน
  const holding = () => S.mode === 'solo' && S.G.ph === 'propose' && S.G.V > 0 && S.G.L !== 0 && U.pass !== S.G.q && E.powerState(S.G, 0) === '';
  const keep = () => save('solo', S.mode === 'solo' ? S.G : null);

  // ---------- เชื่อมต่อห้อง ----------
  function probe() { // มีเซิร์ฟเวอร์เกมอยู่หลังหน้านี้หรือไม่
    return N.ready ||= fetch('healthz', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => t.trim() === 'ok').catch(() => false);
  }
  function tell(m) { if (N.ws && N.ws.readyState === 1) N.ws.send(JSON.stringify(m)); }
  function connect(first) {
    if (N.ws && N.ws.readyState < 2) { if (first && N.ws.readyState === 1) tell(first); return; }
    clearTimeout(N.t);
    const ws = N.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => { if (ws !== N.ws) return; N.on = true; N.ear = null; N.heard = N.at0 = Date.now(); ws.send(JSON.stringify({ t: 'hi', cid })); if (first) tell(first); else if (S.code) tell({ t: 'join', code: S.code, name: S.name, g: S.g, tv: S.tv }); render(); };
    ws.onmessage = e => { if (ws === N.ws) { N.heard = Date.now(); hear(JSON.parse(e.data)); } };
    ws.onclose = () => drop(ws, first);
  }
  // สายหลุด: ต่อใหม่เองไปเรื่อย ๆ ช่วงแรกถี่ แล้วเว้นไม่เกิน 6 วินาที
  function drop(ws, first) {
    if (ws !== N.ws) return;
    ws.onclose = ws.onmessage = null; try { ws.close(); } catch { /* */ }
    N.on = false; N.ws = null;
    if ((S.mode === 'net' || N.demo) && S.code) { N.lost ||= Date.now(); N.tried = false; N.t = setTimeout(() => { if (!N.ws && S.code) connect(); }, Math.min(6000, 300 * 1.7 ** N.try++)); render(); }
    else if (first) { toast(_t('เชื่อมต่อไม่ได้ ลองอีกครั้ง')); U.busy = false; render(); }
  }
  const retry = () => { if ((S.mode === 'net' || N.demo) && S.code && !(N.ws && N.ws.readyState === 1)) { const w = N.ws; N.ws = null; if (w) { w.onclose = null; w.close(); } connect(); } };
  // ชีพจร: มือถือบางเครื่องสายขาดโดยไม่แจ้ง จึงถามเซิร์ฟเวอร์เป็นระยะ ถ้าเงียบถือว่าหลุด
  const pulse = wait => { const w = N.ws, t = Date.now(); if (!w || w.readyState !== 1) return; tell({ t: 'p' }); setTimeout(() => { if (w === N.ws && N.heard < t) drop(w); }, wait); };
  setInterval(() => pulse(9000), 12000);
  document.addEventListener('visibilitychange', () => { if (document.hidden || S.mode !== 'net' && !N.demo || !S.code) return; if (!N.ws) connect(); else pulse(3000); });
  addEventListener('online', retry);
  addEventListener('pageshow', e => { if (e.persisted) retry(); });

  const ERR = { noroom: _t('ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง'), full: _t`ห้องเต็มแล้ว (${E.MAX} คน) เข้าเป็นจอกลางได้`, claim: _t('ที่นั่งนี้มีคนนั่งแล้ว'), denied: _t('หัวห้องยังไม่ยืนยันที่นั่งนี้'), started: _t('เกมเริ่มไปแล้ว รอรอบถัดไป หรือเข้าเป็นจอกลาง'), name: _t('ใส่ชื่อก่อน'), few: _t('ต้องมีอย่างน้อย 5 คน เพิ่มบอทได้'), busy: _t('ตอนนี้ห้องเต็มทุกห้อง ลองใหม่อีกครั้ง') };
  function hear(m) {
    if (m.t === 'hi') { N.url = m.url; return; }
    if (m.t === 'p') return;
    if (m.t === 'say') return speech(m.seat, m.i);
    if (m.t === 'snap') return save('snap', { code: m.code, d: m.d });
    if (m.t === 'claim') { U.busy = false; U.claim = { code: m.code, P: m.P }; S.scr = 'claim'; return render(); }
    if (m.t === 'asked') { if (U.claim) U.claim.wait = m.n; return render(); }
    if (m.t === 's') {
      if (N.demo && S.mode === 'demo') { if (!m.p) { N.st = m; N.at = Date.now(); N.lost = 0; N.try = 0; return; } Demo.back(); toast(_t('เกมเริ่มแล้ว')); }
      if (m.p) { m.d = m.d || []; }
      const fresh = S.code !== m.code || S.mode !== 'net', old = fresh ? null : N.st, more = m.lobby && old?.lobby && m.n > old.n, back = N.lost;
      N.st = m; N.at = Date.now(); N.lost = 0; N.try = 0; S.mode = 'net'; S.code = m.code; S.scr = m.p ? 'game' : 'lobby'; U.busy = false; U.claim = null;
      if (fresh) { resetUi(); try { history.replaceState(null, '', '#' + m.code); } catch { /* ฝังในหน้าอื่น */ } wake(); }
      if (fresh || N.at - (U.kept || 0) > 20000) { U.kept = N.at; save('room', { code: m.code, tv: S.tv, at: N.at, game: !!m.p }); }
      if (more) sfx('join');
      // เครื่องที่เงียบเพราะเสียงออกจากเครื่องอื่นของวง: บอกครั้งเดียวต่อห้องว่าเสียงอยู่ไหน และเปิดเองได้
      if (m.p && m.me >= 0 && U.mute !== m.code && !back) { U.mute = m.code; if (!wantSound() && load('snd.net') === null) toast(m.ears ? _t('เสียงออกที่จอกลาง แตะรูประฆังถ้าอยากให้เครื่องนี้ดังด้วย') : _t`เสียงออกที่เครื่องของ ${m.p.P[m.hostSeat]?.n || _t('หัวห้อง')} แตะรูประฆังถ้าอยากให้เครื่องนี้ดังด้วย`, 7000); }
      if (m.p && old?.p?.q === m.p.q && m.mo > (old.mo || 0)) toast(_t('มีคนขอเวลาเพิ่ม 30 วินาที'));
      if (back) toast(m.p && m.me >= 0 ? _t('กลับเข้าเกมแล้ว ที่นั่งและบทบาทเดิม') : _t('กลับเข้าห้องแล้ว'));
      else if (m.p && old?.p) { const f = (a, b) => a.filter(i => !b.includes(i) && i !== m.me).map(i => m.p.P[i].n), gone = f(m.off, old.off), came = f(old.off, m.off); if (came.length) toast(came.join(', ') + _t(' กลับมาแล้ว')); else if (gone.length) toast(gone.join(', ') + _t(' หลุดการเชื่อมต่อ')); }
      // คำสั่งที่กดไว้ก่อนสายหลุด ส่งซ้ำถ้ายังอยู่ขั้นเดิม
      if (N.pend && m.p) { const x = N.pend; N.pend = null; if (x.q === m.p.q && m.me >= 0 && !m.p.D.includes(m.me)) x.l.forEach(([k, v]) => tell({ t: 'act', q: x.q, k, v })); }
      return render();
    }
    U.busy = false;
    if (m.t === 'err') {
      if (m.code === 'noroom' && S.mode === 'net') return lostRoom();
      toast(ERR[m.code] || _t('ทำรายการไม่ได้'));
      if (['denied', 'claim'].includes(m.code) && U.claim) { tell({ t: 'join', code: U.claim.code, name: S.name, g: S.g }); U.claim.wait = ''; }
      return render();
    }
    if (m.t === 'kicked') { toast(_t('หัวห้องนำคุณออกจากห้องแล้ว')); leave(); }
    if (m.t === 'moved') { S.code = ''; S.scr = 'moved'; render(); }
  }
  // เซิร์ฟเวอร์ไม่รู้จักห้อง (เช่นเพิ่งรีสตาร์ต): ส่งสำเนาที่ฝากไว้คืน หรือรอให้เครื่องอื่นในวงกู้ก่อน
  function lostRoom() {
    const sn = load('snap'), r = load('room');
    if (sn?.code === S.code && !N.tried) { N.tried = true; return tell({ t: 'restore', d: sn.d }); }
    N.lost ||= Date.now();
    if (r?.game && Date.now() - r.at < 10 * 60e3 && Date.now() - N.lost < 40000) { N.raise = true; clearTimeout(N.t2); N.t2 = setTimeout(() => { if (S.mode === 'net' && S.code) tell({ t: 'join', code: S.code, name: S.name, g: S.g, tv: S.tv }); }, 2500); return render(); }
    toast(_t('ห้องนี้ปิดไปแล้ว')); leave();
  }
  function leave() { N.demo = false; U.lt = null; U.qr = undefined; S.mode = ''; S.code = ''; S.scr = 'home'; N.st = null; N.lost = 0; N.pend = null; U.claim = null; save('room', null); save('snap', null); resetUi(); try { history.replaceState(null, '', location.pathname); } catch { /* */ } render(); }
  function wake() { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* */ } }

  // ---------- ตัวช่วย ----------
  function resetUi() { Object.assign(U, { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, tg: [], news: 0, line: [], pass: -1, arm: 0, st: -1, ask: -1, res: false, film: null }); clearTimeout(stT); clearTimeout(filmT); }
  let stT;
  let toT;
  function toast(t, ms = 3200) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toT); toT = setTimeout(() => { $('toast').className = ''; }, ms); }
  function act(k, v) {
    if (S.mode === 'solo') { const q = S.G.q; if (E.apply(S.G, 0, k, v)) { if (S.G.q !== q) S.draft = []; keep(); render(); soloBots(); } else render(); }
    else if (S.mode === 'net') {
      const q = N.st.p.q;
      if (N.ws && N.ws.readyState === 1) return tell({ t: 'act', q, k, v });
      if (N.pend?.q !== q) N.pend = { q, l: [] };
      N.pend.l.push([k, v]); toast(_t('สัญญาณหลุดอยู่ จะส่งให้เองเมื่อกลับมา'));
    }
  }
  function speech(seat, i) {
    const p = view()?.p, who = p?.P[seat], w = SAY[i]; if (!who || !w) return;
    // สติกเกอร์: จิบิของคนพูดเด้งขึ้นที่นั่งตัวเอง ถ้าโต๊ะไม่อยู่บนจอ (ฉากภารกิจ แมพ หน้าซ้อน) ให้เด้งที่มุมจอพร้อมชื่อ
    const el = $('s' + seat), t = !last.ov && el && el.closest('.tbl'), b = document.createElement('div'), c = document.createElement('canvas'), q = document.createElement('span');
    document.querySelectorAll(`.stk[data-s="${seat}"]`).forEach(x => x.remove());
    b.className = 'stk' + (t ? '' : ' pop'); b.dataset.s = seat; c.width = c.height = 280; q.textContent = w[0]; b.append(c, q);
    if (t) { b.style.left = `clamp(62px,${el.style.left},calc(100% - 62px))`; b.style.top = `max(70px,${el.style.top})`; $('says').append(b); }
    else { const n = document.createElement('b'); n.textContent = who.n; q.prepend(n); let z = $('pops'); if (!z) { z = document.createElement('div'); z.id = 'pops'; document.body.append(z); } z.append(b); while (z.children.length > 3) z.firstChild.remove(); }
    Trek.sticker(c, seat, w[1], Live.calm() ? 0 : 3); setTimeout(() => b.remove(), 3500); sfx('say', i);
  }

  // ปรับ DOM เฉพาะส่วนที่เปลี่ยน เพื่อให้แอนิเมชันเล่นต่อเนื่อง
  function morph(a, b) {
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    if (a.id === 'says' || a.on3) return;
    const A = [...a.childNodes], B = [...b.childNodes];
    B.forEach((y, i) => {
      const x = A[i];
      if (!x) a.append(y);
      else if (x.nodeName !== y.nodeName || x.nodeType === 1 && (x.dataset.k !== y.dataset.k)) x.replaceWith(y);
      else if (x.nodeType === 1) { if (!x.isEqualNode(y)) morph(x, y); }
      else if (x.data !== y.data) x.data = y.data;
    });
    A.slice(B.length).forEach(x => x.remove());
  }
  const last = {};
  function paint(id, html) {
    if (last[id] === html) return;
    last[id] = html;
    const t = document.createElement('div');
    t.innerHTML = html; t.id = id;
    morph($(id), t);
  }

  // ---------- หน้าแรก ----------
  const and = l => l.map(r => r + 1).join(_t(' และ '));
  const sizeTable = (a, b, len) => _t`<div class="tw"><table class="${len > 5 ? 'ten' : ''}"><thead><tr><th>คน</th><th>ดี</th><th>ร้าย</th>${E.sizes(a, len).map((_, i) => `<th>${len > 5 ? '' : _t('ภ.')}${i + 1}</th>`).join('')}</tr></thead><tbody>${Object.keys(E.SIZE).filter(n => +n >= a && +n <= b).map(n => `<tr><td><b>${n}</b></td><td>${n - E.EVIL[n]}</td><td>${E.EVIL[n]}</td>${E.sizes(+n, len).map((s, r) => `<td>${s}${E.hard(+n, len).includes(r) ? '*' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const rules = (len = 10) => {
    const ids = howIds(len), now = U.how && U.how.l[U.how.i], b = k => `<button class="say1" data-a="how" data-v="${k}" aria-label="${now === k ? _t('หยุดฟัง') : _t('ฟังข้อนี้')}" aria-pressed="${now === k}">${icon(now === k ? 'no' : 'spk')}</button>`; let i = 0;
    return rulesText(len).replace('<ol>', `<button class="btn alt hwb" data-a="how" data-v="all${len}">${icon(U.how?.l.length > 1 ? 'no' : 'spk')}${U.how?.l.length > 1 ? _t('หยุดฟัง') : _t('ฟังวิธีเล่นทั้งหมด')}</button><ol>`).replace(/<li><b>|<p class="note pwn"><b>/g, t => { const k = ids[t[1] === 'l' ? i++ : ids.length - 1]; return t[1] === 'l' ? `<li data-k="${k}" class="${now === k ? 'rdn' : ''}">${b(k)}<b>` : `<p class="note rdp ${now === k ? 'rdn' : ''}">${b(k)}<b>`; });
  };
  const rulesText = len => _t`<div class="rules"><ol><li><b>รับบทบาทลับ</b> ฝ่ายดีคือคนส่วนใหญ่ ฝ่ายร้ายซ่อนตัวอยู่และรู้จักกันเอง</li><li><b>เลือกทีมและโหวต</b> ผู้นำเลือกคนไปทำภารกิจ แล้วทุกคนโหวตพร้อมกัน ต้องได้เสียงเกินครึ่ง ถ้าไม่ผ่านให้คนถัดไปเป็นผู้นำ ถ้าไม่ผ่าน 5 ครั้งติด ฝ่ายร้ายชนะ</li><li><b>ทำภารกิจ</b> คนในทีมส่งการ์ดลับ ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกล้มเหลวได้ มีการ์ดล้มเหลวใบเดียวภารกิจก็ล้ม ตอนเปิดผล การ์ดสำเร็จ 1 ใบคือทีมโจมตีเจ้าถิ่น 1 ครั้ง การ์ดล้มเหลวคือเจ้าถิ่นสวนกลับ ลำดับคนโจมตีสุ่มเสมอ ไม่บอกใบ้ว่าใครใส่การ์ดอะไร</li><li><b>การ์ดกลางทาง</b> เมื่อดาบจมน้ำ ของวิเศษเก่าแก่ก็ตื่นขึ้นตามเส้นทาง ระหว่างทีมทำภารกิจ คนที่ไม่ได้ไปแอบวางการ์ดได้คนละ 1 ใบ เกมสับรวมกันแล้วเปิดทุกใบ ใบไหนวางแล้วมีผลแน่นอน เว้นแต่โดนการ์ดใบอื่นขัด ไม่มีใครรู้ว่าใครวาง ระวังหลุมพราง เพราะทีมที่ไม่มีคนทรยศก็ล้มได้ เริ่มเกมได้ ${E.HAND[0]} ใบ จั่วเพิ่มภารกิจละ 1 ใบ ถือได้ไม่เกิน ${E.HAND[1]} ใบ ระดับง่ายมีการ์ดพื้นฐาน 5 แบบ ระดับสูงขึ้นมีการ์ดหลากหลายขึ้น</li><li><b>ร้านค้ากลางคืน</b> (ระดับยากมาก) พ่อค้าแดนภูตเปิดร้านก่อนภารกิจที่ ${len > 5 ? _t('2, 6, 8 และ 10') : _t('2 และ 4')} มีของ 3 ใบ จ่ายด้วยการ์ดในมือ 2–5 ใบตามความแรง ทุกคนยื่นราคาลับพร้อมกัน ใครจ่ายมากกว่าได้ไป คนแพ้ได้การ์ดคืน สมบัติมีค่าเท่า 2 ใบ</li>${len > 5 ? _t`<li><b>ดินแดนสัตว์เทพ</b> (ระดับยากมาก) ก่อนภารกิจที่ 4 (ป่าหมอก) และ 7 (ถ้ำมังกร) ทุกคนยื่นการ์ดแย่งสิทธิ์เข้าได้ คนยื่นมากสุดได้ไปแน่นอน ในรังอาจมีไข่สัตว์เทพ ไข่จะฟักเองก่อนภารกิจถัดไป ถ้าพาลูกสัตว์เข้าดินแดนสัตว์เทพอีกครั้ง จะกลายเป็นร่างเทพที่สั่งผลภารกิจได้</li>` : ''}<li><b>หีบสมบัติ</b> ภารกิจสำเร็จเมื่อไร ทีมจะพบหีบของกษัตริย์องค์ก่อน คำสาบานโต๊ะกลมห้ามเก็บไว้เอง ผู้นำรอบนั้นจึงต้องมอบให้คนอื่น 1 คน (โต๊ะ 16 คนขึ้นไป 2 คน) สมบัติวางกลางทางได้เหมือนการ์ดอื่น แต่เปิดเสมอและผนึกไม่ได้</li><li><b>ตัดสิน</b> เล่นสูงสุด ${len} ภารกิจ รู้ผลเมื่อไรจบเลย ล้มครบ ${E.WIN[len][1]} ฝ่ายร้ายชนะ ถ้าสำเร็จครบ ${E.WIN[len][0]} มือสังหารได้ทายตัวเมอร์ลิน 1 ครั้ง ทายผิดฝ่ายดีชนะ ทายถูกฝ่ายร้ายพลิกกลับมาชนะ</li></ol>
<div>${len > 5 ? _t('<p class="note cxcap">จำนวนคนที่ไปในภารกิจที่ 1–10</p>') : ''}${sizeTable(5, 15, len)}<p class="note" style="margin-top:8px">* ภารกิจที่ ${and(E.hard(7, len))} ของโต๊ะ 7 คนขึ้นไป ต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม</p><p class="note">ถ้าเปิดแรงฮึดไว้ จำนวนคนอาจเพิ่มหรือลด 1 คนตามคะแนนในตอนนั้น เกมบอกบนโต๊ะทุกครั้ง</p><details><summary>โต๊ะใหญ่ 16–${E.MAX} คน</summary>${sizeTable(16, E.MAX, len)}<p class="note" style="margin-top:8px">ทุกภารกิจต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม * ภารกิจที่ ${and(E.hard(16, len))} ต้องมี 3 ใบ และอาจมีอัศวินโต๊ะกลมหลายคน</p></details><p class="note" style="margin-top:8px">${len > 5 ? _t('เกม 10 รอบและโต๊ะ 11 คนขึ้นไปเป็นส่วนขยายของเกมนี้ อยากจบเร็ว เลือกเกมสั้น 5 รอบได้ตอนตั้งค่า') : _t('โต๊ะ 11 คนขึ้นไปเป็นส่วนขยายของเกมนี้')}</p></div><p class="note pwn"><b>พลังตัวละคร</b> พลังติดตัวทำงานเอง ส่วนพลังที่ใช้ได้ 1 ครั้ง เกมจะถามให้เองเมื่อถึงจังหวะ เลือกใช้หรือยังไม่ใช้ก็ได้ ถ้ายังไม่ใช้ เปิดจากปุ่ม “พลังของฉัน” ภายหลังได้</p><p class="note"><b>หลุดจากเกม</b> เกมต่อกลับให้เอง ที่นั่งและบทบาทอยู่ครบ ถ้าเปลี่ยนเครื่องให้ใส่รหัสห้องเดิมแล้วเลือกชื่อตัวเอง</p><p class="note"><b>กระจกแห่งทะเลสาบ</b> (โหมดคลาสสิก 7 คนขึ้นไป เลือกเปิดได้) หลังภารกิจที่ ${E.MIRROR[len].map(r => r + 1).join(', ').replace(/, (\d+)$/, _t(' และ $1'))} ผู้ถือกระจกส่องดูฝ่ายของผู้เล่น 1 คน แล้วกระจกจะย้ายไปอยู่กับคนนั้น</p></div>`;

  // ห้องล่าสุดของเครื่องนี้ ถ้าออกจากหน้าไปโดยไม่ได้กดออก จะกลับเข้าได้ทันที
  const back = () => { const r = load('room'); return r && r.at && Date.now() - r.at < 3 * 3600e3 ? r : null; };
  // ตราชื่อเกม: ดาบปีกทอง + ชื่อเกม สร้างด้วย tools/logo.py
  const logo = () => `<img class="logo" src="logo.webp" alt="${NAME}" width="408" height="708" draggable="false">`;
  // กรอบปีกทองรอบจอ (awe.css)
  const FR = '<i class="fr" aria-hidden="true"></i>';
  const langs = s => `<div class="lang" role="group" aria-label="ภาษา Language 语言">${Object.entries(Lang.ALL).map(([k, t]) => `<button id="lg-${k}" lang="${k}" data-a="lang" data-v="${k}" aria-pressed="${Lang.l === k}"${s ? ` aria-label="${t}"` : ''}>${s ? { th: 'ไทย', en: 'EN', zh: '中文' }[k] : t}</button>`).join('')}</div>`;
  // ไอคอนของยุคกลาง 12 ชิ้นอยู่ใน ui/items.webp: <i class="it it0"> ถึง it11 (ดาบ หนังสือ ลูกแก้ว ม้วนสาร แตร สร้อย การ์ด แผนที่ หน้ากาก ขนนก ระฆัง กุญแจ) ท่าขยับอยู่ใน theme.css
  const home = () => _t`<main><section class="hero${back() ? ' bk2' : ''}">${langs()}${scene('home')}${FR}<div class="ttl"><h1>${logo()}</h1></div><p>เกมจับคนทรยศสำหรับ 5–30 คน นั่งล้อมวง แล้วใช้มือถือคนละเครื่อง</p>
<div class="go">${back() ? _t`<button class="btn" id="b-back2" data-a="back">กลับเข้าห้อง ${esc(back().code)}</button>` : ''}<button class="btn ${back() ? 'alt' : ''}" id="b-new" data-a="new">สร้างห้อง</button><div class="hcode"><input type="text" id="hcode" maxlength="4" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="รหัสห้อง 4 ตัว" placeholder="รหัสห้อง 4 ตัว" value="${esc(U.code || '')}"><button class="btn" id="b-join" data-a="joinh" ${U.busy ? 'disabled' : ''}>เข้าห้อง</button></div><nav class="hm" aria-label="เมนู"><button id="b-solo" data-a="solo"><i class="it it0" aria-hidden="true"></i><span>ซ้อมกับบอท</span></button><button id="b-book" data-a="rules" data-v="how"><i class="it it1" aria-hidden="true"></i><span>คู่มือเกม</span></button><button id="b-demo0" data-a="demo"><i class="it it2" aria-hidden="true"></i><span>ตัวอย่าง</span></button><button id="b-tale0" data-a="tale"><i class="it it3" aria-hidden="true"></i><span>เรื่องราว</span></button></nav></div></section>
<section class="band bk"><p class="lead">เกมจับคนทรยศสำหรับ 5–30 คน นั่งล้อมวง แล้วใช้มือถือคนละเครื่อง</p><button class="cv" id="b-tome" data-a="rules" data-v="how"><img class="tome" src="ui/book.webp" alt="" width="230" height="302" loading="lazy"><span><b>ตำราแห่งรุ่งสาง</b>คู่มือเต็มเล่ม อธิบายการ์ดทุกใบ สัตว์เทพ ตัวละคร และแมพทุกแห่ง</span></button><div class="toc">${[['wide', ['how', 'role', 'land', 'sys']], ['tall', ['aid', 'magic', 'trap', 'gold', 'beast']]].map(([c, l]) => `<div class="${c}">${l.map(k => `<button id="ch-${k}" data-a="rules" data-v="${k}"><img src="ui/t-${k}.webp" alt="" loading="lazy"><span>${Codex.CH.find(x => x[0] === k)[1]}</span></button>`).join('')}</div>`).join('')}</div></section>
<section class="band"><h2>25 ตัวละคร สุ่มใหม่ทุกเกม</h2><div class="strip">${E.ALL.map(r => _t`<button id="c-${r}" class="${E.isGood(r) ? 'g' : 'e'}" data-a="show" data-v="${r}" aria-label="ดู ${ROLE[r].n} เคลื่อนไหว">${figure(r)}${ROLE[r].n}<small>${E.isGood(r) ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}</small></button>`).join('')}</div></section>
<section class="band tour"><button id="b-demo" data-a="demo"><span class="mini-ph" aria-hidden="true">${figure('nimue')}<i></i><i></i><i></i></span><span><b>ดูตัวอย่างการเล่น</b>สาธิตทีละขั้น มีเสียงอธิบาย ราว 2 นาที</span></button><button id="b-tale" data-a="tale"><span class="mini-st" aria-hidden="true">${['morgana', 'arthur', 'mordred'].map(r => figure(r)).join('')}</span><span><b>เรื่องราวก่อนคืนนี้</b>หนังสั้นราวครึ่งนาที ดาบ บัลลังก์ และคนที่เคยทรยศกัน</span></button></section><p class="ver">เวอร์ชัน ${VERSION}</p></main>`;

  // ---------- ตั้งค่าเกม ----------
  // ระดับความยาก 4 ระดับ: [ระดับ, ชื่อแบบ, สิ่งที่เพิ่มเข้ามา] กติกาของแต่ละระดับอยู่ที่ E.LEVEL
  const DIF = [[_t('ง่าย'), _t('คลาสสิก'), _t('บทบาทดั้งเดิม การ์ดพื้นฐาน 5 แบบ สมบัติ 2 แบบ')], [_t('ปานกลาง'), _t('พลังตัวละคร'), _t('25 ตัวละครมีพลัง การ์ด 8 แบบ สมบัติ 3 แบบ')], [_t('ยาก'), _t('การ์ดครบมือ'), _t('การ์ด 10 แบบ สมบัติ 4 แบบ')], [_t('ยากมาก'), _t('เต็มระบบ'), _t('เพิ่มร้านประมูลและสัตว์เทพ')]];
  const LFACE = [() => figure('knight'), () => figure('nimue'), () => `<span class="ic lg emo">${Road.pic('seal')}</span>`, () => `<span class="ic lg emo">${Road.pic('god0')}</span>`];
  const lvStar = k => _t`<i class="lvs" aria-label="${k + 1} จาก 4 ดาว">${'★'.repeat(k + 1)}<s>${'★'.repeat(3 - k)}</s></i>`;
  // จำระดับและจำนวนรอบที่เลือกล่าสุดไว้ใช้กับห้องถัดไป
  // เครื่องที่ยังไม่เคยเล่นจบสักเกม เริ่มที่ระดับง่าย 5 รอบ และเปิดระบบทีละภารกิจ (ปิดได้)
  const newbie = () => !load('played') && !load('nostep');
  const pref = () => ({ ...(load('played') ? E.START : { lv: 0, len: 5 }), ...(load('pref') || {}), step: newbie() }), keepPref = o => save('pref', { lv: E.level(o), len: o.len });
  const lvOpts = (o, edit) => { const lv = E.level(o), len = o.len; return _t`<div class="opts lvp" role="group" aria-label="ระดับความยาก">${DIF.map(([t, nm, sub], c) => `<button class="opt" id="o-m${c}" data-a="mode" data-v="${c}" aria-pressed="${lv === c}" ${edit ? '' : 'disabled'}>${LFACE[c]()}<span>${t} ${lvStar(c)}<small><b>${nm}</b> ${c === 3 && len === 5 ? _t('เพิ่มร้านประมูล สัตว์เทพมีเฉพาะ 10 รอบ') : sub}</small></span></button>`).join('')}</div>`; };
  const stepNote = _t('<p class="lvn"><b>เกมแรก เปิดระบบทีละอย่าง</b> ภารกิจที่ 1 มีแค่เลือกทีม โหวต และการ์ดลับ ภารกิจที่ 2 เพิ่มการ์ดกลางทาง ภารกิจที่ 3 เพิ่มสมบัติ</p>');
  function levels(o, edit) {
    const len = o.len, need = c => _t`ดีชนะที่ ${E.WIN[c][0]} ร้ายชนะที่ ${E.WIN[c][1]}`;
    const q = (c, pic, t) => `<button class="opt" id="o-q${c}" data-a="len" data-v="${c}" aria-pressed="${len === c}" ${edit ? '' : 'disabled'}>${pic}<span>${t}<small>${need(c)}</small></span></button>`;
    return _t`${lvOpts(o, edit)}<h3 class="lvh">จำนวนรอบ</h3><div class="opts">${q(5, Live.still('lake'), _t('5 รอบ'))}${q(10, Live.still('gate'), _t('10 รอบ'))}</div>${o.step ? stepNote : ''}`;
  }
  function options(n, o, edit) {
    const max = E.evilCount(n, o) - 1, used = ['morgana', 'mordred', 'oberon'].filter(k => o[k]).length;
    const b = (k, pic, t, sub, lock) => `<button class="opt" id="o-${k}" data-a="opt" data-v="${k}" aria-pressed="${!!o[k]}" ${!edit || lock ? 'disabled' : ''}>${pic}<span>${t}<small>${sub}</small></span></button>`;
    return _t`<h3 class="lvh">ตัวละครและเรื่องราว</h3><p>ฝ่ายดี ${n - max - 1} คน ฝ่ายร้าย ${max + 1} คน ${o.classic ? _t('มีเมอร์ลินและมือสังหารเสมอ เลือกตัวละครพิเศษเพิ่มได้') : _t('มีเมอร์ลินและมือสังหารเสมอ ที่เหลือสุ่มโดยคุมแต้มพลังของสองฝ่ายให้สูสี')}</p><div class="opts">
${o.classic ? b('percival', figure('percival'), _t('เพอร์ซิวัล'), _t('ฝ่ายดี')) + ['morgana', 'mordred', 'oberon'].map(k => b(k, figure(k), ROLE[k].n, _t('ฝ่ายร้าย'), !o[k] && used >= max)).join('') + (n >= 7 && !o.step ? b('lady', icon('mirror'), _t('กระจกแห่งทะเลสาบ'), _t('ส่องดูฝ่าย')) : '') + b('step', '<span class="ic lg emo"><i class="it it11"></i></span>', _t('เปิดระบบทีละอย่าง'), _t('เหมาะกับคนเล่นครั้งแรก')) : ''}
${o.step ? '' : b('grit', '<span class="ic lg emo"><i class="it it4"></i></span>', _t('แรงฮึด'), _t('ฝ่ายที่ตามอยู่ได้ภารกิจง่ายขึ้น'))}
${n >= 11 ? b('hard', icon('sword'), _t('ฝ่ายร้าย +1'), _t('ยากขึ้นสำหรับฝ่ายดี')) : ''}${b('story', figure('arthur'), _t('เรื่องราว'), _t('หนังสั้นราวครึ่งนาทีก่อนเริ่ม ข้ามได้'))}${b('rp', icon('crown'), _t('สวมบท'), _t('แจกฉายาให้ทุกคน'))}</div>`;
  }
  const top = t => _t`<div class="page"><div class="tpb"><button class="link" id="b-home" data-a="home">‹ หน้าแรก</button>${langs()}</div><h1>${t}</h1>`;
  // เลือกเพศของจิบิก่อนเริ่มเกม แล้วระบบสุ่มอาชีพให้จากเพศนั้น (ไม่เกี่ยวกับบทบาทลับ)
  const sexField = () => _t`<div class="sex" role="group" aria-label="จิบิของคุณ"><span>จิบิของคุณ<small>สุ่มอาชีพให้ใหม่ทุกเกม ไม่เกี่ยวกับบทบาทลับ</small></span>${[['m', _t('ชาย'), _t`สุ่มจาก ${E.SUITS[0]} แบบ`], ['f', _t('หญิง'), _t`สุ่มจาก ${E.SUITS[1]} แบบ`]].map(([k, t, d]) => `<button id="sx-${k}" data-a="sex" data-v="${k}" aria-pressed="${S.g === k}"><img src="${Trek.src(`map/${k === 'm' ? 'boys' : 'girls'}.webp`)}" alt=""><b>${t}</b><small>${d}</small></button>`).join('')}<button id="sx-r" class="any" data-a="sex" data-v="" aria-pressed="${!S.g}">สุ่มเพศให้ด้วย</button></div>`;
  const nameField = _t`<label class="f" for="name">ชื่อของคุณ<input type="text" id="name" maxlength="12" autocomplete="off" placeholder="ไม่เกิน 12 ตัวอักษร" value="${esc(S.name)}"></label>`;

  const solo = () => _t`${top(_t('ซ้อมกับบอท'))}<p>เล่นคนเดียวได้เลย บอทนั่งเต็มโต๊ะที่เหลือ</p><div class="sheet">${sexField()}<div class="count"><span>จำนวนผู้เล่นรวมคุณ</span><span style="display:flex;align-items:center;gap:6px"><button class="sq" id="n-" data-a="n" data-v="-1" aria-label="ลดจำนวน" ${S.n <= E.MIN ? 'disabled' : ''}>−</button><b>${S.n}</b><button class="sq" id="n+" data-a="n" data-v="1" aria-label="เพิ่มจำนวน" ${S.n >= E.MAX ? 'disabled' : ''}>+</button></span></div><div class="quick">${[5, 7, 10, 15, 20, 30].map(k => `<button id="nq${k}" data-a="nset" data-v="${k}" aria-pressed="${S.n === k}">${k}</button>`).join('')}</div><h2>ระดับความยาก</h2>${levels(S.o, true)}${options(S.n, { ...S.o, story: S.story }, true)}<div class="opts">${soundOpt()}</div><button class="btn wide" id="b-go" data-a="go">เริ่มเกม</button></div></div>`;
  const noServer = _t`<div class="sheet"><h2>หน้านี้เป็นตัวอย่าง</h2><p>ลองเล่นกับบอทได้เต็มเกม ส่วนห้องหลายคนต้องเปิดจากเซิร์ฟเวอร์เกมที่ติดตั้งแล้ว</p><button class="btn wide" id="b-solo2" data-a="solo">ซ้อมกับบอท</button></div>`;
  const create = () => `${top(_t('สร้างห้อง'))}${U.noServer ? noServer : _t`<div class="sheet"><h2>ระดับความยาก</h2>${levels(S.o, true)}<p class="lvn">เปลี่ยนได้อีกในห้องรอ</p></div><div class="sheet"><h2>เล่นบนเครื่องนี้ด้วย</h2>${nameField}${sexField()}<button class="btn wide" id="b-c1" data-a="create" ${U.busy ? 'disabled' : ''}>สร้างห้องและร่วมเล่น</button></div><div class="sheet"><h2>ใช้เครื่องนี้เป็นจอกลาง</h2><p>เหมาะกับ iPad หรือ notebook วางกลางวง แสดงโต๊ะ ผลโหวต และฉากเรื่อง โดยไม่แสดงข้อมูลลับ</p><button class="btn alt wide" id="b-c2" data-a="createtv" ${U.busy ? 'disabled' : ''}>สร้างห้องเป็นจอกลาง</button></div>`}</div>`;
  const join = () => `${top(_t('เข้าห้อง'))}${U.noServer ? noServer : _t`<div class="sheet"><label class="f" for="code">รหัสห้อง 4 ตัว<input type="text" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(U.code || '')}"></label>${nameField}${sexField()}<button class="btn wide" id="b-j1" data-a="enter" ${U.busy ? 'disabled' : ''}>เข้าร่วมเล่น</button><button class="link" id="b-j2" data-a="entertv">เข้าเป็นจอกลาง (ไม่ร่วมเล่น)</button></div>`}</div>`;
  const moved = () => _t`${top(_t('เปิดเกมในหน้าต่างอื่นแล้ว'))}<div class="sheet"><p>ห้องนี้ย้ายไปเล่นในหน้าต่างล่าสุดของเครื่องนี้</p><button class="btn wide" id="b-back" data-a="resume">กลับมาเล่นที่หน้าต่างนี้</button></div></div>`;

  const roomUrl = () => (N.url || location.origin) + '/#' + S.code;
  let qrFor = '', qrSvg = '';
  function qr() {
    const u = roomUrl();
    if (qrFor !== u) { const q = qrcode(0, 'M'); q.addData(u); q.make(); qrFor = u; qrSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
    return qrSvg;
  }
  // ---------- ห้องรอ ----------
  // บน: ท้องพระโรงที่ทุกคนยืนรอ  กลาง: แท็บ ผู้เล่น วิธีเล่น เรื่องราว การ์ด ตั้งค่า  ล่าง: แถบพร้อมเล่น/เริ่มเกม  (หน้าตาอยู่ใน lobby.css)
  const it = (k, c = '') => `<i class="it it${k} ${c}" aria-hidden="true"></i>`;
  // ชุดของแต่ละคนในห้องรอ (ตัวจริงสุ่มตอนเริ่มเกม) ซ้ำเมื่อไรเลื่อนไปชุดถัดไปในกลุ่มเดียวกัน
  const lookOf = P => { const [M, F] = E.SUITS, used = new Set(); return P.map((x, i) => { const [a, n, k0] = x.g === 'm' ? [0, M, i * 5 + 1] : x.g === 'f' ? [M, F, i * 5] : [0, M + F, i * 7 + 3]; let k = a + k0 % n; for (let j = 0; j < n && used.has(k); j++) k = a + (k - a + 1) % n; used.add(k); return k; }); };
  const TIME = [[_t('ปกติ'), _t('วางการ์ดราว 1 นาทีครึ่ง ประมูลราว 2 นาที เริ่มนับหลังทุกคนดูฉากจบ ตอบครบเมื่อไรไปต่อทันที')], [_t('นานขึ้น'), _t('วางการ์ดราว 2 นาทีครึ่ง ประมูลราว 3 นาทีครึ่ง เหมาะกับวงที่เล่นครั้งแรก ตอบครบเมื่อไรไปต่อทันที')], [_t('ไม่จับเวลา'), _t('รอจนทุกคนตอบ หัวห้องกดไปต่อได้ถ้ารอนานเกินไป')]];
  // กติกาย่อ ใช้ทั้งแท็บวิธีเล่นและกล่องบนจอกลาง: [ไอคอน, หัวข้อ, คำอธิบาย]
  function steps(n, o) {
    const k = E.failsNeeded(n, 0, o.len), L = [
      [8, _t('เปิดบทบาทลับ'), _t('บังจอ ดูคนเดียว ฝ่ายร้ายรู้จักกันเอง ฝ่ายดีไม่รู้ว่าใครเป็นใคร')],
      [4, _t('ผู้นำเลือกทีม'), _t('ถกกันได้เต็มที่ว่าใครควรไป')],
      [9, _t('โหวตพร้อมกัน'), _t('ต้องเห็นด้วยเกินครึ่ง ทีมจึงได้ไป ไม่ผ่าน 5 ครั้งติด ฝ่ายร้ายชนะ')],
      [6, _t('คนในทีมส่งการ์ดลับ'), k > 1 ? _t`ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกล้มเหลวได้ มีล้มเหลว ${k} ใบ ภารกิจก็ล้ม` : _t('ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกล้มเหลวได้ ใบเดียวภารกิจก็ล้ม')]];
    if (o.road || o.step) L.push([7, _t('คนที่ไม่ได้ไป วางการ์ดกลางทาง'), _t('จะช่วยหรือขวางก็ได้ ไม่มีใครรู้ว่าใครวาง')]);
    if (E.level(o) > 2) L.push([11, _t('บางภารกิจมีร้านประมูล'), _t('จ่ายด้วยการ์ดในมือ ยื่นราคาลับพร้อมกัน แพ้ได้การ์ดคืน')]);
    L.push([2, _t('จับพิรุธ แล้ววนใหม่'), _t('ใครพูดไม่ตรงกับที่ทำ ผลโหวตคือเบาะแส')]);
    return L;
  }
  const LAST = [0, _t('เฮือกสุดท้าย'), _t('ฝ่ายดีทำครบแล้ว แต่ถ้ามือสังหารทายตัวเมอร์ลินถูก ฝ่ายร้ายพลิกชนะ')];
  const sides = (n, o) => { const m = Math.max(n, E.MIN), e = E.evilCount(m, o); return [m, m - e, e]; };
  const kinds = o => { const K = Road.KEYS, beast = E.level(o) > 2 && o.len > 5 ? ['egg0', 'cub0', 'god0'] : []; return [['trap', _t('กับดัก'), _t('ขวางทีม')], ['aid', _t('เสริม'), _t('ช่วยทีม')], ['magic', _t('เวท'), _t('พลิกสถานการณ์')], ['gold', _t('สมบัติ'), E.level(o) > 2 ? _t('ได้จากหีบและร้านประมูล') : _t('ได้จากหีบ')], ['beast', _t('สัตว์เทพ'), _t('หายาก มีเฉพาะ 10 รอบ')]].map(([k, t, d]) => [k, t, d, [...K.filter(c => Road.kind(c) === k), ...(k === 'beast' ? beast : [])]]).filter(x => x[3].length); };
  const cardId = k => k.replace(/\d$/, ''), exOf = k => Codex.CARD[cardId(k)]?.ex || '';
  const LTAB = {
    p(v) {
      const P = v.lobby.P, n = P.length, show = U.qr ?? v.host;
      return `${show ? _t`<div class="invq"><div class="qr" data-k="${esc(roomUrl())}">${qr()}</div><p><b>ให้เพื่อนสแกนเพื่อเข้าห้อง</b>หรือเปิดเว็บแล้วใส่รหัส ${esc(S.code)}${N.url ? _t(' (ทุกเครื่องต้องอยู่ใน Wi-Fi เดียวกัน)') : ''}</p></div>` : ''}
${_t`<h2>ผู้เล่น ${n} จาก ${E.MAX}</h2><p>เรียงตามที่นั่งจริงรอบวง ผู้นำจะวนตามลำดับนี้</p>`}<ol class="lpl ${n > 8 && !v.host ? 'long' : ''}">${P.map((x, i) => `<li data-k="${esc(x.n)}">${shield(i)}<span>${esc(x.n)} <small>${[x.b ? _t('บอท') : '', i === v.me && x.n !== _t('คุณ') ? _t('คุณ') : '', i === v.hostSeat ? _t('หัวห้อง') : '', v.off.includes(i) ? _t('หลุดการเชื่อมต่อ') : ''].filter(Boolean).join(' · ')}</small></span>${x.b || i === v.hostSeat || v.off.includes(i) ? '' : x.r ? _t('<em>✓ พร้อม</em>') : _t('<em class="w">กำลังอ่านกติกา</em>')}${v.host ? _t`<button class="mini" id="mu${i}" data-a="move" data-v="${i}" aria-label="เลื่อน ${esc(x.n)} ขึ้น" ${i ? '' : 'disabled'}>↑</button><button class="mini" id="kk${i}" data-a="kick" data-v="${i}" aria-label="นำ ${esc(x.n)} ออก" ${i === v.me ? 'disabled' : ''}>✕</button>` : ''}</li>`).join('')}</ol>${v.host ? _t`<div class="row2"><button class="btn alt" id="b-bot" data-a="bot" data-v="1" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท</button><button class="btn alt" id="b-bot5" data-a="bot" data-v="5" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท 5 ตัว</button></div>` : ''}${v.me >= 0 ? sexField() : ''}`;
    },
    how(v) {
      const o = v.lobby.o, [m, g, e] = sides(v.lobby.P.length, o), [W, L] = E.WIN[o.len];
      return `<h2>${_t('รู้ไว้ 1 นาที ก่อนเล่น')}</h2><div class="goal">${_t`<div><b>ฝ่ายดี ${g} คน</b>ชนะเมื่อภารกิจสำเร็จครบ ${W} ครั้ง</div><div><b>ฝ่ายร้าย ${e} คน</b>ชนะเมื่อภารกิจล้มเหลวครบ ${L} ครั้ง</div>`}</div><ol class="stp">${steps(m, o).map(([i, t, d]) => `<li>${it(i)}<div><b>${t}</b>${d}</div></li>`).join('')}</ol><p class="tipb"><b>${LAST[1]}</b> ${LAST[2]}</p><p class="tipb">${_t('<b>มารยาทโต๊ะ</b> พูดไม่จริงได้ แต่ห้ามโชว์หน้าจอให้ใครดู')}</p><div class="row2"><button class="btn alt" id="b-lhow" data-a="lhow">${_t('ฟังเสียงอธิบาย')}</button><button class="btn alt" id="b-ldemo" data-a="demo">${_t('ดูตัวอย่างการเล่น')}</button></div><button class="link" id="b-lbook" data-a="rules" data-v="how">${_t('เปิดคู่มือเต็มเล่ม')}</button>`;
    },
    tale(v) {
      const o = v.lobby.o, e = sides(v.lobby.P.length, o)[2], Q = Array.from({ length: o.len }, (_, r) => questAt(r, o.len));
      return `<div class="stimg"><img src="live/q-lake.webp?21" alt=""><h2>${_t('คืนสุดท้ายก่อนรุ่งสาง')}</h2></div><div class="tlx"><p>${_t('ณ โต๊ะกลม อัศวินทุกคนเคยสาบานว่าจะไม่มีวันทรยศ แต่คืนนี้ เมอร์ลินสัมผัสได้ถึงคำโกหกในหมู่พวกเรา')}</p><p>${_t('มอร์เดร็ดหมายล้มกษัตริย์อาเธอร์ ดาบศักดิ์สิทธิ์จึงทิ้งตัวลงก้นทะเลสาบ รอคนที่คู่ควรมาพบก่อนฟ้าสาง')}</p><p>${_t`พวกคุณมีเวลาถึงรุ่งเช้า แต่คนทรยศ ${e} คนนั่งอยู่ในวงนี้ และอาจกำลังยิ้มให้คุณอยู่`}</p></div><button class="btn wide" id="b-ltale" data-a="tale">${_t('ดูหนังสั้น ครึ่งนาที')}</button><div class="kh">${_t('เส้นทางคืนนี้')} <small>${_t`${o.len} ภารกิจ`}</small></div><ol class="rtl">${Q.map((q, r) => `<li data-k="${q.k}"><img src="story/q-${q.k}.webp?21" alt="" loading="lazy"><div><b>${r + 1}. ${q.n}</b>${q.d}</div></li>`).join('')}</ol>`;
    },
    card(v) {
      const o = v.lobby.o, n = v.lobby.P.length, L = kinds(o), all = L.flatMap(x => x[3]), k = all.includes(U.lc) ? U.lc : all[0], cast = o.classic ? ['merlin', 'assassin', 'knight', 'minion', ...['percival', 'morgana', 'mordred', 'oberon'].filter(x => o[x])] : E.ALL;
      return `<h2>${_t('การ์ดที่จะเจอในห้องนี้')}</h2><div class="ckw"><div class="cko" data-k="cko" aria-live="polite"><div class="tn">${Road.face(k)}</div><div><b class="n">${Road.I(k)[0]}</b><p>${Road.I(k)[1]}</p>${exOf(k) ? `<p class="exm"><i>${_t('ตัวอย่างการใช้')}</i> ${exOf(k)}</p>` : ''}<button class="link" id="b-lread" data-a="lread" data-v="${k}">${_t('อ่านละเอียด')}</button></div></div>${L.map(([g, t, d, l]) => `<div class="kh">${t} <small>${d}</small></div><div class="ckg">${l.map(c => Road.tile(c, `id="lc-${c}" data-a="lcard" data-v="${c}" aria-pressed="${c === k}"`)).join('')}</div>`).join('')}</div><div class="kh">${_t('ตัวละคร')} <small>${o.classic ? _t('แตะเพื่ออ่าน') : _t`สุ่ม ${Math.max(n, E.MIN)} จาก 25 ตัว แตะเพื่ออ่านพลัง`}</small></div><div class="fcs">${cast.map(x => `<button id="lf-${x}" data-a="show" data-v="${x}" aria-label="${ROLE[x].n}">${figure(x)}<span>${ROLE[x].n}</span></button>`).join('')}</div>`;
    },
    set(v) {
      const o = v.lobby.o, n = v.lobby.P.length, lv = E.level(o), tm = o.tm || 0, seg = (id, a, l, now) => `<div class="seg3" style="--c:${l.length}" role="group">${l.map(([x, t, d]) => `<button id="${id}${x}" data-a="${a}" data-v="${x}" aria-pressed="${x === now}">${t}${d ? `<small>${d}</small>` : ''}</button>`).join('')}</div>`, yes = x => (x ? _t('เปิด') : _t('ปิด')), [, g, e] = sides(n, o);
      const need = c => _t`ดีชนะที่ ${E.WIN[c][0]} ร้ายชนะที่ ${E.WIN[c][1]}`;
      if (!v.host) return `<h2>${_t('ห้องนี้')}</h2><p>${_t('หัวห้องเป็นคนเลือก')}</p><div class="sumy">${[[_t('ระดับความยาก'), `${DIF[lv][0]} ${lvStar(lv)}`], [_t('จำนวนรอบ'), _t`${o.len} รอบ`], [_t('ฝ่ายดี / ฝ่ายร้าย'), `${g} / ${e}`], [_t('เวลาอ่านการ์ด'), TIME[tm][0]], ...(o.step ? [] : [[_t('แรงฮึด'), yes(o.grit)]]), [_t('เรื่องราว'), yes(o.story)], [_t('สวมบท'), yes(o.rp)]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>${o.step ? stepNote : ''}<div class="opts">${soundOpt()}</div><p class="sm">${_t('เสียงจะออกจากจอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง')}</p>`;
      return `<h2>${_t('ตั้งค่าห้อง')}</h2><div class="kh">${_t('ระดับความยาก')}</div>${lvOpts(o, true)}${o.step ? stepNote : ''}<div class="kh">${_t('จำนวนรอบ')}</div>${seg('o-q', 'len', [5, 10].map(c => [c, _t`${c} รอบ`, need(c)]), o.len)}<div class="kh">${_t('เวลาอ่านการ์ดและประมูล')}</div>${seg('o-tm', 'tm', TIME.map((x, k) => [k, x[0]]), tm)}<p class="tipb">${TIME[tm][1]}</p>${n < E.MIN ? `<p class="lvn">${_t`รออีก ${E.MIN - n} คน จึงเลือกตัวละครและตัวเลือกอื่นได้`}</p>` : options(n, o, true)}<div class="opts">${soundOpt()}</div><p class="sm">${_t('เสียงจะออกจากจอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง')}</p>`;
    },
  };
  function crowd(v) {
    const P = v.lobby.P, n = P.length, look = lookOf(P), max = 7, L = P.map((_, i) => i), me = v.me; if (!n) return `<div class="crowd"><p>${_t('รอคนแรกสแกนเข้ามา')}</p></div>`;
    const l = n <= max ? L : [...L.filter(i => i !== me).slice(0, max - 2), ...(me >= 0 ? [me] : [max - 2])].sort((a, b) => a - b);
    return `<div class="crowd" style="--n:${l.length + (n > l.length ? 1 : 0)}">${l.map(i => { const x = P[i], ok = x.r && !x.b && i !== v.hostSeat; return `<i class="${ok ? 'ok' : ''} ${i === me ? 'me' : ''} ${v.off.includes(i) ? 'off' : ''}" data-k="cw-${esc(x.n)}"><canvas class="ck" width="300" height="300" data-i="${i}" data-w="${look[i]}" data-p="${ok ? 'joy' : 'idle'}" aria-hidden="true"></canvas><u>${esc(x.n)}</u></i>`; }).join('')}${n > l.length ? `<i class="more" data-k="cw+"><b>+${n - l.length}</b></i>` : ''}</div>`;
  }
  function mountCrowd() {
    const l = [...document.querySelectorAll('#app canvas.ck')]; if (!l.length) return; const v = view(); if (!v?.lobby) return; Trek.dress(lookOf(v.lobby.P));
    l.forEach(c => { const k = c.dataset.w + c.dataset.p; if (c.onK === k) return; c.onK = k; Trek.sticker(c, +c.dataset.i, c.dataset.p); });
  }
  const wideLob = () => innerWidth >= 860 && S.mode !== 'demo';
  function lobTab(v) { const w = wideLob(); let t = S.mode === 'demo' ? 'p' : U.lt || (v.host ? 'p' : 'how'); if (w && t === 'p') t = v.host ? 'set' : 'how'; return t; }
  function lobby(v) {
    if (big(v)) return wallLobby(v);
    const P = v.lobby.P, n = P.length, few = n < E.MIN, w = wideLob(), t = lobTab(v), H = P.filter((x, i) => !x.b && i !== v.hostSeat), ok = H.filter(x => x.r).length, wait = H.filter(x => !x.r).map(x => esc(x.n)), mine = v.me >= 0 && P[v.me]?.r;
    const tab = (k, i, x) => `<button role="tab" id="lt-${k}" data-a="lt" data-v="${k}" aria-selected="${t === k}">${it(i)}<span>${x}</span></button>`;
    const say = few ? _t`รออีก ${E.MIN - n} คน` : H.length ? _t`พร้อมแล้ว ${ok} จาก ${H.length} คน` : _t`ครบ ${n} คนแล้ว`, sub = !v.host ? _t('รอหัวห้องเริ่มเกม') : few ? _t('หรือเพิ่มบอทให้ครบ') : wait.length ? _t`รอ ${wait.length > 2 ? wait[0] : wait.join(', ')}${wait.length > 2 ? _t` และอีก ${wait.length - 1} คน` : ''} อ่านกติกา` : _t('เริ่มได้เลย');
    return `${netBar()}<div class="lob ${w ? 'lw2' : ''}"><div class="lh"><img class="bg" src="live/q-throne.webp?21" alt=""><div class="ltop"><button class="link" id="b-leave" data-a="ask">${_t('‹ ออก')}</button>${langs(1)}</div><div class="lcode"><div><span>${_t('รหัสห้อง')}</span><b>${esc(S.code)}</b></div><div class="lk"><button id="b-lqr" data-a="lqr">QR</button><button id="b-share" data-a="share">${_t('ส่งลิงก์')}</button><button id="b-tvh" data-a="tvhelp" aria-label="${_t('ต่อจอกลาง')}">${Lang.l === 'en' ? 'TV' : _t('จอกลาง')}</button></div></div>${crowd(v)}</div>
<nav class="ltab" role="tablist" aria-label="${_t('ห้องรอ')}">${w ? '' : tab('p', 8, _t('ผู้เล่น'))}${tab('how', 1, _t('วิธีเล่น'))}${tab('tale', 3, _t('เรื่องราว'))}${tab('card', 6, _t('การ์ด'))}${tab('set', 11, v.host ? _t('ตั้งค่า') : _t('ห้องนี้'))}</nav>
${w ? `<section class="lpan lps" data-k="lps">${LTAB.p(v)}</section>` : ''}<section class="lpan" data-k="lp-${t}" role="tabpanel">${LTAB[t](v)}</section>
<div class="lobar"><p role="status"><b>${say}</b><span>${sub}</span></p>${v.host ? `<button class="btn" id="b-start" data-a="start" ${few ? 'disabled' : ''}>${_t('เริ่มเกม')}</button>` : v.me >= 0 ? `<button class="btn ${mine ? 'alt' : ''}" id="b-rdy" data-a="rdy" aria-pressed="${!!mine}">${mine ? _t('✓ พร้อมแล้ว') : _t('พร้อมเล่น')}</button>` : ''}</div></div>`;
  }
  const netBar = () => S.mode === 'net' && (!N.on || N.lost) ? _t`<div class="net" role="status"><i class="wheel" aria-hidden="true"></i><span><b>${N.on ? _t('กำลังกู้ห้อง') : _t('สัญญาณหลุด')}</b> ${N.on ? _t('รอสักครู่ ที่นั่งและบทบาทยังอยู่') : _t`กำลังกลับเข้าห้อง ${esc(S.code)} ให้เอง ที่นั่งยังเป็นของคุณ`}</span><button id="b-retry" data-a="retry">ลองตอนนี้</button></div>` : '';
  // กลับเข้าเกมจากเครื่องใหม่
  const claim = () => { const c = U.claim; return _t`${top(_t('กลับเข้าเกม'))}<div class="sheet">${c.wait ? _t`<h2>รอยืนยันว่าคุณคือ ${esc(c.wait)}</h2><p>หัวห้องจะเห็นคำขอบนจอ บอกให้กด “ใช่ ให้กลับเข้า”</p><button class="btn alt wide" id="b-c0" data-a="reclaim">เลือกชื่ออื่น</button>` : _t`<h2>ห้อง ${esc(c.code)} กำลังเล่นอยู่ คุณคือใคร</h2><p>เลือกชื่อเดิมของคุณ หัวห้องจะยืนยันอีกครั้ง แล้วคุณจะได้ที่นั่งและบทบาทเดิม</p><div class="opts">${c.P.map(x => _t`<button class="opt" id="cl${x.i}" data-a="reseat" data-v="${x.i}">${shield(x.i)}<span>${esc(x.n)}<small>หลุดอยู่ตอนนี้</small></span></button>`).join('')}</div>`}<button class="link" id="b-j2" data-a="entertv">เข้าเป็นจอกลาง (ไม่ร่วมเล่น)</button></div></div>`; };
  const asksBox = v => (v.asks || []).map(x => _t`<div class="askin" data-k="${x.id}"><p><b>มีเครื่องใหม่ขอกลับมาเป็น ${esc(x.n)}</b> ถามเจ้าตัวก่อนยืนยัน เพราะเครื่องนี้จะเห็นบทบาทลับ</p><div class="row2"><button class="btn" id="gy${x.id}" data-a="grant" data-v="${x.id}">ใช่ ให้กลับเข้า</button><button class="btn alt" id="gn${x.id}" data-a="deny" data-v="${x.id}">ไม่ใช่</button></div></div>`).join('');
  // ตัวเลขนับถอยหลังที่เดินเองโดยไม่ต้องวาดหน้าใหม่
  const secs = ms => { const e = N.at + ms; return `<b class="sec" data-end="${e}">${Math.max(0, Math.ceil((e - Date.now()) / 1000))}</b>`; };
const mmss = k => (k > 59 ? `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}` : String(k)), remain = e => Math.max(0, Math.ceil((e - Date.now()) / 1000));
  setInterval(() => { for (const e of document.querySelectorAll('.sec')) { const k = remain(e.dataset.end), t = e.dataset.mm ? mmss(k) : String(k); if (e.textContent !== t) e.textContent = t; const b = e.closest('.tbar'); if (b) { b.style.setProperty('--w', Math.min(1, (e.dataset.end - Date.now()) / e.dataset.mm).toFixed(3)); b.classList.toggle('hot', k <= 10); } } }, 500);
  // แถบเวลาอ่านการ์ด: เริ่มนับเมื่อทุกคนเห็นหน้านี้ ขอเวลาเพิ่มได้โดยโต๊ะไม่รู้ว่าใครขอ
  function clockBar(v) {
    const p = v.p; if (S.mode !== 'net' || !p || !['power', 'quest', 'gift'].includes(p.ph)) return '';
    const mine = v.me >= 0 && !p.D.includes(v.me) && (p.ph !== 'gift' || p.giver === v.me);
    if (v.hold) return `<div class="tbar hold" data-k="tb"><div><b>${_t('อ่านได้ตามสบาย')}</b><span>${_t('เริ่มจับเวลาเมื่อทุกคนเปิดถึงหน้านี้')}</span></div></div>`;
    if (!v.left) return p.o.tm === 2 ? `<div class="tbar hold" data-k="tb"><div><b>${_t('ไม่จับเวลา')}</b><span>${_t('อ่านให้เข้าใจก่อน แล้วค่อยตอบ')}</span></div></div>` : '';
    const e = N.at + v.left, k = remain(e); if (U.clk?.q !== p.q) U.clk = { q: p.q, m: 1 }; U.clk.m = Math.max(U.clk.m, v.left);
    return `<div class="tbar ${k <= 10 ? 'hot' : ''}" data-k="tb" style="--w:${Math.min(1, k * 1000 / U.clk.m).toFixed(3)}"><div><b class="sec" data-mm="${U.clk.m}" data-end="${e}">${mmss(k)}</b><span>${_t('ตอบครบทุกคนเมื่อไรไปต่อทันที')}</span></div>${mine && v.mo < 3 ? `<button id="b-more" data-a="more">${_t('ขอเวลาเพิ่ม')}<small>${_t('+30 วินาที')}</small></button>` : ''}</div>`;
  }

  // ---------- โต๊ะกลม ----------
  const RING = {};
  const FLAT = .68; // โต๊ะแนวกว้างบนจอกลาง: สูงเป็นสัดส่วนนี้ของความกว้าง
  function ring(n, tall, flat) {
    const key = n + (flat ? 'f' : tall ? 't' : '');
    if (RING[key]) return RING[key];
    const a = flat ? .43 : .405, b = flat ? .265 : tall ? .535 : .4, M = 1440, pts = [], len = [0];
    for (let i = 0; i <= M; i++) { const t = Math.PI / 2 + i / M * 2 * Math.PI; pts.push([a * Math.cos(t), b * Math.sin(t)]); if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const out = [];
    for (let s = 0, j = 0; s < n; s++) { while (len[j] < s / n * len[M]) j++; out.push([50 + pts[j][0] * 100, 50 + pts[j][1] * 100 / (flat ? FLAT : tall ? 1.28 : 1)]); }
    return RING[key] = out;
  }
  // 16 คนขึ้นไป: สลับแถวนอกกับแถวใน ชื่อจะไม่ทับกัน แต่ลำดับรอบวงยังเหมือนเดิม
  function ring2(n, tall, flat) {
    const key = n + (flat ? 'F' : tall ? 'T' : 'W');
    if (RING[key]) return RING[key];
    const H = flat ? FLAT : tall ? 1.58 : 1, R = flat ? [[.46, .29], [.335, .175]] : tall ? [[.425, .705], [.268, .505]] : [[.45, .44], [.305, .298]], M = 1440, len = [0], pt = (t, [a, b]) => [a * Math.cos(t), b * Math.sin(t)], ang = i => Math.PI / 2 + i / M * 2 * Math.PI;
    const mid = [(R[0][0] + R[1][0]) / 2, (R[0][1] + R[1][1]) / 2];
    for (let i = 1; i <= M; i++) { const a = pt(ang(i - 1), mid), b = pt(ang(i), mid); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const last = n % 2 ? 1.7 : 1, tot = n - 1 + last, out = [];
    for (let s = 0, j = 0; s < n; s++) { while (len[j] < s / tot * len[M]) j++; const q = pt(ang(j), R[s % 2]); out.push([50 + q[0] * 100, 50 + q[1] * 100 / H]); }
    return RING[key] = out;
  }
  // ความกว้างของชื่อ (หน่วยเป็นตัวอักษร) ใช้ย่อตัวหนังสือให้ชื่อขึ้นครบ สระบนล่างกับวรรณยุกต์ไม่กินที่ อักษรจีนกว้างกว่า
  const wide = s => Math.max(4, [...s].reduce((m, c) => m + (/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(c) ? 0 : /[\u2e80-\uffff]/.test(c) ? 1.6 : /[A-Z@%&]/.test(c) ? 1.2 : /[ijl.' ]/.test(c) ? .6 : 1), 0)).toFixed(1);
  const wood = '<img class="wood" src="ui/table.webp" alt="" draggable="false">';

  // จำนวนคนของทุกภารกิจ: ที่ผ่านแล้วใช้จำนวนที่ไปจริง ภารกิจนี้ใช้จำนวนที่เกมประกาศ (แรงฮึดอาจเพิ่มหรือลด 1 คน)
  const sizesOf = p => E.sizes(p.P.length, LEN(p)).map((s, r) => (p.res[r] ? p.res[r].t.length : r === p.R && p.z ? p.z : s));
  const gritText = p => (p.gr > 0 ? _t('<p class="grit hrn"><b>แรงฮึด</b> ฝ่ายดีใกล้ชนะกว่า ภารกิจนี้ทีมใหญ่ขึ้น 1 คน</p>') : p.gr < 0 ? _t('<p class="grit hrn"><b>แรงฮึด</b> ฝ่ายร้ายใกล้ชนะกว่า ภารกิจนี้ทีมเล็กลง 1 คน</p>') : '');
  const loot = (p, r) => (p.o.step ? r > 1 : p.o.road); // แมพนี้มีหีบสมบัติไหม (เกมแรกเปิดหีบตั้งแต่ภารกิจที่ 3)
  const goal = p => { const [w, l] = E.WIN[LEN(p)]; return _t`<span class="nb">ดีต้องสำเร็จ ${w}</span> <span class="nb">ร้ายต้องทำล้ม ${l}</span>`; };
  function table(v) {
    const { p, me } = v, n = p.P.length, flat = big(v), huge = n > E.SMALL, tall = !flat && n > 10 && innerWidth < 560, pos = huge ? ring2(n, tall, flat) : ring(n, tall, flat), base = Math.max(0, me);
    const mine = p.ph === 'propose' && p.L === me, canGift = p.ph === 'gift' && p.giver === me, sel = canGift ? U.sel : p.ph === 'gift' ? [] : mine ? (U.sel = U.sel.filter(i => !p.ban.includes(i))) : p.ph === 'propose' ? v.d : p.T;
    const canStab = p.ph === 'stab' && p.as === me, canLook = p.ph === 'lady' && p.lady === me;
    const h = p.H[p.H.length - 1], showVote = p.ph === 'voted';
    // จิบิที่นั่งรอบโต๊ะ: ท่าทางมาจากสิ่งที่ทุกคนเห็นอยู่แล้วเท่านั้น
    const face = p.P[0].k !== undefined && Trek.faces(p.P.length, render), won = p.ph === 'over' && p.roles ? i => (E.isGood(p.roles[i]) ? 'good' : 'evil') === p.win : null;
    const mood = i => (v.off.includes(i) && !v.sub.includes(i) ? 'zz' : won ? (won(i) ? 'joy' : 'sad') : showVote ? (h.y.includes(i) ? 'yes' : 'no') : p.ph === 'result' && p.T.includes(i) ? (p.res[p.res.length - 1].ok ? 'joy' : 'sad') : sel.includes(i) ? 'up' : i === p.L && p.ph === 'propose' ? 'ld' : p.D.includes(i) ? 'ok' : 'id');
    return `<div class="tbl ${flat ? 'flat' : tall ? 'tall' : ''} ${huge ? 'huge' : n > 10 ? 'many' : ''}"><div class="ring b"></div><div class="ring"></div>${wood}
<div class="mid"><h2>${p.ph === 'over' ? (p.win === 'good' ? _t('ฝ่ายดีชนะ') : _t('ฝ่ายร้ายชนะ')) : p.ph === 'stab' ? _t('เฮือกสุดท้าย') : p.ph === 'story' ? _t('ก่อนคืนนี้') : p.ph === 'reveal' ? _t('รับบทบาท') : p.ph === 'gift' ? _t('หีบสมบัติ') : _t('ภารกิจที่ ') + (p.R + 1)}</h2>
<div class="coins ${LEN(p) > 5 ? 'ten' : ''}">${sizesOf(p).map((s, r) => { const x = p.res[r]; return x ? _t`<span class="coin ${x.ok ? 'w' : 'l'}" data-k="d${r}" aria-label="ภารกิจ ${r + 1} ${x.ok ? _t('สำเร็จ') : _t('ล้มเหลว')}"></span>` : _t`<span class="coin ${r === p.R && !['stab', 'over'].includes(p.ph) ? 'now' : ''} ${E.hard(n, LEN(p)).includes(r) ? 'two' : ''}" data-k="c${r}" aria-label="ภารกิจ ${r + 1} ใช้ ${s} คน">${s}${r === p.R && p.gr ? `<sup>${p.gr > 0 ? '+1' : '−1'}</sup>` : ''}</span>`; }).join('')}</div>
${['stab', 'over', 'reveal', 'story', 'gift'].includes(p.ph) ? '' : `<div class="pips" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < p.V + (showVote && !p.ok ? 1 : 0) ? 'x' : ''}"></i>`).join('')}</div><p>${p.V >= 4 ? _t('ข้อเสนอสุดท้าย ถ้าไม่ผ่านฝ่ายร้ายชนะ') : _t`ข้อเสนอที่ ${p.V + 1} จาก 5`}</p>`}${['reveal', 'story'].includes(p.ph) ? `<p>${goal(p)}</p>` : ''}</div>
${p.P.map((x, i) => {
      const [l, t] = pos[(i - base + n) % n];
      const pick = mine && !p.ban.includes(i) || canGift && i !== me || canLook && i !== me && !p.past.includes(i) || canStab && !p.ev.includes(i);
      const side = p.roles ? (E.isGood(p.roles[i]) ? 'isg' : 'ise') : p.ev ? (p.ev.includes(i) ? 'ise' : '') : '';
      const on = sel.includes(i) && !['over', 'stab'].includes(p.ph) || (canLook || canStab) && U.pick === i;
      return `<button class="seat ${i === me ? 'me' : ''} ${v.off.includes(i) && !v.sub.includes(i) ? 'off' : ''} ${pick ? 'pick' : ''} ${p.ban.includes(i) ? 'ban' : ''} ${on ? 'on' : ''} ${on ? '' : side}" id="s${i}" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%;--l:${wide(x.n)}${n > 10 ? `;z-index:${Math.round((100 - t) / 20)}` : ''}" data-a="seat" data-v="${i}" ${pick ? `aria-pressed="${on}"` : ''} aria-label="${esc(x.n)}${i === p.L ? _t(' ผู้นำ') : ''}${on ? _t(' อยู่ในทีม') : ''}"><span class="sv ${face ? 'hv' : ''}">${face ? `<span class="hd fz${i} ${mood(i)}" style="--j:${(i * .37 % 1).toFixed(2)}"></span>` : ''}${shield(i)}${i === p.L && !['stab', 'over', 'reveal', 'story'].includes(p.ph) ? icon('crown', 'i-crown') : ''}${on && !canLook && !canStab ? icon('sword', 'i-sword') : ''}${i === p.lady && p.ph !== 'over' ? icon('mirror', 'i-mirror') : ''}${showVote ? `<svg class="ic i-vote" data-k="v${p.q}" style="animation-delay:${(i * Sound.beat(n)).toFixed(2)}s"><use href="#${h.y.includes(i) ? 'yes' : 'no'}"/></svg>` : p.D.includes(i) && !['propose', 'power'].includes(p.ph) ? '<i class="dn"></i>' : ''}</span><span class="nm">${esc(x.n)}</span></button>`;
    }).join('')}<div id="says"></div></div>`;
  }

  // ช่วงทำภารกิจ: ทีมยืนอยู่ในฉากจริง ทุกคนเห็นเหมือนกัน
  function stage(v) {
    const { p } = v, q = questAt(p.R, LEN(p));
    return _t`<div class="stg" data-k="stg${p.q}">${scene(q.k)}<div class="hd"><i>ภารกิจที่ ${p.R + 1} จาก ${LEN(p)}</i><h2>${q.n}</h2></div>${tkBox('w' + p.q, { mode: 'in', run: 'wait', foe: { k: q.k }, team: crew(p), done: p.D.filter(i => p.T.includes(i)) })}</div>`;
  }

  // ---------- จอกลาง: แผนที่ทั้งคืน โต๊ะ และผลที่ทุกคนเห็นเหมือนกัน (ไม่มีข้อมูลลับ) ----------
  const big = v => v.me < 0 && S.mode === 'net' && innerWidth >= 700 && innerHeight >= 460;
  const tvUrl = () => (N.url || location.origin) + '/tv';
  // ป้ายชื่อบนแผนที่: ขยับจากจุดของสถานที่ [x, y] หน่วยเดียวกับแผนที่ เพื่อไม่ให้ทับภาพหรือทับกัน
  const PIN = { light: [70, 118], bridge: [0, -62], letter: [50, 118], forest: [0, 146], tunnel: [0, 210], bell: [-50, -186], dragon: [-110, 200], gate: [0, 128], throne: [0, 190], lake: [0, 116] };
  function worldMap(p, team, set, end) {
    const n = p.P.length, len = LEN(p), at = Math.min(p.R, len - 1), deep = p.o.road && p.o.deep !== false;
    return `<div class="wmap">${tkBox(`wall${at}${end ? 'e' : ''}`, { mode: 'map', r: questAt(at, len).k, end, set, res: past(p), team: team.map(i => ({ i, n: p.P[i].n })) })}${sizesOf(p).map((k, r) => {
      const q = questAt(r, len), [x, y] = Trek.SPOT[q.k], [a, b] = PIN[q.k] || [0, 100], x2 = p.res[r], now = r === at && !x2 && !end;
      return _t`<button class="mpn ${x2 ? (x2.ok ? 'w' : 'l') : now ? 'now' : ''}" data-k="pn${r}" style="left:${((x + a) / 18).toFixed(2)}%;top:${((y + b) / 18).toFixed(2)}%" data-a="atlas" aria-label="ภารกิจ ${r + 1} ${q.n}"><b>${x2 ? icon(x2.ok ? 'yes' : 'no') : r + 1}</b><span>${q.n}<small>${x2 ? (x2.ok ? _t('สำเร็จ') : _t('ล้มเหลว')) : _t`ไป ${k} คน`}${loot(p, r) && !x2 ? Road.mini(sceneAt(r, len)) : ''}${deep && len === 10 && r in E.LAND ? Road.pic('egg0') : ''}</small></span></button>`;
    }).join('')}</div>`;
  }
  function wall(v) {
    const { p } = v, n = p.P.length, len = LEN(p), at = Math.min(p.R, len - 1), s = sceneAt(at, len), q = questAt(at, len), need = E.failsNeeded(n, at, len), fin = p.ph === 'over', end = fin || p.ph === 'stab', f = Duel.FOE[q.k];
    const team = p.ph === 'propose' ? v.d.filter(i => !p.ban.includes(i)) : ['vote', 'voted', 'result'].includes(p.ph) ? p.T : [];
    const now = end ? '' : _t`<section class="wnow" data-k="wn${at}"><img src="${Trek.src(Duel.img(q.k))}" alt=""><div><i>ภารกิจที่ ${at + 1} จาก ${len}</i><h2>${q.n}</h2><p>ไป ${sizesOf(p)[at]} คน${p.gr ? _t(' (แรงฮึด)') : ''}${need > 1 ? _t` ล้มเมื่อมีการ์ดล้มเหลว ${need} ใบ` : _t` เจ้าถิ่นคือ${f[0]}`}</p></div>${loot(p, at) ? Road.drops(s) : ''}</section>`;
    return _t`${netBar()}<header class="bar wb"><b>ห้อง ${esc(v.code)}</b><p class="tally">${tally(p)}</p>${sndBtn()}<button id="h-map" data-a="atlas"><i class="it it7" aria-hidden="true"></i><span>แมพ</span></button><button id="h-log" data-a="log"><i class="it it9" aria-hidden="true"></i><span>บันทึก</span></button><button id="h-rules" data-a="rules"><i class="it it1" aria-hidden="true"></i><span>คู่มือ</span></button>${fullBtn()}<button id="h-out" data-a="ask"><i class="it it11" aria-hidden="true"></i><span>ออก</span></button></header>
<main class="wall ${fin ? 'fin' : ''}">${fin ? '' : `<div class="wl">${p.ph === 'quest' ? stage(v) : worldMap(p, team, p.ph === 'voted' && p.ok ? 1 : 0, end ? 1 : 0)}${now}</div>`}<div class="wr"><div class="wtb">${table(v)}</div>${panel(v)}</div></main>`;
  }
  const canFull = () => document.fullscreenEnabled || document.webkitFullscreenEnabled, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fullBtn = () => canFull() ? `<button id="h-full" data-a="full">${isFull() ? _t('ย่อจอ') : _t('เต็มจอ')}</button>` : '';
  // แผนที่มีชีวิตเฉย ๆ สำหรับหน้าแรกของจอกลางและห้องรอ
  const calmMap = team => `<div class="wmap">${tkBox('wallhome', { mode: 'map', r: 'lake', end: 1, team })}</div>`;
  const wallHome = () => _t`<main class="wall hall tv0"><div class="wl">${calmMap([])}</div><div class="wr"><div class="wh">${langs()}<h1>${logo()}</h1><p>จอกลางของวง ไม่มีข้อมูลลับของใคร</p></div><div class="sheet"><h2>เปิดห้องใหม่บนจอนี้</h2><p>จอจะขึ้น QR ให้ทุกคนสแกนเข้ามาเล่นด้วยมือถือ</p><button class="btn wide" id="b-c2" data-a="createtv" ${U.busy ? 'disabled' : ''}>เปิดห้อง</button></div><div class="sheet"><h2>ต่อกับห้องที่มีอยู่แล้ว</h2><label class="f" for="code">รหัสห้อง 4 ตัว<input type="text" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(U.code || '')}"></label><button class="btn alt wide" id="b-j2" data-a="entertv" ${U.busy ? 'disabled' : ''}>ต่อจอกลาง</button></div><a class="link" href="./">ไปหน้าเล่นปกติ</a></div></main>`;
  function wallLobby(v) {
    const P = v.lobby.P, n = P.length, few = n < E.MIN, T = [...steps(Math.max(n, E.MIN), v.lobby.o), LAST], k = (U.tip || 0) % T.length, [ti, tt, td] = T[k];
    Trek.dress(lookOf(P));
    return _t`${netBar()}<header class="bar wb"><b>Oaths Before Dawn</b><p class="tally"></p>${sndBtn()}${fullBtn()}<button id="h-out" data-a="ask"><i class="it it11" aria-hidden="true"></i><span>ออก</span></button></header><main class="wall hall"><div class="wl">${calmMap(P.map((x, i) => ({ i, n: x.n })))}<div class="wtip" data-k="tip${k}">${it(ti)}<div><small>${_t`รู้ไว้ก่อนเล่น ${k + 1} จาก ${T.length}`}</small><b>${tt}</b>${td}</div><div class="dots" aria-hidden="true">${T.map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join('')}</div></div></div><div class="wr"><div class="sheet invite wq"><div class="qr" data-k="${esc(roomUrl())}">${qr()}</div><div><span>สแกนเพื่อเข้าเล่น รหัสห้อง</span><b>${esc(S.code)}</b><p>หรือเปิด <strong>${esc((N.url || location.origin).replace(/^https?:\/\//, ''))}</strong> แล้วใส่รหัส${N.url ? _t(' (ทุกเครื่องต้องอยู่ใน Wi-Fi เดียวกัน)') : ''}</p></div></div>
<div class="sheet"><h2>ผู้เล่น ${n} จาก ${E.MAX}</h2><p>ระดับ <b>${DIF[E.level(v.lobby.o)][0]}</b> ${lvStar(E.level(v.lobby.o))} เล่น ${v.lobby.o.len} รอบ</p>${n ? `<ol class="wp">${P.map((x, i) => `<li data-k="${esc(x.n)}">${shield(i)}<span>${esc(x.n)}</span>${x.r && !x.b ? '<em class="rk">✓</em>' : ''}</li>`).join('')}</ol>` : _t('<p>รอคนแรกสแกนเข้ามา</p>')}${v.host ? _t`<div class="row2"><button class="btn alt" id="b-bot" data-a="bot" data-v="1" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท</button><button class="btn" id="b-start" data-a="start" ${few ? 'disabled' : ''}>${few ? _t`รออีก ${E.MIN - n} คน` : _t('เริ่มเกม')}</button></div><p>${v.hostSeat >= 0 ? _t`<b>${esc(P[v.hostSeat].n)}</b> ตั้งค่าและเริ่มเกมจากมือถือได้เลย` : _t('คนแรกที่เข้ามาจะตั้งค่าและเริ่มเกมจากมือถือได้')}</p>` : _t('<p><b>รอหัวห้องเริ่มเกม</b></p>')}</div><button class="btn alt wide lrn" id="b-lrn" data-a="rules">${icon('spk')}เปิดเสียงสอนเล่นให้ทุกคนฟัง</button><div class="sheet"><h2>ระดับความยาก</h2>${levels(v.lobby.o, v.host)}${v.host && !few ? (U.tvo ? options(n, v.lobby.o, true) : _t('<button class="link" id="b-tvo" data-a="tvopt">ตั้งค่าเพิ่ม</button>')) : ''}</div></div></main>`;
  }
  setInterval(() => { if (!document.hidden && document.querySelector('.wtip') && !U.ov) { U.tip = (U.tip || 0) + 1; render(); } }, 9000); // กติกาย่อบนจอกลาง เปลี่ยนทีละข้อ
  // วิธีต่อจอกลาง เปิดจากห้องรอและหน้าแมพ
  let tvFor = '', tvSvg = '';
  function wallHelp() {
    const u = tvUrl() + '#' + S.code; if (tvFor !== u) { const q = qrcode(0, 'M'); q.addData(u); q.make(); tvFor = u; tvSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
    return paper(_t('ต่อจอกลาง'), _t`<p>โชว์แผนที่ โต๊ะ ผลโหวต และฉากต่อสู้บนจอใหญ่ ไม่มีข้อมูลลับของใคร</p><h3 class="lvh">บน PC iPad หรือทีวี</h3><p>เปิด <b>${esc(tvUrl().replace(/^https?:\/\//, ''))}</b> แล้วใส่รหัส <b>${esc(S.code)}</b> หรือใช้กล้องของเครื่องนั้นสแกน</p><div class="qr mid1">${tvSvg}</div><div class="row2"><button class="btn alt" id="b-tvs" data-a="tvshare">ส่งลิงก์จอกลาง</button><button class="btn alt" id="b-tvw" data-a="tvopen">เปิดหน้าต่างใหม่</button></div><p>PC ที่ต่อจอเสริม: กดเปิดหน้าต่างใหม่ แล้วลากหน้าต่างนั้นไปอีกจอ ที่นั่งของคุณในหน้านี้ยังอยู่เหมือนเดิม</p>`);
  }

  const chip = (p, i, ic) => `<span class="chip">${shield(i)}${esc(p.P[i]?.n)}${ic ? icon(ic) : ''}</span>`;
  const names = (p, a) => a.map(i => esc(p.P[i].n)).join(', ');

  const questText = (p, x, r) => {
    const a = [x.h ? _t('หมอกบังไว้ ไม่มีใครเห็นว่ามีการ์ดล้มเหลวกี่ใบ') : x.f ? _t`มีการ์ดล้มเหลว ${x.f} ใบ จาก ${x.t.length} ใบ` : x.rd?.g ? _t('การ์ดล้มเหลวถูกลบไปหมดแล้ว') : _t('การ์ดสำเร็จทั้งหมด')];
    if (!x.ok && !x.fl && !x.h) { if (!x.f && x.rd?.d > 0) a.push(_t('แต่หลุมพรางทำให้ภารกิจล้ม')); else if (x.f + (x.rd?.d || 0) < E.failsNeeded(p.P.length, r, LEN(p))) a.push(_t('มีพลังลับทำให้ภารกิจล้ม')); }
    return a.join(' ');
  };
  // โต๊ะเห็นว่าใครโหวตอะไร ถ้าพลังพลิกผล บอกแค่ว่ามี ไม่บอกว่าของใคร
  const voteText = h => (h.tw ? _t('มีพลังลับพลิกผลโหวตครั้งนี้') : ''), votes = (p, h) => _t`${h.y.length} ต่อ ${p.P.length - h.y.length}`;
  const from = (p, i) => _t('จากมือของ') + (p.P[i].n === _t('คุณ') ? _t('คุณ') : ' ' + esc(p.P[i].n));
  const newsText = (p, x) => { const n = esc(p.P[x.a].n); return { hurt: [_t`${n} ยังติดตาข่าย`, _t('ต้องพักภารกิจนี้')], heir: [_t`${n} สวมมงกุฎทองคำ`, _t('ได้เป็นผู้นำภารกิจนี้')], gift: [_t`${n} ได้รับสมบัติ`, x.b >= 0 ? _t`${from(p, x.b)} มีแค่เจ้าตัวที่รู้ว่าเป็นอะไร` : ''], gust: [_t`${n} เป็นผู้นำคนใหม่`, _t('ลมกลางทางพัดตราผู้นำมาถึงมือ')] }[x.k]; };
  // พลังที่ใช้คู่กับการโหวตหรือการ์ดภารกิจ: ถามตรงนี้เลย ใช้หรือยังไม่ใช้
  const ARM = { x3: _t('นับเสียงครั้งนี้เป็น 3 เสียง'), purge: _t('ลบการ์ดล้มเหลวออก 1 ใบ'), hide: _t('ให้โต๊ะเห็นการ์ดล้มเหลวน้อยที่สุด') };
  function armBox(v) {
    if (v.p.o.classic || !v.pv) return '';
    const a = v.pv.pw === '' && E.ACTIVE[v.pv.role], mine = a && !a.pick, open = U.armO ?? (S.mode === 'solo' && mine);
    const body = !open ? '' : mine ? _t`<p><b>${ROLE[v.pv.role].pw[0]}</b> ${ARM[a.k]} ใช้ได้ครั้งเดียวต่อเกม</p><div class="seg"><button id="ar1" data-a="arm" data-v="1" aria-pressed="${!!U.arm}">ใช้พลัง</button><button id="ar0" data-a="arm" data-v="0" aria-pressed="${!U.arm}">ยังไม่ใช้</button></div>` : _t('<p>ตอนนี้คุณไม่มีพลังให้ใช้ในขั้นนี้</p>');
    return _t`<div class="arm" data-k="arm"><button class="armt" id="b-armo" data-a="armo" aria-expanded="${!!open}"><b>พลังลับ</b><span>${open ? _t('แตะเพื่อซ่อน') : _t('บังจอก่อนแตะดู ทุกคนมีปุ่มนี้')}</span></button>${body}</div>`;
  }
  // ใช้พลังพร้อมโหวต/ส่งการ์ด: ไม่มีฉากและเสียง คนข้าง ๆ จะได้ไม่รู้
  function armed() { act('power', []); if (S.mode === 'solo') toast(_t('ใช้พลังแล้ว มีคุณคนเดียวที่รู้')); }
  // คนที่ไม่ได้ไปภารกิจ: วางการ์ดกลางทาง แลก หรือเก็บไว้ ทุกคนต้องตอบ จึงไม่มีใครรู้ว่าใครวาง
  function handBox(v, limit) {
    const H = v.pv.hand, egg = U.pick !== null && /^egg/.test(H[U.pick] || ''), god = U.pick !== null && /^god/.test(H[U.pick] || ''), k = U.pick !== null ? H[U.pick] : null;
    return _t`<h2>วางการ์ดกลางทางไหม</h2><p>วางได้ 1 ใบ ไม่มีใครรู้ว่าใครวาง เกมจะสับรวมกันแล้วเปิดทุกใบ</p>${limit}<div class="purse">${H.map((c, i) => Road.tile(c, `id="hd${i}" data-a="pick" data-v="${i}" aria-pressed="${U.pick === i}"`)).join('')}</div>${Road.read(k, H.length ? _t('แตะการ์ดเพื่ออ่านผล') : _t('ตอนนี้ไม่มีการ์ดในมือ'))}${god ? _t('<div class="row2"><button class="btn" id="b-g1" data-a="will" data-v="1">สั่งให้สำเร็จ</button><button class="btn" id="b-g0" data-a="will" data-v="0">สั่งให้ล้มเหลว</button></div><button class="btn alt wide" id="b-keep" data-a="keep">ไม่วางรอบนี้</button>') : _t`<div class="row2"><button class="btn" id="b-lay" data-a="lay" ${k && !egg ? '' : 'disabled'}>${egg ? _t('ยังไม่ฟัก') : _t('วางใบนี้')}</button><button class="btn alt" id="b-keep" data-a="keep">ไม่วางรอบนี้</button></div>`}`;
  }
  function panel(v) {
    const { p, me, pv } = v, n = p.P.length, size = sizesOf(p)[p.R], L = esc(p.P[p.L].n), done = p.D.includes(me);
    const need = ['story', 'reveal', 'power', 'vote'].includes(p.ph) ? p.P.map((_, i) => i) : p.ph === 'quest' ? (pv?.hand || p.o.road ? [...p.T, ...p.P.map((_, i) => i).filter(i => !p.T.includes(i))] : p.T) : p.ph === 'propose' ? [p.L] : p.ph === 'gift' ? [p.giver] : p.ph === 'stab' ? [p.as] : ['lady', 'ladysee'].includes(p.ph) ? [p.lady] : [];
    const left = need.filter(i => !p.D.includes(i)), fn = E.failsNeeded(n, p.R, LEN(p)), heavy = fn > 1 ? _t` ภารกิจนี้ต้องมีการ์ดล้มเหลว ${fn} ใบจึงล้ม` : '';
    const waitList = left.length ? p.ph === 'power' ? _t`<p>รออีก ${left.length} คน</p>` : _t`<p>รออีก ${left.length} คน</p><div class="wait">${left.slice(0, 8).map(i => chip(p, i)).join('')}${left.length > 8 ? _t`<span class="chip more">และอีก ${left.length - 8} คน</span>` : ''}</div>` : '';
    const lostNow = left.filter(i => v.off.includes(i) && !v.sub.includes(i)), cov = Object.fromEntries(v.cov || []);
    const gone = lostNow.map(i => _t`<div class="lost" data-k="lost${i}">${shield(i)}<p><b>${esc(p.P[i].n)} หลุดอยู่</b> ${i in cov && !['stab', 'lady', 'ladysee'].includes(p.ph) ? _t`บอทจะเล่นแทนใน ${secs(cov[i])} วินาที จนกว่าจะกลับมา` : _t('เปิดลิงก์ห้องเดิมเพื่อกลับเข้ามา')}</p>${v.host ? _t`<button class="btn alt" id="sub${i}" data-a="sub" data-v="${i}">ให้บอทแทนเลย</button>` : ''}</div>`).join('');
    const limit = !left.length ? '' : p.ph === 'story' ? (v.left > 0 ? _t`<p class="dim">ไปต่อเองใน ${secs(v.left)} วินาที</p>` : '') : clockBar(v) + (v.host && p.o.tm === 2 && ['power', 'quest', 'gift'].includes(p.ph) && (me < 0 || done || p.ph === 'gift' && p.giver !== me) ? `<button class="btn alt wide" id="b-rush" data-a="rush">${_t('ไม่รอแล้ว ไปต่อ')}</button>` : '');
    const next = t => me >= 0 || v.host ? `<button class="btn wide" id="b-next" data-a="next" ${Date.now() < U.until ? 'disabled' : ''}>${t}</button>` : '';
    let h = '';
    if (p.ph === 'story') h = `<h2>${me >= 0 && !done ? _t('ฟังเรื่องราวก่อนคืนนี้') : _t('รอทุกคนดูเรื่องราวจบ')}</h2>${waitList}${limit}${v.host ? _t('<button class="btn alt wide" id="b-skall" data-a="skipAll">ข้ามให้ทั้งห้อง</button>') : ''}`;
    else if (p.ph === 'power') h = me >= 0 && !done ? _t`<h2>จังหวะพลัง</h2><p>ทุกคนเปิดการ์ดพร้อมกัน เลือกเงียบ ๆ โต๊ะจะไม่รู้ว่าใครใช้พลังอะไร</p><button class="btn wide" id="b-pow" data-a="pow">เปิดการ์ดพลังของฉัน</button>${limit}` : _t`<h2>จังหวะพลัง</h2><p>รอทุกคนเลือกว่าจะใช้พลังหรือไม่</p>${waitList}${limit}`;
    else if (p.ph === 'reveal') h = me >= 0 && !done ? _t`<h2>บทบาทลับของคุณมาถึงแล้ว</h2><p>บังจอให้ดีก่อนเปิด ทุกคนเห็นเฉพาะบทบาทของตัวเอง</p><button class="btn wide" id="b-role" data-a="role">เปิดการ์ดบทบาท</button>` : _t`<h2>ทุกคนกำลังอ่านบทบาท</h2>${waitList}`;
    else if (p.ph === 'propose') h = p.L === me ? _t`<h2>คุณเป็นผู้นำ เลือก ${size} คน</h2><p>แตะโล่บนโต๊ะเพื่อเลือก เลือกตัวเองได้${heavy}</p><button class="btn wide" id="b-team" data-a="team" ${U.sel.length === size ? '' : 'disabled'}>${U.sel.length === size ? _t('เสนอทีมนี้') : _t`เลือกแล้ว ${U.sel.length} จาก ${size}`}</button>` : _t`<h2>${L} กำลังเลือกทีม ${size} คน</h2><p>ถกกันได้เต็มที่ว่าใครควรไป${heavy}</p>`;
    if (['propose', 'power'].includes(p.ph)) h += gritText(p);
    if (p.ph === 'propose' && p.o.step && !p.R) h += _t('<p class="grit"><b>เกมแรก</b> ภารกิจนี้มีแค่เลือกทีม โหวต และส่งการ์ดลับ ระบบอื่นจะเปิดทีละอย่าง</p>');
    if (p.ph === 'propose' && p.must?.length) h += _t`<p><b>ชนะสิทธิ์เข้า ต้องไปด้วย: ${names(p, p.must)}</b></p>`;
    if (p.ph === 'propose' && p.ban.length) h += _t`<p><b>ไปภารกิจนี้ไม่ได้: ${names(p, p.ban)}</b></p>`;
    if (p.ph === 'propose' && holding()) h += _t`<div class="row2"><button class="btn" id="b-pw" data-a="pow">ใช้พลังของฉัน</button><button class="btn alt" id="b-pass" data-a="pass">ยังไม่ใช้</button></div>`;
    if (p.ph === 'vote') h = _t`<h2>ให้ทีมนี้ไปไหม</h2><div class="wait">${p.T.map(i => chip(p, i)).join('')}</div>` + (me >= 0 && !done ? _t`${armBox(v)}<div class="row2"><button class="big" id="v1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${icon('yes')}เห็นด้วย</button><button class="big" id="v0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${icon('no')}ไม่เห็นด้วย</button></div><button class="btn wide" id="b-vote" data-a="vote" ${U.pick === null ? 'disabled' : ''}>ส่งผลโหวต</button>` : waitList);
    else if (p.ph === 'voted') { const x = p.H[p.H.length - 1]; h = `<h2>${p.ok ? _t('ทีมผ่าน') : _t('ทีมไม่ผ่าน')} ${votes(p, x)}</h2>${voteText(x) ? `<p><b>${voteText(x)}</b></p>` : ''}<p>${p.ok ? names(p, p.T) + _t(' ออกเดินทางได้') : p.V >= 4 ? _t('ข้อเสนอถูกปัดตกครบ 5 ครั้ง') : _t('สิทธิ์ผู้นำจะไปที่คนถัดไป')}</p>${next(p.ok ? _t('เริ่มภารกิจ') : _t('ไปต่อ'))}`; }
    else if (p.ph === 'quest') h = p.T.includes(me) && !done ? _t`<h2>เลือกการ์ดของคุณ</h2><p>ไม่มีใครรู้ว่าคุณส่งการ์ดใบไหน${heavy}</p>${armBox(v)}<div class="cards"><button class="cd" id="q1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${Art.card(true)}สำเร็จ</button><button class="cd" id="q0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${Art.card(false)}ล้มเหลว</button></div><button class="btn wide" id="b-card" data-a="card" ${U.pick === null ? 'disabled' : ''}>ส่งการ์ด</button>` : me >= 0 && !done && pv?.hand ? handBox(v, limit) : _t`<h2>ทีมกำลังทำภารกิจ</h2>${me >= 0 && done && pv?.laid ? _t('<p>คุณวางการ์ดไว้กลางทางแล้ว จะเปิดพร้อมกับของคนอื่นตอนรู้ผล</p>') : ''}${waitList}${limit}`;
    else if (p.ph === 'result') { const x = p.res[p.res.length - 1]; h = _t`<h2>ภารกิจ${x.ok ? _t('สำเร็จ') : _t('ล้มเหลว')}</h2><p><b>${questText(p, x, p.R)}</b> ${questAt(p.R, LEN(p))[x.ok ? 'ok' : 'bad']}</p>${x.rd ? `<p>${Road.text(p, x, esc)}</p>` : ''}<p class="tally">${tally(p)}</p>${nextBox(p)}${next(_t('ไปต่อ'))}`; }
    else if (p.ph === 'gift') { const m = E.giftCount(n), g = esc(p.P[p.giver].n); h = p.giver === me ? _t`<h2>มอบสมบัติให้ใคร</h2><p>แตะโล่บนโต๊ะเลือก ${m} คน มอบให้ตัวเองไม่ได้ คนได้จะรู้คนเดียวว่าเป็นอะไร</p><button class="btn wide" id="b-gift" data-a="gift" ${U.sel.length === m ? '' : 'disabled'}>${U.sel.length === m ? _t`มอบให้ ${names(p, U.sel)}` : _t`เลือกแล้ว ${U.sel.length} จาก ${m}`}</button>${limit}` : _t`<h2>${g} กำลังเลือกคนรับสมบัติ</h2><p>คำสาบานโต๊ะกลมห้ามเก็บไว้เอง ผู้นำต้องมอบให้คนอื่น ${m} คน</p>${limit}${nextBox(p)}`; }
    else if (p.ph === 'lady') h = p.lady === me ? _t`<h2>กระจกแห่งทะเลสาบอยู่กับคุณ</h2><p>แตะโล่ของคนที่อยากส่องดูฝ่าย กระจกจะย้ายไปอยู่กับคนนั้น</p><button class="btn wide" id="b-look" data-a="look" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? _t('เลือก 1 คน') : _t('ส่องดู ') + esc(p.P[U.pick].n)}</button>` : _t`<h2>${esc(p.P[p.lady].n)} ถือกระจกแห่งทะเลสาบ</h2><p>กำลังเลือกว่าจะส่องดูฝ่ายของใคร</p>`;
    else if (p.ph === 'ladysee') { const s = pv?.seen?.[pv.seen.length - 1]; h = p.lady === me && s ? _t`<h2>${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}</h2><p>มีแค่คุณที่รู้ จะบอกโต๊ะว่าอย่างไรก็ได้ พูดไม่จริงก็ได้</p><div class="row2"><button class="big" id="cg" data-a="claim" data-v="good">บอกว่าฝ่ายดี</button><button class="big" id="ce" data-a="claim" data-v="evil">บอกว่าฝ่ายร้าย</button></div><button class="btn alt wide" id="cn" data-a="claim" data-v="">ไม่บอกอะไร</button>` : _t`<h2>${esc(p.P[p.lady].n)} ส่องดู ${esc(p.P[p.look]?.n)} แล้ว</h2><p>รอฟังว่าจะบอกโต๊ะว่าอย่างไร</p>`; }
    else if (p.ph === 'stab') h = p.as === me ? _t`<h2>ใครคือเมอร์ลิน</h2><p>ปรึกษาพวกฝ่ายร้ายได้ แล้วแตะโล่ของเป้าหมาย คุณมีโอกาสครั้งเดียว</p><button class="btn wide" id="b-stab" data-a="stab" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? _t('เลือกเป้าหมาย') : _t('ลงดาบที่ ') + esc(p.P[U.pick].n)}</button>` : _t`<h2>${esc(p.P[p.as].n)} คือมือสังหาร</h2><p>ฝ่ายดีทำภารกิจครบแล้ว แต่ถ้ามือสังหารทายตัวเมอร์ลินถูก ฝ่ายร้ายจะพลิกกลับมาชนะ</p>`;
    else if (p.ph === 'over') h = `<h2>${p.win === 'good' ? _t('ฝ่ายดีชนะ') : _t('ฝ่ายร้ายชนะ')}</h2><p>${endText(p)}</p><ul class="end">${p.roles.map((r, i) => _t`<li><button data-a="show" data-v="${r}" id="e${i}" aria-label="ดู ${ROLE[r].n} เคลื่อนไหว">${figure(r)}<span>${esc(p.P[i].n)}<small class="${ROLE[r].side}">${ROLE[r].n}</small></span></button></li>`).join('')}</ul>${p.saga?.m.length ? _t`<button class="btn wide" id="b-saga" data-a="saga">ดูเฉลยทั้งคืน</button>` : ''}${v.host ? (p.o.classic ? _t`<div class="upn"><p>พร้อมแล้วลองขั้นต่อไป 25 ตัวละครมีพลังของตัวเอง กติกาหลักเหมือนเดิม</p><button class="btn wide" id="b-up" data-a="up">ลองแบบมีพลังตัวละคร</button></div>` : '') + _t`<button class="btn alt wide" id="b-again" data-a="again">เล่นอีกครั้ง</button>` : _t('<p><b>รอหัวห้องเริ่มรอบใหม่</b></p>')}`;
    return `<section class="act" aria-live="polite"><div class="in" data-k="${p.q}-${done}" style="display:grid;gap:12px">${asksBox(v)}${h}${gone}</div></section>`;
  }
  // บอกล่วงหน้าหลังจบภารกิจ: ภารกิจหน้ามีร้านประมูลหรือดินแดนสัตว์เทพ แตะอ่านของได้ก่อน ทุกคนเห็นเหมือนกัน
  function nextBox(p) {
    const nx = p.nx, w = p.res.filter(x => x.ok).length, [W, L] = E.WIN[LEN(p)]; if (!nx || w >= W || p.res.length - w >= L) return '';
    const head = (t, d) => `<small>${_t('เตรียมตัวไว้ก่อน')}</small><h3>${t}</h3><p>${d}</p>`;
    return nx.g ? `<div class="nxb" data-k="nxb">${head(_t('ภารกิจหน้าเปิดดินแดนสัตว์เทพ'), _t('ยื่นการ์ดแย่งสิทธิ์เข้าไปหาไข่สัตว์เทพ เก็บการ์ดไว้ก่อน'))}</div>` : `<div class="nxb" data-k="nxb">${head(_t('ภารกิจหน้ามีร้านประมูล'), _t('แตะอ่านของในร้าน แล้วเก็บการ์ดไว้จ่าย'))}<div class="shelf">${nx.c.map((k, i) => Road.tile(k, `id="nx${i}" data-a="nxr" data-v="${i}" aria-pressed="${U.nx === i}"`, _t`<i class="pr">${E.PRICE[k]} ใบ</i>`)).join('')}</div>${nx.c[U.nx] ? Road.read(nx.c[U.nx]) : ''}</div>`;
  }
  // คะแนนสะสมหลังจบแต่ละภารกิจ
  const tally = p => { const w = p.res.filter(x => x.ok).length, l = p.res.length - w, [W, L] = E.WIN[LEN(p)]; return _t`<b class="good">สำเร็จ ${w}/${W}</b><b class="evil">ล้มเหลว ${l}/${L}</b>`; };
  const endText = p => ({ votes: _t('ข้อเสนอถูกปัดตก 5 ครั้งติดกัน อาณาจักรแตกแยก'), quests: _t`ภารกิจล้มเหลวครบ ${E.WIN[LEN(p)][1]} ครั้ง`, merlin: _t`มือสังหารทายถูก เมอร์ลินคือ ${esc(p.P[p.hit]?.n)}`, guarded: _t`มือสังหารเลือกเมอร์ลินถูกคน แต่เอกเตอร์ยกโล่บัง ${esc(p.P[p.hit]?.n)} ไว้ได้ทัน`, missed: _t`มือสังหารเลือก ${esc(p.P[p.hit]?.n)} ซึ่งไม่ใช่เมอร์ลิน` }[p.why] || '');

  function log(p) {
    const items = [...p.H].map((h, i) => ({ h, i })).reverse();
    return _t`<section class="log"><h2>บันทึกการโหวต</h2>${p.news.length ? _t`<p><b>เหตุการณ์ที่ทุกคนเห็น</b> ${p.news.map(x => _t`ภารกิจ ${x.r + 1}: ${newsText(p, x)[0]}`).join(', ')}</p>` : ''}${items.length ? items.map(({ h, i }) => {
      const passed = h.ok, res = passed && p.res[h.r];
      const claim = p.claims.find(c => c.r === h.r && passed);
      return _t`<article data-k="${i}"><p><b>ภารกิจ ${h.r + 1}</b> ${esc(p.P[h.l].n)} เสนอ ${names(p, h.t)}</p><p>${passed ? _t('ผ่าน') : _t('ไม่ผ่าน')} ${votes(p, h)}${voteText(h) ? ` (${voteText(h)})` : ''}${res ? ` <b>${res.ok ? _t('ภารกิจสำเร็จ') : _t('ภารกิจล้มเหลว')}</b> ${questText(p, res, h.r)}${res.rd ? ' ' + Road.text(p, res, esc) : ''}` : ''}</p><div class="wait">${p.P.map((_, j) => chip(p, j, h.y.includes(j) ? 'yes' : 'no')).join('')}</div>${claim ? _t`<p>${esc(p.P[claim.by].n)} ส่องกระจกดู ${esc(p.P[claim.who].n)} ${claim.say ? _t('แล้วบอกว่าเป็นฝ่าย') + (claim.say === 'good' ? _t('ดี') : _t('ร้าย')) : _t('แล้วไม่บอกอะไร')}</p>` : ''}</article>`;
    }).join('') : _t('<p>ยังไม่มีการโหวต</p>')}</section>`;
  }

  const sndBtn = () => wantSound() && !Sound.ready() ? _t`<button id="h-snd" class="snd sndz" data-a="sndon" aria-label="แตะเปิดเสียง"><i class="it it10" aria-hidden="true"></i><span>แตะเปิดเสียง</span></button>` : `<button id="h-snd" class="snd ${wantSound() ? '' : 'off'}" data-a="${wantSound() ? 'sound' : 'sndon'}" aria-pressed="${wantSound()}" aria-label="${wantSound() ? _t('ปิดเสียงเครื่องนี้') : _t('เปิดเสียงเครื่องนี้')}"><i class="it it10" aria-hidden="true"></i><span>${wantSound() ? _t('เสียง') : _t('เปิดเสียง')}</span></button>`;
  const game = v => big(v) ? wall(v) : _t`${netBar()}<header class="bar"><b>${v.code ? _t('<span class="w">ห้อง </span>') + esc(v.code) : _t('ซ้อม')}</b>${sndBtn()}${v.me >= 0 ? _t`<button id="h-role" class="${S.mode === 'solo' && v.pv?.pw === '' ? 'dot' : ''}" data-a="role"><i class="it it8" aria-hidden="true"></i><span>บทบาท</span></button>` : _t('<button id="h-map" data-a="atlas"><i class="it it7" aria-hidden="true"></i><span>แมพ</span></button>')}<button id="h-log" class="logbtn" data-a="log"><i class="it it9" aria-hidden="true"></i><span>บันทึก</span></button><button id="h-rules" data-a="rules"><i class="it it1" aria-hidden="true"></i><span>คู่มือ</span></button><button id="h-out" data-a="ask"><i class="it it11" aria-hidden="true"></i><span>ออก</span></button></header>
<main class="game">${v.p.ph === 'quest' && S.mode !== 'demo' ? stage(v) : table(v)}<div class="side">${v.me >= 0 && !['story', 'reveal', 'over'].includes(v.p.ph) ? _t`<div class="talk" aria-label="พูดบนโต๊ะ"><button id="t-stk" class="stkb" data-a="stk" aria-haspopup="dialog" aria-label="พูดด้วยสติกเกอร์"><i class="it it4" aria-hidden="true"></i><i class="sh1">พูด</i><i class="sh2">สติกเกอร์</i></button>${v.p.o.classic ? '' : _t('<button id="t-pow" class="mine" data-a="pow"><i class="it it5" aria-hidden="true"></i><span>พลังของฉัน</span></button>')}${v.pv?.hand ? _t('<button id="t-hand" class="mine" data-a="mine"><i class="it it6" aria-hidden="true"></i><span>การ์ดของฉัน</span></button>') : ''}<button id="t-map" class="mine" data-a="atlas"><i class="it it7" aria-hidden="true"></i><span>แมพ</span></button></div>` : ''}${panel(v)}${log(v.p)}</div></main>`;

  // ---------- ชั้นซ้อน ----------
  const typed = s => [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map((c, i) => `<span style="animation-delay:${(1.1 + i * .035).toFixed(2)}s">${esc(c.segment)}</span>`).join('');
  const ASK0 = _t('เกมจะถามให้เองตอนต้นภารกิจ'), WHEN = { ban: ASK0, look: ASK0, cmp: ASK0, guard: ASK0, lead: ASK0, curse: ASK0, card: _t('เกมจะถามให้เองหลังจบภารกิจแรก'), x3: _t('ใช้ได้ตอนโหวต แตะ “พลังลับ” ในหน้าโหวต'), purge: _t('ใช้ได้เมื่ออยู่ในทีม แตะ “พลังลับ” ในหน้าส่งการ์ด'), hide: _t('ใช้ได้เมื่ออยู่ในทีม แตะ “พลังลับ” ในหน้าส่งการ์ด') };
  function noteText(p, x, r) {
    const [a, b] = x.t.map(i => esc(p.P[i].n));
    if (x.x) return _t`${a} ต้านพลังของคุณได้`;
    return { look: _t`${a} อยู่${x.good ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}`, cmp: _t`${a} กับ ${b} อยู่${x.same ? _t('ฝ่ายเดียวกัน') : _t('คนละฝ่าย')}`, card: _t`${a} ส่งการ์ด${x.good ? _t('สำเร็จ') : _t('ล้มเหลว')}`, purge: x.good === undefined ? '' : x.good ? _t('ลบการ์ดล้มเหลวได้ 1 ใบ มีคุณคนเดียวที่รู้') : _t('ไม่มีการ์ดล้มเหลวให้ลบ') }[x.k] || r.on + (a ? ` (${a})` : '');
  }
  const picks = (v, a) => a.pick ? `<small>${a.pick > 1 ? _t`เลือก ${a.pick} คน` : _t('เลือกเป้าหมาย 1 คน')}</small><div class="wait">${v.pv.tg.map(i => `<button class="chip" id="tg${i}" data-a="tg" data-v="${i}" aria-pressed="${U.tg.includes(i)}">${shield(i)}${esc(v.p.P[i].n)}</button>`).join('')}</div>` : '';
  // ไม่แสดงรูปตัวละครและไม่มีฉากตอนใช้ คนข้าง ๆ เหลือบเห็นจะได้ไม่รู้ว่าเป็นใคร
  // การ์ดจังหวะพลัง: ขึ้นมาถามเองทุกต้นภารกิจ เล่นเป็นวงทุกคนได้การ์ดหน้าตาเดียวกัน จึงดูไม่ออกว่าใครมีพลังให้กด
  function powerCard(v) {
    const { p, pv, me } = v, r = ROLE[pv.role], a = E.ACTIVE[pv.role], can = pv.pw === '' && !(p.ph !== 'power' && p.ph !== 'propose'), turn = p.ph === 'power' && !p.D.includes(me);
    if (!U.open) return _t`<div class="full" role="dialog" aria-modal="true" aria-label="จังหวะพลัง">${FR}<div class="hide"><h2>${turn ? _t`ภารกิจที่ ${p.R + 1}: จังหวะพลัง` : _t('พลังของฉัน')}</h2><button class="cardback" id="flip" data-a="flipPow" aria-label="แตะเพื่อเปิดการ์ดพลัง">${Art.back}</button><p>บังจอ แล้วแตะการ์ด ทุกคนได้การ์ดนี้พร้อมกัน</p>${turn ? clockBar(v) : ''}<button class="link" id="b-x" data-a="close">ดูโต๊ะก่อน</button></div></div>`;
    const why = !a ? _t('พลังนี้ทำงานเองตลอดเกม ไม่ต้องกดใช้') : pv.pw === 'used' ? _t('คุณใช้พลังนี้ไปแล้วในเกมนี้') : WHEN[a.k], last = pv.notes[pv.notes.length - 1];
    const body = U.res && last ? _t`<div class="got">${noteText(p, last, r)}</div><button class="btn wide" id="b-done" data-a="close">ไปต่อ</button>`
      : can ? _t`${picks(v, a)}<div class="row2"><button class="btn" id="b-use" data-a="use" ${U.tg.length === a.pick ? '' : 'disabled'}>ใช้พลัง</button><button class="btn alt" id="b-nouse" data-a="nouse">ยังไม่ใช้</button></div>`
        : _t`<p class="why">${why}</p><div class="row2"><button class="btn" id="b-nouse" data-a="nouse">ไปต่อ</button><button class="btn alt" id="b-know" data-a="role2">สิ่งที่ฉันรู้</button></div>`;
    return _t`<div class="full" role="dialog" aria-modal="true" aria-label="พลังของฉัน"><div class="powc plain"><span class="cardback" aria-hidden="true">${Art.back}</span><h2>${turn || U.res ? _t('จังหวะพลัง') : _t('พลังของฉัน')}</h2><div class="info"><div class="power"><small>${r.n}${Lang.th ? ' ' : Lang.l === 'en' ? '. ' : '，'}${a ? _t('พลังใช้ได้ 1 ครั้งต่อเกม') : _t('พลังติดตัว')}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p>${U.res ? '' : pv.notes.map(x => `<div class="got">${noteText(p, x, r)}</div>`).join('')}${body}</div>${turn && !U.res ? clockBar(v) : ''}</div></div></div>`;
  }
  function powerBox(v) {
    const { p, pv } = v, r = ROLE[pv.role], a = E.ACTIVE[pv.role];
    if (p.o.classic) return `<p>${r.d}</p>`;
    let act = '';
    if (a && pv.pw === 'later') act = `<small>${WHEN[a.k]}</small>`;
    if (a && pv.pw === '') act = _t`${picks(v, a)}<button class="btn wide" id="b-use" data-a="use" ${U.tg.length === a.pick ? '' : 'disabled'}>ใช้พลัง</button>`;
    return `<div class="power"><small>${a ? _t('พลังใช้ได้ 1 ครั้งต่อเกม') : _t('พลังติดตัว')}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p>${pv.notes.map(x => `<div class="got">${noteText(p, x, r)}</div>`).join('')}${act}</div>`;
  }
  function roleCard(v) {
    const { p, pv, me } = v, r = ROLE[pv.role], z = PERSONA[p.P[me].z], first = p.ph === 'reveal' && !p.D.includes(me);
    if (!U.open) return _t`<div class="full" role="dialog" aria-modal="true" aria-label="การ์ดบทบาท">${FR}<div class="hide"><h2>${esc(p.P[me].n)}</h2><button class="cardback" id="flip" data-a="flip" aria-label="แตะเพื่อเปิดการ์ด">${Art.back}</button><p>ดูให้แน่ใจว่าไม่มีใครเห็นจอ แล้วแตะการ์ด</p><button class="link" id="b-x" data-a="close">ปิด</button></div></div>`;
    const HEAD = { e: pv.role === 'merlin' ? _t('ฝ่ายร้ายในสายตาคุณ') : _t('พวกฝ่ายร้ายของคุณ'), m: p.cast.includes('morgana') ? _t('คนหนึ่งคือเมอร์ลิน อีกคนคือมอร์กานา') : _t('เมอร์ลินคือ'), g: _t('ฝ่ายดีแน่นอน'), p: _t('หนึ่งในสองคนนี้เป็นฝ่ายร้าย'), t: _t('หนึ่งในกลุ่มนี้คือเมอร์ลิน') };
    const list = Object.keys(HEAD).map(t => [t, pv.know.filter(k => k[1] === t)]).filter(x => x[1].length).map(([t, l]) => `<div><dt>${HEAD[t]}${t === 'e' && pv.role === 'merlin' && !p.o.classic && p.cast.includes('annowre') ? _t(' (มีฝ่ายดีปนอยู่ 1 คน)') : ''}</dt><dd class="wait" style="margin-top:6px">${l.map(k => chip(p, k[0])).join('')}</dd></div>`).join('');
    const seen = pv.seen.length ? _t`<div><dt>สิ่งที่เห็นในกระจก</dt><dd>${pv.seen.map(s => _t`${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}`).join(', ')}</dd></div>` : '';
    return _t`<div class="full" role="dialog" aria-modal="true" aria-label="บทบาทของคุณ"><div class="reveal plain"><div class="stage">${live(pv.role)}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}</em><h2>${r.n}</h2></div>
<div class="info"><blockquote aria-label="${esc(r.say)}">${typed(r.say)}</blockquote>${powerBox(v)}<dl>${list}${seen}<div><dt>เล่นอย่างไรให้เนียน</dt><dd>${r.tip}</dd></div><div><dt>สายสัมพันธ์ของคุณ</dt><dd>${Story.links(pv.role, p.cast)}</dd></div>${z ? _t`<div><dt>ฉายาที่ทุกคนเห็น</dt><dd><b>${z[0]}</b> ${z[1]}</dd></div>` : ''}</dl><button class="link" id="b-hear" data-a="hear">${S.mode === 'solo' ? _t('ฟังเสียงอีกครั้ง') : U.hear ? _t('ใส่หูฟังแล้ว แตะอีกครั้งเพื่อเล่นเสียง') : _t('ฟังเสียงตัวละครผ่านหูฟัง')}</button><button class="btn wide" id="b-ok" data-a="${first ? 'ready' : 'close'}">${first ? _t('จำได้แล้ว ปิดการ์ด') : _t('ปิดการ์ด')}</button></div></div></div>`;
  }
  // คู่มือเป็นเล่มหนังสือ: ไปหน้า/บทใหม่ผ่าน cxGo เสมอ จะได้พลิกกระดาษถูกทิศ
  const cxAt = c => Codex.CH.findIndex(x => x[0] === c.ch), cxTab = () => $('ov').querySelector('.cxnav [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  function cxGo(to, dir) {
    const from = U.cx, d = dir ?? (from ? Math.sign(cxAt(to) - cxAt(from)) || (to.id ? 1 : -1) : 0); if (to.ch !== 'how') howStop(); sfx('flip');
    Codex.turn(d, () => { U.cx = to; render(); Codex.lay(U.cx); if (!from || from.ch !== to.ch) cxTab(); });
  }
  // พลิกทีละหน้า สุดบทแล้วไปบทถัดไป (หรือการ์ดใบถัดไปถ้ากำลังอ่านการ์ดอยู่)
  function cxStep(d) {
    const c = U.cx; if (U.ov !== 'rules' || !c) return; const p = c.p + d;
    if (p >= 0 && p < c.n) return cxGo({ ...c, p }, d);
    if (c.id) { const l = Codex.of(c.ch), i = l.indexOf(c.id) + d; if (l[i]) return cxGo({ ch: c.ch, id: l[i], p: d < 0 ? -1 : 0 }, d); }
    const L = Codex.CH.filter(x => x[0] !== 'now' || view()?.p), i = L.findIndex(x => x[0] === c.ch) + (c.id && d < 0 ? 0 : d); if (L[i]) cxGo({ ch: L[i][0], p: d < 0 && !c.id ? -1 : 0 }, d);
  }
  const paper = (t, body, foot = _t('<button class="btn wide" id="b-x" data-a="close">ปิด</button>')) => `<div class="veil"><div class="paper" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2>${body}${foot}</div></div>`;

  // ---------- แมพทั้งหมดของคืนนี้: เจ้าถิ่น จำนวนคน ของดรอป และเรท ----------
  function atlas(p) {
    const n = p.P.length, len = LEN(p), sz = sizesOf(p), deep = p.o.road && p.o.deep !== false, SP = [['god0', _t('มังกรทอง')], ['god1', _t('ฟีนิกซ์')], ['god2', _t('จิ้งจอกเก้าหาง')]];
    return _t`<div class="saga atlas" data-k="atlas" role="dialog" aria-modal="true" aria-label="แมพทั้งหมด"><div><h1>แมพคืนนี้</h1><p>${p.o.road || p.o.step ? _t('ภารกิจสำเร็จเมื่อไร ผู้นำได้มอบสมบัติของแมพนั้นให้คนอื่น เรทคือโอกาสที่จะได้ชิ้นนั้น') : _t('เกมนี้ไม่ได้เปิดระบบการ์ด จึงไม่มีของดรอป')}</p>${sz.map((k, r) => {
      const s = sceneAt(r, len), q = Art.QUEST[s], x = p.res[r], f = Duel.FOE[q.k], need = E.failsNeeded(n, r, len), land = deep && len === 10 && r in E.LAND, now = r === p.R && !x;
      return _t`<section class="sgm ${now ? 'now' : ''}" data-k="m${r}" style="--d:${(r * .05).toFixed(2)}s"><header><img src="${Trek.src(Duel.img(q.k))}" alt=""><span><b>${q.n}</b><small>ภารกิจที่ ${r + 1} ไป ${k} คน${need > 1 ? _t` ล้มเมื่อมีการ์ดล้มเหลว ${need} ใบ` : ''}</small></span>${x ? `<em class="${x.ok ? '' : 'bad'}">${x.ok ? _t('สำเร็จ') : _t('ล้มเหลว')}</em>` : now ? _t('<em class="cur">อยู่ที่นี่</em>') : ''}</header><ul><li><span><b>${f[0]}</b> ${f[1]}</span></li>${deep && E.shopOpen(r, len) ? _t('<li><span>ร้านค้ากลางคืนเปิดก่อนภารกิจนี้</span></li>') : ''}</ul>${loot(p, r) ? Road.drops(s) || _t('<p class="nod">ภารกิจตัดสิน ไม่มีของดรอป</p>') : p.o.step ? _t('<p class="nod">สมบัติเปิดในภารกิจที่ 3</p>') : ''}${land ? _t`<div class="eggs">${Road.pic('egg0')}<span><b>ไข่สัตว์เทพ ${Road.eggs()}</b>ยิ่งทั้งโต๊ะยื่นการ์ดแย่งกันเข้ามาก เรทยิ่งสูง<br>เจอไข่แล้วฟักเป็น ${SP[E.LAND[r]][1]} 67% หรือ ${SP[1][1]} 33%</span></div>` : ''}</section>`;
    }).join('')}${S.mode === 'net' && !WALL ? _t('<button class="btn alt wide" id="b-tvh" data-a="tvhelp">เปิดแผนที่บนจอกลาง</button>') : ''}<button class="btn wide" id="b-x" data-a="close">ปิด</button></div></div>`;
  }

  // ---------- เฉลยทั้งคืน: ใครทำอะไรไว้ลับ ๆ (เปิดได้เมื่อเกมจบแล้วเท่านั้น) ----------
  function saga(p) {
    const G = p.saga, bad = i => !E.isGood(p.roles[i]), face = p.P[0].k !== undefined && Trek.faces(p.P.length, render), head = i => `<span class="hh ${bad(i) ? 'e' : 'g'}">${face ? `<span class="hd fz${i}"></span>` : shield(i)}</span>`, who = i => `${head(i)}<b class="${bad(i) ? 'e' : 'g'}">${esc(p.P[i].n)}</b>`, nm = i => `<b class="${bad(i) ? 'e' : 'g'}">${esc(p.P[i].n)}</b>`;
    const top = f => { const c = {}; f((i, k = 1) => { c[i] = (c[i] || 0) + k; }); const l = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return l && l[1] > 0 ? [+l[0], l[1]] : null; }, laid = kinds => add => G.m.forEach(m => m.c.forEach(([i, c]) => kinds.includes(Road.kind(c)) && add(i)));
    const A = [
      [_t('เจ้าแห่งการทรยศ'), top(add => G.m.forEach(m => m.b.forEach(i => add(i)))), k => _t`ใส่การ์ดล้มเหลว ${k} ครั้ง`],
      [_t('จอมวางกับดัก'), top(laid(['trap'])), k => _t`แอบวางกับดัก ${k} ใบ`],
      [_t('ผู้พิทักษ์กลางทาง'), top(laid(['aid'])), k => _t`แอบช่วยทีม ${k} ครั้ง`],
      [_t('ใจดีผิดคน'), top(add => G.g.forEach(([, a, b]) => !bad(a) && bad(b) && add(a))), k => _t`มอบสมบัติให้คนทรยศ ${k} ครั้ง`],
      [_t('มือจับสัตว์เทพ'), top(add => G.m.forEach(m => (m.sn || []).forEach(x => add(x[1])))), k => _t`บ่วงจับสัตว์คนอื่นได้ ${k} ตัว`],
      [_t('ผู้เลี้ยงสัตว์เทพ'), top(add => G.m.forEach(m => { if (m.eg !== undefined) add(m.eg); (m.ev || []).forEach(x => add(x[0])); })), () => _t('ซ่อนสัตว์เทพไว้ใต้ผ้าคลุม')],
      [_t('นักประมูลตัวยง'), top(add => G.s.forEach(x => add(x[1]))), k => _t`ชนะประมูล ${k} ครั้ง`],
    ].filter(x => x[1]).slice(0, 6);
    const st = [_t('ไม่ถูกเปิด'), '', _t('เปิดแล้วไม่มีผล')];
    const row = (m, r) => {
      const x = p.res[r], q = questAt(r, LEN(p)), L = [];
      G.s.filter(s => s[0] === r).forEach(s => L.push(_t`${Road.pic(s[2])}<span>${nm(s[1])} ประมูลได้ ${Road.I(s[2])[0]} ด้วยการ์ด ${s[3]} ใบ</span>`));
      (G.w || []).filter(w => w[0] === r).forEach(([, i, t]) => L.push(_t`${head(i)}<span>${nm(i)} ใช้ <b>${ROLE[p.roles[i]].pw[0]}</b>${t.length ? _t` กับ ${t.map(j => (j === i ? _t('ตัวเอง') : nm(j))).join(_t(' และ '))}` : ''}</span>`));
      L.push(m.b.length ? _t`${m.b.slice(0, 4).map(head).join('')}<span>${m.b.map(nm).join(', ')} ใส่การ์ดล้มเหลว</span>` : _t('<span><i class="x">ไม่มีใครใส่การ์ดล้มเหลว</i></span>'));
      m.c.forEach(([i, c, o]) => L.push(_t`${Road.pic(c)}<span>${nm(i)} วาง ${Road.I(c)[0]}${st[o] ? ` <i class="x">${st[o]}</i>` : ''}</span>`));
      (m.sn || []).forEach(([a, b, c]) => L.push(_t`${Road.pic(c)}<span>${nm(b)} จับ ${Road.I(c)[0]} ไปจาก ${nm(a)}</span>`));
      if (m.eg !== undefined) L.push(_t`${Road.pic('egg0')}<span>${nm(m.eg)} ซ่อนไข่สัตว์เทพไว้</span>`);
      (m.ev || []).forEach(([i, c]) => L.push(_t`${Road.pic(c)}<span>${Road.I(c)[0]} ของ ${nm(i)} กลายเป็นร่างเทพ</span>`));
      G.g.filter(g => g[0] === r).forEach(([, a, b, c]) => L.push(_t`${Road.pic(c)}<span>${nm(a)} มอบ ${Road.I(c)[0]} ให้ ${nm(b)}</span>`));
      return _t`<section class="sgm" style="--d:${(.3 + A.length * .12 + r * .1).toFixed(2)}s"><header><img src="${Trek.src(Duel.img(q.k))}" alt=""><span><b>${q.n}</b><small>ภารกิจที่ ${r + 1} ${esc(Duel.FOE[q.k][0])}</small></span><em class="${x.ok ? '' : 'bad'}">${x.ok ? _t('สำเร็จ') : _t('ล้มเหลว')}</em></header><ul>${L.map(l => `<li>${l}</li>`).join('')}</ul></section>`;
    };
    return _t`<div class="saga" data-k="saga" role="dialog" aria-modal="true" aria-label="เฉลยทั้งคืน"><div><h1>เฉลยทั้งคืน</h1><p>ความลับใต้ผ้าคลุมของทุกคน <b class="g">ฝ่ายดี</b> กับ <b class="e">ฝ่ายร้าย</b></p>${A.length ? `<div class="prz">${A.map(([t, [i, k], f], j) => `<div style="--d:${(.15 + j * .12).toFixed(2)}s">${head(i)}<b>${t}</b><strong>${esc(p.P[i].n)}</strong><small>${f(k)}</small></div>`).join('')}</div>` : ''}${G.m.map(row).join('')}<button class="btn wide" id="b-x" data-a="close">ปิด</button></div></div>`;
  }

  function cutscene(v) {
    const { p } = v, c = U.cut;
    let h = '', cls = '', late = 0;
    if (c.k === 'quest') { const q = questAt(c.r, LEN(p)); cls = 'sc'; h = _t`${scene(q.k)}<div class="cap2"><i>ภารกิจที่ ${c.r + 1} จาก ${LEN(p)}</i><h2>${q.n}</h2><p>${Story.nb(c.r && p.res[c.r - 1] ? Story.from(c.r, LEN(p), p.res[c.r - 1].ok) + Story.omen(p.res[c.r - 1]) : q.d)}</p><p class="foe"><b>${Duel.FOE[q.k][0]}</b> ${Story.nb(Duel.FOE[q.k][1])}</p>${c.r === p.R ? gritText(p) : ''}${loot(p, c.r) && Road.drops(sceneAt(c.r, LEN(p))) ? _t`<i class="dph">สมบัติที่ดรอปในแมพนี้</i>${Road.drops(sceneAt(c.r, LEN(p)))}` : ''}</div>`; }
    if (c.k === 'see') { const q = questAt(c.r, LEN(p)); cls = 'map'; h = _t`${tkBox('see' + c.q, { mode: 'see', r: q.k, res: past(p).slice(0, c.r) })}<div class="cap3 b" style="--s:1.1s;--d:2.6s"><i>ภารกิจที่ ${c.r + 1} จาก ${LEN(p)}</i><h2>${q.n}</h2></div>`; }
    if (c.k === 'go') { const q = questAt(c.r, LEN(p)), quick = brief(c.r), P = Trek.plan(q.k, quick); cls = 'map'; h = _t`${tkBox('go' + c.q, { mode: 'go', r: q.k, quick, team: crew(p), res: past(p).slice(0, c.r) })}<div class="cap3 t" style="--s:.35s;--d:${quick ? 2.1 : 3.2}s"><i>ภารกิจที่ ${c.r + 1} จาก ${LEN(p)}</i><h2>ทีมออกเดินทาง</h2>${c.r < 1 ? _t('<em>ชุดสุ่มใหม่ทุกเกม ไม่เกี่ยวกับบทบาท</em>') : ''}</div><div class="cap3 b" style="--s:${(P.end - .1).toFixed(2)}s;--d:${quick ? 1.5 : 2.3}s"><i>ถึงแล้ว</i><h2>${q.n}</h2></div>`; }
    if (c.k === 'result') {
      const x = c.x, n = x.t.length, per = Sound.per(n), R0 = Road.lead(x), wipe = x.h ? 0 : x.p + (x.rd?.g || 0), ng = n - Math.max(0, x.f) - wipe, t = R0 + .6 + n * per, q = questAt(c.r, LEN(p)); cls = 'sc res'; late = R0;
      h = `${scene(q.k, `${x.ok ? 'ok' : 'bad'}:${(t + .4).toFixed(1)}`)}${S.mode === 'demo' || Live.calm() ? '' : tkBox('r' + c.q, { mode: 'in', run: 'act', team: x.t.map(i => ({ i, n: p.P[i].n })), fx: Road.fx(x, x.t), flips: x.h ? [] : x.t.map((_, i) => +(R0 + .85 + i * per).toFixed(2)), end: +(t + .4).toFixed(2), ok: x.ok, enter: 0, fr: 1, foe: { k: q.k, q: c.q, hid: x.h ? 1 : 0, ev: Duel.events(n, ng, wipe, x.h), at: x.t.map((_, i) => +(R0 + .92 + i * per).toFixed(2)) } })}${Road.show(p, x, Art.back, esc)}<div class="cap2 ${R0 ? 'wt' : ''}" style="--o:${(R0 + .05).toFixed(2)}s"><div class="deal ${n > 7 ? 'lots' : ''}" style="--n:${n > 7 ? Math.ceil(n / 2) : n}">${x.t.map((_, i) => `<div class="fc ${x.h ? 'hid' : ''} ${i >= ng && i < ng + wipe ? 'wiped' : ''}" style="--w:${(t + .1).toFixed(2)}s;--dl:${(R0 + .55 + i * per).toFixed(2)}s"><div>${Art.back}${Art.card(i < ng)}</div></div>`).join('')}</div><h2 class="late" style="--d:${t + .5}s;color:${x.ok ? '#ffe2a6' : '#ff9c8a'}">${x.ok ? _t('ภารกิจสำเร็จ') : _t('ภารกิจล้มเหลว')}</h2><p class="late" style="--d:${t + .8}s">${Story.nb((x.p || x.h || !x.ok && !x.fl && !x.f ? questText(p, x, c.r) + ' ' : '') + q[x.ok ? 'ok' : 'bad'])}</p></div>`;
    }
    if (c.k === 'race') { const L = Road.LAND[c.r], g = c.g, win = g.run.slice(0, g.m).map(x => esc(p.P[x[0]].n)); cls = 'map race'; h = _t`${scene(questAt(c.r, LEN(p)).k)}${tkBox('rc' + c.q, { mode: 'race', m: Math.min(g.m, g.run.length), col: L[2], team: g.run.slice(0, innerWidth < innerHeight ? Math.max(4, Math.min(5, g.m + 2)) : 6).map(([i, n]) => ({ i, n: p.P[i].n, v: n })) })}<div class="cap3 t" style="--s:.2s;--d:3.3s"><i>${g.run.length > 6 ? _t`${g.run.length} คน` : ''}แย่งกันเข้า</i><h2>${L[0]}</h2></div><div class="cap3 b keep" style="--s:4.1s;--d:.6s"><h2>${win.length > 1 ? win.slice(0, -1).join(', ') + _t(' และ ') : ''}${win[win.length - 1]}${win[win.length - 1] === _t('คุณ') ? '' : ' '}เข้าได้ก่อน</h2><em>โอกาสเจอไข่ครั้งนี้ ${Math.round(g.p * 100)}%</em></div>`; }
    if (c.k === 'nest') { cls = 'meet'; h = `${tkBox('ns' + c.q, { mode: 'meet', act: c.x.evo ? 'wow' : c.x.egg ? 'awe' : 'sad', team: c.x.t.slice(0, 6).map(i => ({ i, n: p.P[i].n })) })}${Road.nest(c.x)}`; }
    if (c.k === 'chest') cls = 'meet'; if (c.k === 'chest') h = _t`${tkBox('ch' + c.q, { mode: 'meet', act: 'show', team: [{ i: c.i, n: p.P[c.i].n }] })}${Road.chest}<h2>พบหีบของกษัตริย์องค์ก่อน</h2><p>คำสาบานโต๊ะกลมห้ามเก็บสมบัติไว้เอง ${esc(p.P[c.i].n)} ต้องเลือกว่าจะมอบให้ใคร</p>`;
    if (c.k === 'power' && c.x.k === 'gift') cls = 'meet', h = _t`${tkBox('gf' + c.q, { mode: 'meet', act: 'joy', team: [{ i: c.x.b, n: p.P[c.x.b].n, a: 'give' }, ...c.l.map(i => ({ i, n: p.P[i].n }))] })}${Road.chest}<h2>${c.l.map(i => esc(p.P[i].n)).join(_t(' และ '))} ได้รับสมบัติ</h2><p>${from(p, c.x.b)} มีแค่คนได้ที่รู้ว่าเป็นอะไร</p>`;
    else if (c.k === 'power') { const [t, d] = c.x.k === 'hurt' && c.l?.length > 1 ? [_t`${names(p, c.l)} ยังติดตาข่าย`, _t('ต้องพักภารกิจนี้')] : newsText(p, c.x); h = `<svg class="rune" viewBox="0 0 200 200" aria-hidden="true"><g class="spin"><circle cx="100" cy="100" r="88" fill="none" stroke="#e8b757" stroke-width="3" stroke-dasharray="26 10 6 10"/><path d="M100 22l22 48 52-6-30 42 22 48-50-6-36 40 0-54-46-28 50-14z" fill="none" stroke="#e8b757" stroke-width="3" stroke-linejoin="round"/></g><circle class="pulse" cx="100" cy="100" r="46" fill="#e8b757" opacity=".4"/><svg x="70" y="64" width="60" height="72"><use href="#sh${c.x.a % 30}"/></svg></svg><h2>${t}</h2><p>${d}</p>`; }
    if (c.k === 'new') h = c.r === 1 ? _t`<div class="newp">${Object.keys(E.mix(p.P.length, 0, LEN(p))).slice(0, 3).map(k => `<span class="rcx">${Road.face(k)}</span>`).join('')}</div><i class="nwi">ระบบใหม่เปิดแล้ว</i><h2>การ์ดกลางทาง</h2><p>ทุกคนได้การ์ดคนละ ${E.HAND[0]} ใบ ตอนที่ทีมออกเดินทาง คนที่ไม่ได้ไปแอบวางได้คนละ 1 ใบ ไม่มีใครรู้ว่าใครวาง เกมสับรวมกันแล้วเปิดทุกใบ</p>` : _t`${Road.chest}<i class="nwi">ระบบใหม่เปิดแล้ว</i><h2>หีบสมบัติ</h2><p>จากนี้ภารกิจสำเร็จเมื่อไร ผู้นำต้องมอบสมบัติให้คนอื่น เก็บไว้เองไม่ได้ และมีแค่คนรับที่รู้ว่าได้อะไร</p>`;
    if (c.k === 'stab') h = _t`${live('assassin!', 'tall')}<h2>มือสังหารชักดาบ</h2><p>${esc(p.P[p.as]?.n)} เผยตัวแล้ว เหลือเวลาทายตัวเมอร์ลินเพียงครั้งเดียว</p>`;
    if (c.k === 'over') { cls = 'win-' + p.win; const lead = p.win === 'good' ? 'merlin' : 'assassin', team = [...new Set(p.cast)].filter(r => r !== lead && ROLE[r].side === p.win), trio = [lead, ...team.filter(r => p.why === 'guarded' && r === 'ector'), ...team.filter(r => p.why !== 'guarded' || r !== 'ector')].slice(0, 3); h = `${live(trio.join(','), 'wide')}<h2>${p.win === 'good' ? _t('รุ่งอรุณของฝ่ายดี') : _t('ราตรีของฝ่ายร้าย')}</h2><p>${endText(p)}</p>`; }
    return _t`<button class="cut ${cls}" id="cut" data-a="skip" data-k="${c.k}${c.q}">${h}${cls.startsWith('sc') ? FR : ''}<small${late ? ` style="animation-delay:${(late + .8).toFixed(1)}s"` : ''}>แตะเพื่อไปต่อ</small></button>`;
  }
  let cutT;
  // ภารกิจแรกเล่นฉากเต็ม ตั้งแต่ภารกิจที่ 2 เล่นฉบับสั้น (ไม่มีฉากชี้แมพ เล่าแค่บทเชื่อม เดินทางเร็วขึ้น จบผลเร็วขึ้น)
  const brief = r => r > 0;
  // เสียงของฉากต่อสู้: อาชีพไหนโจมตีที่การ์ดใบไหน (ทุกคนเห็นบนจออยู่แล้ว)
  const fight = c => { if (S.mode === 'demo' || Live.calm()) return null; const x = c.x, n = x.t.length, w = x.h ? 0 : x.p + (x.rd?.g || 0), ev = Duel.events(n, n - Math.max(0, x.f) - w, w, x.h), who = Duel.cast(n, ev, c.q); return { ev, w: Duel.FOE[questAt(c.r, LEN(view().p)).k][6], who: x.t.map((i, j) => who[j] && [...who[j], Duel.MOVE[Trek.kitOf(i)]]) }; };
  const cutSound = c => c.k === 'go' || c.k === 'see' ? 0 : c.k === 'quest' ? sfx('quest', c.s) : c.k === 'result' ? sfx('cards', { ...c.x, r: c.s, lead: Road.lead(c.x), road: Road.plan(c.x), duel: fight(c) }) : c.k === 'race' ? sfx('race', { n: Math.min(6, c.g.run.length), r: c.r }) : c.k === 'nest' ? sfx('nest', c.x.evo ? 2 : c.x.egg ? 1 : 0) : c.k === 'chest' || c.k === 'new' ? sfx('chest') : c.k === 'power' ? sfx(c.x.k === 'gift' ? 'chest' : 'power', c.x.k) : c.k === 'stab' ? sfx('blade') : sfx(c.win === 'good' ? 'win' : 'lose');
  // พูดคำอธิบายของช่วงนี้เมื่อไม่มีฉากเล่นอยู่
  const hintNow = () => { const k = U.hint; if (!k || U.cut || U.film || U.st >= 0 || U.line.length || U.how) return; U.hint = null; guide(k, .35, ['voted', 'pass', 'deny', 'last'].includes(k) ? 99 : 2); };
  // เสียงเล่าประจำฉาก
  // แรงฮึด: พูดครั้งแรกของแต่ละทางในเกมนั้น ครั้งต่อไปอ่านจากข้อความพอ จะได้ไม่ยืดฉาก
  const gritSay = p => { const k = p.gr > 0 ? 'grit1' : p.gr < 0 ? 'grit2' : ''; if (!k || (U.said ||= {})[k]) return []; U.said[k] = 1; return [k]; };
  const introIds = (p, r) => { const a = r ? sceneAt(r - 1, LEN(p)) : -1, b = sceneAt(r, LEN(p)), x = p.res[r - 1]; return r && x ? [`l${a}-${b}-${x.ok ? 1 : 0}`] : ['d' + b]; };
  // ฉากต้องอยู่จนเสียงพูดจบ เปลี่ยนไฟล์เสียงให้ยาวขึ้นหรือสั้นลง เวลาฉากจะตามเอง
  const nestLine = x => x.evo ? 'evo' : x.egg ? 'egg' : 'none', hold = (ms, k, wait) => Math.max(ms, wantVoice() ? (wait + Voice.len(k) + .4) * 1000 : 0);
  const cutVoice = c => { const p = view()?.p; if (!p) return; if (c.k === 'quest') speak(c.vo || introIds(p, c.r), .5); else if (c.k === 'new') speak('new' + c.r, .5); else if (c.k === 'result') speak(c.x.ok ? 'ok' : 'bad', Road.lead(c.x) + 1.7 + c.x.t.length * Sound.per(c.x.t.length)); else if (c.k === 'nest') speak(nestLine(c.x), .7); else if (c.k === 'chest') guide('chest', .5, 1); else if (c.k === 'stab') speak('stab', .6); else if (c.k === 'over') speak(c.win, 1.6); };
  function playCut(c, ms) { if (U.cut || U.ov === 'pow') U.line.push([c, ms]); else { U.cut = c; cutSound(c); cutVoice(c); clearTimeout(cutT); cutT = setTimeout(endCut, ms); } }
  function endCut() { clearTimeout(cutT); U.cut = null; Sound.stop(); Sound.hush(); const n = U.line.shift(); if (n) playCut(...n); render(); hintNow(); }

  // ตรวจว่าเกมเปลี่ยนขั้น เพื่อเล่นฉากคั่นและล้างการเลือกเดิม
  function track(v) {
    const p = v.p, first = U.q === -1;
    // เซิร์ฟเวอร์ไม่ส่งข่าวการใช้พลังมาให้ ฉากพวกนี้จึงมีแต่เรื่องจากการ์ดกลางทาง
    const seen1 = x => p.news.findIndex(y => y.k === x.k) < U.news; // เหตุการณ์แบบนี้เคยขึ้นแล้วในเกมนี้ ครั้งต่อไปสั้นลง
    if (!first) for (const x of p.news.slice(U.news).filter((x, i, l) => !['gift', 'hurt'].includes(x.k) || l.findIndex(y => y.k === x.k) === i)) playCut(['gift', 'hurt'].includes(x.k) ? { k: 'power', x, l: p.news.slice(U.news).filter(y => y.k === x.k).map(y => y.a), q: p.news.indexOf(x) } : { k: 'power', x, q: p.news.indexOf(x) }, seen1(x) ? 2400 : 3400);
    U.news = p.news.length;
    if (U.q === p.q) { if (p.D.length > U.dn && p.ph !== 'propose') sfx('tick'); if (v.d.length !== U.dl && v.me !== p.L) sfx('pick'); U.dn = p.D.length; U.dl = v.d.length; return; }
    U.dn = p.D.length; U.dl = v.d.length;
    const was = U.seen;
    U.q = p.q; U.sel = p.ph === 'propose' && p.L === v.me ? [...(p.must || [])] : []; U.pick = null; U.tg = []; if (p.ph === 'result') U.nx = null; U.seen = { ph: p.ph, R: p.R, V: p.V };
    if (['result', 'over', 'stab'].includes(p.ph)) { U.cut = null; U.line = []; }
    if (['story', 'reveal'].includes(p.ph)) { U.cut = null; U.line = []; U.news = 0; U.open = false; if (['role', 'pow', 'draw', 'shop', 'mine'].includes(U.ov)) U.ov = null; }
    U.arm = 0; U.armO = undefined; clearTimeout(stT); if (U.st >= 0) { U.reel = null; Sound.hush(); } U.st = -1; if (p.q <= 1) { U.said = {}; U.drewR = -1; }
    U.hint = { reveal: 'reveal', power: p.shop && !p.shop.sold ? 'shop' : p.gate && !p.gate.run ? 'land' : 'power', propose: p.V >= 4 ? 'last' : 'propose', vote: 'vote', voted: p.ok ? 'pass' : 'deny', quest: p.o.road && p.T.length < p.P.length ? 'quest' : 'questc', result: 'result', gift: 'gift', stab: 'aim' }[p.ph];
    if (p.q > 1 || p.res.length) U.film = null;
    const film = p.q === 1 && p.ph === 'reveal' && !p.D.includes(v.me) && filmStart(p);
    if (p.ph === 'story' && !p.D.includes(v.me)) tale(0);
    if (U.ov === 'shop' || U.ov === 'draw' && !(p.o.classic && p.ph === 'vote')) { if (U.ov === 'shop') U.shopW = p.R; U.ov = null; U.open = false; }
    if (p.ph === 'propose' && was?.ph === 'power' && p.shop?.sold) toast(p.shop.sold.some(x => x) ? _t`ร้านค้าขาย ${p.shop.c.filter((_, i) => p.shop.sold[i]).map(k => Road.INFO[k][0]).join(_t(' และ '))} ไปแล้ว ดูผลที่ “การ์ดของฉัน”` : _t('ร้านค้าปิดแล้ว ไม่มีใครซื้ออะไร'));
    if (U.shopW === p.R && p.ph === 'propose' && was?.ph === 'power') toast(p.o.tm === 2 ? _t('หัวห้องกดไปต่อแล้ว') : _t('หมดเวลา รอบนี้ไม่ได้ยื่นประมูล')); U.shopW = -1;
    if (U.ov === 'pow' && !U.res) { U.ov = null; U.open = false; if (p.ph === 'propose' && was?.ph === 'power') toast(p.o.tm === 2 ? _t('หัวห้องกดไปต่อแล้ว') : _t('หมดเวลา รอบนี้ยังไม่ใช้พลัง')); }
    if (p.ph === 'power') U.ask = p.q; // เปิดการ์ดให้เองหลังฉากเปิดภารกิจจบ
    if (p.ph === 'voted') { U.until = Date.now() + 1500; setTimeout(render, 1550); }
    if (p.ph === 'reveal' && !p.D.length && !film) sfx('gong');
    if (first) return;
    if (p.ph === 'propose' && p.V === 4) sfx('toll');
    if (p.ph === 'propose' && p.V < 4) sfx('council');
    if (p.ph === 'vote') sfx('knock');
    if (p.ph === 'voted') { const h = p.H[p.H.length - 1]; sfx('votes', { y: p.P.map((_, i) => h.y.includes(i)), ok: p.ok }); }
    if (p.ph === 'quest') { if (Live.calm()) sfx('march'); else playCut({ k: 'go', r: p.R, q: p.q }, 20000); }
    if (p.ph === 'ladysee') sfx('mirror');
    if (p.ph === 'propose' && was?.ph === 'power' && p.gate?.run) { if (p.gate.run.length && !Live.calm()) playCut({ k: 'race', r: p.R, g: p.gate, q: p.q }, 7600); else toast(p.gate.run.length ? _t`${names(p, p.must)} ชนะสิทธิ์เข้า` : _t('ไม่มีใครกล้าแย่งเข้าไป')); }
    if (p.ph === 'gift') playCut({ k: 'chest', i: p.giver, q: p.q }, U.said?.chest ? 2300 : wantVoice() ? 3400 + Voice.len('chest') * 500 : 3400);
    if (['power', 'propose'].includes(p.ph) && (was.R !== p.R || ['story', 'reveal'].includes(was.ph))) { if (!Live.calm() && !brief(p.R)) playCut({ k: 'see', r: p.R, q: p.q }, 12000); const vo = [...introIds(p, p.R), ...gritSay(p)]; playCut({ k: 'quest', r: p.R, s: sceneAt(p.R, LEN(p)), q: p.q, vo }, Math.max(brief(p.R) ? 4600 : 6400, wantVoice() ? (Voice.len(vo) + 1.1) * 1000 : 0)); if (p.o.step && [1, 2].includes(p.R) && was.R !== p.R) playCut({ k: 'new', r: p.R, q: p.q }, hold(9000, 'new' + p.R, .5)); }
    if (p.ph === 'result') { const x = p.res[p.res.length - 1]; playCut({ k: 'result', r: p.R, s: sceneAt(p.R, LEN(p)), x, q: p.q }, (brief(p.R) ? 4700 : 6400) + (Road.lead(x) + x.t.length * Sound.per(x.t.length)) * 1000); if ('egg' in x) playCut({ k: 'nest', x, q: p.q }, hold(6200, nestLine(x), .7)); }
    if (['vote', 'voted'].includes(p.ph)) Trek.warm(p.T); if (p.gate?.run) Trek.warm(p.gate.run.slice(0, 6).map(x => x[0]));
    if (['vote', 'quest'].includes(p.ph)) Live.warmScene(questAt(p.R, LEN(p)).k); else if (p.ph === 'result' && p.R + 1 < LEN(p)) Live.warmScene(questAt(p.R + 1, LEN(p)).k); // เตรียมภาพไว้ก่อนฉากขึ้น
    if (p.ph === 'stab') playCut({ k: 'stab', q: p.q }, hold(4500, 'stab', .6));
    if (p.ph === 'over') { U.till = 0; save('played', (load('played') || 0) + 1); }
    if (p.ph === 'over') playCut({ k: 'over', q: p.q, win: p.win }, 7000);
    hintNow();
  }

  // ---------- หนังเปิดเกม ----------
  // [ความยาววินาที, คำบรรยาย]
  const SHOT = {
    light: [4.3, _t('คืนนี้ แสงดวงสุดท้ายยังอยู่')], bridge: [3.3, _t('คนของเราออกเดินทาง')], letter: [3.2, _t('แต่มีใครบางคนรู้แผน')], forest: [3.2, _t('ทางที่เคยจำได้ เปลี่ยนไป')],
    tunnel: [3.1, _t('ประตูปิดลงข้างหลัง')], bell: [3.3, _t('เสียงเตือนดังไปทั้งเมือง')], dragon: [3.4, _t('สิ่งที่หลับอยู่ ลืมตา')], gate: [3.3, _t('และมีคนเปิดประตูจากข้างใน')], throne: [3.2, _t('บัลลังก์ยังว่าง')], faces: [4, ''], lake: [6.4, ''],
  };
  const reel = p => { const l = p.ph === 'story' ? ['light', 'lake'] : ['light', 'gate', 'faces', 'lake']; // มีเรื่องราวต่อ: เปิดด้วยชื่อเกมพอ จำนวนคนทรยศเรื่องราวเล่าเอง
    let t = 0; return l.map(k => { const s = t; t += SHOT[k][0]; return [k, s, SHOT[k][0], SHOT[k][0] / Live.BEAT[k]]; }); };
  let filmT;
  const filmSpec = l => 'f:' + l.map(x => x[0] + '-' + x[2]).join(',');
  function filmStart(p) { if (!Live.can || Live.calm()) return false; U.film = reel(p); clearTimeout(filmT); filmT = setTimeout(filmEnd, 15000); return true; }
  // ภาพพร้อมแล้ว: เริ่มเสียงและคำบรรยายพร้อมกัน
  function filmGo(el) { const l = U.film, e = l?.[l.length - 1]; if (!l || !el.isConnected) return; el.closest('.film')?.classList.add('go'); sfx('film', l); clearTimeout(filmT); filmT = setTimeout(filmEnd, (e[1] + e[2]) * 1000); }
  function filmEnd() { if (!U.film) return; clearTimeout(filmT); U.film = null; Sound.stop(); const v = view(); if (v?.p?.ph === 'story' && !v.p.D.includes(v.me)) tale(0); else if (v?.p?.ph === 'reveal') sfx('gong'); render(); hintNow(); }
  function filmView(p, l) {
    const e = l[l.length - 1], cap = (s, d, h, c = '') => `<p class="${c}" style="--s:${s.toFixed(2)}s;--d:${d.toFixed(2)}s">${h}</p>`;
    return _t`<button class="film" id="film" data-a="filmEnd" data-k="film" aria-label="ข้ามหนังเปิดเกม"><span class="gl scn" data-k="f" data-gl="${filmSpec(l)}"></span><i class="bar2 t"></i><i class="bar2 b"></i>${l.map(([k, s, d]) => k === 'lake' ? '' : k === 'faces' ? cap(s + 1.05, d - 1.05, _t`<b>${p.ne} ใน ${p.P.length} คน</b> คือคนทรยศ`, 'who') : cap(s + .55, d - .55, Story.nb(SHOT[k][1]), ['light', 'forest', 'throne', 'bridge'].includes(k) ? 'hi' : '')).join('')}<span class="ttl2" style="--s:${(e[1] + 2.05 * e[3]).toFixed(2)}s"><b>${logo()}</b><em>ก่อนรุ่งสาง ใครจะได้ดาบ</em></span><small>แตะเพื่อข้าม</small></button>`;
  }

  // ---------- เรื่องราวเปิดเกม ----------
  // เรื่องทั้งหมดเป็นหนังเส้นเดียว (Story.reel) แต่ละฉากเริ่มเมื่อภาพพร้อม แล้วเสียงเล่า ตัวหนังสือ และเวลาจึงเดินพร้อมกัน
  let stWakeT;
  function taleWake(n = 0) {
    clearTimeout(stWakeT);
    const i = U.st; if (i < 0 || U.stSpoke || !wantSound()) return;
    if (Story.hasVideo?.(i)) {
      U.stSpoke = true;
      Story.syncAudio?.(wantSound());
      return;
    }
    const vid = j => (Story.SCENES[j] ? Story.vid(Story.SCENES[j], view()?.p) : '');
    if (Sound.ready()) {
      U.stSpoke = true;
      sfx('story', i);
      if (wantVoice()) {
        got(vid(i), 8).then(() => {
          if (U.st !== i) return;
          speak(vid(i), .08);
          if (i + 1 < Story.N && !Story.hasVideo?.(i + 1)) Sound.load(Voice.url(vid(i + 1))).catch(() => {});
          clearTimeout(stT); stT = setTimeout(() => taleTo(i + 1), Story.pace(i, view()?.p).ms);
        });
      }
      return;
    }
    Sound.unlock(false);
    if (n < 14) stWakeT = setTimeout(() => taleWake(n + 1), 120);
  }
  function tale(i) { const g = view()?.p; if (U.st < 0 || !U.st) U.reel = Live.can && !Live.calm() && S.mode !== 'demo' ? Story.reel(g) : null; U.st = i; U.stGo = !U.reel; U.stSpoke = false; clearTimeout(stT); clearTimeout(stWakeT); Sound.hush?.(); if (!U.reel || Live.now?.film && Live.now.spec === U.reel.spec && Live.now.up) taleGo(); }
  function taleGo() {
    const i = U.st; if (i < 0) return; const vid = j => (Story.SCENES[j] ? Story.vid(Story.SCENES[j], view()?.p) : ''); const go = () => { if (U.st !== i) return; U.stGo = true; taleWake(); clearTimeout(stT); stT = setTimeout(() => taleTo(i + 1), Story.pace(i, view()?.p).ms + (Story.hasVideo?.(i) ? 4500 : 0)); render(); };
    const k = U.stK = (U.stK || 0) + 1, on = () => { if (U.st !== i || U.stK !== k) return; if (U.reel && Live.now?.seek) Live.now.seek(U.reel.from[i]).then(ok => ok && go(), go); else go(); };
    if (!Story.hasVideo?.(i) && wantVoice() && Sound.ready()) got(vid(i), 10).then(on); else on();
  }
  function taleTo(i) { if (U.st < 0) return; if (i < 0) i = 0; if (i >= Story.N) taleEnd(); else tale(i); render(); }
  function taleEnd() { clearTimeout(stT); clearTimeout(stWakeT); Sound.stop(); Sound.hush(); Story.stop(); U.reel = null; U.st = -1; U.stSpoke = false; const v = view(); if (v?.p?.ph === 'story') { if (v.me >= 0 && !v.p.D.includes(v.me)) act('ready', 1); } render(); }

  function overlay(v) {
    if (U.film && v?.p) return filmView(v.p, U.film);
    if (U.st >= 0 && (!v?.p || v.p.ph === 'story')) return Story.view(U.st, v?.p, `<div class="st-ctl"><button id="st-x" data-a="stEnd">${v?.p ? _t('ข้ามเรื่องราว') : _t('ปิด')}</button></div>`, { film: U.reel?.spec, go: U.stGo });
    if (U.ov === 'rules') {
      const p = v?.p, o = p?.o || v?.lobby?.o, n = Road.n8, len = p ? LEN(p) : o?.len || U.rl || 10, seg = p || o ? '' : _t`<div class="seg rl" role="group" aria-label="จำนวนรอบ">${[10, 5].map(l => `<button id="rl${l}" data-a="rl" data-v="${l}" aria-pressed="${len === l}">${l > 5 ? _t('เล่น 10 รอบ') : _t('เกมสั้น 5 รอบ')}</button>`).join('')}</div>`;
      return Codex.view(U.cx || { ch: 'how' }, { langs, n, len, lv: o ? E.level(o) : 3, cast: p?.cast, classic: p?.o.classic, opts: soundOpt(), how: seg + rules(len), levels: levels(o || { ...S.o, len }, false) });
    }
    if (U.ov === 'log' && v) return paper(_t('บันทึก'), log(v.p));
    if (U.ov === 'saga' && v?.p?.saga) return saga(v.p);
    if (U.ov === 'atlas' && v?.p) return atlas(v.p);
    if (U.ov === 'tvhelp' && S.code) return wallHelp();
    if (U.ov === 'who' && v) { const x = v.p.P[U.who], z = PERSONA[x.z]; return paper(esc(x.n), `<div style="display:flex;gap:16px;align-items:center">${shield(U.who).replace('class="sh ', 'style="width:72px;height:87px" class="sh ')}<div>${z ? `<b>${z[0]}</b><p>${z[1]}</p>` : `<p>${x.b ? _t('บอท') : _t('ผู้เล่น')}</p>`}</div></div>`); }
    if (U.ov === 'show') { const r = ROLE[U.who], l = E.ALL, i = l.indexOf(U.who); return _t`<div class="full" role="dialog" aria-modal="true" aria-label="${r.n}"><div class="reveal"><div class="stage">${live(U.who)}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? _t('ฝ่ายดี') : _t('ฝ่ายร้าย')}</em><h2>${r.n}</h2></div><div class="info"><blockquote>${r.say}</blockquote><div class="power"><small>${E.ACTIVE[U.who] ? _t('พลังใช้ได้ 1 ครั้งต่อเกม') : _t('พลังติดตัว')}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p></div><div><b class="kt">สายสัมพันธ์</b>${Story.links(U.who)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn alt" id="sh-p" data-a="show" data-v="${l[(i + 24) % 25]}">ตัวก่อนหน้า</button><button class="btn alt" id="sh-n" data-a="show" data-v="${l[(i + 1) % 25]}">ตัวถัดไป</button></div><button class="btn wide" id="b-x" data-a="close">ปิด</button></div></div></div>`; }
    if (U.ov === 'ask') return paper(S.mode === 'solo' ? _t('เลิกเกมนี้?') : _t('ออกจากห้อง?'), `<p>${S.mode === 'solo' ? _t('เกมที่เล่นค้างไว้จะหายไป') : v?.p ? _t('กลับเข้ามาเล่นต่อได้ด้วยรหัสเดิมบนเครื่องนี้') : _t('ที่นั่งของคุณจะว่างลง')}</p>`, _t('<div class="act" style="position:static;padding:0;margin:0;box-shadow:none;background:none"><div class="row2"><button class="btn alt" id="b-x" data-a="close">เล่นต่อ</button><button class="btn" id="b-out" data-a="out">ออก</button></div></div>'));
    if (U.ov === 'shop' && v?.p && (v.p.shop || v.p.gate) && v.pv?.hand) return Road[v.p.gate ? 'gate' : 'shop'](v, U.buy, clockBar(v));
    if (U.ov === 'stk' && v?.p) return tray(v);
    if (U.ov === 'mine' && v?.pv?.hand) return Road.mine(v.pv, U.open, Art.back);
    if (U.ov === 'draw' && v?.pv) return Road.drawBox(v.pv.got || [], U.open, Art.back, v.pv.snag, v.p.ph === 'power' ? clockBar(v) : '');
    if (U.ov === 'pow' && v?.pv) return powerCard(v);
    if (U.ov === 'role' && v?.pv) return roleCard(v);
    if (U.cut && v) return cutscene(v);
    return '';
  }

  // ถาดสติกเกอร์: จิบิของตัวเอง 10 ท่า แตะแล้วส่งทันที
  const face = i => (view()?.p?.P[0].k !== undefined && Trek.faces(view().p.P.length, render) ? `<span class="hh"><span class="hd fz${i}"></span></span>` : '');
  const tray = v => _t`<button class="trb" data-a="close" aria-label="ปิดถาดสติกเกอร์" tabindex="-1"></button><div class="tray" role="dialog" aria-modal="true" aria-label="สติกเกอร์"><h2>พูดกับทั้งโต๊ะ</h2><div class="tg">${SAY.map((s, i) => `<button id="t${i}" data-a="say" data-v="${i}"><canvas class="sk" data-k="sk${v.me}.${i}" width="200" height="200" aria-hidden="true"></canvas><span>${s[0]}</span></button>`).join('')}</div></div>`;
  function mountTray() { document.querySelectorAll('#ov canvas.sk').forEach((c, i) => { const k = c.dataset.k + '.' + grimeOf(view()?.p).join(''); if (c.onK === k) return; c.onK = k; Trek.sticker(c, view().me, SAY[i][1]); }); }
  // ความมอมแมม: ไปภารกิจมากี่ครั้งก็เลอะเท่านั้น (เกม 10 รอบนับช้าลงให้เลอะเต็มที่ช่วงท้ายเหมือนกัน) เป็นข้อมูลที่ทุกคนเห็นอยู่แล้ว
  const grimeOf = p => { if (!p) return []; const c = p.P.map(() => 0); p.res.forEach(x => (x.t || []).forEach(i => c[i]++)); return c.map(k => Math.min(4, Math.round(k * (LEN(p) > 5 ? .7 : 1)))); };

  // เสียงบรรยากาศระหว่างทีมทำภารกิจ เล่นวนจนทุกคนตอบครบ หัวใจเต้นเร็วขึ้นทุกรอบ
  let ambT = 0, ambN = 0, ambQ = -1;
  function ambient(v) {
    const p = v?.p, on = S.scr === 'game' && S.mode !== 'demo' && p?.ph === 'quest' && !U.cut && !document.hidden;
    if (!on) { if (ambQ >= 0) { clearTimeout(ambT); ambQ = -1; if (!U.cut) Sound.stop(); } return; }
    if (ambQ === p.q) return; ambQ = p.q; ambN = 0; clearTimeout(ambT);
    const go = () => { const w = view(); if (ambQ !== w?.p?.q) return; sfx('amb', { r: sceneAt(w.p.R, LEN(w.p)), n: ambN++ }); ambT = setTimeout(go, 9700); }; go();
  }
  function render() {
    ear();
    const v = view();
    document.documentElement.style.setProperty('--z', Math.min(2.4, Math.max(1, Math.min(innerWidth / 1280, innerHeight / 720))).toFixed(3));
    if (v?.p) { Trek.dress(v.p.P.map(x => x.k)); Trek.dirt(grimeOf(v.p)); }
    if (S.scr === 'game' && v?.p && S.mode !== 'demo') {
      track(v);
      // ระดับง่ายไม่มีช่วงพลัง จึงโชว์การ์ดที่จั่วได้ตอนเริ่มเลือกทีม
      if (v.p.o.classic && v.pv?.got?.length && ['propose', 'vote'].includes(v.p.ph) && U.drewR !== v.p.R && !U.cut && !U.line.length && !U.ov && !U.film && !(U.st >= 0) && v.me >= 0) { U.drewR = v.p.R; U.ov = 'draw'; U.open = false; sfx('hush'); return render(); }
      if (v.p.ph === 'power' && U.ask === v.p.q && !U.cut && !U.line.length && !U.ov && v.me >= 0 && !v.p.D.includes(v.me)) { if (v.pv?.got?.length && U.drew !== v.p.q) { U.drew = v.p.q; U.ov = 'draw'; U.open = false; sfx('hush'); return render(); } if (v.pv?.hand && (v.p.shop && !v.p.shop.sold || v.p.gate && !v.p.gate.run && !v.p.ban.includes(v.me)) && !v.pv.bid && U.shopq !== v.p.q) { U.shopq = v.p.q; U.buy = { g: -1, pay: [] }; U.ov = 'shop'; sfx(v.p.gate ? 'land' : 'shop'); return render(); } U.ask = -1; A.pow(); return; }
    }
    if (v?.pv?.role && last.role !== v.pv.role) Live.warm(last.role = v.pv.role);
    if (!S.o) S.o = E.fresh(S.n, pref().lv, pref().len, pref().step);
    Road.pk = v?.p ? E.packOf(v.p.o) : v?.lobby ? E.packOf(v.lobby.o) : S.scr === 'solo' || S.scr === 'create' ? E.packOf(S.o) : 2;
    Road.len = v?.p ? LEN(v.p) : v?.lobby?.o.len || S.o?.len;
    Road.n = v?.p ? v.p.P.length : v?.lobby ? v.lobby.P.length || 8 : S.n;
    const html = S.scr === 'game' && v?.p ? game(v) : S.scr === 'lobby' && v?.lobby ? lobby(v) : S.scr === 'solo' ? solo() : S.scr === 'create' ? create() : S.scr === 'join' ? join() : S.scr === 'moved' ? moved() : S.scr === 'claim' && U.claim ? claim() : S.scr === 'demo' ? Demo.page() : WALL ? wallHome() : home();
    if (last.scr !== S.scr) { $('app').replaceChildren(); last.app = null; last.scr = S.scr; scrollTo(0, 0); if (S.scr !== 'demo') Awe.veil(); }
    paint('app', Lang.hl(`<div data-k="${S.scr}">${html}</div>`));
    if (S.scr === 'demo') Demo.after();
    const o = S.mode === 'demo' ? '' : overlay(v), had = !!last.ov;
    if (S.scr === 'game') stock(v?.p);
    paint('ov', Lang.hl(o)); mount3(); mountTrek(); mountTray(); Story.mount(wantSound(), () => taleTo(U.st + 1)); ambient(v); if (U.how && !document.querySelector('.rules')) howStop(); if (U.ov === 'rules' && U.cx) Codex.lay(U.cx);
    // หน้าซ้อนเต็มจอและฉากภารกิจโผล่จากควันเหมือนกันทุกหน้า
    const fv = $('ov').firstElementChild, vk = fv?.matches('.full,.cut.sc') ? fv.dataset.k || fv.getAttribute('aria-label') || 'x' : ''; if (vk && vk !== last.vk) Awe.veil(true); last.vk = vk;
    if (o && !had) ($('b-x') || $('ov').querySelector('button'))?.focus({ preventScroll: true });
    document.body.style.overflow = o ? 'hidden' : ''; mountCrowd();
    // ฉากคั่นจบแล้ว เห็นหน้าการ์ดแล้ว: บอกเซิร์ฟเวอร์ให้เริ่มจับเวลา
    if (S.mode === 'net' && v?.p && v.hold && v.me >= 0 && !U.cut && !U.line.length && !U.film && !(U.st >= 0) && !document.hidden && U.sawQ !== v.p.q + '.' + N.at0) { U.sawQ = v.p.q + '.' + N.at0; tell({ t: 'seen', q: v.p.q }); }
  }

  // ---------- สาธิตการเล่น ----------
  // ใช้หน้าจอจริงของเกมในกรอบมือถือ เล่นตามบทที่ล็อกไว้ เห็นครบหนึ่งภารกิจจนจบเกม
  const Demo = (() => {
    let F = [], i = 0, late = false, run = true, tm;
    const copy = x => JSON.parse(JSON.stringify(x));
    function film() {
      const P = [_t('คุณ'), 'Hera', 'Zeus', 'Apollo', 'Athena', 'Ares', 'Artemis'].map(n => ({ n })), cast = ['merlin', 'percival', 'nimue', 'gawain', 'assassin', 'morgana', 'mordred'];
      let G, z = 1; const o = { ...E.recommend(7), story: false, road: false, grit: false, len: 10 };
      do { let a = z++ * 7919; G = E.create(P, o, () => { a = a * 16807 % 2147483647; return (a - 1) / 2147483646; }, cast); } while (z < 4000 && !(G.roles[0] === 'nimue' && G.L === 0 && !E.isGood(G.roles[2]) && E.isGood(G.roles[1])));
      const N7 = P.map((_, j) => j), foe = N7.find(j => j !== 2 && !E.isGood(G.roles[j])), shot = x => ({ me: 0, host: true, off: [], sub: [], cov: [], asks: [], left: 0, d: [], code: 'DEMO', p: copy(E.pub(G)), pv: copy(E.priv(G, 0)), ...x }), all = (k, v) => N7.forEach(j => E.apply(G, j, k, typeof v === 'function' ? v(j) : v));
      const out = [], add = (t, x, ms, v, a, b, tap, kind) => out.push({ t, x, ms, v, a, b, tap, kind, id: 't' + out.length });
      add(_t('สแกนเข้าห้อง'), _t('หัวห้องกดสร้างห้อง ทุกคนสแกน QR หรือใส่รหัส 4 ตัว ไม่ต้องสมัคร เล่นได้ 5–30 คน'), 6500, { me: 0, host: true, off: [], hostSeat: 0, lobby: { P: P.map(x => ({ ...x, b: 0 })), o } }, {}, {}, '.invq .qr');
      add(_t('ฟังเรื่องราวก่อนคืนนี้'), _t('ทุกเครื่องเปิดหนังเรื่องเดียวกันพร้อมกัน ราวครึ่งนาที กดข้ามได้'), 6500, shot(), {}, {}, '', 'story'); out[out.length - 1].id = 't1b';
      add(_t('เปิดบทบาทลับ'), _t('บังจอแล้วแตะการ์ด แต่ละคนเห็นเฉพาะบทบาทของตัวเอง'), 4200, shot(), { ov: 'role', open: false }, {}, '#flip');
      add(_t('คุณได้นิมูเอ ฝ่ายดี'), _t('อ่านพลัง วิธีเล่น และสายสัมพันธ์ของตัวละคร แล้วปิดการ์ดเก็บเป็นความลับ'), 7000, shot(), { ov: 'role', open: true }, {}, '');
      all('ready', 1);
      add(_t('จังหวะพลังขึ้นมาถามเอง'), _t('ต้นภารกิจ เกมถามทุกคนพร้อมกันว่าจะใช้พลังไหม เลือก “ใช้พลัง” หรือ “ยังไม่ใช้” ก็ได้'), 7000, shot(), { ov: 'pow', open: true, tg: [] }, { tg: [foe] }, '#tg' + foe);
      E.apply(G, 0, 'power', [foe]);
      add(_t('รู้ผลคนเดียวเงียบ ๆ'), _t`นิมูเอส่องแล้วรู้ว่า ${P[foe].n} อยู่ฝ่ายร้าย จะบอกโต๊ะไหม หรือเก็บไว้ก่อน`, 5500, shot(), { ov: 'pow', open: true, res: true }, {}, '#b-done');
      all('pass', 1);
      add(_t('ผู้นำเลือกทีม'), _t('แตะโล่บนโต๊ะเพื่อเลือกคนไปภารกิจ ทุกคนถกกันได้เต็มที่'), 6000, shot(), { sel: [0] }, { sel: [0, 2] }, '#s2');
      E.apply(G, 0, 'team', [0, 2]); const v0 = shot(); [1, 3, 4].forEach(j => E.apply(G, j, 'vote', 1));
      add(_t('ทุกคนโหวต'), _t('เห็นด้วยหรือไม่เห็นด้วยกับทีมนี้ ต้องได้เสียงเกินครึ่ง'), 5500, { ...v0, p: { ...v0.p, D: [1, 3, 4] } }, { pick: null }, { pick: 1 }, '#v1');
      all('vote', j => (j === 5 || j === 6 ? 0 : 1));
      add(_t('ผลโหวตเผยพร้อมกัน'), _t('ใครโหวตอะไรเห็นหมด จำไว้ให้ดี นี่คือเบาะแส'), 5000, shot(), {}, {}, '');
      E.apply(G, 0, 'next');
      add(_t('ทีมส่งการ์ดลับ'), _t('ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกส่งล้มเหลวได้ ไม่มีใครรู้ว่าใครส่งใบไหน'), 5500, shot(), { pick: null }, { pick: 1 }, '#q1');
      E.apply(G, 0, 'card', 1); E.apply(G, 2, 'card', 0);
      const R = shot();
      add(_t('เปิดการ์ด'), _t('มีการ์ดล้มเหลว 1 ใบ แปลว่ามีคนทรยศในทีมสองคนนี้'), 7000, R, { cut: { k: 'result', r: 0, s: 0, x: R.p.res[0], q: 'demo' } }, {}, '');
      add(_t('หลุดก็กลับมาได้'), _t('สัญญาณหาย ปิดหน้าจอ หรือเปลี่ยนเครื่อง ก็กลับมาที่นั่งเดิม บทบาทเดิม'), 5500, R, { lost: true }, {}, '');
      for (const [ok, t] of [[1, [0, 1, 3]], [1, [0, 1, 4]], [0, [0, 2, 3, 5]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]]]) G.res.push({ f: ok ? 0 : 1, s: ok ? 0 : 1, ok: !!ok, t, p: 0, h: 0 });
      G.R = 7; G.ph = 'stab'; G.q += 9; G.act = {};
      add(_t('เฮือกสุดท้ายของฝ่ายร้าย'), _t('สำเร็จครบ 6 ใน 10 แล้ว แต่ถ้ามือสังหารทายเมอร์ลินถูก ฝ่ายร้ายพลิกชนะ'), 6000, shot(), {}, {}, '');
      E.apply(G, G.roles.indexOf('assassin'), 'stab', N7.find(j => j && E.isGood(G.roles[j]) && G.roles[j] !== 'merlin'));
      add(_t('เฉลยทุกบทบาท'), _t('ทายผิด ฝ่ายดีชนะ แล้วเริ่มรอบใหม่ได้ทันที'), 7000, shot(), {}, {}, '');
      return out;
    }
    const set = f => { Object.assign(U, { sel: [], pick: null, tg: [], ov: null, open: false, res: false, cut: null, arm: 0, armO: undefined, st: -1, q: f.v.p?.q ?? 0 }, f.a, late ? f.b : {}); };
    function go(k) {
      clearTimeout(tm); clearTimeout(cutT); i = Math.max(0, Math.min(F.length - 1, k)); late = false;
      render(); tell();
    }
    // เสียงอธิบายขั้นนี้: นับเวลาไปขั้นต่อไปตอนเสียงเริ่มพูดจริง เน็ตช้าก็รอเสียงก่อน (ไม่เกิน 15 วินาที)
    let tk = 0, wait = false, spoke = false, dead = false, ld, cap; // dead = เครื่องนี้ยังไม่ยอมให้มีเสียง ต้องแตะก่อน
    const quiet = () => { tk++; clearTimeout(ld); clearTimeout(cap); clearTimeout(tm); wait = false; };
    function tell() {
      quiet(); const f = F[i], id = tk, mine = () => S.mode === 'demo' && F[i] === f && id === tk; spoke = false; if (!wantSound()) return step();
      const go2 = () => { if (!mine()) return; clearTimeout(ld); clearTimeout(cap); if (wait) { wait = false; render(); } if (!late) step(); };
      ld = setTimeout(() => { if (mine() && Sound.ready()) { wait = true; render(); } }, 700); cap = setTimeout(go2, 15000);
      talk(f.id, () => mine() && wantSound(), () => { if (mine()) { spoke = true; if (dead) { dead = false; render(); } } go2(); }, () => { if (mine() && !Sound.ready()) { dead = true; render(); } go2(); });
      for (const n of [F[i + 1], F[i + 2]]) if (n) Sound.load(Voice.url(n.id)).catch(() => {});
    }
    function step() {
      const f = F[i], ms = Math.max(f.ms, wantSound() ? Voice.len(f.id) * 1000 + 700 : 0); clearTimeout(tm);
      if (!run) return;
      tm = setTimeout(() => { if (!late && f.tap) { late = true; render(); tm = setTimeout(next, ms * .42); } else next(); }, ms * (f.tap ? .58 : 1));
    }
    const next = () => { if (i < F.length - 1) go(i + 1); else { run = false; render(); } };
    function page() {
      const f = F[i]; set(f);
      const wide = innerWidth >= 820, mute = !wantSound() || dead, k = Math.min(wide ? .95 : (innerWidth - 60) / 390, (innerHeight - (wide ? 60 : mute ? 368 : 304)) / 760), v = f.v, last = i === F.length - 1;
      const lost = U.lost; U.lost = false;
      const base = v.lobby ? lobby(v) : f.kind === 'story' ? Story.view(1, v.p) : (lost ? _t`<div class="net"><i class="wheel"></i><span><b>สัญญาณหลุด</b> กำลังกลับเข้าห้องให้เอง ที่นั่งยังเป็นของคุณ</span><button>ลองตอนนี้</button></div>` : '') + game(v);
      const top2 = U.ov === 'role' ? roleCard(v) : U.ov === 'pow' ? powerCard(v) : U.cut ? cutscene(v) : '';
      return _t`<div class="demo"><div class="cap" aria-live="polite" data-k="c${i}"><small>ตัวอย่างการเล่น ${i + 1} จาก ${F.length}${wait ? _t(' กำลังโหลดเสียง') : ''}</small><h1>${f.t}</h1><p>${Story.nb(f.x)}</p></div>
<div class="phone" style="width:${(390 * k).toFixed(1)}px;height:${(760 * k).toFixed(1)}px"><div class="scr" inert style="transform:scale(${k.toFixed(4)})" data-k="f${i}"><div class="in2">${base}</div>${top2}</div>${f.tap && !late ? '<i class="tapdot" id="tapd" hidden></i>' : ''}</div>
${mute ? '' : _t`<button class="snd dms" id="dm-s" data-a="sound" aria-pressed="true" aria-label="ปิดเสียงอธิบาย">${icon('spk')}</button>`}<div class="ctl">${mute ? _t`<button class="btn" id="dm-on" data-a="sndon" style="grid-column:1/-1">${icon('spk')} แตะเปิดเสียงอธิบาย</button>` : ''}<button class="btn alt" id="dm-p" data-a="dmPrev" ${i ? '' : 'disabled'}>ย้อน</button><button class="sq" id="dm-r" data-a="dmRun" aria-label="${run ? _t('หยุดชั่วคราว') : _t('เล่นต่อ')}">${run ? '❚❚' : '▶'}</button>${last ? `<button class="btn" id="dm-go" data-a="dmTry">${N.demo ? _t('กลับห้องรอ') : _t('ลองเล่นเอง')}</button>` : _t('<button class="btn" id="dm-n" data-a="dmNext">ถัดไป</button>')}<div class="dots" aria-hidden="true">${F.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><button class="link" id="dm-x" data-a="dmExit" style="grid-column:1/-1;padding:4px">${N.demo ? _t('กลับห้องรอ') : _t('ปิดตัวอย่าง')}</button></div></div>`;
    }
    // วางจุดแตะให้ตรงปุ่มจริงในกรอบ
    function after() {
      const d = $('tapd'), f = F[i]; if (!d) return;
      const e = $('app').querySelector('.scr ' + f.tap), h = $('app').querySelector('.phone'); if (!e) return;
      const box = e.closest('.in2,.full'); if (box) { const r = e.getBoundingClientRect(), b = h.getBoundingClientRect(); if (r.bottom > b.bottom - 20) box.scrollTop += r.bottom - b.bottom + 90; }
      const r = e.getBoundingClientRect(), b = h.getBoundingClientRect(); d.style.left = r.left - b.left + r.width / 2 + 'px'; d.style.top = r.top - b.top + r.height / 2 + 'px'; d.hidden = false;
    }
    return {
      page, after, view: () => F[i].v,
      // เปิดจากห้องรอได้: สายยังต่ออยู่ เกมเริ่มเมื่อไรกลับเข้าเกมให้เอง
      open() { if (!F.length) F = film(); N.demo = S.mode === 'net'; if (!N.demo) S.code = 'DEMO'; S.mode = 'demo'; S.scr = 'demo'; run = !calm; go(0); },
      back() { run = false; clearTimeout(tm); quiet(); Sound.hush(); N.demo = false; S.mode = 'net'; S.scr = 'lobby'; resetUi(); Sound.on = wantSound(); if (!N.ws) { N.lost ||= Date.now(); connect(); } },
      act: {
        p: () => { run = false; go(i - 1); }, n: () => { go(i + 1); },
        r: () => { run = !run; if (run && i === F.length - 1) return go(0); if (run) return go(i); quiet(); Sound.hush(); render(); },
        s: () => { if (wantSound()) setTimeout(() => S.mode === 'demo' && !spoke && go(i), 450); else { Sound.hush(); tell(); } },
        wake: () => { if (S.mode !== 'demo') return; if (Sound.ready()) dead = false; render(); if (Sound.ready() && wantSound() && !spoke) tell(); }, // เสียงเพิ่งตื่น พูดขั้นนี้ใหม่
        x: s => { if (N.demo) { Demo.back(); return render(); } quiet(); Sound.hush(); S.mode = ''; S.code = ''; S.scr = s; resetUi(); render(); } },
    };
  })();

  // ---------- ปุ่มทั้งหมด ----------
  async function online(scr) { S.scr = scr; U.busy = false; render(); U.noServer = !(await probe()); render(); }
  function enter(tv) {
    U.code = $('code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(U.code)) return toast(_t('รหัสห้องมี 4 ตัวอักษร'));
    if (!tv && !S.name.trim()) return toast(ERR.name);
    S.tv = tv; U.busy = true; connect({ t: 'join', code: U.code, name: S.name, g: S.g, tv }); render();
  }
  // เลือกระดับหรือจำนวนรอบ: ในห้องส่งให้เซิร์ฟเวอร์ นอกห้องเก็บไว้ใช้ตอนสร้างห้องหรือซ้อม
  function setLv(c) {
    const v = view(), room = S.scr === 'lobby', o = E.cleanOptions(room ? v.lobby.P.length : S.n, { ...(room ? v.lobby.o : { ...E.recommend(S.n), ...S.o }), ...(c.classic ? { step: newbie() } : {}), ...c });
    keepPref(o); if (room) tell({ t: 'opt', o }); else { S.o = o; render(); }
  }
  function make(tv) { if (!tv && !S.name.trim()) return toast(ERR.name); S.tv = tv; U.busy = true; connect({ t: 'create', name: S.name, g: S.g, tv, lv: E.level(S.o), len: S.o.len, step: S.o.step, story: S.story, tm: load('tm') ?? (newbie() ? 1 : 0) }); render(); }
  async function pass(url, text) {
    if (navigator.share) { try { await navigator.share({ title: NAME, text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); toast(_t('คัดลอกลิงก์แล้ว')); } catch {
      const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); toast(ok ? _t('คัดลอกลิงก์แล้ว') : url);
    }
  }
  // เปิดลิงก์จอกลางที่มีรหัสห้องมาด้วย: ต่อให้เลย
  function plug(code) { U.code = code; S.tv = true; S.scr = 'home'; U.busy = true; connect({ t: 'join', code, name: '', tv: true }); render(); }
  const A = {
    voice() { const on = load('voice') === false; save('voice', on); if (!on) Sound.hush(); else { Sound.on = wantSound(); Sound.unlock(); setTimeout(() => speak('ok'), 150); } render(); },
    sndon() { A.sound(true); }, // ปุ่มที่เขียนว่าเปิด ต้องเปิดเสมอ
    sound(x) { const on = x === true || !wantSound() || !awake; if (!on) Sound.hush(); save(sndKey(), on); Sound.on = on; Story.syncAudio?.(on); if (on) { Sound.unlock(); setTimeout(() => sfx('join'), 120); } else Sound.stop(); toast(on ? _t('เปิดเสียงเครื่องนี้แล้ว') : _t('ปิดเสียงเครื่องนี้แล้ว')); if (S.mode === 'demo') Demo.act.s(); render(); },
    coach() { const on = !coach(); save('coach', on); U.till = 0; if (!on) Sound.hush(); else { Sound.on = wantSound(); Sound.unlock(); setTimeout(() => Sound.on && Sound.say([Voice.url('ok')]), 150); } render(); },
    how(v) { if (U.how && (v.startsWith('all') || U.how.l[U.how.i] === v)) { howStop(); return render(); } howStop(); howGo(v.startsWith('all') ? howIds(+v.slice(3)) : [v], 0); },
    home() { S.scr = 'home'; U.claim = null; render(); }, solo() { S.scr = 'solo'; render(); }, new() { online('create'); }, join() { online('join'); },
    // กรอกรหัสจากหน้าแรก: เคยตั้งชื่อไว้แล้วเข้าห้องเลย ยังไม่มีชื่อให้ไปกรอกต่อโดยรหัสติดไปด้วย
    async joinh() {
      const el = $('hcode'); U.code = el.value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(U.code)) { el.focus(); return toast(_t('รหัสห้องมี 4 ตัวอักษร')); }
      if (!S.name.trim()) { await online('join'); $('name')?.focus(); return; }
      U.busy = true; render(); if (!(await probe())) return online('join'); S.tv = false; connect({ t: 'join', code: U.code, name: S.name, g: S.g, tv: false });
    },
    nset(x) { A.n(+x - S.n); },
    n(x) { S.n = Math.min(E.MAX, Math.max(E.MIN, S.n + +x)); S.o = S.auto ? { ...E.fresh(S.n, E.level(S.o), S.o.len, S.o.step), grit: S.o.grit } : E.cleanOptions(S.n, { ...E.recommend(S.n), ...S.o }); render(); },
    sex(g) { S.g = g; save('sex', g); if (S.scr === 'lobby') tell({ t: 'look', g }); render(); },
    opt(k) { const v = view(); if (k === 'step') save('nostep', (S.scr === 'lobby' ? v.lobby.o : S.o).step); if (k === 'story') { const on = S.scr === 'lobby' ? !v.lobby.o.story : !S.story; save('story', on); if (S.scr === 'lobby') S.story = on; } if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, [k]: !v.lobby.o[k] } }); else if (k === 'story') { S.story = !S.story; render(); } else { if (k !== 'step' && k !== 'grit') S.auto = false; S.o = E.cleanOptions(S.n, { ...S.o, [k]: !S.o[k] }); render(); } },
    go: soloStart, create() { make(false); }, createtv() { make(true); }, enter() { enter(false); }, entertv() { enter(true); },
    tvopt() { U.tvo = true; render(); }, tvhelp() { U.ov = 'tvhelp'; render(); }, tvopen() { const w = open(tvUrl() + '#' + S.code, 'oaths-tv', 'width=1280,height=760'); if (!w) toast(_t('เบราว์เซอร์ไม่ให้เปิดหน้าต่างใหม่ ใช้ลิงก์หรือ QR แทนได้')); }, tvshare() { pass(tvUrl() + '#' + S.code, _t('จอกลางห้อง ') + S.code); },
    full() { const d = document, e = d.documentElement; try { const x = isFull() ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); x?.catch?.(() => {}); } catch { /* */ } },
    resume() { const r = load('room'); if (r) { S.code = r.code; S.tv = r.tv; tell({ t: 'join', code: r.code, name: S.name, g: S.g, tv: r.tv }); } },
    bot(k) { tell({ t: 'bot', k: +k || 1 }); }, start() { tell({ t: 'start' }); }, kick(i) { tell({ t: 'kick', i: +i }); }, move(i) { tell({ t: 'move', i: +i, d: -1 }); }, sub(i) { tell({ t: 'sub', i: +i }); },
    lt(k) { U.lt = k; sfx('flip'); render(); const h = document.querySelector('.lh'); if (h && scrollY > h.offsetTop + h.offsetHeight) scrollTo(0, h.offsetTop + h.offsetHeight); },
    lqr() { U.qr = true; U.lt = 'p'; render(); scrollTo(0, 0); }, lcard(k) { U.lc = k; sfx('pick'); render(); }, lread(k) { A.rules(Road.kind(k) + ':' + cardId(k)); },
    lhow() { const len = view().lobby.o.len; A.rules('how'); Sound.on = true; Sound.unlock(); setTimeout(() => { Sound.on = true; A.how('all' + len); }, 250); },
    rdy() { const v = view(), on = !v.lobby.P[v.me]?.r; sfx(on ? 'join' : 'tap'); tell({ t: 'rdy', v: on }); }, tm(x) { const o = view().lobby.o; save('tm', +x); tell({ t: 'opt', o: { ...o, tm: +x } }); },
    more() { tell({ t: 'more' }); }, rush() { tell({ t: 'rush' }); }, nxr(i) { U.nx = U.nx === +i ? null : +i; sfx('pick'); render(); },
    share() { pass(roomUrl(), _t('เข้าห้อง ') + S.code); },
    again() { if (S.mode === 'solo') { clearTimeout(botT); if (S.G.ph === 'over') S.o = E.cleanOptions(S.n, { ...S.o, step: false }); S.G = null; S.mode = ''; S.scr = 'solo'; resetUi(); keep(); render(); } else tell({ t: 'again' }); },
    // จบเกมระดับง่ายแล้ว ชวนลองระดับที่ตัวละครมีพลัง: ซ้อมกับบอทเริ่มเลย ห้องจริงกลับไปห้องรอโดยเลือกระดับให้แล้ว
    up() { const len = LEN(view().p); save('pref', { lv: 1, len }); if (S.mode === 'solo') { clearTimeout(botT); S.auto = true; S.o = E.fresh(S.n, 1, len); soloStart(); } else tell({ t: 'again', lv: 1 }); },
    show(r) { U.who = r; U.ov = 'show'; sfx('char', r); render(); }, hear() { const w = view(); if (S.mode !== 'solo' && !U.hear) { U.hear = true; toast(_t('เสียงจะบอกบทบาทของคุณ ใส่หูฟังก่อน')); return render(); } U.hear = false; render(); Sound.on = true; Sound.unlock(); setTimeout(() => { Sound.on = true; Sound.play('char', w.pv.role); }, 120); }, role() { U.ov = 'role'; U.open = false; U.hear = false; render(); }, flip() { U.open = true; const w = view(); if (S.mode === 'solo') { sfx('flip'); sfx('char', w.pv.role); } else if (w.p.ph === 'reveal') sfx('flip'); /* เล่นเป็นวง: เสียงเหมือนกันทุกบทบาท และเปิดดูกลางเกมต้องเงียบ */ render(); $('ov').scrollTo?.(0, 0); }, ready() { U.ov = null; U.open = false; Sound.stop(); act('ready', 1); render(); },
    lang(k) { if (k === Lang.l) return; howStop(); sfx('flip'); keep(); setTimeout(() => Lang.set(k), 120); },
    rules(c) { const [ch, id] = (c || '').split(':'); U.ov = 'rules'; U.cx = { ch: ch || (view()?.p ? 'now' : 'how'), id, p: 0 }; sfx('flip'); render(); Codex.lay(U.cx); cxTab(); document.fonts?.ready.then(() => U.cx && Codex.lay(U.cx)); }, cx(x) { const [ch, id] = x.split(':'); cxGo({ ch, id, p: 0 }); }, cxt(d) { cxStep(+d); }, cxp0() { cxGo({ ...U.cx, p: 0 }, -1); }, crj(r) { const el = $('cr-' + r), p = el ? Codex.pageOf(el) : -1; if (p >= 0) { if (p !== U.cx.p) cxGo({ ...U.cx, p }, Math.sign(p - U.cx.p)); } else (el && (() => { const b = el.closest('.cxpage'); b.scrollTop += el.getBoundingClientRect().top - b.getBoundingClientRect().top - 12; })()); }, log() { U.ov = 'log'; render(); }, ask() { U.ov = 'ask'; render(); }, close() { if (U.ov === 'show' && U.cx) { U.ov = 'rules'; Sound.stop(); return render(); } U.cx = null; U.ov = null; U.open = false; U.tg = []; U.res = false; Sound.stop(); const n = !U.cut && U.line.shift(); if (n) playCut(...n); render(); },
    // เล่นเป็นวงต้องแตะเปิดการ์ดก่อน กันจอที่วางบนโต๊ะเผยตัวละครให้คนข้าง ๆ เห็น
    pow() { U.ov = 'pow'; U.open = S.mode === 'solo'; U.res = false; U.tg = []; if (S.mode === 'solo' && view().p.ph === 'power') sfx('hush'); render(); }, flipPow() { U.open = true; if (S.mode === 'solo') sfx('flip'); render(); $('ov').scrollTo?.(0, 0); },
    nouse() { const v = view(), turn = v.p.ph === 'power' && !v.p.D.includes(v.me); A.close(); if (turn) act('pass', 1); else if (holding()) A.pass(); },
    role2() { U.ov = 'role'; U.open = true; U.ask = view().p.q; render(); },
    tale() { U.ov = null; tale(0); render(); }, stNext() { taleTo(U.st + 1); }, stPrev() { taleTo(U.st - 1); }, stEnd() { taleEnd(); }, skipAll() { if (S.mode === 'solo') taleEnd(); else tell({ t: 'skipstory' }); },
    back() { const r = back(); if (!r) return render(); S.mode = 'net'; S.code = r.code; S.tv = !!r.tv; N.lost = Date.now(); connect(); render(); }, retry() { N.try = 0; if (N.ws && N.ws.readyState === 1) tell({ t: 'join', code: S.code, name: S.name, g: S.g, tv: S.tv }); else retry(); },
    reseat(i) { tell({ t: 'claim', code: U.claim.code, i: +i }); }, reclaim() { U.claim.wait = ''; tell({ t: 'join', code: U.claim.code, name: S.name, g: S.g }); render(); }, grant(id) { tell({ t: 'grant', id, ok: 1 }); }, deny(id) { tell({ t: 'grant', id, ok: 0 }); },
    demo() { Demo.open(); }, dmPrev() { Demo.act.p(); }, dmNext() { Demo.act.n(); }, dmRun() { Demo.act.r(); }, dmExit() { Demo.act.x('home'); }, dmTry() { Demo.act.x('solo'); },
    out() { if (S.mode === 'net') { tell({ t: 'leave' }); leave(); } else { clearTimeout(botT); S.G = null; S.mode = ''; S.scr = 'home'; resetUi(); keep(); render(); } },
    rl(x) { U.rl = +x; render(); }, len(x) { setLv({ len: +x }); },
    filmEnd, skip: endCut, pass() { U.pass = S.G.q; soloBots(); render(); }, mode(x) { setLv(E.LEVEL[+x]); }, atlas() { U.ov = 'atlas'; sfx('flip'); render(); setTimeout(() => document.querySelector('.sgm.now')?.scrollIntoView({ block: 'center' }), 60); }, saga() { U.ov = 'saga'; sfx('nest', 1); render(); },
    tg(x) { const i = +x, v = view(), a = E.ACTIVE[v.pv.role]; U.tg = U.tg.includes(i) ? U.tg.filter(j => j !== i) : [...U.tg, i].slice(-a.pick); render(); }, use() { const pow = U.ov === 'pow'; if (pow) U.res = true; act('power', U.tg); U.tg = []; render(); },
    seat(x) {
      const v = view(), p = v.p, i = +x;
      if (p.ph === 'propose' && p.L === v.me) {
        const size = sizesOf(p)[p.R];
        if (p.ban.includes(i)) return toast(v.p.P[i].n + _t(' ไปภารกิจนี้ไม่ได้'));
        if ((p.must || []).includes(i)) return toast(p.P[i].n + _t(' ชนะสิทธิ์เข้าแล้ว ต้องพาไปด้วย'));
        if (U.sel.includes(i)) U.sel = U.sel.filter(j => j !== i); else if (U.sel.length < size) U.sel = [...U.sel, i]; else return toast(_t`ทีมนี้ใช้ ${size} คน แตะคนเดิมเพื่อเอาออกก่อน`);
        sfx('pick'); if (S.mode === 'net') tell({ t: 'draft', v: U.sel });
      } else if (p.ph === 'gift' && p.giver === v.me) { if (i === v.me) return toast(_t('มอบให้ตัวเองไม่ได้')); const m = E.giftCount(p.P.length); U.sel = U.sel.includes(i) ? U.sel.filter(j => j !== i) : [...U.sel, i].slice(-m); sfx('pick'); } else if (p.ph === 'lady' && p.lady === v.me) { if (i !== v.me && !p.past.includes(i)) U.pick = i; else return toast(_t('เลือกคนนี้ไม่ได้')); } else if (p.ph === 'stab' && p.as === v.me) { if (!p.ev.includes(i)) U.pick = i; } else { U.who = i; U.ov = 'who'; }
      render();
    },
    pick(x) { U.pick = +x; render(); }, team() { act('team', U.sel); }, arm(x) { U.arm = +x; sfx('tap'); render(); }, armo() { U.armO = !document.querySelector('.arm .seg, .arm p'); render(); }, vote() { if (U.arm) armed(); act('vote', U.pick); }, next() { act('next'); }, look() { act('look', U.pick); }, claim(x) { act('claim', x); }, stab() { act('stab', U.pick); },
    lay() { sfx('lay'); act('lay', U.pick); }, will(x) { sfx('lay'); act('lay', { i: U.pick, ok: +x }); }, keep() { act('keep'); }, gift() { act('gift', U.sel); }, flipDraw() { U.open = true; { const g = view().pv.got, x = S.mode !== 'solo' ? 0 : g.some(k => /^god/.test(k)) ? 3 : g.some(k => /^cub/.test(k)) ? 2 : g.some(k => E.KIND[k] === 'gold') ? 1 : 0; sfx('draw', x); } /* เล่นเป็นวง: เสียงเหมือนกันทุกใบ ไม่ให้คนข้าง ๆ รู้ว่าได้อะไร */ render(); }, drawn() { U.ov = null; U.open = false; render(); },
    mine() { U.ov = 'mine'; U.open = S.mode === 'solo'; render(); }, flipMine() { U.open = true; if (S.mode === 'solo') sfx('flip'); render(); },
    ware(i) { U.buy = { g: U.buy.g === +i ? -1 : +i, pay: U.buy.pay }; if (U.buy.g < 0) U.buy.pay = []; sfx('pick'); render(); }, pay(j) { const l = U.buy.pay; U.buy.pay = l.includes(+j) ? l.filter(x => x !== +j) : [...l, +j]; sfx('pick'); render(); },
    bid() { const b = U.buy; U.ov = null; sfx('coin'); act('bid', b); render(); }, nobid() { U.ov = null; render(); },
    card() { if (U.pick === 0 && E.isGood(view().pv.role)) { U.pick = null; toast(_t('บทบาทของคุณส่งได้เฉพาะการ์ดสำเร็จ')); return render(); } if (U.arm) armed(); act('card', U.pick); },
    stk() { U.ov = 'stk'; sfx('tap'); render(); }, say(i) { U.ov = null; render(); if (S.mode === 'solo') speech(0, +i); else tell({ t: 'say', i: +i }); },
  };
  // ปัดซ้ายขวาหรือกดลูกศรเพื่อพลิกหน้าคู่มือ
  let cxX = null; document.addEventListener('touchstart', e => { const t = e.touches[0]; cxX = e.touches.length === 1 && e.target.closest?.('.cxsheet') ? [t.clientX, t.clientY] : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (!cxX) return; const t = e.changedTouches[0], x = t.clientX - cxX[0], y = t.clientY - cxX[1]; cxX = null; if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.6) cxStep(x < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('keydown', e => { if (U.ov === 'rules' && !e.target.matches?.('input') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); cxStep(e.key === 'ArrowRight' ? 1 : -1); } });
  addEventListener('resize', () => { if (U.ov === 'rules' && U.cx) Codex.lay(U.cx); }); document.addEventListener('toggle', e => { const c = U.cx, d = e.target; if (U.ov !== 'rules' || !c || !d.closest?.('.cxpage')) return; Codex.lay(c); const p = d.open ? Codex.pageOf(d) : -1; if (p >= 0 && p !== c.p) { c.p = p; Codex.lay(c); } }, true); document.fonts?.addEventListener?.('loadingdone', () => { if (U.ov === 'rules' && U.cx) Codex.lay(U.cx); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.matches('.btn,.big,.cd,.opt') && !b.closest('#ov') && b.dataset.a !== 'sound') sfx('tap'); A[b.dataset.a](b.dataset.v); });
  document.addEventListener('input', e => { if (e.target.id === 'name') { S.name = e.target.value; save('name', S.name); } if (e.target.id === 'code' || e.target.id === 'hcode') U.code = e.target.value; });
  document.addEventListener('keydown', e => {
    if (U.st >= 0) { if (e.key === 'Escape') return A.stEnd(); if (e.key === 'ArrowRight') return A.stNext(); if (e.key === 'ArrowLeft') return A.stPrev(); }
    if (e.key === 'Escape' && U.ov) A.close(); else if (e.key === 'Escape' && U.cut) A.skip();
    if (e.key === 'Enter' && e.target.matches('input')) e.target.closest('.sheet,.hcode')?.querySelector('.btn')?.click();
  });
  addEventListener('resize', () => render());

  // ---------- เริ่ม ----------
  function boot(d) {
    const code = (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1], room = load('room');
    const G = d?.G || load('solo');
    if (code) {
      U.code = code.toUpperCase();
      if (room?.code === U.code) { S.mode = 'net'; S.code = U.code; S.tv = WALL || !!room.tv; S.scr = 'home'; N.lost = Date.now(); connect(); render(); } else if (WALL) plug(U.code); else online('join');
    } else if (WALL) { render();
    } else if (G && G.ph && G.ph !== 'over') { S.G = G; S.mode = 'solo'; S.scr = 'game'; render(); soloBots(); } else { if (d?.S) { S.scr = d.S.scr; S.n = d.S.n; S.o = d.S.o; } render(); }
    addEventListener('hashchange', () => { const c = (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1]; if (c && c.toUpperCase() !== S.code) { U.code = c.toUpperCase(); if (WALL) { if (N.ws?.readyState === 1) { tell({ t: 'join', code: U.code, name: '', tv: true }); S.tv = true; } else plug(U.code); } else online('join'); } });
    for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => render());
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  // เสียงแรกของตัวอย่างและเรื่องราวมาก่อน แล้วค่อยโหลดภาพอินโทร
  const early = () => (WALL || S.scr !== 'home' || !wantSound() ? Promise.resolve() : Promise.race([['t0', 'i0', 't1b'].filter(Voice.has).reduce((w, k) => w.then(() => Sound.raw(Voice.url(k)).catch(() => {})), Promise.resolve()), new Promise(y => setTimeout(y, 8000))]));
  idle(() => { Story.warm(); early().then(() => Live.warmFilm(['light', 'bridge', 'letter', 'faces', 'gate', 'lake'])); });
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ G: S.mode === 'solo' ? S.G : null, S: { scr: ['solo', 'home'].includes(S.scr) ? S.scr : 'home', n: S.n, o: S.o } }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
