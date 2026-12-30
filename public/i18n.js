// ระบบ 3 ภาษา: ไทย (ต้นฉบับในโค้ด) อังกฤษ จีน  คำแปลอยู่ใน lang/en.js และ lang/zh.js
// ทุกข้อความไทยในโค้ดครอบด้วย _t('…') หรือ _t`…`  คีย์ในพจนานุกรม = ข้อความไทยทีละท่อนระหว่างแท็ก HTML
// ในคำแปล: {0} {1} = ค่าที่แทรก  {0|card|cards} = ใส่จำนวนพร้อมคำเอกพจน์หรือพหูพจน์  ~ นำหน้า = ตัดช่องว่างหัวท้าย
const Lang = (() => {
  'use strict';
  const ALL = { th: 'ไทย', en: 'English', zh: '中文' }, TH = /[\u0E00-\u0E7F]/;
  let l = 'th'; try { const q = new URLSearchParams(location.search).get('lang'), s = ALL[q] ? q : JSON.parse(localStorage.getItem('rt.lang')); if (ALL[s]) l = s; if (ALL[q]) localStorage.setItem('rt.lang', JSON.stringify(q)); } catch {}
  const api = { l, ALL, D: null, miss: new Set(), th: l === 'th' };
  document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l;
  if (l !== 'th') document.write(`<script src="lang/${l}.js"><\/script>`);

  const RE = /\u0001(\d+)\u0002/g, slots = s => { const out = []; let i = 0; for (const m of s.matchAll(RE)) { out.push(s.slice(i, m.index), +m[1]); i = m.index + m[0].length; } out.push(s.slice(i)); return out; };
  // แปลหนึ่งท่อน: คืนรายการสลับ ข้อความ / เลขช่อง / [เลขช่อง, เอกพจน์, พหูพจน์]
  function unit(s) {
    const at = [], key = s.trim().replace(/\s+/g, ' ').replace(RE, (_, i) => { at.push(+i); return `{${at.length - 1}}`; }); let v = api.D[key];
    if (v === undefined) { api.miss.add(key); return slots(s); }
    const out = [], a = v[0] === '~' ? '' : s.match(/^\s*/)[0], b = v[0] === '~' ? '' : s.match(/\s*$/)[0]; if (v[0] === '~') v = v.slice(1); let i = 0; out.push(a);
    for (const m of v.matchAll(/\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g)) { out.push(v.slice(i, m.index), m[2] === undefined ? at[+m[1]] : [at[+m[1]], m[2], m[3]]); i = m.index + m[0].length; }
    out.push(v.slice(i), b); return out;
  }
  function plan(s) {
    if (!TH.test(s)) return slots(s);
    if (/^\s*[\w-]+="/.test(s) && !s.includes('<')) return attr(s);
    const out = []; let i = 0; for (const m of s.matchAll(/<(?!\/?b>|br>)[^>]*>/g)) { out.push(...text(s.slice(i, m.index)), ...attr(m[0])); i = m.index + m[0].length; } out.push(...text(s.slice(i))); return out;
  }
  const text = s => (TH.test(s) ? unit(s) : slots(s));
  function attr(s) { if (!TH.test(s)) return slots(s); const out = []; let i = 0; for (const m of s.matchAll(/="([^"]*)"/g)) { out.push(...slots(s.slice(i, m.index + 2)), ...text(m[1])); i = m.index + m[0].length - 1; } out.push(...slots(s.slice(i))); return out; }
  const one = new Map(), many = new WeakMap(), num = v => String(v).replace(/<[^>]*>/g, '').trim();
  const fill = (p, v) => { let r = ''; for (const x of p) r += typeof x === 'string' ? x : typeof x === 'number' ? v[x] : `${v[x[0]]} ${num(v[x[0]]) === '1' ? x[1] : x[2]}`; return r; };
  api.t = (s, ...v) => {
    if (typeof s === 'string') { if (l === 'th' || !api.D) return s; let p = one.get(s); if (p === undefined) one.set(s, p = fill(plan(s), [])); return p; }
    if (l === 'th' || !api.D) { let r = s[0]; for (let i = 0; i < v.length; i++) r += v[i] + s[i + 1]; return r; }
    let p = many.get(s); if (!p) many.set(s, p = plan(s.reduce((a, x, i) => a + (i ? `\u0001${i - 1}\u0002` : '') + x, ''))); return fill(p, v);
  };
  // เน้นคำในคำอธิบาย: จุดสำคัญ = ตัวหนา  ฝ่ายดี = หนาสีน้ำเงิน  ฝ่ายร้าย = หนาสีแดง
  // ทำเฉพาะข้อความใน p li small dd em td ที่ไม่ได้อยู่ในปุ่ม หัวข้อ ตัวหนา หรือกล่อง .plain (การ์ดลับของแต่ละคน ห้ามมีสีบอกฝ่าย)
  const MARK = {
    th: [/ฝ่ายร้าย|คนทรยศ/, /ฝ่ายดี/, /การ์ด(?:ล้มเหลว|สำเร็จ)(?:เพิ่ม| ได้ถึง)?(?: \d+(?:–\d+)? ใบ)?|\d+(?:–\d+)? (?:ใบ|ครั้งติดกัน|ครั้งติด|ครั้ง)|ทันที|เกินครึ่ง|ไม่มีผล|ใช้ไม่ได้|ผนึกไม่ได้/],
    en: [/\b[Ee]vil\b|\b[Tt]raitors?\b/, /\b[Gg]ood\b/, /(?:\d+ (?:extra )?)?\b(?:Fail|Success)(?: cards?)?\b|\b\d+(?:–\d+)? cards?\b|\bat once\b|\bonce\b|\b[Mm]ore than half\b|\b\d+ (?:teams )?in a row\b|\bno effect\b|\bcannot be sealed\b/],
    zh: [/坏人|叛徒/, /好人/, /(?:\d+ 张)?(?:失败牌|成功牌)|\d+(?:–\d+)? 张|(?:连续 )?\d+ 次|立刻|超过一半|无效|失效|无法封印/],
  }[l], HOT = new RegExp(MARK.map(r => `(${r.source})`).join('|'), 'g'), CLS = ['<b class="ke">', '<b class="kg">', '<b class="kk">'], YES = /^(p|li|small|dd|em|td)$/, NO = /^(button|h1|h2|h3|b|strong|svg|a|i|u|s|label|script|style)$/, VOID = /^(br|img|input|image|use|path|circle|rect|hr|source)$/;
  api.hl = html => {
    let yes = 0, no = 0; const st = [];
    return html.replace(/<(\/?)([a-zA-Z][\w-]*)([^>]*)>|[^<]+/g, (m, end, tag, rest) => {
      if (!tag) return yes && !no ? m.replace(HOT, (x, a, b) => CLS[a ? 0 : b ? 1 : 2] + x + '</b>') : m;
      tag = tag.toLowerCase(); if (VOID.test(tag) || rest.endsWith('/')) return m;
      if (end) { for (let k = st.length - 1; k >= 0; k--) if (st[k][0] === tag) { for (const x of st.splice(k)) { yes -= x[1]; no -= x[2]; } break; } return m; }
      const y = YES.test(tag) ? 1 : 0, n = NO.test(tag) || /class="[^"]*\bplain\b/.test(rest) ? 1 : 0; st.push([tag, y, n]); yes += y; no += n; return m;
    });
  };
  // เปลี่ยนภาษา = จำไว้แล้วโหลดหน้าใหม่ (เกมที่ค้างอยู่กลับมาเองเหมือนตอนรีเฟรช)
  api.set = k => { if (!ALL[k] || k === l) return; try { localStorage.setItem('rt.lang', JSON.stringify(k)); } catch {} const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u.href); };
  return api;
})(), _t = Lang.t;
