// หน้าจอและการเชื่อมต่อฝั่งผู้เล่น
{
  'use strict';
  const VERSION = '1.4';
  const E = Engine, { ROLE, QUEST, PERSONA, SAY, figure, shield, icon } = Art;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = k => { try { return JSON.parse(localStorage.getItem('rt.' + k)); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem('rt.' + k, JSON.stringify(v)); } catch { /* โหมดส่วนตัว */ } };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  $('defs').innerHTML = Art.defs;

  // ---------- ฉาก 3D (โหลดหลังหน้าแรกขึ้นแล้ว ถ้าเครื่องไม่รองรับจะใช้ภาพ 2D แทน) ----------
  let GL = null;
  const view3 = (spec, flat, cls = '') => `<div class="gl ${cls}" data-k="${spec}" data-gl="${spec}">${GL ? '' : flat}</div>`;
  function mount3() {
    if (!GL) return;
    const el = $('ov').querySelector('.gl');
    if (!el) return GL.stop();
    if (el.on3 === el.dataset.gl) return;
    el.on3 = el.dataset.gl;
    if (!GL.mount(el, el.dataset.gl)) { GL = null; last.ov = null; el.on3 = ''; paint('ov', overlay(view())); }
  }

  // ---------- สถานะ ----------
  const S = { scr: 'home', mode: '', G: null, n: 7, o: null, auto: true, name: load('name') || '', code: '', tv: false };
  const U = { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, until: 0, tg: [], news: 0, line: [], pass: -1, dn: 0, dl: 0 };
  const N = { ws: null, on: false, url: '', st: null, try: 0, ready: null };
  const BOTS = ['ทองอิน', 'มะลิ', 'ก้อนเมฆ', 'ขนุน', 'ตะวัน', 'ใบบัว', 'ภูผา', 'กะทิ', 'ต้นกล้า', 'ฟ้าใส', 'ลูกหว้า', 'ปลาวาฬ', 'น้ำหวาน', 'ไม้เอก'];
  let cid = load('cid');
  if (!cid) { const a = new Uint8Array(15); crypto.getRandomValues(a); cid = [...a].map(b => b.toString(16).padStart(2, '0')).join(''); save('cid', cid); }

  // มุมมองเดียวกันทั้งโหมดซ้อมและโหมดห้อง
  function view() {
    if (S.mode === 'solo' && S.G) return { p: E.pub(S.G), pv: E.priv(S.G, 0), me: 0, host: true, off: [], sub: [], d: [], code: '' };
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
    S.G = E.create(P, S.o); S.mode = 'solo'; S.scr = 'game'; resetUi(); soloBots(); keep(); render();
  }
  function soloBots() {
    clearTimeout(botT);
    const G = S.G;
    if (S.mode !== 'solo' || !G || G.ph === 'over') return;
    const slow = ['propose', 'lady', 'ladysee', 'stab'].includes(G.ph) ? 1800 : 260;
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
  const holding = () => S.mode === 'solo' && S.G.ph === 'propose' && S.G.L !== 0 && U.pass !== S.G.q && E.powerState(S.G, 0) === '';
  const keep = () => save('solo', S.mode === 'solo' ? S.G : null);

  // ---------- เชื่อมต่อห้อง ----------
  function probe() { // มีเซิร์ฟเวอร์เกมอยู่หลังหน้านี้หรือไม่
    return N.ready ||= fetch('healthz', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => t.trim() === 'ok').catch(() => false);
  }
  function tell(m) { if (N.ws && N.ws.readyState === 1) N.ws.send(JSON.stringify(m)); }
  function connect(first) {
    if (N.ws && N.ws.readyState < 2) { if (first && N.ws.readyState === 1) tell(first); return; }
    const ws = N.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => { N.try = 0; N.on = true; ws.send(JSON.stringify({ t: 'hi', cid })); if (first) tell(first); else if (S.code) tell({ t: 'join', code: S.code, name: S.name, tv: S.tv }); render(); };
    ws.onmessage = e => { if (ws === N.ws) hear(JSON.parse(e.data)); };
    ws.onclose = () => {
      if (ws !== N.ws) return;
      N.on = false; N.ws = null;
      if (S.mode === 'net' && S.code) { setTimeout(() => { if (!N.ws && S.code) connect(); }, Math.min(8000, 400 * 2 ** N.try++)); render(); }
      else if (first) { toast('เชื่อมต่อไม่ได้ ลองอีกครั้ง'); U.busy = false; render(); }
    };
  }
  setInterval(() => tell({ t: 'p' }), 25000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode === 'net' && S.code && !N.ws) connect(); });

  const ERR = { noroom: 'ไม่พบห้องนี้ ตรวจรหัสอีกครั้ง', full: 'ห้องเต็มแล้ว (15 คน) เข้าเป็นจอกลางได้', started: 'เกมเริ่มไปแล้ว รอรอบถัดไป หรือเข้าเป็นจอกลาง', name: 'ใส่ชื่อก่อน', few: 'ต้องมีอย่างน้อย 5 คน เพิ่มบอทได้', busy: 'ตอนนี้ห้องเต็มทุกห้อง ลองใหม่อีกครั้ง' };
  function hear(m) {
    if (m.t === 'hi') { N.url = m.url; return; }
    if (m.t === 'say') return speech(m.seat, m.i);
    if (m.t === 's') {
      if (m.p) { m.d = m.d || []; }
      const fresh = S.code !== m.code || S.mode !== 'net', more = !fresh && m.lobby && N.st?.lobby && m.n > N.st.n;
      N.st = m; S.mode = 'net'; S.code = m.code; S.scr = m.p ? 'game' : 'lobby'; U.busy = false;
      if (fresh) { resetUi(); save('room', { code: m.code, tv: S.tv }); try { history.replaceState(null, '', '#' + m.code); } catch { /* ฝังในหน้าอื่น */ } wake(); }
      if (more) sfx('join');
      return render();
    }
    U.busy = false;
    if (m.t === 'err') { toast(ERR[m.code] || 'ทำรายการไม่ได้'); if (m.code === 'noroom' && S.mode === 'net') { leave(); } return render(); }
    if (m.t === 'kicked') { toast('หัวห้องนำคุณออกจากห้องแล้ว'); leave(); }
    if (m.t === 'moved') { S.code = ''; S.scr = 'moved'; render(); }
  }
  function leave() { S.mode = ''; S.code = ''; S.scr = 'home'; N.st = null; save('room', null); resetUi(); try { history.replaceState(null, '', location.pathname); } catch { /* */ } render(); }
  function wake() { try { navigator.wakeLock?.request('screen').catch(() => {}); } catch { /* */ } }

  // ---------- ตัวช่วย ----------
  function resetUi() { Object.assign(U, { q: -1, sel: [], pick: null, ov: null, cut: null, seen: null, tg: [], news: 0, line: [], pass: -1 }); }
  let toT;
  function toast(t) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toT); toT = setTimeout(() => { $('toast').className = ''; }, 3200); }
  function act(k, v) {
    if (S.mode === 'solo') { if (E.apply(S.G, 0, k, v)) { keep(); soloBots(); } render(); }
    else { tell({ t: 'act', q: N.st.p.q, k, v }); }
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
  const scene = `<svg class="scene" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0c3a40"/><stop offset=".62" stop-color="#4d9490"/><stop offset="1" stop-color="#f6c79b"/></linearGradient><linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5fa39c"/><stop offset="1" stop-color="#0c3a40"/></linearGradient></defs>
<path d="M0 0h1200v500H0z" fill="url(#hs)"/><circle cx="600" cy="470" r="104" fill="#ffe3b8"/><path d="M0 500q180-110 330-40 120-70 250 0 180-90 330-14 140-60 290 0v54H0z" fill="#8dbdb3" opacity=".75"/>
<g fill="#1d5a63"><path d="M690 500q120-70 330 0z"/><path d="M790 470V390h26v80zM838 460V350h34v110zM894 470v-68h24v68zM816 470v-44h80v44z"/><path d="M786 390l17-34 17 34zM833 350l22-44 22 44zM890 402l16-30 16 30z"/></g><g fill="#ffdf9e"><path class="twinkle" d="M850 378h9v14h-9zM799 408h7v11h-7zM902 418h7v10h-7z"/></g>
<path d="M0 498h1200v302H0z" fill="url(#hw)"/><g fill="#ffd9ab" opacity=".8"><path d="M506 508h188v5H506zM470 700h92v5h-92zM640 716h96v5h-96zM540 742h130v5H540z"/></g>
<g class="mist" fill="#eef4ec"><ellipse cx="300" cy="500" rx="360" ry="13" opacity=".5"/><ellipse cx="960" cy="512" rx="320" ry="11" opacity=".45"/></g>
<g class="qart"><ellipse cx="600" cy="652" rx="120" ry="15" fill="none" stroke="#cfe5dc" stroke-width="3" opacity=".5"/><ellipse cx="600" cy="652" rx="74" ry="9" fill="none" stroke="#cfe5dc" stroke-width="3" opacity=".8"/>
<path d="M578 654q-4-52 10-68h26q12 18 8 68-22 9-44 0z" fill="#f2f5ec"/><path d="M602 586h12q12 18 8 68-10 4-20 5z" fill="#a9c4be"/><path d="M589 334l11-26 11 26v212h-22z" fill="#f8fbfb"/><path d="M600 308l11 26v212h-11z" fill="#9db6bb"/><path class="shine" d="M592 340l4-8v210h-4z" fill="#fff"/><path d="M556 544h88v13h-88z" fill="#e9b44c"/><path d="M600 544h44v13h-44z" fill="#a8701a" opacity=".5"/><path d="M593 557h14v48h-14z" fill="#6b4527"/><g fill="#eec39a"><rect x="582" y="562" width="36" height="10" rx="5"/><rect x="581" y="572" width="37" height="10" rx="5"/><rect x="582" y="582" width="36" height="10" rx="5"/></g><path d="M602 562h11q5 0 5 5v20q0 5-5 5h-11z" opacity=".12"/></g>
<g stroke="#072a2f" stroke-width="7" fill="none" stroke-linecap="round"><path d="M60 800q10-120-14-190M90 800q0-90 30-160M126 800q-8-70 6-120M1130 800q-10-120 20-196M1096 800q4-90-26-150M1060 800q6-60-8-100"/></g></svg>`;

  const sizeTable = () => `<table><thead><tr><th>คน</th><th>ดี</th><th>ร้าย</th>${[1, 2, 3, 4, 5].map(i => `<th>ภ.${i}</th>`).join('')}</tr></thead><tbody>${Object.keys(E.SIZE).map(n => `<tr><td><b>${n}</b></td><td>${n - E.EVIL[n]}</td><td>${E.EVIL[n]}</td>${E.SIZE[n].map((s, r) => `<td>${s}${E.failsNeeded(+n, r) > 1 ? '*' : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const rules = () => `<div class="rules"><ol><li><b>รับบทบาทลับ</b> ฝ่ายดีคือคนส่วนใหญ่ ฝ่ายร้ายซ่อนตัวอยู่และรู้จักกันเอง</li><li><b>เลือกทีมและโหวต</b> ผู้นำเลือกคนไปทำภารกิจ แล้วทุกคนโหวตพร้อมกัน ต้องได้เสียงเกินครึ่ง ถ้าไม่ผ่านให้คนถัดไปเป็นผู้นำ ถ้าไม่ผ่าน 5 ครั้งติด ฝ่ายร้ายชนะ</li><li><b>ทำภารกิจ</b> คนในทีมส่งการ์ดลับ ฝ่ายดีส่งได้แค่สำเร็จ ฝ่ายร้ายเลือกล้มเหลวได้ มีการ์ดล้มเหลวใบเดียวภารกิจก็ล้ม</li><li><b>ตัดสิน</b> ล้ม 3 ภารกิจ ฝ่ายร้ายชนะ ถ้าสำเร็จครบ 3 มือสังหารได้ทายตัวเมอร์ลิน 1 ครั้ง ทายถูกฝ่ายร้ายพลิกกลับมาชนะ</li></ol>
<div>${sizeTable()}<p class="note" style="margin-top:8px">* ภารกิจที่ 4 ของโต๊ะ 7 คนขึ้นไป ต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม ตาราง 11–15 คนเป็นส่วนขยายของเกมนี้</p></div><p class="note"><b>พลังตัวละคร</b> พลังติดตัวทำงานเอง พลังที่ใช้ได้ 1 ครั้งให้กดใช้จากปุ่มบทบาท ส่วนใหญ่ใช้ได้ตอนผู้นำกำลังเลือกทีม</p><p class="note"><b>กระจกแห่งทะเลสาบ</b> (โหมดคลาสสิก 7 คนขึ้นไป เลือกเปิดได้) หลังภารกิจที่ 2, 3 และ 4 ผู้ถือกระจกส่องดูฝ่ายของผู้เล่น 1 คน แล้วกระจกจะย้ายไปอยู่กับคนนั้น</p></div>`;

  const home = () => `<main><section class="hero">${scene}<div><h1>ศึกโต๊ะกลม</h1><p>เกมจับคนทรยศสำหรับ 5–15 คน นั่งล้อมวง แล้วใช้มือถือคนละเครื่อง</p></div>
<div class="go"><button class="btn" id="b-new" data-a="new">สร้างห้อง</button><button class="btn alt" id="b-join" data-a="join">เข้าห้องด้วยรหัส</button><button class="btn alt" id="b-solo" data-a="solo">ซ้อมกับบอท</button></div></section>
<section class="band"><h2>25 ตัวละคร สุ่มใหม่ทุกเกม</h2>${[['ฝ่ายดี', E.GOOD], ['ฝ่ายร้าย', E.BAD]].map(([t, l]) => `<h3 class="${l === E.GOOD ? 'good' : 'evil'}">${t}</h3><div class="cast">${l.map(r => `<article><button class="peek" id="c-${r}" data-a="show" data-v="${r}" aria-label="ดู ${ROLE[r].n} แบบ 3D">${figure(r)}</button><h3>${ROLE[r].n}</h3><p><b class="pn">${ROLE[r].pw[0]}</b>${ROLE[r].pw[1]}</p></article>`).join('')}</div>`).join('')}</section>
<section class="band dark"><h2>วิธีเล่น</h2>${rules()}<p class="ver">เวอร์ชัน ${VERSION}</p></section></main>`;

  // ---------- ตั้งค่าเกม ----------
  function options(n, o, edit) {
    const max = E.evilCount(n, o) - 1, used = ['morgana', 'mordred', 'oberon'].filter(k => o[k]).length;
    const b = (k, pic, t, sub, lock) => `<button class="opt" id="o-${k}" data-a="opt" data-v="${k}" aria-pressed="${!!o[k]}" ${!edit || lock ? 'disabled' : ''}>${pic}<span>${t}<small>${sub}</small></span></button>`;
    const m = (c, pic, t, sub) => `<button class="opt" id="o-m${c}" data-a="mode" data-v="${c}" aria-pressed="${!!o.classic === !!c}" ${edit ? '' : 'disabled'}>${pic}<span>${t}<small>${sub}</small></span></button>`;
    return `<p>ฝ่ายดี ${n - max - 1} คน ฝ่ายร้าย ${max + 1} คน</p><div class="opts">${m(0, figure('nimue'), 'สุ่ม 25 ตัวละคร', 'ไม่ซ้ำกัน ทุกตัวมีพลัง')}${m(1, figure('knight'), 'คลาสสิก', 'บทบาทดั้งเดิม ไม่มีพลัง')}</div>
<p>${o.classic ? 'มีเมอร์ลินและมือสังหารเสมอ เลือกตัวละครพิเศษเพิ่มได้' : 'มีเมอร์ลินและมือสังหารเสมอ ที่เหลือสุ่มโดยคุมแต้มพลังของสองฝ่ายให้สูสี'}</p><div class="opts">
${o.classic ? b('percival', figure('percival'), 'เพอร์ซิวัล', 'ฝ่ายดี') + ['morgana', 'mordred', 'oberon'].map(k => b(k, figure(k), ROLE[k].n, 'ฝ่ายร้าย', !o[k] && used >= max)).join('') + (n >= 7 ? b('lady', icon('mirror'), 'กระจกแห่งทะเลสาบ', 'ส่องดูฝ่าย') : '') : ''}
${n >= 11 ? b('hard', icon('sword'), 'ฝ่ายร้าย +1', 'ยากขึ้นสำหรับฝ่ายดี') : ''}${b('rp', icon('crown'), 'สวมบท', 'แจกฉายาให้ทุกคน')}</div>`;
  }
  const top = t => `<div class="page"><button class="link" id="b-home" data-a="home">‹ หน้าแรก</button><h1>${t}</h1>`;
  const nameField = `<label class="f" for="name">ชื่อของคุณ<input type="text" id="name" maxlength="12" autocomplete="off" placeholder="ไม่เกิน 12 ตัวอักษร" value="${esc(S.name)}"></label>`;

  const solo = () => `${top('ซ้อมกับบอท')}<p>เล่นคนเดียวได้เลย บอทนั่งเต็มโต๊ะที่เหลือ</p><div class="sheet"><div class="count"><span>จำนวนผู้เล่นรวมคุณ</span><span style="display:flex;align-items:center;gap:6px"><button class="sq" id="n-" data-a="n" data-v="-1" aria-label="ลดจำนวน" ${S.n <= E.MIN ? 'disabled' : ''}>−</button><b>${S.n}</b><button class="sq" id="n+" data-a="n" data-v="1" aria-label="เพิ่มจำนวน" ${S.n >= E.MAX ? 'disabled' : ''}>+</button></span></div>${options(S.n, S.o, true)}<div class="opts">${soundOpt()}</div><button class="btn wide" id="b-go" data-a="go">เริ่มเกม</button></div></div>`;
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
<div class="sheet"><h2>ผู้เล่น ${n} จาก ${E.MAX}</h2><p>เรียงตามที่นั่งจริงรอบวง ผู้นำจะวนตามลำดับนี้</p><ol class="folk">${P.map((x, i) => `<li data-k="${esc(x.n)}">${shield(i)}<span>${esc(x.n)} <small>${[x.b ? 'บอท' : '', i === v.me ? 'คุณ' : '', i === v.hostSeat ? 'หัวห้อง' : '', v.off.includes(i) ? 'หลุดการเชื่อมต่อ' : ''].filter(Boolean).join(' · ')}</small></span>${v.host ? `<button class="mini" id="mu${i}" data-a="move" data-v="${i}" aria-label="เลื่อน ${esc(x.n)} ขึ้น" ${i ? '' : 'disabled'}>↑</button><button class="mini" id="kk${i}" data-a="kick" data-v="${i}" aria-label="นำ ${esc(x.n)} ออก" ${i === v.me ? 'disabled' : ''}>✕</button>` : ''}</li>`).join('')}</ol>${v.host ? `<button class="btn alt wide" id="b-bot" data-a="bot" ${n >= E.MAX ? 'disabled' : ''}>เพิ่มบอท</button>` : ''}</div>
<div class="sheet"><h2>ตัวละครในเกมนี้</h2>${few ? `<p>รออีก ${E.MIN - n} คนจึงเริ่มได้</p>` : options(n, v.lobby.o, v.host)}<div class="opts">${soundOpt()}</div><p style="font-size:14px">เสียงจะออกจากจอกลาง หรือเครื่องหัวห้องถ้าไม่มีจอกลาง</p>${v.host ? `<button class="btn wide" id="b-start" data-a="start" ${few ? 'disabled' : ''}>เริ่มเกม</button>` : '<p><b>รอหัวห้องเริ่มเกม</b></p>'}</div></div>`;
  }
  const netBar = () => S.mode === 'net' && !N.on ? '<div class="net" role="status">การเชื่อมต่อหลุด กำลังกลับเข้าห้อง…</div>' : '';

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
  const wood = `<svg class="wood" viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="200" cy="206" rx="198" ry="193" fill="#04181b" opacity=".45"/><circle cx="200" cy="197" r="196" fill="#8a5a2c"/><circle cx="200" cy="194" r="187" fill="#c98f4f"/><circle cx="200" cy="194" r="150" fill="#dcaa6c"/><g stroke="#a8743b" stroke-width="2" opacity=".55">${[...Array(16)].map((_, i) => { const t = i * Math.PI / 8; return `<path d="M${200 + 150 * Math.cos(t)} ${194 + 150 * Math.sin(t)}L${200 + 187 * Math.cos(t)} ${194 + 187 * Math.sin(t)}"/>`; }).join('')}</g><path d="M70 120q130-50 262 4M58 178q140-26 284 6M60 236q150 26 282-6M92 290q110 40 216 0" stroke="#c08a4c" stroke-width="2.500" fill="none" opacity=".6"/><circle cx="200" cy="194" r="150" fill="none" stroke="#a8743b" stroke-width="3"/></svg>`;

  function table(v) {
    const { p, me } = v, n = p.P.length, tall = n > 10 && innerWidth < 560, pos = ring(n, tall), base = Math.max(0, me);
    const mine = p.ph === 'propose' && p.L === me, sel = mine ? (U.sel = U.sel.filter(i => !p.ban.includes(i))) : p.ph === 'propose' ? v.d : p.T;
    const canStab = p.ph === 'stab' && p.as === me, canLook = p.ph === 'lady' && p.lady === me;
    const h = p.H[p.H.length - 1], showVote = p.ph === 'voted';
    return `<div class="tbl ${tall ? 'tall' : ''} ${n > 10 ? 'many' : ''}"><div class="ring b"></div><div class="ring"></div>${wood}
<div class="mid"><h2>${p.ph === 'over' ? (p.win === 'good' ? 'ฝ่ายดีชนะ' : 'ฝ่ายร้ายชนะ') : p.ph === 'stab' ? 'เฮือกสุดท้าย' : p.ph === 'reveal' ? 'รับบทบาท' : 'ภารกิจที่ ' + (p.R + 1)}</h2>
<div class="coins">${E.SIZE[n].map((s, r) => { const x = p.res[r]; return x ? `<span class="coin ${x.ok ? 'w' : 'l'}" data-k="d${r}" aria-label="ภารกิจ ${r + 1} ${x.ok ? 'สำเร็จ' : 'ล้มเหลว'}">${icon(x.ok ? 'sword' : 'no')}</span>` : `<span class="coin ${r === p.R && !['stab', 'over'].includes(p.ph) ? 'now' : ''} ${E.failsNeeded(n, r) > 1 ? 'two' : ''}" data-k="c${r}" aria-label="ภารกิจ ${r + 1} ใช้ ${s} คน">${s}</span>`; }).join('')}</div>
${['stab', 'over', 'reveal'].includes(p.ph) ? '' : `<div class="pips" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < p.V + (showVote && !p.ok ? 1 : 0) ? 'x' : ''}"></i>`).join('')}</div><p>${p.V >= 4 ? 'ข้อเสนอสุดท้าย ถ้าไม่ผ่านฝ่ายร้ายชนะ' : `ข้อเสนอที่ ${p.V + 1} จาก 5`}</p>`}</div>
${p.P.map((x, i) => {
      const [l, t] = pos[(i - base + n) % n];
      const pick = mine && !p.ban.includes(i) || canLook && i !== me && !p.past.includes(i) || canStab && !p.ev.includes(i);
      const side = p.roles ? (E.isGood(p.roles[i]) ? 'isg' : 'ise') : p.ev ? (p.ev.includes(i) ? 'ise' : '') : '';
      const on = sel.includes(i) && !['over', 'stab'].includes(p.ph) || (canLook || canStab) && U.pick === i;
      return `<button class="seat ${i === me ? 'me' : ''} ${v.off.includes(i) && !v.sub.includes(i) ? 'off' : ''} ${pick ? 'pick' : ''} ${p.ban.includes(i) ? 'ban' : ''} ${on ? 'on' : ''} ${on ? '' : side}" id="s${i}" style="left:${l.toFixed(2)}%;top:${t.toFixed(2)}%" data-a="seat" data-v="${i}" ${pick ? `aria-pressed="${on}"` : ''} aria-label="${esc(x.n)}${i === p.L ? ' ผู้นำ' : ''}${on ? ' อยู่ในทีม' : ''}"><span class="sv">${shield(i)}${i === p.L && !['stab', 'over', 'reveal'].includes(p.ph) ? icon('crown', 'i-crown') : ''}${on && !canLook && !canStab ? icon('sword', 'i-sword') : ''}${i === p.lady && p.ph !== 'over' ? icon('mirror', 'i-mirror') : ''}${showVote ? `<svg class="ic i-vote" data-k="v${p.q}" style="animation-delay:${(i * .09).toFixed(2)}s"><use href="#${h.y.includes(i) ? 'yes' : 'no'}"/></svg>` : p.D.includes(i) && p.ph !== 'propose' ? '<i class="dn"></i>' : ''}</span><span class="nm">${esc(x.n)}</span></button>`;
    }).join('')}<div id="says"></div></div>`;
  }

  const chip = (p, i, ic) => `<span class="chip">${shield(i)}${esc(p.P[i]?.n)}${ic ? icon(ic) : ''}</span>`;
  const names = (p, a) => a.map(i => esc(p.P[i].n)).join(', ');

  const questText = (p, x, r) => {
    const a = [x.h ? 'ม่านหมอกบังไว้ ไม่มีใครเห็นว่ามีการ์ดล้มเหลวกี่ใบ' : x.f ? `มีการ์ดล้มเหลว ${x.f} ใบ จาก ${x.t.length} ใบ` : 'การ์ดสำเร็จทั้งหมด'];
    if (x.p) a.push('แสงศักดิ์สิทธิ์ล้างการ์ดล้มเหลวไป 1 ใบ');
    if (!x.ok && !x.h && x.f < E.failsNeeded(p.P.length, r)) a.push('มีการ์ดใบหนึ่งแรงเป็นสองเท่า');
    return a.join(' ');
  };
  const voteText = (p, h) => [h.x3 ? `มีตราหลวง ${h.x3} ดวง เสียงที่ประทับตรานับเป็น 3` : '', h.c >= 0 ? `เสียงของ ${esc(p.P[h.c].n)} ไม่นับ` : ''].filter(Boolean).join(' ');
  const newsText = (p, x) => { const n = esc(p.P[x.a].n); return { ban: [`${n} ถูกกันออกจากทีม`, 'ไปภารกิจรอบนี้ไม่ได้'], lead: [`${n} เป็นผู้นำคนใหม่`, 'มีใครบางคนสับเปลี่ยนที่นั่ง'], curse: [`${n} ถูกสาปเสียง`, 'โหวตครั้งถัดไปของคนนี้จะไม่นับ'] }[x.k]; };
  function panel(v) {
    const { p, me, pv } = v, n = p.P.length, size = E.SIZE[n][p.R], L = esc(p.P[p.L].n), done = p.D.includes(me);
    const need = p.ph === 'reveal' || p.ph === 'vote' ? p.P.map((_, i) => i) : p.ph === 'quest' ? p.T : p.ph === 'propose' ? [p.L] : p.ph === 'stab' ? [p.as] : ['lady', 'ladysee'].includes(p.ph) ? [p.lady] : [];
    const left = need.filter(i => !p.D.includes(i));
    const waitList = left.length ? `<p>รออีก ${left.length} คน</p><div class="wait">${left.map(i => chip(p, i)).join('')}</div>` : '';
    const gone = v.host ? left.filter(i => v.off.includes(i) && !v.sub.includes(i)).map(i => `<button class="btn alt wide" id="sub${i}" data-a="sub" data-v="${i}">${esc(p.P[i].n)} หลุดไป ให้บอทเล่นแทนชั่วคราว</button>`).join('') : '';
    const next = t => me >= 0 || v.host ? `<button class="btn wide" id="b-next" data-a="next" ${Date.now() < U.until ? 'disabled' : ''}>${t}</button>` : '';
    let h = '';
    if (p.ph === 'reveal') h = me >= 0 && !done ? `<h2>บทบาทลับของคุณมาถึงแล้ว</h2><p>บังจอให้ดีก่อนเปิด ทุกคนเห็นเฉพาะบทบาทของตัวเอง</p><button class="btn wide" id="b-role" data-a="role">เปิดการ์ดบทบาท</button>` : `<h2>ทุกคนกำลังอ่านบทบาท</h2>${waitList}`;
    else if (p.ph === 'propose') h = p.L === me ? `<h2>คุณเป็นผู้นำ เลือก ${size} คน</h2><p>แตะโล่บนโต๊ะเพื่อเลือก เลือกตัวเองได้${E.failsNeeded(n, p.R) > 1 ? ' ภารกิจนี้ต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม' : ''}</p><button class="btn wide" id="b-team" data-a="team" ${U.sel.length === size ? '' : 'disabled'}>${U.sel.length === size ? 'เสนอทีมนี้' : `เลือกแล้ว ${U.sel.length} จาก ${size}`}</button>` : `<h2>${L} กำลังเลือกทีม ${size} คน</h2><p>ถกกันได้เต็มที่ว่าใครควรไป${E.failsNeeded(n, p.R) > 1 ? ' ภารกิจนี้ต้องมีการ์ดล้มเหลว 2 ใบจึงล้ม' : ''}</p>`;
    if (p.ph === 'propose' && p.ban.length) h += `<p><b>ไปภารกิจนี้ไม่ได้: ${names(p, p.ban)}</b></p>`;
    if (p.ph === 'propose' && holding()) h += `<div class="row2"><button class="btn" id="b-pw" data-a="role">ใช้พลังของคุณ</button><button class="btn alt" id="b-pass" data-a="pass">ยังไม่ใช้</button></div>`;
    if (p.ph === 'vote') h = `<h2>ให้ทีมนี้ไปไหม</h2><div class="wait">${p.T.map(i => chip(p, i)).join('')}</div>` + (me >= 0 && !done ? `<div class="row2"><button class="big" id="v1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${icon('yes')}เห็นด้วย</button><button class="big" id="v0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${icon('no')}ไม่เห็นด้วย</button></div><button class="btn wide" id="b-vote" data-a="vote" ${U.pick === null ? 'disabled' : ''}>ส่งผลโหวต</button>` : waitList);
    else if (p.ph === 'voted') { const x = p.H[p.H.length - 1]; h = `<h2>${p.ok ? 'ทีมผ่าน' : 'ทีมไม่ผ่าน'} ${x.wy} ต่อ ${x.wn}</h2>${voteText(p, x) ? `<p><b>${voteText(p, x)}</b></p>` : ''}<p>${p.ok ? names(p, p.T) + ' ออกเดินทางได้' : p.V >= 4 ? 'ข้อเสนอถูกปัดตกครบ 5 ครั้ง' : 'สิทธิ์ผู้นำจะไปที่คนถัดไป'}</p>${next(p.ok ? 'เริ่มภารกิจ' : 'ไปต่อ')}`; }
    else if (p.ph === 'quest') h = p.T.includes(me) && !done ? `<h2>เลือกการ์ดของคุณ</h2><p>ไม่มีใครรู้ว่าคุณส่งการ์ดใบไหน</p><div class="cards"><button class="cd" id="q1" data-a="pick" data-v="1" aria-pressed="${U.pick === 1}">${Art.card(true)}สำเร็จ</button><button class="cd" id="q0" data-a="pick" data-v="0" aria-pressed="${U.pick === 0}">${Art.card(false)}ล้มเหลว</button></div><button class="btn wide" id="b-card" data-a="card" ${U.pick === null ? 'disabled' : ''}>ส่งการ์ด</button>` : `<h2>ทีมกำลังทำภารกิจ</h2>${waitList}`;
    else if (p.ph === 'result') { const x = p.res[p.res.length - 1]; h = `<h2>ภารกิจ${x.ok ? 'สำเร็จ' : 'ล้มเหลว'}</h2><p><b>${questText(p, x, p.R)}</b> ${x.ok ? QUEST[p.R].ok : QUEST[p.R].bad}</p>${next('ไปต่อ')}`; }
    else if (p.ph === 'lady') h = p.lady === me ? `<h2>กระจกแห่งทะเลสาบอยู่กับคุณ</h2><p>แตะโล่ของคนที่อยากส่องดูฝ่าย กระจกจะย้ายไปอยู่กับคนนั้น</p><button class="btn wide" id="b-look" data-a="look" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? 'เลือก 1 คน' : 'ส่องดู ' + esc(p.P[U.pick].n)}</button>` : `<h2>${esc(p.P[p.lady].n)} ถือกระจกแห่งทะเลสาบ</h2><p>กำลังเลือกว่าจะส่องดูฝ่ายของใคร</p>`;
    else if (p.ph === 'ladysee') { const s = pv?.seen?.[pv.seen.length - 1]; h = p.lady === me && s ? `<h2>${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</h2><p>มีแค่คุณที่รู้ จะบอกโต๊ะว่าอย่างไรก็ได้ พูดไม่จริงก็ได้</p><div class="row2"><button class="big" id="cg" data-a="claim" data-v="good">บอกว่าฝ่ายดี</button><button class="big" id="ce" data-a="claim" data-v="evil">บอกว่าฝ่ายร้าย</button></div><button class="btn alt wide" id="cn" data-a="claim" data-v="">ไม่บอกอะไร</button>` : `<h2>${esc(p.P[p.lady].n)} ส่องดู ${esc(p.P[p.look]?.n)} แล้ว</h2><p>รอฟังว่าจะบอกโต๊ะว่าอย่างไร</p>`; }
    else if (p.ph === 'stab') h = p.as === me ? `<h2>ใครคือเมอร์ลิน</h2><p>ปรึกษาพวกฝ่ายร้ายได้ แล้วแตะโล่ของเป้าหมาย คุณมีโอกาสครั้งเดียว</p><button class="btn wide" id="b-stab" data-a="stab" ${U.pick === null ? 'disabled' : ''}>${U.pick === null ? 'เลือกเป้าหมาย' : 'ลงดาบที่ ' + esc(p.P[U.pick].n)}</button>` : `<h2>${esc(p.P[p.as].n)} คือมือสังหาร</h2><p>ฝ่ายดีทำภารกิจครบแล้ว แต่ถ้ามือสังหารทายตัวเมอร์ลินถูก ฝ่ายร้ายจะพลิกกลับมาชนะ</p>`;
    else if (p.ph === 'over') h = `<h2>${p.win === 'good' ? 'ฝ่ายดีชนะ' : 'ฝ่ายร้ายชนะ'}</h2><p>${endText(p)}</p><ul class="end">${p.roles.map((r, i) => `<li><button data-a="show" data-v="${r}" id="e${i}" aria-label="ดู ${ROLE[r].n} แบบ 3D">${figure(r)}<span>${esc(p.P[i].n)}<small class="${ROLE[r].side}">${ROLE[r].n}</small></span></button></li>`).join('')}</ul>${v.host ? `<button class="btn wide" id="b-again" data-a="again">เล่นอีกครั้ง</button>` : '<p><b>รอหัวห้องเริ่มรอบใหม่</b></p>'}`;
    return `<section class="act" aria-live="polite"><div class="in" data-k="${p.q}-${done}" style="display:grid;gap:12px">${h}${gone}</div></section>`;
  }
  const endText = p => ({ votes: 'ข้อเสนอถูกปัดตก 5 ครั้งติดกัน อาณาจักรแตกแยก', quests: 'ภารกิจล้มเหลวครบ 3 ครั้ง', merlin: `มือสังหารทายถูก เมอร์ลินคือ ${esc(p.P[p.hit]?.n)}`, guarded: `มือสังหารเลือกเมอร์ลินถูกคน แต่เอกเตอร์ยกโล่บัง ${esc(p.P[p.hit]?.n)} ไว้ได้ทัน`, missed: `มือสังหารเลือก ${esc(p.P[p.hit]?.n)} ซึ่งไม่ใช่เมอร์ลิน` }[p.why] || '');

  function log(p) {
    const items = [...p.H].map((h, i) => ({ h, i })).reverse();
    return `<section class="log"><h2>บันทึกการโหวต</h2>${p.news.length ? `<p><b>พลังที่ถูกใช้</b> ${p.news.map(x => `ภารกิจ ${x.r + 1}: ${newsText(p, x)[0]}`).join(', ')}</p>` : ''}${items.length ? items.map(({ h, i }) => {
      const passed = h.ok, res = passed && p.res[h.r];
      const claim = p.claims.find(c => c.r === h.r && passed);
      return `<article data-k="${i}"><p><b>ภารกิจ ${h.r + 1}</b> ${esc(p.P[h.l].n)} เสนอ ${names(p, h.t)}</p><p>${passed ? 'ผ่าน' : 'ไม่ผ่าน'} ${h.wy} ต่อ ${h.wn}${voteText(p, h) ? ` (${voteText(p, h)})` : ''}${res ? ` <b>${res.ok ? 'ภารกิจสำเร็จ' : 'ภารกิจล้มเหลว'}</b> ${questText(p, res, h.r)}` : ''}</p><div class="wait">${p.P.map((_, j) => chip(p, j, h.y.includes(j) ? 'yes' : 'no')).join('')}</div>${claim ? `<p>${esc(p.P[claim.by].n)} ส่องกระจกดู ${esc(p.P[claim.who].n)} ${claim.say ? 'แล้วบอกว่าเป็นฝ่าย' + (claim.say === 'good' ? 'ดี' : 'ร้าย') : 'แล้วไม่บอกอะไร'}</p>` : ''}</article>`;
    }).join('') : '<p>ยังไม่มีการโหวต</p>'}</section>`;
  }

  const game = v => `${netBar()}<header class="bar"><b>${v.code ? '<span class="w">ห้อง </span>' + esc(v.code) : 'ซ้อม'}</b><button id="h-snd" class="snd" data-a="sound" aria-pressed="${wantSound()}" aria-label="${wantSound() ? 'ปิดเสียงเครื่องนี้' : 'เปิดเสียงเครื่องนี้'}">${icon(wantSound() ? 'spk' : 'mute')}</button>${v.me >= 0 ? `<button id="h-role" class="${v.pv?.pw === '' ? 'dot' : ''}" data-a="role">บทบาท</button>` : ''}<button id="h-log" class="logbtn" data-a="log">บันทึก</button><button id="h-rules" data-a="rules">คู่มือ</button><button id="h-out" data-a="ask">ออก</button></header>
<main class="game">${table(v)}<div class="side">${v.me >= 0 && !['reveal', 'over'].includes(v.p.ph) ? `<div class="talk" aria-label="พูดบนโต๊ะ">${SAY.map((s, i) => `<button id="t${i}" data-a="say" data-v="${i}">${s}</button>`).join('')}</div>` : ''}${panel(v)}${log(v.p)}</div></main>`;

  // ---------- ชั้นซ้อน ----------
  const typed = s => [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(s)].map((c, i) => `<span style="animation-delay:${(1.1 + i * .035).toFixed(2)}s">${esc(c.segment)}</span>`).join('');
  const WHEN = { ban: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', look: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', cmp: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', guard: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', lead: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', curse: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม', card: 'ใช้ได้ตอนผู้นำกำลังเลือกทีม หลังจบภารกิจแรก', x3: 'ใช้ได้ก่อนคุณส่งโหวต', purge: 'ใช้ได้ตอนคุณอยู่ในทีม ก่อนส่งการ์ด', hide: 'ใช้ได้ตอนคุณอยู่ในทีม ก่อนส่งการ์ด' };
  function noteText(p, x, r) {
    const [a, b] = x.t.map(i => esc(p.P[i].n));
    if (x.x) return `${a} ต้านพลังของคุณได้`;
    return { look: `${a} อยู่${x.good ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}`, cmp: `${a} กับ ${b} อยู่${x.same ? 'ฝ่ายเดียวกัน' : 'คนละฝ่าย'}`, card: `${a} ส่งการ์ด${x.good ? 'สำเร็จ' : 'ล้มเหลว'}` }[x.k] || r.on + (a ? ` (${a})` : '');
  }
  function powerBox(v) {
    const { p, pv } = v, r = ROLE[pv.role], a = E.ACTIVE[pv.role];
    if (p.o.classic) return `<p>${r.d}</p>`;
    let act = '';
    if (a && pv.pw === 'later') act = `<small>${WHEN[a.k]}</small>`;
    if (a && pv.pw === '') act = `${a.pick ? `<small>เลือก ${a.pick} คน</small><div class="wait">${pv.tg.map(i => `<button class="chip" id="tg${i}" data-a="tg" data-v="${i}" aria-pressed="${U.tg.includes(i)}">${shield(i)}${esc(p.P[i].n)}</button>`).join('')}</div>` : ''}<button class="btn wide" id="b-use" data-a="use" ${U.tg.length === a.pick ? '' : 'disabled'}>ใช้พลัง</button>`;
    return `<div class="power"><small>${a ? 'พลังใช้ได้ 1 ครั้งต่อเกม' : 'พลังติดตัว'}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p>${pv.notes.map(x => `<div class="got">${noteText(p, x, r)}</div>`).join('')}${act}</div>`;
  }
  function roleCard(v) {
    const { p, pv, me } = v, r = ROLE[pv.role], z = PERSONA[p.P[me].z], first = p.ph === 'reveal' && !p.D.includes(me);
    if (!U.open) return `<div class="full" role="dialog" aria-modal="true" aria-label="การ์ดบทบาท"><div class="hide"><h2>${esc(p.P[me].n)}</h2><button class="cardback" id="flip" data-a="flip" aria-label="แตะเพื่อเปิดการ์ด">${Art.back}</button><p>ดูให้แน่ใจว่าไม่มีใครเห็นจอ แล้วแตะการ์ด</p><button class="link" id="b-x" data-a="close">ปิด</button></div></div>`;
    const HEAD = { e: pv.role === 'merlin' ? 'ฝ่ายร้ายในสายตาคุณ' : 'พวกฝ่ายร้ายของคุณ', m: p.cast.includes('morgana') ? 'คนหนึ่งคือเมอร์ลิน อีกคนคือมอร์กานา' : 'เมอร์ลินคือ', g: 'ฝ่ายดีแน่นอน', p: 'หนึ่งในสองคนนี้เป็นฝ่ายร้าย', t: 'หนึ่งในกลุ่มนี้คือเมอร์ลิน' };
    const list = Object.keys(HEAD).map(t => [t, pv.know.filter(k => k[1] === t)]).filter(x => x[1].length).map(([t, l]) => `<div><dt>${HEAD[t]}${t === 'e' && pv.role === 'merlin' && !p.o.classic && p.cast.includes('annowre') ? ' (มีฝ่ายดีปนอยู่ 1 คน)' : ''}</dt><dd class="wait" style="margin-top:6px">${l.map(k => chip(p, k[0])).join('')}</dd></div>`).join('');
    const seen = pv.seen.length ? `<div><dt>สิ่งที่เห็นในกระจก</dt><dd>${pv.seen.map(s => `${esc(p.P[s[0]].n)} อยู่${s[1] === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}`).join(', ')}</dd></div>` : '';
    return `<div class="full" role="dialog" aria-modal="true" aria-label="บทบาทของคุณ"><div class="reveal"><div class="stage">${view3('c:' + pv.role, figure(pv.role, 'live').replace('viewBox', 'preserveAspectRatio="xMidYMid slice" viewBox'))}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</em><h2>${r.n}</h2></div>
<div class="info"><blockquote aria-label="${esc(r.say)}">${typed(r.say)}</blockquote>${powerBox(v)}<dl>${list}${seen}<div><dt>เล่นอย่างไรให้เนียน</dt><dd>${r.tip}</dd></div>${z ? `<div><dt>ฉายาที่ทุกคนเห็น</dt><dd><b>${z[0]}</b> ${z[1]}</dd></div>` : ''}</dl><button class="link" id="b-hear" data-a="hear">${S.mode === 'solo' ? 'ฟังเสียงอีกครั้ง' : U.hear ? 'ใส่หูฟังแล้ว แตะอีกครั้งเพื่อเล่นเสียง' : 'ฟังเสียงตัวละครผ่านหูฟัง'}</button><button class="btn wide" id="b-ok" data-a="${first ? 'ready' : 'close'}">${first ? 'จำได้แล้ว ปิดการ์ด' : 'ปิดการ์ด'}</button></div></div></div>`;
  }
  const paper = (t, body, foot = '<button class="btn wide" id="b-x" data-a="close">ปิด</button>') => `<div class="veil"><div class="paper" role="dialog" aria-modal="true" aria-label="${t}"><h2>${t}</h2>${body}${foot}</div></div>`;

  function cutscene(v) {
    const { p } = v, c = U.cut;
    let h = '', cls = '';
    if (c.k === 'quest') h = `${view3('q:' + c.r, Art.quest(c.r), 'wide')}<h2>ภารกิจที่ ${c.r + 1}: ${QUEST[c.r].n}</h2><p>${QUEST[c.r].d}</p>`;
    if (c.k === 'result') {
      const x = c.x, n = x.t.length, t = .6 + n * .55;
      h = `${view3(`q:${c.r}:${x.ok ? 'ok' : 'bad'}:${(t + .4).toFixed(1)}`, Art.quest(c.r), 'wide')}<div class="deal">${x.t.map((_, i) => `<div class="fc"><div style="${x.h ? 'animation:none;transform:none' : `animation-delay:${(.6 + i * .55).toFixed(2)}s`}">${Art.back}${Art.card(i < n - x.f)}</div></div>`).join('')}</div><h2 class="late" style="--d:${t + .5}s;color:${x.ok ? '#a9d4ff' : '#ff9c8a'}">${x.ok ? 'ภารกิจสำเร็จ' : 'ภารกิจล้มเหลว'}</h2><p class="late" style="--d:${t + .8}s">${x.p || x.h ? questText(p, x, c.r) + ' ' : ''}${x.ok ? QUEST[c.r].ok : QUEST[c.r].bad}</p>`;
    }
    if (c.k === 'power') { const [t, d] = newsText(p, c.x); h = `<svg class="rune" viewBox="0 0 200 200" aria-hidden="true"><g class="spin"><circle cx="100" cy="100" r="88" fill="none" stroke="#ffb27d" stroke-width="3" stroke-dasharray="26 10 6 10"/><path d="M100 22l22 48 52-6-30 42 22 48-50-6-36 40 0-54-46-28 50-14z" fill="none" stroke="#ffb27d" stroke-width="3" stroke-linejoin="round"/></g><circle class="pulse" cx="100" cy="100" r="46" fill="#ffb27d" opacity=".4"/><svg x="70" y="64" width="60" height="72"><use href="#sh${c.x.a % 15}"/></svg></svg><h2>${t}</h2><p>${d}</p>`; }
    if (c.k === 'stab') h = `${view3('c:assassin', figure('assassin'), 'tall')}<h2>มือสังหารชักดาบ</h2><p>${esc(p.P[p.as]?.n)} เผยตัวแล้ว เหลือเวลาทายตัวเมอร์ลินเพียงครั้งเดียว</p>`;
    if (c.k === 'over') { cls = 'win-' + p.win; const lead = p.win === 'good' ? 'merlin' : 'assassin', team = [...new Set(p.cast)].filter(r => r !== lead && ROLE[r].side === p.win), trio = [lead, ...team.filter(r => p.why === 'guarded' && r === 'ector'), ...team.filter(r => p.why !== 'guarded' || r !== 'ector')].slice(0, 3); h = `${view3('c:' + trio.join(','), `<div class="duo">${trio.slice(0, 2).map(r => figure(r)).join('')}</div>`, 'wide')}<h2>${p.win === 'good' ? 'รุ่งอรุณของฝ่ายดี' : 'ราตรีของฝ่ายร้าย'}</h2><p>${endText(p)}</p>`; }
    return `<button class="cut ${cls}" id="cut" data-a="skip" data-k="${c.k}${c.q}">${h}<small>แตะเพื่อไปต่อ</small></button>`;
  }
  let cutT;
  const cutSound = c => c.k === 'quest' ? sfx('quest', c.r) : c.k === 'result' ? sfx('cards', { ...c.x, r: c.r }) : c.k === 'power' ? sfx('power', c.x.k) : c.k === 'stab' ? sfx('blade') : sfx(c.win === 'good' ? 'win' : 'lose');
  function playCut(c, ms) { if (U.cut) U.line.push([c, ms]); else { U.cut = c; cutSound(c); clearTimeout(cutT); cutT = setTimeout(endCut, ms); } }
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
    if (p.ph === 'reveal') { U.cut = null; U.line = []; U.news = 0; U.open = false; if (U.ov === 'role') U.ov = null; }
    if (p.ph === 'voted') { U.until = Date.now() + 1500; setTimeout(render, 1550); }
    if (p.ph === 'reveal' && !p.D.length) sfx('gong');
    if (first) return;
    if (p.ph === 'propose' && p.V === 4) sfx('toll');
    if (p.ph === 'vote') sfx('knock');
    if (p.ph === 'voted') { const h = p.H[p.H.length - 1]; sfx('votes', { y: p.P.map((_, i) => h.y.includes(i)), ok: p.ok, x3: h.x3, c: h.c >= 0 }); }
    if (p.ph === 'quest') sfx('march');
    if (p.ph === 'ladysee') sfx('mirror');
    if (p.ph === 'propose' && (was.R !== p.R || was.ph === 'reveal')) playCut({ k: 'quest', r: p.R, q: p.q }, 5200);
    if (p.ph === 'result') { const x = p.res[p.res.length - 1]; playCut({ k: 'result', r: p.R, x, q: p.q }, 4600 + x.t.length * 550); }
    if (p.ph === 'stab') playCut({ k: 'stab', q: p.q }, 4500);
    if (p.ph === 'over') playCut({ k: 'over', q: p.q, win: p.win }, 7000);
  }

  function overlay(v) {
    if (U.ov === 'rules') return paper('คู่มือ', `${v?.p ? `<h2 style="font-size:20px">ตัวละครในเกมนี้</h2><div class="list">${[...new Set(v.p.cast)].map(r => `<div>${figure(r)}<span><b class="${ROLE[r].side}">${ROLE[r].n}${v.p.cast.filter(x => x === r).length > 1 ? ' ×' + v.p.cast.filter(x => x === r).length : ''}</b>${v.p.o.classic ? ROLE[r].d : ROLE[r].pw[1]}</span></div>`).join('')}</div><h2 style="font-size:20px">กติกา</h2>` : ''}${rules()}`);
    if (U.ov === 'log' && v) return paper('บันทึก', log(v.p));
    if (U.ov === 'who' && v) { const x = v.p.P[U.who], z = PERSONA[x.z]; return paper(esc(x.n), `<div style="display:flex;gap:16px;align-items:center">${shield(U.who).replace('class="sh ', 'style="width:72px;height:87px" class="sh ')}<div>${z ? `<b>${z[0]}</b><p>${z[1]}</p>` : `<p>${x.b ? 'บอท' : 'ผู้เล่น'}</p>`}</div></div>`); }
    if (U.ov === 'show') { const r = ROLE[U.who], l = E.ALL, i = l.indexOf(U.who); return `<div class="full" role="dialog" aria-modal="true" aria-label="${r.n}"><div class="reveal"><div class="stage">${view3('c:' + U.who, figure(U.who, 'live'))}<em class="${r.side === 'evil' ? 'e' : ''}">${r.side === 'good' ? 'ฝ่ายดี' : 'ฝ่ายร้าย'}</em><h2>${r.n}</h2></div><div class="info"><blockquote>${r.say}</blockquote><div class="power"><small>${E.ACTIVE[U.who] ? 'พลังใช้ได้ 1 ครั้งต่อเกม' : 'พลังติดตัว'}</small><b>${r.pw[0]}</b><p>${r.pw[1]}</p></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn alt" id="sh-p" data-a="show" data-v="${l[(i + 24) % 25]}">ตัวก่อนหน้า</button><button class="btn alt" id="sh-n" data-a="show" data-v="${l[(i + 1) % 25]}">ตัวถัดไป</button></div><button class="btn wide" id="b-x" data-a="close">ปิด</button></div></div></div>`; }
    if (U.ov === 'ask') return paper(S.mode === 'solo' ? 'เลิกเกมนี้?' : 'ออกจากห้อง?', `<p>${S.mode === 'solo' ? 'เกมที่เล่นค้างไว้จะหายไป' : v?.p ? 'กลับเข้ามาเล่นต่อได้ด้วยรหัสเดิมบนเครื่องนี้' : 'ที่นั่งของคุณจะว่างลง'}</p>`, '<div class="act" style="position:static;padding:0;margin:0;box-shadow:none;background:none"><div class="row2"><button class="btn alt" id="b-x" data-a="close">เล่นต่อ</button><button class="btn" id="b-out" data-a="out">ออก</button></div></div>');
    if (U.ov === 'role' && v?.pv) return roleCard(v);
    if (U.cut && v) return cutscene(v);
    return '';
  }

  function render() {
    const v = view();
    if (S.scr === 'game' && v?.p) track(v);
    if (!S.o) S.o = E.recommend(S.n);
    const html = S.scr === 'game' && v?.p ? game(v) : S.scr === 'lobby' && v?.lobby ? lobby(v) : S.scr === 'solo' ? solo() : S.scr === 'create' ? create() : S.scr === 'join' ? join() : S.scr === 'moved' ? moved() : home();
    if (last.scr !== S.scr) { $('app').replaceChildren(); last.app = null; last.scr = S.scr; scrollTo(0, 0); }
    paint('app', `<div data-k="${S.scr}">${html}</div>`);
    const o = overlay(v), had = !!last.ov;
    paint('ov', o); mount3();
    if (o && !had) $('ov').querySelector('button')?.focus({ preventScroll: true });
    document.body.style.overflow = o ? 'hidden' : '';
  }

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
    home() { S.scr = 'home'; render(); }, solo() { S.scr = 'solo'; render(); }, new() { online('create'); }, join() { online('join'); },
    n(x) { S.n = Math.min(E.MAX, Math.max(E.MIN, S.n + +x)); S.o = E.cleanOptions(S.n, S.auto ? E.recommend(S.n) : S.o); render(); },
    opt(k) { const v = view(); if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, [k]: !v.lobby.o[k] } }); else { S.auto = false; S.o = E.cleanOptions(S.n, { ...S.o, [k]: !S.o[k] }); render(); } },
    go: soloStart, create() { make(false); }, createtv() { make(true); }, enter() { enter(false); }, entertv() { enter(true); },
    resume() { const r = load('room'); if (r) { S.code = r.code; S.tv = r.tv; tell({ t: 'join', code: r.code, name: S.name, tv: r.tv }); } },
    bot() { tell({ t: 'bot' }); }, start() { tell({ t: 'start' }); }, kick(i) { tell({ t: 'kick', i: +i }); }, move(i) { tell({ t: 'move', i: +i, d: -1 }); }, sub(i) { tell({ t: 'sub', i: +i }); },
    async share() {
      const url = roomUrl();
      if (navigator.share) { try { await navigator.share({ title: 'ศึกโต๊ะกลม', text: 'เข้าห้อง ' + S.code, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); toast('คัดลอกลิงก์แล้ว'); } catch {
        const t = document.createElement('textarea'); t.value = url; document.body.append(t); t.select();
        const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'คัดลอกลิงก์แล้ว' : url);
      }
    },
    again() { if (S.mode === 'solo') { clearTimeout(botT); S.G = null; S.mode = ''; S.scr = 'solo'; resetUi(); keep(); render(); } else tell({ t: 'again' }); },
    show(r) { U.who = r; U.ov = 'show'; sfx('char', r); render(); }, hear() { const w = view(); if (S.mode !== 'solo' && !U.hear) { U.hear = true; toast('เสียงจะบอกบทบาทของคุณ ใส่หูฟังก่อน'); return render(); } U.hear = false; render(); Sound.on = true; Sound.unlock(); setTimeout(() => { Sound.on = true; Sound.play('char', w.pv.role); }, 120); }, role() { U.ov = 'role'; U.open = false; U.hear = false; render(); }, flip() { U.open = true; const w = view(); if (S.mode === 'solo') { sfx('flip'); sfx('char', w.pv.role); } else if (w.p.ph === 'reveal') sfx('flip'); /* เล่นเป็นวง: เสียงเหมือนกันทุกบทบาท และเปิดดูกลางเกมต้องเงียบ */ render(); $('ov').scrollTo?.(0, 0); }, ready() { U.ov = null; U.open = false; Sound.stop(); act('ready', 1); render(); },
    rules() { U.ov = 'rules'; render(); }, log() { U.ov = 'log'; render(); }, ask() { U.ov = 'ask'; render(); }, close() { U.ov = null; U.open = false; U.tg = []; Sound.stop(); render(); },
    out() { if (S.mode === 'net') { tell({ t: 'leave' }); leave(); } else { clearTimeout(botT); S.G = null; S.mode = ''; S.scr = 'home'; resetUi(); keep(); render(); } },
    skip: endCut, pass() { U.pass = S.G.q; soloBots(); render(); }, mode(x) { const c = x === '1', v = view(); if (S.scr === 'lobby') tell({ t: 'opt', o: { ...v.lobby.o, classic: c } }); else { S.o = E.cleanOptions(S.n, { ...E.recommend(S.n), ...S.o, classic: c }); render(); } },
    tg(x) { const i = +x, v = view(), a = E.ACTIVE[v.pv.role]; U.tg = U.tg.includes(i) ? U.tg.filter(j => j !== i) : [...U.tg, i].slice(-a.pick); render(); }, use() { if (S.mode === 'solo') sfx('use', E.ACTIVE[view().pv.role].k); act('power', U.tg); U.tg = []; },
    seat(x) {
      const v = view(), p = v.p, i = +x;
      if (p.ph === 'propose' && p.L === v.me) {
        const size = E.SIZE[p.P.length][p.R];
        if (p.ban.includes(i)) return toast(v.p.P[i].n + ' ถูกกันออกจากภารกิจนี้');
        if (U.sel.includes(i)) U.sel = U.sel.filter(j => j !== i); else if (U.sel.length < size) U.sel = [...U.sel, i]; else return toast(`ทีมนี้ใช้ ${size} คน แตะคนเดิมเพื่อเอาออกก่อน`);
        sfx('pick'); if (S.mode === 'net') tell({ t: 'draft', v: U.sel });
      } else if (p.ph === 'lady' && p.lady === v.me) { if (i !== v.me && !p.past.includes(i)) U.pick = i; else return toast('เลือกคนนี้ไม่ได้'); } else if (p.ph === 'stab' && p.as === v.me) { if (!p.ev.includes(i)) U.pick = i; } else { U.who = i; U.ov = 'who'; }
      render();
    },
    pick(x) { U.pick = +x; render(); }, team() { act('team', U.sel); }, vote() { act('vote', U.pick); }, next() { act('next'); }, look() { act('look', U.pick); }, claim(x) { act('claim', x); }, stab() { act('stab', U.pick); },
    card() { if (U.pick === 0 && E.isGood(view().pv.role)) { U.pick = null; toast('บทบาทของคุณส่งได้เฉพาะการ์ดสำเร็จ'); return render(); } act('card', U.pick); },
    say(i) { if (S.mode === 'solo') speech(0, +i); else tell({ t: 'say', i: +i }); },
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; if (b.matches('.btn,.big,.cd,.opt') && !b.closest('#ov') && b.dataset.a !== 'sound') sfx('tap'); A[b.dataset.a](b.dataset.v); });
  document.addEventListener('input', e => { if (e.target.id === 'name') { S.name = e.target.value; save('name', S.name); } if (e.target.id === 'code') U.code = e.target.value; });
  document.addEventListener('keydown', e => {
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
      if (room?.code === U.code) { S.mode = 'net'; S.code = U.code; S.tv = !!room.tv; S.scr = 'home'; connect(); render(); } else online('join');
    } else if (G && G.ph && G.ph !== 'over') { S.G = G; S.mode = 'solo'; S.scr = 'game'; render(); soloBots(); } else { if (d?.S) { S.scr = d.S.scr; S.n = d.S.n; S.o = d.S.o; } render(); }
    addEventListener('hashchange', () => { const c = (location.hash.match(/^#([A-Za-z]{4})$/) || [])[1]; if (c && c.toUpperCase() !== S.code) { U.code = c.toUpperCase(); online('join'); } });
  }
  const idle = window.requestIdleCallback || (f => setTimeout(f, 600));
  idle(() => import('./scene3d.js').then(m => { m.warm(); if (!m.ok) return; GL = m; last.ov = null; render(); }).catch(() => {}));
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ G: S.mode === 'solo' ? S.G : null, S: { scr: ['solo', 'home'].includes(S.scr) ? S.scr : 'home', n: S.n, o: S.o } }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
