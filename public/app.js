// หน้าจอและการเชื่อมต่อฝั่งผู้เล่น
{
  'use strict';
  const NAME = 'Oaths Before Dawn', VERSION = '1.9.1';
  const E = Engine, { ROLE, PERSONA, SAY, figure, shield, icon, sceneAt, questAt } = Art;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = k => { try { return JSON.parse(localStorage.getItem('rt.' + k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem('rt.' + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว */ } };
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
    const el = $('ov').querySelector('.gl') || (last.ov ? null : $('app').querySelector('.phone .gl, .hero .gl'));
    if (!el) return Live.stop();
    const g = el.dataset.gl;
    if (el.on3 === g && (!Live.ok || Live.now?.el === el)) return;
    el.on3 = g; Live.mount(el, g.startsWith('c:') ? g.slice(2) : g, { even: g[0] === 'c' && even() });
    if (g[0] === 'f') (Live.now ? Live.now.ready : Promise.reject()).then(() => filmGo(el), () => filmEnd());
  }

  // ---------- สถานะ ----------
  const S = { scr: 'home', mode: '', G: null, n: 7, o: null, auto: true, story: !load('told'), name: load('name') || '', code: '', tv: false };
  const U = { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, until: 0, tg: [], news: 0, line: [], pass: -1, dn: 0, dl: 0, arm: 0, st: -1, ask: -1, res: false };
  const N = { ws: null, on: false, url: '', st: null, try: 0, ready: null, at: 0, heard: 0, lost: 0, tried: false, pend: null };
  const BOTS = ['ทองอิน', 'มะลิ', 'ก้อนเมฆ', 'ขนุน', 'ตะวัน', 'ใบบัว', 'ภูผา', 'กะทิ', 'ต้นกล้า', 'ฟ้าใส', 'ลูกหว้า', 'ปลาวาฬ', 'น้ำหวาน', 'ไม้เอก', 'ข้าวตู', 'ดาวเหนือ', 'มะยม', 'สายฟ้า', 'ปุยฝ้าย', 'แก้วตา', 'หมอก', 'ชบา', 'ทานตะวัน', 'กล้วยไม้', 'หิ่งห้อย', 'ลำธาร', 'มะตูม', 'บุหงา', 'เพชร'];
  let cid = load('cid');
  if (!cid) { const a = new Uint8Array(15); crypto.getRandomValues(a); cid = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); save('cid', cid); }

  // มุมมองเดียวกันทั้งโหมดซ้อมและโหมดห้อง
  function view() {
    if (S.mode === 'solo' && S.G) return { p: E.pub(S.G), pv: E.priv(S.G, 0), me: 0, host: true, off: [], sub: [], cov: [], asks: [], left: 0, d: [], code: '' };
    if (S.mode === 'demo') return Demo.view();
    if (S.mode === 'net' && N.st) return N.st;
    return null;
  }

  // ---------- เสียง ----------
  // นั่งเล่นด้วยกัน จึงให้เสียงออกจากเครื่องเดียว: จอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง เครื่องอื่นเปิดเองได้
  const sndKey = () => (S.mode === 'net' ? 'snd.net' : 'snd.solo');
  function wantSound() {
    const own = load(sndKey());
    if (own !== null) return own;
    if (S.mode !== 'net') return true;
    return !!N.st && (N.st.me < 0 || N.st.host && !N.st.screens);
  }
  let asked = false;
  function sfx(name, arg) {
    Sound.on = wantSound();
    if (!Sound.play(name, arg) && Sound.on && !Sound.ready() && !asked && !document.hidden) { asked = true; toast('แตะจอ 1 ครั้งเพื่อเปิดเสียง'); }
  }
  for (const t of ['pointerdown', 'touchend', 'keydown', 'click']) document.addEventListener(t, () => { Sound.on = wantSound(); if (Sound.on && !Sound.ready()) Sound.unlock(); }, { capture: true, passive: true });
  const soundOpt = () => { const on = wantSound(); return `<button class="opt" id="o-snd" data-a="sound" aria-pressed="${on}">${icon(on ? 'spk' : 'mute', 'lg')}<span>เสียงเครื่องนี้<small>${on ? 'เปิดอยู่' : 'ปิดอยู่'}</small></span></button>`; };

  // ---------- โหมดซ้อม ----------
  let botT;
  function soloStart() {
    const P = [{ n: S.name.trim().slice(0, 12) || 'คุณ', b: 0 }, ...BOTS.slice(0, S.n - 1).map(n => ({ n, b: 1 }))];
    S.G = E.create(P, { ...S.o, story: S.story }); if (S.story) { S.story = false; save('told', 1); } S.mode = 'solo'; S.scr = 'game'; resetUi(); soloBots(); keep(); render();
  }
  function soloBots() {
    clearTimeout(botT);
    const G = S.G;
    if (S.mode !== 'solo' || !G || G.ph === 'over') return;
    const slow = ['propose', 'lady', 'ladysee', 'stab'].includes(G.ph) ? 1800 : 260 * Math.min(1, 9 / G.P.length);
    botT = setTimeout(() => {
      if (U.cut) return soloBots(); // รอฉากคั่นจบก่อน
      if (holding()) return;
      const a = E.step(G, G.P.map((_, i) => i).slice(1));
      if (!a) return;
      E.apply(G, a.i, a.k, a.v);
      if (G.ph === 'propose' && Math.random() < .5) speech(1 + Math.floor(Math.random() * (G.P.length - 1)), Math.floor(Math.random() * 6));
      keep(); soloBots(); render();
    }, slow * (0.7 + Math.random() * 0.6));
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
    ws.onopen = () => { if (ws !== N.ws) return; N.on = true; N.heard = Date.now(); ws.send(JSON.stringify({ t: 'hi', cid })); if (first) tell(first); else if (S.code) tell({ t: 'join', code: S.code, name: S.name, tv: S.tv }); render(); };
    ws.onmessage = e => { if (ws === N.ws) { N.heard = Date.now(); hear(JSON.parse(e.data)); } };
    ws.onclose = () => drop(ws, first);
  }
  // สายหลุด: ต่อใหม่เองไปเรื่อย ๆ ช่วงแรกถี่ แล้วเว้นไม่เกิน 6 วินาที
  function drop(ws, first) {
    if (ws !== N.ws) return;
    ws.onclose = ws.onmessage = null; try { ws.close(); } catch { /* */ }
    N.on = false; N.ws = null;
    if (S.mode === 'net' && S.code) { N.lost ||= Date.now(); N.tried = false; N.t = setTimeout(() => { if (!N.ws && S.code) connect(); }, Math.min(6000, 300 * 1.7 ** N.try++)); render(); }
    else if (first) { toast('เชื่อมต่อไม่ได้ ลองอีกครั้ง'); U.busy = false; render(); }
  }
  const retry = () => { if (S.mode === 'net' && S.code && !(N.ws && N.ws.readyState === 1)) { const w = N.ws; N.ws = null; if (w) { w.onclose = null; w.close(); } connect(); } };
  // ชีพจร: มือถือบางเครื่องสายขาดโดยไม่แจ้ง จึงถามเซิร์ฟเวอร์เป็นระยะ ถ้าเงียบถือว่าหลุด
  const pulse = wait => { const w = N.ws, t = Date.now(); if (!w || w.readyState !== 1) return; tell({ t: 'p' }); setTimeout(() => { if (w === N.ws && N.heard < t) drop(w); }, wait); };
  setInterval(() => pulse(9000), 12000);
  document.addEventListener('visibilitychange', () => { if (document.hidden || S.mode !== 'net' || !S.code) return; if (!N.ws) connect(); else pulse(3000); });
  addEventListener('online', retry);
  addEventListener('pageshow', e => { if (e.persisted) retry(); });

  const ERR = { noroom: 'ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง', full: `ห้องเต็มแล้ว (${E.MAX} คน) เข้าเป็นจอกลางได้`, claim: 'ที่นั่งนี้มีคนนั่งแล้ว', denied: 'หัวห้องยังไม่ยืนยันที่นั่งนี้', started: 'เกมเริ่มไปแล้ว รอรอบถัดไป หรือเข้าเป็นจอกลาง', name: 'ใส่ชื่อก่อน', few: 'ต้องมีอย่างน้อย 5 คน เพิ่มบอทได้', busy: 'ตอนนี้ห้องเต็มทุกห้อง ลองใหม่อีกครั้ง' };
  function hear(m) {
    if (m.t === 'hi') { N.url = m.url; return; }
    if (m.t === 'p') return;
    if (m.t === 'say') return speech(m.seat, m.i);
    if (m.t === 'snap') return save('snap', { code: m.code, d: m.d });
    if (m.t === 'claim') { U.busy = false; U.claim = { code: m.code, P: m.P }; S.scr = 'claim'; return render(); }
    if (m.t === 'asked') { if (U.claim) U.claim.wait = m.n; return render(); }
    if (m.t === 's') {
      if (m.p) { m.d = m.d || []; }
      const fresh = S.code !== m.code || S.mode !== 'net', old = fresh ? null : N.st, more = m.lobby && old?.lobby && m.n > old.n, back = N.lost;
      N.st = m; N.at = Date.now(); N.lost = 0; N.try = 0; S.mode = 'net'; S.code = m.code; S.scr = m.p ? 'game' : 'lobby'; U.busy = false; U.claim = null;
      if (fresh) { resetUi(); try { history.replaceState(null, '', '#' + m.code); } catch { /* ฝังในหน้าอื่น */ } wake(); }
      if (fresh || N.at - (U.kept || 0) > 20000) { U.kept = N.at; save('room', { code: m.code, tv: S.tv, at: N.at, game: !!m.p }); }
      if (more) sfx('join');
      if (back) toast(m.p && m.me >= 0 ? 'กลับเข้าเกมแล้ว ที่นั่งและบทบาทเดิม' : 'กลับเข้าห้องแล้ว');
      else if (m.p && old?.p) { const f = (a, b) => a.filter(i => !b.includes(i) && i !== m.me).map(i => m.p.P[i].n), gone = f(m.off, old.off), came = f(old.off, m.off); if (came.length) toast(came.join(', ') + ' กลับมาแล้ว'); else if (gone.length) toast(gone.join(', ') + ' หลุดการเชื่อมต่อ'); }
      // คำสั่งที่กดไว้ก่อนสายหลุด ส่งซ้ำถ้ายังอยู่ขั้นเดิม
      if (N.pend && m.p) { const x = N.pend; N.pend = null; if (x.q === m.p.q && m.me >= 0 && !m.p.D.includes(m.me)) x.l.forEach(([k, v]) => tell({ t: 'act', q: x.q, k, v })); }
      return render();
    }
    U.busy = false;
    if (m.t === 'err') {
      if (m.code === 'noroom' && S.mode === 'net') return lostRoom();
      toast(ERR[m.code] || 'ทำรายการไม่ได้');
      if (['denied', 'claim'].includes(m.code) && U.claim) { tell({ t: 'join', code: U.claim.code, name: S.name }); U.claim.wait = ''; }
      return render();
    }
    if (m.t === 'kicked') { toast('หัวห้องนำคุณออกจากห้องแล้ว'); leave(); }
    if (m.t === 'moved') { S.code = ''; S.scr = 'moved'; render(); }
  }
  // เซิร์ฟเวอร์ไม่รู้จักห้อง (เช่นเพิ่งรีสตาร์ต): ส่งสำเนาที่ฝากไว้คืน หรือรอให้เครื่องอื่นในวงกู้ก่อน
  function lostRoom() {
    const sn = load('snap'), r = load('room');
    if (sn?.code === S.code && !N.tried) { N.tried = true; return tell({ t: 'restore', d: sn.d }); }
    N.lost ||= Date.now();
    if (r?.game && Date.now() - r.at < 10 * 60e3 && Date.now() - N.lost < 40000) { N.raise = true; clearTimeout(N.t2); N.t2 = setTimeout(() => { if (S.mode === 'net' && S.code) tell({ t: 'join', code: S.code, name: S.name, tv: S.tv }); }, 2500); return render(); }
    toast('ห้องนี้ปิดไปแล้ว'); leave();
  }
  function leave() { S.mode = ''; S.code = ''; S.scr = 'home'; N.st = null; N.lost = 0; N.pend = null; U.claim = null; save('room', null); save('snap', null); resetUi(); try { history.replaceState(null, '', location.pathname); } catch { /* */ } render(); }
  function wake() { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* */ } }

  // ---------- ตัวช่วย ----------
  function resetUi() { Object.assign(U, { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, tg: [], news: 0, line: [], pass: -1, arm: 0, st: -1, ask: -1, res: false, film: null }); clearTimeout(stT); clearTimeout(filmT); }
  let stT;
  let toT;
  function toast(t) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toT); toT = setTimeout(() => { $('toast').className = ''; }, 3200); }
  function act(k, v) {
    if (S.mode === 'solo') { if (E.apply(S.G, 0, k, v)) { keep(); soloBots(); } render(); }
    else if (S.mode === 'net') {
      const q = N.st.p.q;
      if (N.ws && N.ws.readyState === 1) return tell({ t: 'act', q, k, v });
      if (N.pend?.q !== q) N.pend = { q, l: [] };
      N.pend.l.push([k, v]); toast('สัญญาณหลุดอยู่ จะส่งให้เองเมื่อกลับมา');
    }
  }
  function speech(seat, i) {
    const el = $('s' + seat), t = el && el.closest('.tbl');
    if (!t || !SAY[i]) return;
    const b = document.createElement('div');
    b.className = 'say'; b.textContent = SAY[i];
    b.style.left = `clamp(70px,${el.style.left},calc(100% - 70px))`; b.style.top = `calc(${el.style.top} - 8cqw)`;
    $('says').append(b); setTimeout(() => b.remove(), 3300); sfx('say');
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
  const and = l => l.map(r => r + 1).join(' และ ');
  const sizeTable = (a, b, len) => `<div class="tw"><table class="${len > 5 ? 'ten' : ''}"><thead><tr><th>คน</th><th>ดี</th><th>ร้าย</th>${E.sizes(a, len).map((_, i) => `<th>${len > 5 ? '' : 'ภ.'}${i + 1}</th>`).join('')}</tr></thead><tbody>${Object.keys(E.SIZE).filter(n => +n >= a && +n <= b).map(n => `<tr><td><b>${n}</b></td><td>${n - E.EVIL[n]}</td><td>${E.EVIL[n]}</td>${E.sizes(+n, len).map((s, r) => `<td>${s}${E.hard(+n, len).includes(r) ? '*' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const rules = (len = 10) => `<div class="rules"><ol><li><b>รับบทบาทลับ</b> ฝ่ายดีคือคนส่วนใหญ่ ฝ่ายร้ายซ่อนตัวอยู่และรู้จักกันเอง</li><li><b>เลือกทีมและโหวต</b> ผู้นำเลือกคนไปทำภารกิจ แล้วทุกคนโหวตพร้อมกัน ต้องได้เสียงเกินครึ่ง ถ้าไม่ผ่านให้คนถัดไปเป็นผู้นำ ถ้าไม่ผ่าน 5 ครั้งติด ฝ่ายร้ายชนะ</li><li><b>ทำภารกิจ</b> คนในทีมส่งการ์ดลับ ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกล้มเหลวได้ มีการ์ดล้มเหลวใบเดียวภารกิจก็ล้ม</li><li><b>ตัดสิน</b> เล่นสูงสุด ${len} ภารกิจ รู้ผลเมื่อไรจบเลย ล้มครบ ${E.WIN[len][1]} ฝ่ายร้ายชนะ ถ้าสำเร็จครบ ${E.WIN[len][0]} มือสังหารได้ทายตัวเมอร์ลิน 1 ครั้ง ทายผิดฝ่ายดีชนะ ทายถูกฝ่ายร้ายพลิกกลับมาชนะ</li></ol>
<div>${len > 5 ? '<p class="note">จำนวนคนที่ไปในภารกิจที่ 1–10</p>' : ''}${sizeTable(5, 15, len)}<p class="note" style="margin-top:8px">* ภารกิจที่ ${and(E.hard(7, len))} ของโต๊ะ 7 คนขึ้นไป ต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม</p><details><summary>โต๊ะใหญ่ 16–${E.MAX} คน</summary>${sizeTable(16, E.MAX, len)}<p class="note" style="margin-top:8px">ทุกภารกิจต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม * ภารกิจที่ ${and(E.hard(16, len))} ต้องมี 3 ใบ และอาจมีอัศวินโต๊ะกลมหลายคน</p></details><p class="note" style="margin-top:8px">${len > 5 ? 'เกม 10 รอบและโต๊ะ 11 คนขึ้นไปเป็นส่วนขยายของเกมนี้ อยากจบเร็ว เลือกเกมสั้น 5 รอบได้ตอนตั้งค่า' : 'โต๊ะ 11 คนขึ้นไปเป็นส่วนขยายของเกมนี้'}</p></div><p class="note"><b>พลังตัวละคร</b> พลังติดตัวทำงานเอง ส่วนพลังที่ใช้ได้ 1 ครั้ง เกมจะถามให้เองเมื่อถึงจังหวะ เลือกใช้หรือยังไม่ใช้ก็ได้ ถ้ายังไม่ใช้ เปิดจากปุ่ม “พลังของฉัน” ภายหลังได้</p><p class="note"><b>หลุดจากเกม</b> เกมต่อกลับให้เอง ที่นั่งและบทบาทอยู่ครบ ถ้าเปลี่ยนเครื่องให้ใส่รหัสห้องเดิมแล้วเลือกชื่อตัวเอง</p><p class="note"><b>กระจกแห่งทะเลสาบ</b> (โหมดคลาสสิก 7 คนขึ้นไป เลือกเปิดได้) หลังภารกิจที่ ${E.MIRROR[len].map(r => r + 1).join(', ').replace(/, (\d+)$/, ' และ $1')} ผู้ถือกระจกส่องดูฝ่ายของผู้เล่น 1 คน แล้วกระจกจะย้ายไปอยู่กับคนนั้น</p></div>`;

  // ห้องล่าสุดของเครื่องนี้ ถ้าออกจากหน้าไปโดยไม่ได้กดออก จะกลับเข้าได้ทันที
  const back = () => { const r = load('room'); return r && r.at && Date.now() - r.at < 3 * 3600e3 ? r : null; };
  const home = () => `<main><section class="hero">${live('arthur,merlin,mordred')}<div class="ttl"><h1><span>Oaths</span> <span>Before Dawn</span></h1><p>เกมจับคนทรยศสำหรับ 5–30 คน นั่งล้อมวง แล้วใช้มือถือคนละเครื่อง</p></div>
<div class="go">${back() ? `<button class="btn" id="b-back2" data-a="back">กลับเข้าห้อง ${esc(back().code)}</button>` : ''}<button class="btn ${back() ? 'alt' : ''}" id="b-new" data-a="new">สร้างห้อง</button><button class="btn alt" id="b-join" data-a="join">เข้าห้องด้วยรหัส</button><button class="btn alt" id="b-solo" data-a="solo">ซ้อมกับบอท</button><button class="link" id="b-demo0" data-a="demo">ดูตัวอย่างการเล่น</button><button class="link" id="b-tale0" data-a="tale">เรื่องราว</button></div></section>
<section class="band tour"><button id="b-demo" data-a="demo"><span class="mini-ph" aria-hidden="true">${figure('nimue')}<i></i><i></i><i></i></span><span><b>ดูตัวอย่างการเล่น</b>สาธิตทีละขั้นบนหน้าจอจริง ราว 1 นาที</span></button><button id="b-tale" data-a="tale"><span class="mini-st" aria-hidden="true">${['morgana', 'arthur', 'mordred'].map(r => figure(r)).join('')}</span><span><b>เรื่องราวก่อนคืนนี้</b>ดาบ บัลลังก์ และคนที่เคยทรยศกัน</span></button></section>
<section class="band"><h2>25 ตัวละคร สุ่มใหม่ทุกเกม</h2>${[['ฝ่ายดี', E.GOOD], ['ฝ่ายร้าย', E.BAD]].map(([t, l]) => `<h3 class="${l === E.GOOD ? 'good' : 'evil'}">${t}</h3><div class="cast">${l.map(r => `<article><button class="peek" id="c-${r}" data-a="show" data-v="${r}" aria-label="ดู ${ROLE[r].n} เคลื่อนไหว">${figure(r)}</button><h3>${ROLE[r].n}</h3><p><b class="pn">${ROLE[r].pw[0]}</b>${ROLE[r].pw[1]}</p></article>`).join('')}</div>`).join('')}</section>
<section class="band dark"><h2>วิธีเล่น</h2><div class="seg rl" role="group" aria-label="จำนวนรอบ">${[10, 5].map(l => `<button id="rl${l}" data-a="rl" data-v="${l}" aria-pressed="${(U.rl || 10) === l}">${l > 5 ? 'เล่น 10 รอบ' : 'เกมสั้น 5 รอบ'}</button>`).join('')}</div>${rules(U.rl || 10)}<p class="ver">เวอร์ชัน ${VERSION}</p></section></main>`;

  // ---------- ตั้งค่าเกม ----------
  function options(n, o, edit) {
    const max = E.evilCount(n, o) - 1, used = ['morgana', 'mordred', 'oberon'].filter(k => o[k]).length;
    const b = (k, pic, t, sub, lock) => `<button class="opt" id="o-${k}" data-a="opt" data-v="${k}" aria-pressed="${!!o[k]}" ${!edit || lock ? 'disabled' : ''}>${pic}<span>${t}<small>${sub}</small></span></button>`;
    const m = (c, pic, t, sub) => `<button class="opt" id="o-m${c}" data-a="mode" data-v="${c}" aria-pressed="${!!o.classic === !!c}" ${edit ? '' : 'disabled'}>${pic}<span>${t}<small>${sub}</small></span></button>`;
    const len = o.len || 10, q = (c, pic, t, sub) => `<button class="opt" id="o-q${c}" data-a="len" data-v="${c}" aria-pressed="${len === c}" ${edit ? '' : 'disabled'}>${pic}<span>${t}<small>${sub}</small></span></button>`, need = c => `ดีชนะที่ ${E.WIN[c][0]} ร้ายชนะที่ ${E.WIN[c][1]}`;
    return `<p>ฝ่ายดี ${n - max - 1} คน ฝ่ายร้าย ${max + 1} คน</p><div class="opts">${q(10, Live.still('gate'), 'เล่น 10 รอบ', need(10))}${q(5, Live.still('lake'), 'เกมสั้น 5 รอบ', need(5))}</div><div class="opts">${m(0, figure('nimue'), '25 ตัวละคร', n > 19 ? 'สุ่มให้ อัศวินโต๊ะกลมมีได้หลายคน' : 'สุ่มให้ ทุกตัวมีพลัง')}${m(1, figure('knight'), 'คลาสสิก', 'บทบาทดั้งเดิม ไม่มีพลัง')}</div>
<p>${o.classic ? 'มีเมอร์ลินและมือสังหารเสมอ เลือกตัวละครพิเศษเพิ่มได้' : 'มีเมอร์ลินและมือสังหารเสมอ ที่เหลือสุ่มโดยคุมแต้มพลังของสองฝ่ายให้สูสี'}</p><div class="opts">
${o.classic ? b('percival', figure('percival'), 'เพอร์ซิวัล', 'ฝ่ายดี') + ['morgana', 'mordred', 'oberon'].map(k => b(k, figure(k), ROLE[k].n, 'ฝ่ายร้าย', !o[k] && used >= max)).join('') + (n >= 7 ? b('lady', icon('mirror'), 'กระจกแห่งทะเลสาบ', 'ส่องดูฝ่าย') : '') : ''}
${n >= 11 ? b('hard', icon('sword'), 'ฝ่ายร้าย +1', 'ยากขึ้นสำหรับฝ่ายดี') : ''}${b('story', figure('arthur'), 'เรื่องราว', 'อินโทรเต็มกับเรื่องราว ข้ามได้')}${b('rp', icon('crown'), 'สวมบท', 'แจกฉายาให้ทุกคน')}</div>`;
  }
  const top = t => `<div class="page"><button class="link" id="b-home" data-a="home">‹ หน้าแรก</button><h1>${t}</h1>`;
  const nameField = `<label class="f" for="name">ชื่อของคุณ<input type="text" id="name" maxlength="12" autocomplete="off" placeholder="ไม่เกิน 12 ตัวอักษร" value="${esc(S.name)}"></label>`;

  const solo = () => `${top('ซ้อมกับบอท')}<p>เล่นคนเดียวได้เลย บอทนั่งเต็มโต๊ะที่เหลือ</p><div class="sheet"><div class="count"><span>จำนวนผู้เล่นรวมคุณ</span><span style="display:flex;align-items:center;gap:6px"><button class="sq" id="n-" data-a="n" data-v="-1" aria-label="ลดจำนวน" ${S.n <= E.MIN ? 'disabled' : ''}>−</button><b>${S.n}</b><button class="sq" id="n+" data-a="n" data-v="1" aria-label="เพิ่มจำนวน" ${S.n >= E.MAX ? 'disabled' : ''}>+</button></span></div><div class="quick">${[5, 7, 10, 15, 20, 30].map(k => `<button id="nq${k}" data-a="nset" data-v="${k}" aria-pressed="${S.n === k}">${k}</button>`).join('')}</div>${options(S.n, { ...S.o, story: S.story }, true)}<div class="opts">${soundOpt()}</div><button class="btn wide" id="b-go" data-a="go">เริ่มเกม</button></div></div>`;
  const noServer = `<div class="sheet"><h2>หน้านี้เป็นตัวอย่าง</h2><p>ลองเล่นกับบอทได้เต็มเกม ส่วนห้องหลายคนต้องเปิดจากเซิร์ฟเวอร์เกมที่ติดตั้งแล้ว</p><button class="btn wide" id="b-solo2" data-a="solo">ซ้อมกับบอท</button></div>`;
  const create = () => `${top('สร้างห้อง')}${U.noServer ? noServer : `<div class="sheet"><h2>เล่นบนเครื่องนี้ด้วย</h2>${nameField}<button class="btn wide" id="b-c1" data-a="create" ${U.busy ? 'disabled' : ''}>สร้างห้องและร่วมเล่น</button></div><div class="sheet"><h2>ใช้เครื่องนี้เป็นจอกลาง</h2><p>เหมาะกับ iPad หรือ notebook วางกลางวง แสดงโต๊ะ ผลโหวต และฉากเรื่อง โดยไม่แสดงข้อมูลลับ</p><button class="btn alt wide" id="b-c2" data-a="createtv" ${U.busy ? 'disabled' : ''}>สร้างห้องเป็นจอกลาง</button></div>`}</div>`;
  const join = () => `${top('เข้าห้อง')}${U.noServer ? noServer : `<div class="sheet"><label class="f" for="code">รหัสห้อง 4 ตัว<input type="text" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(U.code || '')}"></label>${nameField}<button class="btn wide" id="b-j1" data-a="enter" ${U.busy ? 'disabled' : ''}>เข้าร่วมเล่น</button><button class="link" id="b-j2" data-a="entertv">เข้าเป็นจอกลาง (ไม่ร่วมเล่น)</button></div>`}</div>`;
  const moved = () => `${top('เปิดเกมในหน้าต่างอื่นแล้ว')}<div class="sheet"><p>ห้องนี้ย้ายไปเล่นในหน้าต่างล่าสุดของเครื่องนี้</p><button class="btn wide" id="b-back" data-a="resume">กลับมาเล่นที่หน้าต่างนี้</button></div></div>`;

  const roomUrl = () => (N.url || location.origin) + '/#' + S.code;
  let qrFor = '', qrSvg = '';
  function qr() {
    const u = roomUrl();
    if (qrFor !== u) { const q = qrcode(0, 'M'); q.addData(u); q.make(); qrFor = u; qrSvg = q.createSvgTag({ cellSize: 4, margin: 8, scalable: true }); }
    return qrSvg;
  }
  function lobby(v) {
    const P = v.lobby.P, n = P.length, few = n < E.MIN;
    return `${netBar()}<div class="page ${v.me < 0 ? 'tv' : ''}"><button class="link" id="b-leave" data-a="ask">‹ ออกจากห้อง</button>
<div class="sheet invite"><div class="qr" data-k="${esc(roomUrl())}">${qr()}</div><div><span>รหัสห้อง</span><b>${esc(S.code)}</b><p>สแกนเพื่อเข้าห้อง${N.url ? ' (ทุกเครื่องต้องอยู่ใน Wi-Fi เดียวกัน)' : ''}</p><button class="link" id="b-share" data-a="share">ส่งลิงก์ให้เพื่อน</button></div></div>
<div class="sheet"><h2>ผู้เล่น ${n} จาก ${E.MAX}</h2><p>เรียงตามที่นั่งจริงรอบวง ผู้นำจะวนตามลำดับนี้</p><ol class="folk ${n > 8 ? 'long' : ''}">${P.map((x, i) => `<li data-k="${esc(x.n)}">${shield(i)}<span>${esc(x.n)} <small>${[x.b ? 'บอท' : '', i === v.me && x.n !== 'คุณ' ? 'คุณ' : '', i === v.hostSeat ? 'หัวห้อง' : '', v.off.includes(i) ? 'หลุดการเชื่อมต่อ' : ''].filter(Boolean).join(' · ')}</small></span>${v.host ? `<button class="mini" id="mu${i}" data-a="move" data-v="${i}" aria-label="เลื่อน ${esc(x.n)} ขึ้น" ${i ? '' : 'disabled'}>↑</button><button class="mini" id="kk${i}" data-a="kick" data-v="${i}" aria-label="นำ ${esc(x.n)} ออก" ${i === v.me ? 'disabled' : ''}>✕</button>` : ''}</li>`).join('')}</ol>${v.host ? `<div class="row2"><button class="btn alt" id="b-bot" data-a="bot" data-v="1" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท</button><button class="btn alt" id="b-bot5" data-a="bot" data-v="5" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท 5 ตัว</button></div>` : ''}</div>
<div class="sheet"><h2>ตัวละครในเกมนี้</h2>${few ? `<p>รออีก ${E.MIN - n} คนจึงเริ่มได้</p>` : options(n, v.lobby.o, v.host)}<div class="opts">${soundOpt()}</div><p style="font-size:14px">เสียงจะออกจากจอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง</p>${v.host ? `<button class="btn wide" id="b-start" data-a="start" ${few ? 'disabled' : ''}>เริ่มเกม</button>` : '<p><b>รอหัวห้องเริ่มเกม</b></p>'}</div></div>`;
  }
  const netBar = () => S.mode === 'net' && (!N.on || N.lost) ? `<div class="net" role="status"><i class="wheel" aria-hidden="true"></i><span><b>${N.on ? 'กำลังกู้ห้อง' : 'สัญญาณหลุด'}</b> ${N.on ? 'รอสักครู่ ที่นั่งและบทบาทยังอยู่' : `กำลังกลับเข้าห้อง ${esc(S.code)} ให้เอง ที่นั่งยังเป็นของคุณ`}</span><button id="b-retry" data-a="retry">ลองตอนนี้</button></div>` : '';
  // กลับเข้าเกมจากเครื่องใหม่
  const claim = () => { const c = U.claim; return `${top('กลับเข้าเกม')}<div class="sheet">${c.wait ? `<h2>รอยืนยันว่าคุณคือ ${esc(c.wait)}</h2><p>หัวห้องจะเห็นคำขอบนจอ บอกให้กด “ใช่ ให้กลับเข้า”</p><button class="btn alt wide" id="b-c0" data-a="reclaim">เลือกชื่ออื่น</button>` : `<h2>ห้อง ${esc(c.code)} กำลังเล่นอยู่ คุณคือใคร</h2><p>เลือกชื่อเดิมของคุณ หัวห้องจะยืนยันอีกครั้ง แล้วคุณจะได้ที่นั่งและบทบาทเดิม</p><div class="opts">${c.P.map(x => `<button class="opt" id="cl${x.i}" data-a="reseat" data-v="${x.i}">${shield(x.i)}<span>${esc(x.n)}<small>หลุดอยู่ตอนนี้</small></span></button>`).join('')}</div>`}<button class="link" id="b-j2" data-a="entertv">เข้าเป็นจอกลาง (ไม่ร่วมเล่น)</button></div></div>`; };
  const asksBox = v => (v.asks || []).map(x => `<div class="askin" data-k="${x.id}"><p><b>มีเครื่องใหม่ขอกลับมาเป็น ${esc(x.n)}</b> ถามเจ้าตัวก่อนยืนยัน เพราะเครื่องนี้จะเห็นบทบาทลับ</p><div class="row2"><button class="btn" id="gy${x.id}" data-a="grant" data-v="${x.id}">ใช่ ให้กลับเข้า</button><button class="btn alt" id="gn${x.id}" data-a="deny" data-v="${x.id}">ไม่ใช่</button></div></div>`).join('');
  // ตัวเลขนับถอยหลังที่เดินเองโดยไม่ต้องวาดหน้าใหม่
  const secs = ms => { const e = N.at + ms; return `<b class="sec" data-end="${e}">${Math.max(0, Math.ceil((e - Date.now()) / 1000))}</b>`; };
  setInterval(() => { for (const e of document.querySelectorAll('.sec')) { const t = String(Math.max(0, Math.ceil((e.dataset.end - Date.now()) / 1000))); if (e.textContent !== t) e.textContent = t; } }, 500);

  // ---------- โต๊ะกลม ----------
  const RING = {};
  function ring(n, tall) {
    const key = n + (tall ? 't' : '');
    if (RING[key]) return RING[key];
    const a = .405, b = tall ? .535 : .4, M = 1440, pts = [], len = [0];
    for (let i = 0; i <= M; i++) { const t = Math.PI / 2 + i / M * 2 * Math.PI; pts.push([a * Math.cos(t), b * Math.sin(t)]); if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const out = [];
    for (let s = 0, j = 0; s < n; s++) { while (len[j] < s / n * len[M]) j++; out.push([50 + pts[j][0] * 100, 50 + pts[j][1] * 100 / (tall ? 1.28 : 1)]); }
    return RING[key] = out;
  }
  // 16 คนขึ้นไป: สลับแถวนอกกับแถวใน ชื่อจะไม่ทับกัน แต่ลำดับรอบวงยังเหมือนเดิม
  function ring2(n, tall) {
    const key = n + (tall ? 'T' : 'W');
    if (RING[key]) return RING[key];
    const H = tall ? 1.58 : 1, R = tall ? [[.425, .705], [.268, .505]] : [[.45, .44], [.305, .298]], M = 1440, len = [0], pt = (t, [a, b]) => [a * Math.cos(t), b * Math.sin(t)], ang = i => Math.PI / 2 + i / M * 2 * Math.PI;
    const mid = [(R[0][0] + R[1][0]) / 2, (R[0][1] + R[1][1]) / 2];
    for (let i = 1; i <= M; i++) { const a = pt(ang(i - 1), mid), b = pt(ang(i), mid); len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const last = n % 2 ? 1.7 : 1, tot = n - 1 + last, out = [];
    for (let s = 0, j = 0; s < n; s++) { while (len[j] < s / tot * len[M]) j++; const q = pt(ang(j), R[s % 2]); out.push([50 + q[0] * 100, 50 + q[1] * 100 / H]); }
    return RING[key] = out;
  }
  const wood = `<svg class="wood" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="200" cy="206" rx="198" ry="193" fill="#04181b" opacity=".45"/><circle cx="200" cy="197" r="196" fill="#8a5a2c"/><circle cx="200" cy="194" r="187" fill="#c98f4f"/><circle cx="200" cy="194" r="150" fill="#dcaa6c"/><g stroke="#a8743b" stroke-width="2" opacity=".55">${[...Array(16)].map((_, i) => { const t = i * Math.PI / 8; return `<path d="M${200 + 150 * Math.cos(t)} ${194 + 150 * Math.sin(t)}L${200 + 187 * Math.cos(t)} ${194 + 187 * Math.sin(t)}"/>`; }).join('')}</g><path d="M70 120q130-50 262 4M58 178q140-26 284 6M60 236q150 26 282-6M92 290q110 40 216 0" stroke="#c08a4c" stroke-width="2.500" fill="none" opacity=".6"/><circle cx="200" cy="194" r="150" fill="none" stroke="#a8743b" stroke-width="3"/></svg>`;

  const goal = p => { const [w, l] = E.WIN[LEN(p)]; return `<span class="nb">ดีต้องสำเร็จ ${w}</span> <span class="nb">ร้ายต้องทำล้ม ${l}</span>`; };
  function table(v) {
    const { p, me } = v, n = p.P.length, huge = n > E.SMALL, tall = n > 10 && innerWidth < 560, pos = huge ? ring2(n, tall) : ring(n, tall), base = Math.max(0, me);
    const mine = p.ph === 'propose' && p.L === me, sel = mine ? (U.sel = U.sel.filter(i => !p.ban.includes(i))) : p.ph === 'propose' ? v.d : p.T;
    const canStab = p.ph === 'stab' && p.as === me, canLook = p.ph === 'lady' && p.lady === me;
    const h = p.H[p.H.length - 1], showVote = p.ph === 'voted';
    return `<div class="tbl ${tall ? 'tall' : ''} ${huge ? 'huge' : n > 10 ? 'many' : ''}"><div class="ring b"></div><div class="ring"></div>${wood}
<div class="mid"><h2>${p.ph === 'over' ? (p.win === 'good' ? 'ฝ่ายดีชนะ' : 'ฝ่ายร้ายชนะ') : p.ph === 'stab' ? 'เฮือกสุดท้าย' : p.ph === 'story' ? 'ก่อนคืนนี้' : p.ph === 'reveal' ? 'รับบทบาท' : 'ภารกิจที่ ' + (p.R + 1)}</h2>
<div class="coins ${LEN(p) > 5 ? 'ten' : ''}">${E.sizes(n, LEN(p)).map((s, r) => { const x = p.res[r]; return x ? `<span class="coin ${x.ok ? 'w' : 'l'}" data-k="d${r}" aria-label="ภารกิจ ${r + 1} ${x.ok ? 'สำเร็จ' : 'ล้มเหลว'}">${icon(x.ok ? 'sword' : 'no')}</span>` : `<span class="coin ${r === p.R && !['stab', 'over'].includes(p.ph) ? 'now' : ''} ${E.hard(n, LEN(p)).includes(r) ? 'two' : ''}" data-k="c${r}" aria-label="ภารกิจ ${r + 1} ใช้ ${s} คน">${s}</span>`; }).join('')}</div>
${['stab', 'over', 'reveal', 'story'].includes(p.ph) ? '' : `<div class="pips" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < p.V + (showVote && !p.ok ? 1 : 0) ? 'x' : ''}"></i>`).join('')}</div><p>${p.V >= 4 ? 'ข้อเสนอสุดท้าย ถ้าไม่ผ่านฝ่ายร้ายชนะ' : `ข้อเสนอที่ ${p.V + 1} จาก 5`}</p>`}${['reveal', 'story'].includes(p.ph) ? `<p>${goal(p)}</p>` : ''}</div>
${p.P.map((x, i) => {
      const [l, t] = pos[(i - base + n) % n];
      const pick = mine && !p.ban.includes(i) || canLook && i !== me && !p.past.includes(i) || canStab && !p.ev.includes(i);
      const side = p.roles ? (E.isGood(p.roles[i]) ? 'isg' : 'ise') : p.ev ? (p.ev.includes(i) ? 'ise' : '') : '';
      const on = sel.includes(i) && !['over', 'stab'].includes(p.ph) || (canLook || canStab) && U.pick === i;
      return `<button class="seat ${i === me ? 'me' : ''} ${v.off.includes(i) && !v.sub.includes(i) ? 'off' : ''} ${pick ? 'pick' : ''} ${p.ban.includes(i) ? 'ban' : ''} ${on ? 'on' : ''} ${on ? '' : side}" id="s${i}" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%" data-a="seat" data-v="${i}" ${pick ? `aria-pressed="${on}"` : ''} aria-label="${esc(x.n)}${i === p.L ? ' ผู้นำ' : ''}${on ? ' อยู่ในทีม' : ''}"><span class="sv">${shield(i)}${i === p.L && !['stab', 'over', 'reveal', 'story'].includes(p.ph) ? icon('crown', 'i-crown') : ''}${on && !canLook && !canStab ? icon('sword', 'i-sword') : ''}${i === p.lady && p.ph !== 'over' ? icon('mirror', 'i-mirror') : ''}${showVote ? `<svg class="ic i-vote" data-k="v${p.q}" style="animation-delay:${(i * Sound.beat(n)).toFixed(2)}s"><use href="#${h.y.includes(i) ? 'yes' : 'no'}"/></svg>` : p.D.includes(i) && p.ph !== 'propose' ? '<i class="dn"></i>' : ''}</span><span class="nm">${esc(x.n)}</span></button>`;
    }).join('')}<div id="says"></div></div>`;
  }

  const chip = (p, i, ic) => `<span class="chip">${shield(i)}${esc(p.P[i]?.n)}${ic ? icon(ic) : ''}</span>`;
  const names = (p, a) => a.map(i => esc(p.P[i].n)).join(', ');

  const questText = (p, x, r) => {
    const a = [x.h ? 'ม่านหมอกบังไว้ ไม่มีใครเห็นว่ามีการ์ดล้มเหลวกี่ใบ' : x.f ? `มีการ์ดล้มเหลว ${x.f} ใบ จาก ${x.t.length} ใบ` : 'การ์ดสำเร็จทั้งหมด'];
    if (x.p) a.push('แสงศักดิ์สิทธิ์ล้างการ์ดล้มเหลวไป 1 ใบ');
    if (!x.ok && !x.h && x.f < E.failsNeeded(p.P.length, r, LEN(p))) a.push('มีการ์ดใบหนึ่งแรงเป็นสองเท่า');
    return a.join(' ');
  };
  const voteText = (p, h) => [h.x3 ? `มีตราหลวง ${h.x3} ดวง เสียงที่ประทับตรานับเป็น 3` : '', h.c >= 0 ? `เสียงของ ${esc(p.P[h.c].n)} ไม่นับ` : ''].filter(Boolean).join(' ');
  const newsText = (p, x) => { const n = esc(p.P[x.a].n); return { ban: [`${n} ถูกกันออกจากทีม`, 'ไปภารกิจรอบนี้ไม่ได้'], lead: [`${n} เป็นผู้นำคนใหม่`, 'มีใครบางคนสับเปลี่ยนที่นั่ง'], curse: [`${n} ถูกสาปเสียง`, 'โหวตครั้งถัดไปของคนนี้จะไม่นับ'] }[x.k]; };
  // พลังที่ใช้คู่กับการโหวตหรือการ์ดภารกิจ: ถามตรงนี้เลย ใช้หรือยังไม่ใช้
  const ARM = { x3: 'นับเสียงครั้งนี้เป็น 3 เสียง', purge: 'ลบการ์ดล้มเหลวออก 1 ใบ', hide: 'ซ่อนจำนวนการ์ดล้มเหลว' };
  function armBox(v) {
    const a = v.pv?.pw === '' && E.ACTIVE[v.pv.role];
    if (!a || a.pick) return '';
    return `<div class="arm" data-k="arm">${S.mode === 'solo' ? figure(v.pv.role) : ''}<p><b>${ROLE[v.pv.role].pw[0]}</b> ${ARM[a.k]} ใช้ได้ครั้งเดียวต่อเกม</p><div class="seg"><button id="ar1" data-a="arm" data-v="1" aria-pressed="${!!U.arm}">ใช้พลัง</button><button id="ar0" data-a="arm" data-v="0" aria-pressed="${!U.arm}">ยังไม่ใช้</button></div></div>`;
  }
  // ใช้พลังพร้อมโหวต/ส่งการ์ด: โหมดซ้อมมีฉากเอฟเฟกต์ตัวละคร เล่นเป็นวงเงียบไว้ไม่ให้คนข้าง ๆ รู้
  function armed() { const r = view().pv.role, q = view().p.q; act('power', []); if (S.mode === 'solo') playCut({ k: 'use', r, q }, 3400); }
  function panel(v) {
    const { p, me, pv } = v, n = p.P.length, size = E.sizes(n, LEN(p))[p.R], L = esc(p.P[p.L].n), done = p.D.includes(me);
    const need = ['story', 'reveal', 'power', 'vote'].includes(p.ph) ? p.P.map((_, i) => i) : p.ph === 'quest' ? p.T : p.ph === 'propose' ? [p.L] : p.ph === 'stab' ? [p.as] : ['lady', 'ladysee'].includes(p.ph) ? [p.lady] : [];
    const left = need.filter(i => !p.D.includes(i)), fn = E.failsNeeded(n, p.R, LEN(p)), heavy = fn > 1 ? ` ภารกิจนี้ต้องมีการ์ดล้มเหลว ${fn} ใบจึงล้ม` : '';
    const waitList = left.length ? `<p>รออีก ${left.length} คน</p><div class="wait">${left.slice(0, 8).map(i => chip(p, i)).join('')}${left.length > 8 ? `<span class="chip more">และอีก ${left.length - 8} คน</span>` : ''}</div>` : '';
    const lostNow = left.filter(i => v.off.includes(i) && !v.sub.includes(i)), cov = Object.fromEntries(v.cov || []);
    const gone = lostNow.map(i => `<div class="lost" data-k="lost${i}">${shield(i)}<p><b>${esc(p.P[i].n)} หลุดอยู่</b> ${i in cov && !['stab', 'lady', 'ladysee'].includes(p.ph) ? `บอทจะเล่นแทนใน ${secs(cov[i])} วินาที จนกว่าจะกลับมา` : 'เปิดลิงก์ห้องเดิมเพื่อกลับเข้ามา'}</p>${v.host ? `<button class="btn alt" id="sub${i}" data-a="sub" data-v="${i}">ให้บอทแทนเลย</button>` : ''}</div>`).join('');
    const limit = v.left > 0 && left.length ? `<p class="dim">ไปต่อเองใน ${secs(v.left)} วินาที</p>` : '';
    const next = t => me >= 0 || v.host ? `<button class="btn wide" id="b-next" data-a="next" ${Date.now() < U.until ? 'disabled' : ''}>${t}</button>` : '';
    let h = '';
    if (p.ph === 'story') h = `<h2>${me >= 0 && !done ? 'ฟังเรื่องราวก่อนคืนนี้' : 'รอทุกคนดูเรื่องราวจบ'}</h2>${waitList}${limit}${v.host ? '<button class="btn alt wide" id="b-skall" data-a="skipAll">ข้ามให้ทั้งห้อง</button>' : ''}`;
    else if (p.ph === 'power') h = me >= 0 && !done ? `<h2>จังหวะพลัง</h2><p>ทุกคนเปิดการ์ดพร้อมกัน เลือกเงียบ ๆ แล้วผลจะเผยทีเดียว</p><button class="btn wide" id="b-pow" data-a="pow">เปิดการ์ดพลังของฉัน</button>${limit}` : `<h2>จังหวะพลัง</h2><p>รอทุกคนเลือกว่าจะใช้พลังหรือไม่</p>${waitList}${limit}`;
    else if (p.ph === 'reveal') h = me >= 0 && !done ? `<h2>บทบาทลับของคุณมาถึงแล้ว</h2><p>บังจอให้ดีก่อนเปิด ทุกคนเห็นเฉพาะบทบาทของตัวเอง</p><button class="btn wide" id="b-role" data-a="role">เปิดการ์ดบทบาท</button>` : `<h2>ทุกคนกำลังอ่านบทบาท</h2>${waitList}`;
    else if (p.ph === 'propose') h = p.L === me ? `<h2>คุณเป็นผู้นำ เลือก ${size} คน</h2><p>แตะโล่บนโต๊ะเพื่อเลือก เลือกตัวเองได้${heavy}</p><button class="btn wide" id="b-team" data-a="team" ${U.sel.length === size ? '' : 'disabled'}>${U.sel.length === size ? 'เสนอทีมนี้' : `เลือกแล้ว ${U.sel.length} จาก ${size}`}</button>` : `<h2>${L} กำลังเลือกทีม ${size} คน</h2><p>ถกกันได้เต็มที่ว่าใครควรไป${heavy}</p>`;
    if (p.ph === 'propose' && p.ban.length) h += `<p><b>ไปภารกิจนี้ไม่ได้: ${names(p, p.ban)}</b></p>`;
    if (p.ph === 'propose' && holding()) h += `<div class="row2"><button class="btn" id="b-pw" data-a="pow">ใช้พลังของฉัน</button><button class="btn alt" id="b-pass" data-a="pass">ยังไม่ใช้</button></div>`;
    if (p.ph === 'vote') h = `<h2>ให้ทีมนี้ไปไหม</h2><div class="wait">${p.T.map(i => chip(p, i)).join('')}</div>` + (me >= 0 && !done ? `${armBox(v)}<div class="row2"><button class="big" id="v1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${icon('yes')}เห็นด้วย</button><button class="big" id="v0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${icon('no')}ไม่เห็นด้วย</button></div><button class="btn wide" id="b-vote" data-a="vote" ${U.pick === null ? 'disabled' : ''}>ส่งผลโหวต</button>` : waitList);
    else if (p.ph === 'voted') { const x = p.H[p.H.length - 1]; h = `<h2>${p.ok ? 'ทีมผ่าน' : 'ทีมไม่ผ่าน'} ${x.wy} ต่อ ${x.wn}</h2>${voteText(p, x) ? `<p><b>${voteText(p, x)}</b></p>` : ''}<p>${p.ok ? names(p, p.T) + ' ออกเดินทางได้' : p.V >= 4 ? 'ข้อเสนอถูกปัดตกครบ 5 ครั้ง' : 'สิทธิ์ผู้นำจะไปที่คนถัดไป'}</p>${next(p.ok ? 'เริ่มภารกิจ' : 'ไปต่อ')}`; }
    else if (p.ph === 'quest') h = p.T.includes(me) && !done ? `<h2>เลือกการ์ดของคุณ</h2><p>ไม่มีใครรู้ว่าคุณส่งการ์ดใบไหน${heavy}</p>${armBox(v)}<div class="cards"><button class="cd" id="q1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${Art.card(true)}สำเร็จ</button><button class="cd" id="q0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${Art.card(false)}ล้มเหลว</button></div><button class="btn wide" id="b-card" data-a="card" ${U.pick === null ? 'disabled' : ''}>ส่งการ์ด</button>` : `<h2>ทีมกำลังทำภารกิจ</h2>${waitList}`;
    else if (p.ph === 'result') { const x = p.res[p.res.length - 1]; h = `<h2>ภารกิจ${x.ok ? 'สำเร็จ' : 'ล้มเหลว'}</h2><p><b>${questText(p, x, p.R)}</b> ${questAt(p.R, LEN(p))[x.ok ? 'ok' : 'bad']}</p><p class="tally">${tally(p)}</p>${next('ไปต่อ')}`; }
    else if (p.ph === 'lady') h = p.lady === me ? `<h2>กระจกแห่งทะเลสาบอยู่กับคุณ</h2><p>แตะโล่ของคนที่อยากส่องดูฝ่าย กระจกจะย้ายไปอยู่กับคนนั้น</p><button class="btn wide" id="b-look" data-a="look" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? 'เลือก 1 คน' : 'ส่องดู ' + esc(p.P[U.pick].n)}</button>` : `<h2>${esc(p.P[p.lady].n)} ถือกระจกแห่งทะเลสาบ</h2><p>กำลังเลือกว่าจะส่องดูฝ่ายของใคร</p>`;
    else if (p.ph === 'ladysee') { const s = pv?.seen?.[pv.seen.length - 1]; h = p.lady === me && s ? `<h2>${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</h2><p>มีแค่คุณที่รู้ จะบอกโต๊ะว่าอย่างไรก็ได้ พูดไม่จริงก็ได้</p><div class="row2"><button class="big" id="cg" data-a="claim" data-v="good">บอกว่าฝ่ายดี</button><button class="big" id="ce" data-a="claim" data-v="evil">บอกว่าฝ่ายร้าย</button></div><button class="btn alt wide" id="cn" data-a="claim" data-v="">ไม่บอกอะไร</button>` : `<h2>${esc(p.P[p.lady].n)} ส่องดู ${esc(p.P[p.look]?.n)} แล้ว</h2><p>รอฟังว่าจะบอกโต๊ะว่าอย่างไร</p>`; }
    else if (p.ph === 'stab') h = p.as === me ? `<h2>ใครคือเมอร์ลิน</h2><p>ปรึกษาพวกฝ่ายร้ายได้ แล้วแตะโล่ของเป้าหมาย คุณมีโอกาสครั้งเดียว</p><button class="btn wide" id="b-stab" data-a="stab" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? 'เลือกเป้าหมาย' : 'ลงดาบที่ ' + esc(p.P[U.pick].n)}</button>` : `<h2>${esc(p.P[p.as].n)} คือมือสังหาร</h2><p>ฝ่ายดีทำภารกิจครบแล้ว แต่ถ้ามือสังหารทายตัวเมอร์ลินถูก ฝ่ายร้ายจะพลิกกลับมาชนะ</p>`;
    else if (p.ph === 'over') h = `<h2>${p.win === 'good' ? 'ฝ่ายดีชนะ' : 'ฝ่ายร้ายชนะ'}</h2><p>${endText(p)}</p><ul class="end">${p.roles.map((r, i) => `<li><button data-a="show" data-v="${r}" id="e${i}" aria-label="ดู ${ROLE[r].n} เคลื่อนไหว">${figure(r)}<span>${esc(p.P[i].n)}<small class="${ROLE[r].side}">${ROLE[r].n}</small></span></button></li>`).join('')}</ul>${v.host ? `<button class="btn wide" id="b-again" data-a="again">เล่นอีกครั้ง</button>` : '<p><b>รอหัวห้องเริ่มรอบใหม่</b></p>'}`;
    return `<section class="act" aria-live="polite"><div class="in" data-k="${p.q}-${done}" style="display:grid;gap:12px">${asksBox(v)}${h}${gone}</div></section>`;
  }
  // คะแนนสะสมหลังจบแต่ละภารกิจ
  const tally = p => { const w = p.res.filter(x => x.ok).length, l = p.res.length - w, [W, L] = E.WIN[LEN(p)]; return `<b class="good">สำเร็จ ${w}/${W}</b><b class="evil">ล้มเหลว ${l}/${L}</b>`; };
  const endText = p => ({ votes: 'ข้อเสนอถูกปัดตก 5 ครั้งติดกัน อาณาจักรแตกแยก', quests: `ภารกิจล้มเหลวครบ ${E.WIN[LEN(p)][1]} ครั้ง`, merlin: `มือสังหารทายถูก เมอร์ลินคือ ${esc(p.P[p.hit]?.n)}`, guarded: `มือสังหารเลือกเมอร์ลินถูกคน แต่เอกเตอร์ยกโล่บัง ${esc(p.P[p.hit]?.n)} ไว้ได้ทัน`, missed: `มือสังหารเลือก ${esc(p.P[p.hit]?.n)} ซึ่งไม่ใช่เมอร์ลิน` }[p.why] || '');

  function log(p) {
    const items = [...p.H].map((h, i) => ({ h, i })).reverse();
    return `<section class="log"><h2>บันทึกการโหวต</h2>${p.news.length ? `<p><b>พลังที่ถูกใช้</b> ${p.news.map(x => `ภารกิจ ${x.r + 1}: ${newsText(p, x)[0]}`).join(', ')}</p>` : ''}${items.length ? items.map(({ h, i }) => {
      const passed = h.ok, res = passed && p.res[h.r];
      const claim = p.claims.find(c => c.r === h.r && passed);
      return `<article data-k="${i}"><p><b>ภารกิจ ${h.r + 1}</b> ${esc(p.P[h.l].n)} เสนอ ${names(p, h.t)}</p><p>${passed ? 'ผ่าน' : 'ไม่ผ่าน'} ${h.wy} ต่อ ${h.wn}${voteText(p, h) ? ` (${voteText(p, h)})` : ''}${res ? ` <b>${res.ok ? 'ภารกิจสำเร็จ' : 'ภารกิจล้มเหลว'}</b> ${questText(p, res, h.r)}` : ''}</p><div class="wait">${p.P.map((_, j) => chip(p, j, h.y.includes(j) ? 'yes' : 'no')).join('')}</div>${claim ? `<p>${esc(p.P[claim.by].n)} ส่องกระจกดู ${esc(p.P[claim.who].n)} ${claim.say ? 'แล้วบอกว่าเป็นฝ่าย' + (claim.say === 'good' ? 'ดี' : 'ร้าย') : 'แล้วไม่บอกอะไร'}</p>` : ''}</article>`;
    }).join('') : '<p>ยังไม่มีการโหวต</p>'}</section>`;
  }

  const game = v => `${netBar()}<header class="bar"><b>${v.code ? '<span class="w">ห้อง </span>' + esc(v.code) : 'ซ้อม'}</b><button id="h-snd" class="snd" data-a="sound" aria-pressed="${wantSound()}" aria-label="${wantSound() ? 'ปิดเสียงเครื่องนี้' : 'เปิดเสียงเครื่องนี้'}">${icon(wantSound() ? 'spk' : 'mute')}</button>${v.me >= 0 ? `<button id="h-role" class="${S.mode === 'solo' && v.pv?.pw === '' ? 'dot' : ''}" data-a="role">บทบาท</button>` : ''}<button id="h-log" class="logbtn" data-a="log">บันทึก</button><button id="h-rules" data-a="rules">คู่มือ</button><button id="h-out" data-a="ask">ออก</button></header>
<main class="game">${table(v)}<div class="side">${v.me >= 0 && !['story', 'reveal', 'over'].includes(v.p.ph) ? `<div class="talk" aria-label="พูดบนโต๊ะ">${v.p.o.classic ? '' : '<button id="t-pow" class="mine" data-a="pow">พลังของฉัน</button>'}${SAY.map((s, i) => `<button id="t${i}" data-a="say" data-v="${i}">${s}</button>`).join('')}</div>` : ''}${panel(v)}${log(v.p)}</div></main>`;

  // ---------- ชั้นซ้อน ----------
  const typed = s => [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map((c, i) => `<span style="animation-delay:${(1.1 + i * .035).toFixed(2)}s">${esc(c.segment)}</span>`).join('');
  const ASK0 = 'เกมจะถามให้เองตอนต้นภารกิจ', WHEN = { ban: ASK0, look: ASK0, cmp: ASK0, guard: ASK0, lead: ASK0, curse: ASK0, card: 'เกมจะถามให้เองหลังจบภารกิจแรก', x3: 'เกมจะถามให้เองตอนโหวต', purge: 'เกมจะถามให้เองเมื่อคุณอยู่ในทีมภารกิจ', hide: 'เกมจะถามให้เองเมื่อคุณอยู่ในทีมภารกิจ' };
  function noteText(p, x, r) {
    const [a, b] = x.t.map(i => esc(p.P[i].n));
    if (x.x) return `${a} ต้านพลังของคุณได้`;
    return { look: `${a} อยู่${x.good ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}`, cmp: `${a} กับ ${b} อยู่${x.same ? 'ฝ่ายเดียวกัน' : 'คนละฝ่าย'}`, card: `${a} ส่งการ์ด${x.good ? 'สำเร็จ' : 'ล้มเหลว'}` }[x.k] || r.on + (a ? ` (${a})` : '');
  }
  const picks = (v, a) => a.pick ? `<small>${a.pick > 1 ? `เลือก ${a.pick} คน` : 'เลือกเป้าหมาย 1 คน'}</small><div class="wait">${v.pv.tg.map(i => `<button class="chip" id="tg${i}" data-a="tg" data-v="${i}" aria-pressed="${U.tg.includes(i)}">${shield(i)}${esc(v.p.P[i].n)}</button>`).join('')}</div>` : '';
  // การ์ดจังหวะพลัง: ขึ้นมาถามเองทุกต้นภารกิจ เล่นเป็นวงทุกคนได้การ์ดหน้าตาเดียวกัน จึงดูไม่ออกว่าใครมีพลังให้กด
  function powerCard(v) {
    const { p, pv, me } = v, r = ROLE[pv.role], a = E.ACTIVE[pv.role], can = pv.pw === '' && !(p.ph !== 'power' && p.ph !== 'propose'), turn = p.ph === 'power' && !p.D.includes(me);
    if (!U.open) return `<div class="full" role="dialog" aria-modal="true" aria-label="จังหวะพลัง"><div class="hide"><h2>${turn ? `ภารกิจที่ ${p.R + 1}: จังหวะพลัง` : 'พลังของฉัน'}</h2><button class="cardback" id="flip" data-a="flipPow" aria-label="แตะเพื่อเปิดการ์ดพลัง">${Art.back}</button><p>บังจอ แล้วแตะการ์ด ทุกคนได้การ์ดนี้พร้อมกัน</p>${turn && v.left ? `<p class="dim">เหลือ ${secs(v.left)} วินาที</p>` : ''}<button class="link" id="b-x" data-a="close">ดูโต๊ะก่อน</button></div></div>`;
    const why = !a ? 'พลังนี้ทำงานเองตลอดเกม ไม่ต้องกดใช้' : pv.pw === 'used' ? 'คุณใช้พลังนี้ไปแล้วในเกมนี้' : WHEN[a.k], last = pv.notes[pv.notes.length - 1];
    const body = U.res && last ? `<div class="got">${noteText(p, last, r)}</div><button class="btn wide" id="b-done" data-a="close">ไปต่อ</button>`
      : can ? `${picks(v, a)}<div class="row2"><button class="btn" id="b-use" data-a="use" ${U.tg.length === a.pick ? '' : 'disabled'}>ใช้พลัง</button><button class="btn alt" id="b-nouse" data-a="nouse">ยังไม่ใช้</button></div>`
        : `<p class="why">${why}</p><div class="row2"><button class="btn" id="b-nouse" data-a="nouse">ไปต่อ</button><button class="btn alt" id="b-know" data-a="role2">สิ่งที่ฉันรู้</button></div>`;
    return `<div class="full" role="dialog" aria-modal="true" aria-label="พลังของฉัน"><div class="reveal pow"><div class="stage">${live(pv.role + (U.res ? '!' : ''))}<h2>${r.pw[0]}</h2></div><div class="info"><div class="power"><small>${r.n} ${a ? 'พลังใช้ได้ 1 ครั้งต่อเกม' : 'พลังติดตัว'}</small><b>${U.res ? 'ใช้พลังแล้ว' : can ? 'ใช้พลังตอนนี้ไหม' : r.pw[0]}</b><p>${r.pw[1]}</p>${U.res ? '' : pv.notes.map(x => `<div class="got">${noteText(p, x, r)}</div>`).join('')}${body}</div>${turn && v.left && !U.res ? `<p class="dim">ไม่ตอบใน ${secs(v.left)} วินาที ถือว่ายังไม่ใช้</p>` : ''}</div></div></div>`;
  }
  function powerBox(v) {
    const { p, pv } = v, r = ROLE[pv.role], a = E.ACTIVE[pv.role];
    if (p.o.classic) return `<p>${r.d}</p>`;
    let act = '';
    if (a && pv.pw === 'later') act = `<small>${WHEN[a.k]}</small>`;
    if (a && pv.pw === '') act = `${picks(v, a)}<button class="btn wide" id="b-use" data-a="use" ${U.tg.length === a.pick ? '' : 'disabled'}>ใช้พลัง</button>`;
    return `<div class="power"><small>${a ? 'พลังใช้ได้ 1 ครั้งต่อเกม' : 'พลังติดตัว'}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p>${pv.notes.map(x => `<div class="got">${noteText(p, x, r)}</div>`).join('')}${act}</div>`;
  }
  function roleCard(v) {
    const { p, pv, me } = v, r = ROLE[pv.role], z = PERSONA[p.P[me].z], first = p.ph === 'reveal' && !p.D.includes(me);
    if (!U.open) return `<div class="full" role="dialog" aria-modal="true" aria-label="การ์ดบทบาท"><div class="hide"><h2>${esc(p.P[me].n)}</h2><button class="cardback" id="flip" data-a="flip" aria-label="แตะเพื่อเปิดการ์ด">${Art.back}</button><p>ดูให้แน่ใจว่าไม่มีใครเห็นจอ แล้วแตะการ์ด</p><button class="link" id="b-x" data-a="close">ปิด</button></div></div>`;
    const HEAD = { e: pv.role === 'merlin' ? 'ฝ่ายร้ายในสายตาคุณ' : 'พวกฝ่ายร้ายของคุณ', m: p.cast.includes('morgana') ? 'คนหนึ่งคือเมอร์ลิน อีกคนคือมอร์กานา' : 'เมอร์ลินคือ', g: 'ฝ่ายดีแน่นอน', p: 'หนึ่งในสองคนนี้เป็นฝ่ายร้าย', t: 'หนึ่งในกลุ่มนี้คือเมอร์ลิน' };
    const list = Object.keys(HEAD).map(t => [t, pv.know.filter(k => k[1] === t)]).filter(x => x[1].length).map(([t, l]) => `<div><dt>${HEAD[t]}${t === 'e' && pv.role === 'merlin' && !p.o.classic && p.cast.includes('annowre') ? ' (มีฝ่ายดีปนอยู่ 1 คน)' : ''}</dt><dd class="wait" style="margin-top:6px">${l.map(k => chip(p, k[0])).join('')}</dd></div>`).join('');
    const seen = pv.seen.length ? `<div><dt>สิ่งที่เห็นในกระจก</dt><dd>${pv.seen.map(s => `${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}`).join(', ')}</dd></div>` : '';
    return `<div class="full" role="dialog" aria-modal="true" aria-label="บทบาทของคุณ"><div class="reveal"><div class="stage">${live(pv.role)}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</em><h2>${r.n}</h2></div>
<div class="info"><blockquote aria-label="${esc(r.say)}">${typed(r.say)}</blockquote>${powerBox(v)}<dl>${list}${seen}<div><dt>เล่นอย่างไรให้เนียน</dt><dd>${r.tip}</dd></div><div><dt>สายสัมพันธ์ของคุณ</dt><dd>${Story.links(pv.role, p.cast)}</dd></div>${z ? `<div><dt>ฉายาที่ทุกคนเห็น</dt><dd><b>${z[0]}</b> ${z[1]}</dd></div>` : ''}</dl><button class="link" id="b-hear" data-a="hear">${S.mode === 'solo' ? 'ฟังเสียงอีกครั้ง' : U.hear ? 'ใส่หูฟังแล้ว แตะอีกครั้งเพื่อเล่นเสียง' : 'ฟังเสียงตัวละครผ่านหูฟัง'}</button><button class="btn wide" id="b-ok" data-a="${first ? 'ready' : 'close'}">${first ? 'จำได้แล้ว ปิดการ์ด' : 'ปิดการ์ด'}</button></div></div></div>`;
  }
  const paper = (t, body, foot = '<button class="btn wide" id="b-x" data-a="close">ปิด</button>') => `<div class="veil"><div class="paper" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2>${body}${foot}</div></div>`;

  function cutscene(v) {
    const { p } = v, c = U.cut;
    let h = '', cls = '';
    if (c.k === 'quest') { const q = questAt(c.r, LEN(p)); cls = 'sc'; h = `${scene(q.k)}<div class="cap2"><i>ภารกิจที่ ${c.r + 1} จาก ${LEN(p)}</i><h2>${q.n}</h2><p>${Story.nb((c.r && p.res[c.r - 1] ? Story.from(c.r, LEN(p), p.res[c.r - 1].ok) : '') + q.d)}</p></div>`; }
    if (c.k === 'result') {
      const x = c.x, n = x.t.length, per = Sound.per(n), t = .6 + n * per, q = questAt(c.r, LEN(p)); cls = 'sc res';
      h = `${scene(q.k, `${x.ok ? 'ok' : 'bad'}:${(t + .4).toFixed(1)}`)}<div class="cap2"><div class="deal ${n > 7 ? 'lots' : ''}">${x.t.map((_, i) => `<div class="fc"><div style="${x.h ? 'animation:none;transform:none' : `animation-delay:${(.6 + i * per).toFixed(2)}s`}">${Art.back}${Art.card(i < n - x.f)}</div></div>`).join('')}</div><h2 class="late" style="--d:${t + .5}s;color:${x.ok ? '#ffe2a6' : '#ff9c8a'}">${x.ok ? 'ภารกิจสำเร็จ' : 'ภารกิจล้มเหลว'}</h2><p class="late" style="--d:${t + .8}s">${Story.nb((x.p || x.h ? questText(p, x, c.r) + ' ' : '') + q[x.ok ? 'ok' : 'bad'])}</p></div>`;
    }
    if (c.k === 'power') { const [t, d] = newsText(p, c.x); h = `<svg class="rune" viewBox="0 0 200 200" aria-hidden="true"><g class="spin"><circle cx="100" cy="100" r="88" fill="none" stroke="#ffb27d" stroke-width="3" stroke-dasharray="26 10 6 10"/><path d="M100 22l22 48 52-6-30 42 22 48-50-6-36 40 0-54-46-28 50-14z" fill="none" stroke="#ffb27d" stroke-width="3" stroke-linejoin="round"/></g><circle class="pulse" cx="100" cy="100" r="46" fill="#ffb27d" opacity=".4"/><svg x="70" y="64" width="60" height="72"><use href="#sh${c.x.a % 30}"/></svg></svg><h2>${t}</h2><p>${d}</p>`; }
    if (c.k === 'use') h = `${live(c.r + '!', 'tall')}<h2>${ROLE[c.r].pw[0]}</h2><p>${ROLE[c.r].on || ROLE[c.r].pw[1]}</p>`;
    if (c.k === 'stab') h = `${live('assassin!', 'tall')}<h2>มือสังหารชักดาบ</h2><p>${esc(p.P[p.as]?.n)} เผยตัวแล้ว เหลือเวลาทายตัวเมอร์ลินเพียงครั้งเดียว</p>`;
    if (c.k === 'over') { cls = 'win-' + p.win; const lead = p.win === 'good' ? 'merlin' : 'assassin', team = [...new Set(p.cast)].filter(r => r !== lead && ROLE[r].side === p.win), trio = [lead, ...team.filter(r => p.why === 'guarded' && r === 'ector'), ...team.filter(r => p.why !== 'guarded' || r !== 'ector')].slice(0, 3); h = `${live(trio.join(','), 'wide')}<h2>${p.win === 'good' ? 'รุ่งอรุณของฝ่ายดี' : 'ราตรีของฝ่ายร้าย'}</h2><p>${endText(p)}</p>`; }
    return `<button class="cut ${cls}" id="cut" data-a="skip" data-k="${c.k}${c.q}">${h}<small>แตะเพื่อไปต่อ</small></button>`;
  }
  let cutT;
  const cutSound = c => c.k === 'quest' ? sfx('quest', c.s) : c.k === 'result' ? sfx('cards', { ...c.x, r: c.s }) : c.k === 'power' ? sfx('power', c.x.k) : c.k === 'use' ? sfx('use', E.ACTIVE[c.r].k) : c.k === 'stab' ? sfx('blade') : sfx(c.win === 'good' ? 'win' : 'lose');
  function playCut(c, ms) { if (U.cut || U.ov === 'pow') U.line.push([c, ms]); else { U.cut = c; cutSound(c); clearTimeout(cutT); cutT = setTimeout(endCut, ms); } }
  function endCut() { clearTimeout(cutT); U.cut = null; Sound.stop(); const n = U.line.shift(); if (n) playCut(...n); render(); }

  // ตรวจว่าเกมเปลี่ยนขั้น เพื่อเล่นฉากคั่นและล้างการเลือกเดิม
  function track(v) {
    const p = v.p, first = U.q === -1;
    if (!first) for (const x of p.news.slice(U.news)) playCut({ k: 'power', x, q: p.news.indexOf(x) }, 3400);
    U.news = p.news.length;
    if (U.q === p.q) { if (p.D.length > U.dn && p.ph !== 'propose') sfx('tick'); if (v.d.length !== U.dl && v.me !== p.L) sfx('pick'); U.dn = p.D.length; U.dl = v.d.length; return; }
    U.dn = p.D.length; U.dl = v.d.length;
    const was = U.seen;
    U.q = p.q; U.sel = []; U.pick = null; U.tg = []; U.seen = { ph: p.ph, R: p.R, V: p.V };
    if (['result', 'over', 'stab'].includes(p.ph)) { U.cut = null; U.line = []; }
    if (['story', 'reveal'].includes(p.ph)) { U.cut = null; U.line = []; U.news = 0; U.open = false; if (['role', 'pow'].includes(U.ov)) U.ov = null; }
    U.arm = 0; clearTimeout(stT); U.st = -1;
    if (p.q > 1 || p.res.length) U.film = null;
    const film = p.q === 1 && ['story', 'reveal'].includes(p.ph) && !p.D.includes(v.me) && filmStart(p);
    if (p.ph === 'story' && !p.D.includes(v.me) && !film) tale(0);
    if (U.ov === 'pow' && !U.res) { U.ov = null; U.open = false; if (p.ph === 'propose' && was?.ph === 'power') toast('หมดเวลา รอบนี้ยังไม่ใช้พลัง'); }
    if (p.ph === 'power') U.ask = p.q; // เปิดการ์ดให้เองหลังฉากเปิดภารกิจจบ
    if (p.ph === 'voted') { U.until = Date.now() + 1500; setTimeout(render, 1550); }
    if (p.ph === 'reveal' && !p.D.length && !film) sfx('gong');
    if (first) return;
    if (p.ph === 'propose' && p.V === 4) sfx('toll');
    if (p.ph === 'vote') sfx('knock');
    if (p.ph === 'voted') { const h = p.H[p.H.length - 1]; sfx('votes', { y: p.P.map((_, i) => h.y.includes(i)), ok: p.ok, x3: h.x3, c: h.c >= 0 }); }
    if (p.ph === 'quest') sfx('march');
    if (p.ph === 'ladysee') sfx('mirror');
    if (['power', 'propose'].includes(p.ph) && (was.R !== p.R || ['story', 'reveal'].includes(was.ph))) playCut({ k: 'quest', r: p.R, s: sceneAt(p.R, LEN(p)), q: p.q }, 6400);
    if (p.ph === 'result') { const x = p.res[p.res.length - 1]; playCut({ k: 'result', r: p.R, s: sceneAt(p.R, LEN(p)), x, q: p.q }, 5200 + x.t.length * Sound.per(x.t.length) * 1000); }
    if (['vote', 'quest'].includes(p.ph)) Live.warmScene(questAt(p.R, LEN(p)).k); else if (p.ph === 'result' && p.R + 1 < LEN(p)) Live.warmScene(questAt(p.R + 1, LEN(p)).k); // เตรียมภาพไว้ก่อนฉากขึ้น
    if (p.ph === 'stab') playCut({ k: 'stab', q: p.q }, 4500);
    if (p.ph === 'over') playCut({ k: 'over', q: p.q, win: p.win }, 7000);
  }

  // ---------- หนังเปิดเกม ----------
  // [ความยาววินาที, คำบรรยาย] เกมแรกเล่นครบทุกฉาก เกมต่อ ๆ ไป (ปิดเรื่องราวแล้ว) เล่นแบบสั้น
  const SHOT = {
    light: [4.3, 'คืนนี้ แสงดวงสุดท้ายยังอยู่'], bridge: [3.3, 'คนของเราออกเดินทาง'], letter: [3.2, 'แต่มีใครบางคนรู้แผน'], forest: [3.2, 'ทางที่เคยจำได้ เปลี่ยนไป'],
    tunnel: [3.1, 'ประตูปิดลงข้างหลัง'], bell: [3.3, 'เสียงเตือนดังไปทั้งเมือง'], dragon: [3.4, 'สิ่งที่หลับอยู่ ลืมตา'], gate: [3.3, 'และมีคนเปิดประตูจากข้างใน'], throne: [3.2, 'บัลลังก์ยังว่าง'], faces: [4, ''], lake: [6.4, ''],
  };
  const reel = p => { const l = p.o.story ? Array.from({ length: LEN(p) }, (_, i) => questAt(i, LEN(p)).k) : ['light', 'gate', 'lake']; l.splice(-1, 0, 'faces'); let t = 0; return l.map(k => { const s = t; t += SHOT[k][0]; return [k, s, SHOT[k][0], SHOT[k][0] / Live.BEAT[k]]; }); };
  let filmT;
  const filmSpec = l => 'f:' + l.map(x => x[0] + '-' + x[2]).join(',');
  function filmStart(p) { if (!Live.can || Live.calm()) return false; U.film = reel(p); clearTimeout(filmT); filmT = setTimeout(filmEnd, 15000); return true; }
  // ภาพพร้อมแล้ว: เริ่มเสียงและคำบรรยายพร้อมกัน
  function filmGo(el) { const l = U.film, e = l?.[l.length - 1]; if (!l || !el.isConnected) return; el.closest('.film')?.classList.add('go'); sfx('film', l); clearTimeout(filmT); filmT = setTimeout(filmEnd, (e[1] + e[2]) * 1000); }
  function filmEnd() { if (!U.film) return; clearTimeout(filmT); U.film = null; Sound.stop(); const v = view(); if (v?.p?.ph === 'story' && !v.p.D.includes(v.me)) tale(0); else if (v?.p?.ph === 'reveal') sfx('gong'); render(); }
  function filmView(p, l) {
    const e = l[l.length - 1], cap = (s, d, h, c = '') => `<p class="${c}" style="--s:${s.toFixed(2)}s;--d:${d.toFixed(2)}s">${h}</p>`;
    return `<button class="film" id="film" data-a="filmEnd" data-k="film" aria-label="ข้ามหนังเปิดเกม"><span class="gl scn" data-k="f" data-gl="${filmSpec(l)}"></span><i class="bar2 t"></i><i class="bar2 b"></i>${l.map(([k, s, d]) => k === 'lake' ? '' : k === 'faces' ? cap(s + 1.05, d - 1.05, `<b>${p.ne} ใน ${p.P.length} คน</b> คือคนทรยศ`, 'who') : cap(s + .55, d - .55, Story.nb(SHOT[k][1]), ['light', 'forest', 'throne', 'bridge'].includes(k) ? 'hi' : '')).join('')}<span class="ttl2" style="--s:${(e[1] + 2.05 * e[3]).toFixed(2)}s"><b>Oaths</b><b>Before Dawn</b><em>ก่อนรุ่งสาง ใครจะได้ดาบ</em></span><small>แตะเพื่อข้าม</small></button>`;
  }

  // ---------- เรื่องราวเปิดเกม ----------
  function tale(i) { U.st = i; clearTimeout(stT); sfx('story', i); stT = setTimeout(() => taleTo(i + 1), Story.MS[i]); }
  function taleTo(i) { if (U.st < 0) return; if (i < 0) i = 0; if (i >= Story.N) taleEnd(); else tale(i); render(); }
  function taleEnd() { clearTimeout(stT); Sound.stop(); U.st = -1; const v = view(); if (v?.p?.ph === 'story') { if (v.me >= 0 && !v.p.D.includes(v.me)) act('ready', 1); } render(); }

  function overlay(v) {
    if (U.film && v?.p) return filmView(v.p, U.film);
    if (U.st >= 0 && (!v?.p || v.p.ph === 'story')) return Story.view(U.st, v?.p, `<div class="st-ctl"><button id="st-x" data-a="stEnd">${v?.p ? 'ข้ามเรื่องราว' : 'ปิด'}</button></div>`);
    if (U.ov === 'rules') return paper('คู่มือ', `${v?.p ? `<h2 style="font-size:26px">ตัวละครในเกมนี้</h2><div class="list">${[...new Set(v.p.cast)].map(r => `<div>${figure(r)}<span><b class="${ROLE[r].side}">${ROLE[r].n}${v.p.cast.filter(x => x === r).length > 1 ? ' ×' + v.p.cast.filter(x => x === r).length : ''}</b>${v.p.o.classic ? ROLE[r].d : ROLE[r].pw[1]}</span></div>`).join('')}</div><h2 style="font-size:26px">กติกา</h2>` : ''}${rules(v?.p ? LEN(v.p) : 10)}`);
    if (U.ov === 'log' && v) return paper('บันทึก', log(v.p));
    if (U.ov === 'who' && v) { const x = v.p.P[U.who], z = PERSONA[x.z]; return paper(esc(x.n), `<div style="display:flex;gap:16px;align-items:center">${shield(U.who).replace('class="sh ', 'style="width:72px;height:87px" class="sh ')}<div>${z ? `<b>${z[0]}</b><p>${z[1]}</p>` : `<p>${x.b ? 'บอท' : 'ผู้เล่น'}</p>`}</div></div>`); }
    if (U.ov === 'show') { const r = ROLE[U.who], l = E.ALL, i = l.indexOf(U.who); return `<div class="full" role="dialog" aria-modal="true" aria-label="${r.n}"><div class="reveal"><div class="stage">${live(U.who)}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</em><h2>${r.n}</h2></div><div class="info"><blockquote>${r.say}</blockquote><div class="power"><small>${E.ACTIVE[U.who] ? 'พลังใช้ได้ 1 ครั้งต่อเกม' : 'พลังติดตัว'}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p></div><div><b class="kt">สายสัมพันธ์</b>${Story.links(U.who)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn alt" id="sh-p" data-a="show" data-v="${l[(i + 24) % 25]}">ตัวก่อนหน้า</button><button class="btn alt" id="sh-n" data-a="show" data-v="${l[(i + 1) % 25]}">ตัวถัดไป</button></div><button class="btn wide" id="b-x" data-a="close">ปิด</button></div></div></div>`; }
    if (U.ov === 'ask') return paper(S.mode === 'solo' ? 'เลิกเกมนี้?' : 'ออกจากห้อง?', `<p>${S.mode === 'solo' ? 'เกมที่เล่นค้างไว้จะหายไป' : v?.p ? 'กลับเข้ามาเล่นต่อได้ด้วยรหัสเดิมบนเครื่องนี้' : 'ที่นั่งของคุณจะว่างลง'}</p>`, '<div class="act" style="position:static;padding:0;margin:0;box-shadow:none;background:none"><div class="row2"><button class="btn alt" id="b-x" data-a="close">เล่นต่อ</button><button class="btn" id="b-out" data-a="out">ออก</button></div></div>');
    if (U.ov === 'pow' && v?.pv) return powerCard(v);
    if (U.ov === 'role' && v?.pv) return roleCard(v);
    if (U.cut && v) return cutscene(v);
    return '';
  }

  function render() {
    const v = view();
    if (S.scr === 'game' && v?.p && S.mode !== 'demo') {
      track(v);
      if (v.p.ph === 'power' && U.ask === v.p.q && !U.cut && !U.line.length && !U.ov && v.me >= 0 && !v.p.D.includes(v.me)) { U.ask = -1; A.pow(); return; }
    }
    if (v?.pv?.role && last.role !== v.pv.role) Live.warm(last.role = v.pv.role);
    if (!S.o) S.o = E.recommend(S.n);
    const html = S.scr === 'game' && v?.p ? game(v) : S.scr === 'lobby' && v?.lobby ? lobby(v) : S.scr === 'solo' ? solo() : S.scr === 'create' ? create() : S.scr === 'join' ? join() : S.scr === 'moved' ? moved() : S.scr === 'claim' && U.claim ? claim() : S.scr === 'demo' ? Demo.page() : home();
    if (last.scr !== S.scr) { $('app').replaceChildren(); last.app = null; last.scr = S.scr; scrollTo(0, 0); }
    paint('app', `<div data-k="${S.scr}">${html}</div>`);
    if (S.scr === 'demo') Demo.after();
    const o = S.mode === 'demo' ? '' : overlay(v), had = !!last.ov;
    paint('ov', o); mount3();
    if (o && !had) $('ov').querySelector('button')?.focus({ preventScroll: true });
    document.body.style.overflow = o ? 'hidden' : '';
  }

  // ---------- สาธิตการเล่น ----------
  // ใช้หน้าจอจริงของเกมในกรอบมือถือ เล่นตามบทที่ล็อกไว้ เห็นครบหนึ่งภารกิจจนจบเกม
  const Demo = (() => {
    let F = [], i = 0, late = false, run = true, tm;
    const copy = x => JSON.parse(JSON.stringify(x));
    function film() {
      const P = ['คุณ', 'มะลิ', 'ก้อนเมฆ', 'ขนุน', 'ตะวัน', 'ใบบัว', 'ภูผา'].map(n => ({ n })), cast = ['merlin', 'percival', 'nimue', 'gawain', 'assassin', 'morgana', 'mordred'];
      let G, z = 1; const o = { ...E.recommend(7), story: false, len: 10 };
      do { let a = z++ * 7919; G = E.create(P, o, () => { a = a * 16807 % 2147483647; return (a - 1) / 2147483646; }, cast); } while (z < 4000 && !(G.roles[0] === 'nimue' && G.L === 0 && !E.isGood(G.roles[2]) && E.isGood(G.roles[1])));
      const N7 = P.map((_, j) => j), foe = N7.find(j => j !== 2 && !E.isGood(G.roles[j])), shot = x => ({ me: 0, host: true, off: [], sub: [], cov: [], asks: [], left: 0, d: [], code: 'DEMO', p: copy(E.pub(G)), pv: copy(E.priv(G, 0)), ...x }), all = (k, v) => N7.forEach(j => E.apply(G, j, k, typeof v === 'function' ? v(j) : v));
      const out = [], add = (t, x, ms, v, a, b, tap, kind) => out.push({ t, x, ms, v, a, b, tap, kind });
      add('สแกนเข้าห้อง', 'หัวห้องกดสร้างห้อง ทุกคนสแกน QR หรือใส่รหัส 4 ตัว ไม่ต้องสมัคร เล่นได้ 5–30 คน', 6500, { me: 0, host: true, off: [], hostSeat: 0, lobby: { P: P.map(x => ({ ...x, b: 0 })), o } }, {}, {}, '.invite .qr');
      add('ฟังเรื่องราวก่อนคืนนี้', 'ทุกเครื่องเล่าเรื่องพร้อมกัน เห็นว่าใครเคยรักหรือเคยแค้นกัน กดข้ามได้', 6500, shot(), {}, {}, '', 'story');
      add('เปิดบทบาทลับ', 'บังจอแล้วแตะการ์ด แต่ละคนเห็นเฉพาะบทบาทของตัวเอง', 4200, shot(), { ov: 'role', open: false }, {}, '#flip');
      add('คุณได้นิมูเอ ฝ่ายดี', 'อ่านพลัง วิธีเล่น และสายสัมพันธ์ของตัวละคร แล้วปิดการ์ดเก็บเป็นความลับ', 7000, shot(), { ov: 'role', open: true }, {}, '');
      all('ready', 1);
      add('จังหวะพลังขึ้นมาถามเอง', 'ต้นภารกิจ เกมถามทุกคนพร้อมกันว่าจะใช้พลังไหม เลือก “ใช้พลัง” หรือ “ยังไม่ใช้” ก็ได้', 7000, shot(), { ov: 'pow', open: true, tg: [] }, { tg: [foe] }, '#tg' + foe);
      E.apply(G, 0, 'power', [foe]);
      add('รู้ผลคนเดียวเงียบ ๆ', `นิมูเอส่องแล้วรู้ว่า ${P[foe].n} อยู่ฝ่ายร้าย จะบอกโต๊ะไหม หรือเก็บไว้ก่อน`, 5500, shot(), { ov: 'pow', open: true, res: true }, {}, '#b-done');
      all('pass', 1);
      add('ผู้นำเลือกทีม', 'แตะโล่บนโต๊ะเพื่อเลือกคนไปภารกิจ ทุกคนถกกันได้เต็มที่', 6000, shot(), { sel: [0] }, { sel: [0, 2] }, '#s2');
      E.apply(G, 0, 'team', [0, 2]); const v0 = shot(); [1, 3, 4].forEach(j => E.apply(G, j, 'vote', 1));
      add('ทุกคนโหวต', 'เห็นด้วยหรือไม่เห็นด้วยกับทีมนี้ ต้องได้เสียงเกินครึ่ง', 5500, { ...v0, p: { ...v0.p, D: [1, 3, 4] } }, { pick: null }, { pick: 1 }, '#v1');
      all('vote', j => (j === 5 || j === 6 ? 0 : 1));
      add('ผลโหวตเผยพร้อมกัน', 'ใครโหวตอะไรเห็นหมด จำไว้ให้ดี นี่คือเบาะแส', 5000, shot(), {}, {}, '');
      E.apply(G, 0, 'next');
      add('ทีมส่งการ์ดลับ', 'ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกส่งล้มเหลวได้ ไม่มีใครรู้ว่าใครส่งใบไหน', 5500, shot(), { pick: null }, { pick: 1 }, '#q1');
      E.apply(G, 0, 'card', 1); E.apply(G, 2, 'card', 0);
      const R = shot();
      add('เปิดการ์ด', 'มีการ์ดล้มเหลว 1 ใบ แปลว่ามีคนทรยศในทีมสองคนนี้', 7000, R, { cut: { k: 'result', r: 0, s: 0, x: R.p.res[0], q: 'demo' } }, {}, '');
      add('หลุดก็กลับมาได้', 'สัญญาณหาย ปิดหน้าจอ หรือเปลี่ยนเครื่อง ก็กลับมาที่นั่งเดิม บทบาทเดิม', 5500, R, { lost: true }, {}, '');
      for (const [ok, t] of [[1, [0, 1, 3]], [1, [0, 1, 4]], [0, [0, 2, 3, 5]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]], [1, [0, 1, 3, 4]]]) G.res.push({ f: ok ? 0 : 1, s: ok ? 0 : 1, ok: !!ok, t, p: 0, h: 0 });
      G.R = 7; G.ph = 'stab'; G.q += 9; G.act = {};
      add('เฮือกสุดท้ายของฝ่ายร้าย', 'สำเร็จครบ 6 ใน 10 แล้ว แต่ถ้ามือสังหารทายเมอร์ลินถูก ฝ่ายร้ายพลิกชนะ', 6000, shot(), {}, {}, '');
      E.apply(G, G.roles.indexOf('assassin'), 'stab', N7.find(j => j && E.isGood(G.roles[j]) && G.roles[j] !== 'merlin'));
      add('เฉลยทุกบทบาท', 'ทายผิด ฝ่ายดีชนะ แล้วเริ่มรอบใหม่ได้ทันที', 7000, shot(), {}, {}, '');
      return out;
    }
    const set = f => { Object.assign(U, { sel: [], pick: null, tg: [], ov: null, open: false, res: false, cut: null, arm: 0, st: -1, q: f.v.p?.q ?? 0 }, f.a, late ? f.b : {}); };
    function go(k) {
      clearTimeout(tm); clearTimeout(cutT); i = Math.max(0, Math.min(F.length - 1, k)); late = false;
      render(); step();
    }
    function step() {
      const f = F[i]; clearTimeout(tm);
      if (!run) return;
      tm = setTimeout(() => { if (!late && f.tap) { late = true; render(); tm = setTimeout(next, f.ms * .42); } else next(); }, f.ms * (f.tap ? .58 : 1));
    }
    const next = () => { if (i < F.length - 1) go(i + 1); else { run = false; render(); } };
    function page() {
      const f = F[i]; set(f);
      const wide = innerWidth >= 820, k = Math.min(wide ? .95 : (innerWidth - 60) / 390, (innerHeight - (wide ? 60 : 304)) / 760), v = f.v, last = i === F.length - 1;
      const lost = U.lost; U.lost = false;
      const base = v.lobby ? lobby(v) : f.kind === 'story' ? Story.view(2, v.p) : (lost ? `<div class="net"><i class="wheel"></i><span><b>สัญญาณหลุด</b> กำลังกลับเข้าห้องให้เอง ที่นั่งยังเป็นของคุณ</span><button>ลองตอนนี้</button></div>` : '') + game(v);
      const top2 = U.ov === 'role' ? roleCard(v) : U.ov === 'pow' ? powerCard(v) : U.cut ? cutscene(v) : '';
      return `<div class="demo"><div class="cap" aria-live="polite" data-k="c${i}"><small>ตัวอย่างการเล่น ${i + 1} จาก ${F.length}</small><h1>${f.t}</h1><p>${Story.nb(f.x)}</p></div>
<div class="phone" style="width:${(390 * k).toFixed(1)}px;height:${(760 * k).toFixed(1)}px"><div class="scr" inert style="transform:scale(${k.toFixed(4)})" data-k="f${i}"><div class="in2">${base}</div>${top2}</div>${f.tap && !late ? '<i class="tapdot" id="tapd" hidden></i>' : ''}</div>
<div class="ctl"><button class="btn alt" id="dm-p" data-a="dmPrev" ${i ? '' : 'disabled'}>ย้อน</button><button class="sq" id="dm-r" data-a="dmRun" aria-label="${run ? 'หยุดชั่วคราว' : 'เล่นต่อ'}">${run ? '❚❚' : '▶'}</button>${last ? '<button class="btn" id="dm-go" data-a="dmTry">ลองเล่นเอง</button>' : '<button class="btn" id="dm-n" data-a="dmNext">ถัดไป</button>'}<div class="dots" aria-hidden="true">${F.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div><button class="link" id="dm-x" data-a="dmExit" style="grid-column:1/-1;padding:4px">ปิดตัวอย่าง</button></div></div>`;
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
      open() { if (!F.length) F = film(); S.mode = 'demo'; S.scr = 'demo'; S.code = 'DEMO'; run = !calm; go(0); },
      act: { p: () => { run = false; go(i - 1); }, n: () => { go(i + 1); }, r: () => { run = !run; if (run && i === F.length - 1) return go(0); render(); step(); }, x: s => { clearTimeout(tm); S.mode = ''; S.code = ''; S.scr = s; resetUi(); render(); } },
    };
  })();

  // ---------- ปุ่มทั้งหมด ----------
  async function online(scr) { S.scr = scr; U.busy = false; render(); U.noServer = !(await probe()); render(); }
  function enter(tv) {
    U.code = $('code').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(U.code)) return toast('รหัสห้องมี 4 ตัวอักษร');
    if (!tv && !S.name.trim()) return toast(ERR.name);
    S.tv = tv; U.busy = true; connect({ t: 'join', code: U.code, name: S.name, tv }); render();
  }
  function make(tv) { if (!tv && !S.name.trim()) return toast(ERR.name); S.tv = tv; U.busy = true; connect({ t: 'create', name: S.name, tv }); render(); }
  const A = {
    sound() { const on = !wantSound(); save(sndKey(), on); Sound.on = on; if (on) { Sound.unlock(); setTimeout(() => sfx('join'), 120); } else Sound.stop(); toast(on ? 'เปิดเสียงเครื่องนี้แล้ว' : 'ปิดเสียงเครื่องนี้แล้ว'); render(); },
    home() { S.scr = 'home'; U.claim = null; render(); }, solo() { S.scr = 'solo'; render(); }, new() { online('create'); }, join() { online('join'); },
    nset(x) { A.n(+x - S.n); },
    n(x) { S.n = Math.min(E.MAX, Math.max(E.MIN, S.n + +x)); S.o = E.cleanOptions(S.n, S.auto ? { ...E.recommend(S.n), len: S.o.len } : S.o); render(); },
    opt(k) { const v = view(); if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, [k]: !v.lobby.o[k] } }); else if (k === 'story') { S.story = !S.story; render(); } else { S.auto = false; S.o = E.cleanOptions(S.n, { ...S.o, [k]: !S.o[k] }); render(); } },
    go: soloStart, create() { make(false); }, createtv() { make(true); }, enter() { enter(false); }, entertv() { enter(true); },
    resume() { const r = load('room'); if (r) { S.code = r.code; S.tv = r.tv; tell({ t: 'join', code: r.code, name: S.name, tv: r.tv }); } },
    bot(k) { tell({ t: 'bot', k: +k || 1 }); }, start() { tell({ t: 'start' }); }, kick(i) { tell({ t: 'kick', i: +i }); }, move(i) { tell({ t: 'move', i: +i, d: -1 }); }, sub(i) { tell({ t: 'sub', i: +i }); },
    async share() {
      const url = roomUrl();
      if (navigator.share) { try { await navigator.share({ title: NAME, text: 'เข้าห้อง ' + S.code, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); toast('คัดลอกลิงก์แล้ว'); } catch {
        const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select();
        const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'คัดลอกลิงก์แล้ว' : url);
      }
    },
    again() { if (S.mode === 'solo') { clearTimeout(botT); S.G = null; S.mode = ''; S.scr = 'solo'; resetUi(); keep(); render(); } else tell({ t: 'again' }); },
    show(r) { U.who = r; U.ov = 'show'; sfx('char', r); render(); }, hear() { const w = view(); if (S.mode !== 'solo' && !U.hear) { U.hear = true; toast('เสียงจะบอกบทบาทของคุณ ใส่หูฟังก่อน'); return render(); } U.hear = false; render(); Sound.on = true; Sound.unlock(); setTimeout(() => { Sound.on = true; Sound.play('char', w.pv.role); }, 120); }, role() { U.ov = 'role'; U.open = false; U.hear = false; render(); }, flip() { U.open = true; const w = view(); if (S.mode === 'solo') { sfx('flip'); sfx('char', w.pv.role); } else if (w.p.ph === 'reveal') sfx('flip'); /* เล่นเป็นวง: เสียงเหมือนกันทุกบทบาท และเปิดดูกลางเกมต้องเงียบ */ render(); $('ov').scrollTo?.(0, 0); }, ready() { U.ov = null; U.open = false; Sound.stop(); act('ready', 1); render(); },
    rules() { U.ov = 'rules'; render(); }, log() { U.ov = 'log'; render(); }, ask() { U.ov = 'ask'; render(); }, close() { U.ov = null; U.open = false; U.tg = []; U.res = false; Sound.stop(); const n = !U.cut && U.line.shift(); if (n) playCut(...n); render(); },
    // เล่นเป็นวงต้องแตะเปิดการ์ดก่อน กันจอที่วางบนโต๊ะเผยตัวละครให้คนข้าง ๆ เห็น
    pow() { U.ov = 'pow'; U.open = S.mode === 'solo'; U.res = false; U.tg = []; if (S.mode === 'solo' && view().p.ph === 'power') sfx('hush'); render(); }, flipPow() { U.open = true; if (S.mode === 'solo') sfx('flip'); render(); $('ov').scrollTo?.(0, 0); },
    nouse() { const v = view(), turn = v.p.ph === 'power' && !v.p.D.includes(v.me); A.close(); if (turn) act('pass', 1); else if (holding()) A.pass(); },
    role2() { U.ov = 'role'; U.open = true; U.ask = view().p.q; render(); },
    tale() { U.ov = null; tale(0); render(); }, stNext() { taleTo(U.st + 1); }, stPrev() { taleTo(U.st - 1); }, stEnd() { taleEnd(); }, skipAll() { if (S.mode === 'solo') taleEnd(); else tell({ t: 'skipstory' }); },
    back() { const r = back(); if (!r) return render(); S.mode = 'net'; S.code = r.code; S.tv = !!r.tv; N.lost = Date.now(); connect(); render(); }, retry() { N.try = 0; if (N.ws && N.ws.readyState === 1) tell({ t: 'join', code: S.code, name: S.name, tv: S.tv }); else retry(); },
    reseat(i) { tell({ t: 'claim', code: U.claim.code, i: +i }); }, reclaim() { U.claim.wait = ''; tell({ t: 'join', code: U.claim.code, name: S.name }); render(); }, grant(id) { tell({ t: 'grant', id, ok: 1 }); }, deny(id) { tell({ t: 'grant', id, ok: 0 }); },
    demo() { Demo.open(); }, dmPrev() { Demo.act.p(); }, dmNext() { Demo.act.n(); }, dmRun() { Demo.act.r(); }, dmExit() { Demo.act.x('home'); }, dmTry() { Demo.act.x('solo'); },
    out() { if (S.mode === 'net') { tell({ t: 'leave' }); leave(); } else { clearTimeout(botT); S.G = null; S.mode = ''; S.scr = 'home'; resetUi(); keep(); render(); } },
    rl(x) { U.rl = +x; render(); }, len(x) { const v = view(); if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, len: +x } }); else { S.o = E.cleanOptions(S.n, { ...S.o, len: +x }); render(); } },
    filmEnd, skip: endCut, pass() { U.pass = S.G.q; soloBots(); render(); }, mode(x) { const c = x === '1', v = view(); if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, classic: c } }); else { S.o = E.cleanOptions(S.n, { ...E.recommend(S.n), ...S.o, classic: c }); render(); } },
    tg(x) { const i = +x, v = view(), a = E.ACTIVE[v.pv.role]; U.tg = U.tg.includes(i) ? U.tg.filter(j => j !== i) : [...U.tg, i].slice(-a.pick); render(); }, use() { if (S.mode === 'solo') sfx('use', E.ACTIVE[view().pv.role].k); const pow = U.ov === 'pow'; if (pow) U.res = true; act('power', U.tg); U.tg = []; render(); },
    seat(x) {
      const v = view(), p = v.p, i = +x;
      if (p.ph === 'propose' && p.L === v.me) {
        const size = E.sizes(p.P.length, LEN(p))[p.R];
        if (p.ban.includes(i)) return toast(v.p.P[i].n + ' ถูกกันออกจากภารกิจนี้');
        if (U.sel.includes(i)) U.sel = U.sel.filter(j => j !== i); else if (U.sel.length < size) U.sel = [...U.sel, i]; else return toast(`ทีมนี้ใช้ ${size} คน แตะคนเดิมเพื่อเอาออกก่อน`);
        sfx('pick'); if (S.mode === 'net') tell({ t: 'draft', v: U.sel });
      } else if (p.ph === 'lady' && p.lady === v.me) { if (i !== v.me && !p.past.includes(i)) U.pick = i; else return toast('เลือกคนนี้ไม่ได้'); } else if (p.ph === 'stab' && p.as === v.me) { if (!p.ev.includes(i)) U.pick = i; } else { U.who = i; U.ov = 'who'; }
      render();
    },
    pick(x) { U.pick = +x; render(); }, team() { act('team', U.sel); }, arm(x) { U.arm = +x; sfx('tap'); render(); }, vote() { if (U.arm) armed(); act('vote', U.pick); }, next() { act('next'); }, look() { act('look', U.pick); }, claim(x) { act('claim', x); }, stab() { act('stab', U.pick); },
    card() { if (U.pick === 0 && E.isGood(view().pv.role)) { U.pick = null; toast('บทบาทของคุณส่งได้เฉพาะการ์ดสำเร็จ'); return render(); } if (U.arm) armed(); act('card', U.pick); },
    say(i) { if (S.mode === 'solo') speech(0, +i); else tell({ t: 'say', i: +i }); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.matches('.btn,.big,.cd,.opt') && !b.closest('#ov') && b.dataset.a !== 'sound') sfx('tap'); A[b.dataset.a](b.dataset.v); });
  document.addEventListener('input', e => { if (e.target.id === 'name') { S.name = e.target.value; save('name', S.name); } if (e.target.id === 'code') U.code = e.target.value; });
  document.addEventListener('keydown', e => {
    if (U.st >= 0) { if (e.key === 'Escape') return A.stEnd(); if (e.key === 'ArrowRight') return A.stNext(); if (e.key === 'ArrowLeft') return A.stPrev(); }
    if (e.key === 'Escape' && U.ov) A.close(); else if (e.key === 'Escape' && U.cut) A.skip();
    if (e.key === 'Enter' && e.target.matches('input')) (e.target.closest('.sheet').querySelector('.btn'))?.click();
  });
  addEventListener('resize', () => render());

  // ---------- เริ่ม ----------
  function boot(d) {
    const code = (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1], room = load('room');
    const G = d?.G || load('solo');
    if (code) {
      U.code = code.toUpperCase();
      if (room?.code === U.code) { S.mode = 'net'; S.code = U.code; S.tv = !!room.tv; S.scr = 'home'; N.lost = Date.now(); connect(); render(); } else online('join');
    } else if (G && G.ph && G.ph !== 'over') { S.G = G; S.mode = 'solo'; S.scr = 'game'; render(); soloBots(); } else { if (d?.S) { S.scr = d.S.scr; S.n = d.S.n; S.o = d.S.o; } render(); }
    addEventListener('hashchange', () => { const c = (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1]; if (c && c.toUpperCase() !== S.code) { U.code = c.toUpperCase(); online('join'); } });
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  idle(() => Live.warmFilm(['light', 'bridge', 'letter', 'faces', 'gate', 'lake']));
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ G: S.mode === 'solo' ? S.G : null, S: { scr: ['solo', 'home'].includes(S.scr) ? S.scr : 'home', n: S.n, o: S.o } }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
