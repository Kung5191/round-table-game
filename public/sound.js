// เสียงเอฟเฟกต์ทั้งหมด สังเคราะห์สดในเบราว์เซอร์ ไม่มีไฟล์เสียง
// กติกาสำคัญ: ห้ามมีเสียงที่ต่างกันตามบทบาทหรือการกระทำลับ เพราะผู้เล่นนั่งอยู่ด้วยกัน
const Sound = (() => {
  'use strict';

  // ---------- เครื่องดนตรี ----------
  function kit(c, bus, wet, T, m = 1) {
    const L = d => (d > .8 ? d * m : d);
    const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const send = (n, w) => { n.connect(bus); if (w) { const s = c.createGain(); s.gain.value = w; n.connect(s); s.connect(wet); } };
    const len = Math.ceil(c.sampleRate * 2), nb = kit.noise && kit.noise.sampleRate === c.sampleRate ? kit.noise : c.createBuffer(1, len, c.sampleRate);
    if (kit.noise !== nb) { const x = nb.getChannelData(0); let s = 7; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; x[i] = s / 1073741823 - 1; } kit.noise = nb; }
    const K = {
      at: (d, m = 1) => kit(c, bus, wet, T + d, m), // เครื่องดนตรีชุดเดิม เริ่มช้าลง d วินาที และยืดจังหวะ m เท่า
      loud: g => { const b = c.createGain(); b.gain.value = g; b.connect(bus); return kit(c, b, wet, T, m); }, // วงเดิมแต่ดังขึ้นหรือเบาลง
      osc(w, f, t, d, v, { to, a = .005, wet: r = 0, det = 0 } = {}) {
        const o = c.createOscillator(), g = c.createGain(); t = T + t * m; d = L(d);
        o.type = w; o.frequency.setValueAtTime(f, t); o.detune.value = det; if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d);
        env(g, t, a, d, v); o.connect(g); send(g, r); o.start(t); o.stop(t + a + d + .05);
      },
      hiss(k, f, t, d, v, { to, q = 1, a = .005, wet: r = 0 } = {}) {
        const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); t = T + t * m; d = L(d);
        s.buffer = nb; s.loop = true; b.type = k; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d);
        env(g, t, a, d, v); s.connect(b); b.connect(g); send(g, r); s.start(t, (t * 7.3) % 1.5); s.stop(t + a + d + .05);
      },
      bell(f, t, v, d = 1.4) { [[1, 1, 1], [2.01, .5, .7], [2.76, .32, .5], [5.4, .14, .25]].forEach(([m, g, l]) => K.osc('sine', f * m, t, d * l, v * g, { wet: .5 })); },
      horn(f, t, d, v) {
        const at = T + t * m, g = c.createGain(), b = c.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = .8;
        b.frequency.setValueAtTime(f * 1.5, at); b.frequency.linearRampToValueAtTime(f * 6, at + .09); b.frequency.linearRampToValueAtTime(f * 2.6, at + d);
        g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + .05); g.gain.setValueAtTime(v, at + Math.max(.06, d - .12)); g.gain.linearRampToValueAtTime(.0001, at + d + .12);
        [-6, 6].forEach(x => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = x; o.connect(b); o.start(at); o.stop(at + d + .2); });
        b.connect(g); send(g, .35);
      },
      drum(t, v, f = 62) { K.osc('sine', f * 2.4, t, .34, v, { to: f, wet: .15 }); K.hiss('lowpass', 900, t, .05, v * .5); },
      pad(list, t, d, v, a = .5) { list.forEach((f, i) => { K.osc('triangle', f, t, d, v, { a, wet: .6, det: i % 2 ? 5 : -5 }); K.osc('sine', f * 2, t, d, v * .35, { a, wet: .6 }); }); },
      sparkle(t, n, v, base = 1175) { [0, 7, 3, 10, 5, 12, 8, 15].slice(0, n).forEach((s, i) => K.bell(base * 2 ** (s / 12), t + i * .085, v, .6)); },
      clang(t, v) { [2093, 2637, 3322, 4434].forEach((f, i) => K.osc('triangle', f, t, .5 - i * .07, v / (i + 1), { wet: .4 })); K.hiss('highpass', 4000, t, .08, v); },
      fanfare(t, v) { [[261.6, 0, .16], [329.6, .17, .16], [392, .34, .16]].forEach(([f, s, d]) => K.horn(f, t + s, d, v)); [261.6, 329.6, 392, 523.3].forEach(f => K.horn(f, t + .52, .95, v * .62)); K.hiss('highpass', 5200, t + .52, 1.3, v * .3, { wet: .4 }); K.sparkle(t + .62, 6, v * .16); K.drum(t + .52, v * 1.3); },
      doom(t, v) { K.osc('sine', 96, t, 1.7, v * 1.5, { to: 30, wet: .3 }); K.hiss('lowpass', 1500, t, 1.2, v * .8, { to: 120, wet: .4 }); [[220, 0], [207.7, .22], [155.6, .48]].forEach(([f, s]) => K.horn(f, t + s, s ? .5 : .2, v * .6)); [110, 116.5].forEach(f => K.osc('sawtooth', f, t + .5, 1.3, v * .22, { to: f * .94, wet: .4 })); },
      pluck(list, t, gap, v, d = .7) { list.forEach((f, i) => { K.osc('triangle', f, t + i * gap, d, v, { wet: .5 }); K.osc('sine', f * 2, t + i * gap, d * .5, v * .4, { wet: .4 }); }); },
      bubbles(t, n, v) { for (let i = 0; i < n; i++) { const f = 380 + ((i * 137) % 420); K.osc('sine', f, t + i * .13 + (i % 3) * .03, .1, v, { to: f * 2.1, wet: .3 }); } },
      crackle(t, d, v) { v *= 1.9; K.hiss('lowpass', 620, t, d, v * .8, { to: 380, a: .15 }); for (let i = 0; i < d * 14; i++) K.hiss('bandpass', 1700 + (i * 613) % 2400, t + ((i * .618) % 1) * d, .018, v * (.6 + (i % 3) * .4), { q: 2 }); },
      jingle(t, n, v, f = 3200) { for (let i = 0; i < n; i++) { const x = f + (i * 419) % 1500; K.osc('sine', x, t + i * .07, .16, v, { wet: .25 }); K.osc('sine', x * 1.48, t + i * .07, .09, v * .6); } },
      laugh(t, f, n, v) { v *= 2.6; for (let i = 0; i < n; i++) { const x = f * (1 - i * .035), s = t + i * .17; K.osc('sawtooth', x, s, .1, v * .35, { to: x * .8, a: .015 }); K.hiss('bandpass', 760, s, .1, v, { q: 5, a: .015 }); K.hiss('bandpass', 1250, s, .09, v * .6, { q: 6, a: .015 }); } },
      whisper(t, n, v) { v *= 2.6; for (let i = 0; i < n; i++) K.hiss('bandpass', [2100, 3300, 1600, 2700][i % 4], t + i * .13 + (i % 3) * .04, .09, v, { to: [2800, 2300, 2400, 3600][i % 4], q: 3, a: .03, wet: .5 }); },
      swing(t, v) { K.hiss('bandpass', 700, t, .22, v, { to: 3400, q: 1.6, a: .07, wet: .2 }); },
      thunder(t, v) { K.hiss('highpass', 1800, t, .12, v * .7); K.hiss('lowpass', 900, t + .03, 1.7, v * 1.3, { to: 90, wet: .4 }); K.osc('sine', 64, t + .03, 1.2, v, { to: 32 }); },
      wind(t, d, v, f = 420) { K.hiss('bandpass', f, t, d, v, { to: f * 1.9, q: 3, a: d * .4, wet: .4 }); },
      splash(t, v) { K.hiss('bandpass', 1500, t, .5, v, { to: 420, q: .7, wet: .3 }); K.bubbles(t + .15, 7, v * .4); },
    };
    return K;
  }

  // จังหวะเปิดผล: คนเยอะเปิดเร็วขึ้น (ใช้ร่วมกับภาพใน app.js)
  const beat = n => (n > 15 ? .05 : .09), per = n => (n > 7 ? .42 : .8);

  // ---------- เสียงแต่ละแบบ (ค่าที่คืนคือความยาวโดยประมาณ) ----------
  const S = {
    tap: k => { k.osc('sine', 620, 0, .05, .42, { to: 480 }); },
    tick: k => { k.osc('triangle', 1250, 0, .045, .4); },
    pick: k => { k.osc('sine', 392, 0, .09, .46, { to: 523 }); k.hiss('bandpass', 1800, 0, .03, .2); },
    say: (k, i = 0) => { const z = [1, .75, 1.12, .84, 1.26, .94, 1.34, 1.19, .89, 1.5][i] || 1; k.osc('sine', 480 * z, 0, .06, .4, { to: 720 * z }); k.osc('sine', 640 * z, .08, .07, .38, { to: 900 * z }); if (i === 4) for (const t of [.2, .31, .42]) k.osc('sine', 760, t, .05, .3, { to: 620 }); if (i === 6 || i === 9) k.osc('triangle', 1280, .17, .16, .22, { to: 1920 }); },
    join: k => { k.bell(784, 0, .2, .7); k.bell(1175, .1, .18, .9); },
    gong: k => { k.bell(131, 0, .42, 3); k.bell(196, .02, .16, 2.4); k.hiss('bandpass', 700, 0, .7, .12, { a: .02, wet: .5 }); },
    // เปิดการ์ดบทบาท: เหมือนกันทุกตัวละคร
    flip: k => { k.hiss('bandpass', 700, 0, .24, .5, { to: 4200, q: .9, a: .03 }); k.drum(.26, .3, 80); k.pad([293.7, 440, 587.3], .3, 1.7, .075, .35); k.sparkle(.5, 5, .07); },
    knock: k => { [0, .17].forEach(t => { k.osc('triangle', 210, t, .09, .5, { to: 120 }); k.hiss('lowpass', 1400, t, .04, .4); }); },
    march: k => { [0, .24, .48, .72].forEach((t, i) => k.drum(t, .34 + i * .05, 58)); k.hiss('lowpass', 500, .1, .8, .08, { a: .2 }); },
    toll: k => { [0, 1.1].forEach(t => k.bell(174.6, t, .36, 1.9)); },
    mirror: k => { k.hiss('bandpass', 1200, 0, .8, .26, { to: 5200, q: 2, a: .2, wet: .6 }); k.sparkle(.15, 8, .16, 988); },
    // จังหวะพลัง และฉากเรื่องราว (ทุกเครื่องเหมือนกัน ไม่เกี่ยวกับบทบาท)
    hush: k => { k.wind(0, 1.4, .16, 300); k.bell(293.7, .1, .16, 2.2); k.bell(440, .35, .1, 2); },
    story(k, i) {
      [() => { k.crackle(0, 5.5, .16); k.horn(98, .3, 1.8, .2); k.horn(116.5, 2.2, 1.6, .18); [.4, 1.4, 2.4, 3.4].forEach(t => k.drum(t, .5, 44)); },
        () => { k.wind(0, 5, .24, 360); k.pluck([293.7, 349.2, 440, 523.3, 440, 349.2, 293.7], .8, .5, .17, 1.2); },
        () => { k.splash(.3, .35); k.pad([261.6, 392, 523.3], .6, 4.2, .07, 1); k.sparkle(1.4, 8, .09); k.horn(261.6, 2.4, .5, .16); k.horn(392, 3, 1.4, .17); },
        () => { k.fanfare(.3, .15); k.pluck([392, 493.9, 587.3, 740, 587.3, 493.9], 2.6, .3, .15, .9); },
        () => { k.thunder(.3, .5); k.pad([146.8, 174.6, 220], .8, 4.6, .08, 1.2); [[220, 207.7], [277.2, 261.6]].forEach(([a, b], j) => k.osc('triangle', a, 2 + j * .1, 2.6, .1, { to: b, a: .5, wet: .6 })); },
        () => { for (let j = 0; j < 6; j++) { k.drum(.4 + j * .9, .55, 40); k.drum(.62 + j * .9, .36, 38); } k.whisper(1.2, 9, .16); k.wind(0, 5, .12, 260); },
        () => { k.osc('sine', 392, .3, 2.6, .16, { to: 98, wet: .6 }); k.splash(1.2, .5); k.bubbles(1.8, 9, .1); [2.6, 4].forEach(t => k.bell(174.6, t, .26, 2.4)); },
        () => { S.nest(k, 2); k.whisper(4.4, 8, .1); k.jingle(5, 8, .04, 1800); },
        () => { k.pad([196, 293.7, 392], .2, 5, .07, 1); [.4, 1.2, 2, 2.8].forEach((t, j) => k.drum(t, .3 + j * .1, 60)); k.bell(587.3, 3.6, .16, 2.4); }][i]?.();
    },
    // หนังเปิดเกม: l = [[ฉาก, วินาทีที่เริ่ม, ความยาว, ยืดจังหวะกี่เท่า], ...] กลองเร่งขึ้นเรื่อย ๆ จนดาบพ้นน้ำ
    film(k, l) {
      const end = l[l.length - 1][1], CUE = {
        light: x => { x.wind(0, 3, .3, 380); x.thunder(.5, .55); [0, 1.4].forEach(t => x.hiss('lowpass', 420, t, 1.4, .3, { to: 900, a: .6, wet: .3 })); x.horn(98, 1.9, .9, .2); },
        bridge: x => { for (let i = 0; i < 9; i++) x.osc('triangle', i % 2 ? 150 : 185, .1 + i * .19, .05, .2); [.7, 1.15, 1.5].forEach(t => x.hiss('bandpass', 1300, t, .06, .4, { q: 1.3 })); x.wind(0, 1.8, .16); },
        letter: x => { x.crackle(0, 1.5, .1); [.72, .95].forEach(t => { x.osc('sawtooth', 620, t, .13, .1, { to: 430, a: .02, wet: .5 }); x.hiss('bandpass', 1500, t, .13, .2, { q: 4, a: .02, wet: .5 }); }); },
        forest: x => { x.wind(0, 1.8, .2, 460); [[587.3, .2], [698.5, .55], [523.3, 1]].forEach(([f, t]) => x.osc('sine', f, t, .3, .14, { a: .05, wet: .7 })); },
        tunnel: x => { for (let i = 0; i < 5; i++) x.osc('square', 1500 + (i % 3) * 370, .5 + i * .06, .04, .05, { wet: .3 }); x.drum(.87, .95, 36); x.clang(.87, .34); x.splash(1, .25); },
        bell: x => { [.35, 1.5].forEach(t => { x.bell(146.8, t, .5, 2.4); x.bell(293.7, t, .16, 1.8); }); for (let i = 0; i < 9; i++) x.hiss('bandpass', 900, .3 + i * .16, .06, .22, { to: 1700, a: .02 }); },
        dragon: x => { x.crackle(0, 2, .26); [55, 58.3].forEach(f => x.osc('sawtooth', f, 1.1, 1, .26, { to: f * 1.6, a: .2, wet: .5 })); x.hiss('lowpass', 500, 1.1, 1, .5, { to: 2000, a: .25 }); },
        gate: x => { x.osc('sawtooth', 58, .3, 1.4, .17, { to: 88, a: .2 }); for (let i = 0; i < 9; i++) x.hiss('highpass', 2800, .3 + i * .14, .035, .2); x.drum(.35, .6, 44); [1.2, 1.45, 1.7].forEach(t => x.drum(t, .5, 52)); },
        throne: x => { [0, .45, .9, 1.35].forEach(t => x.osc('triangle', 128, t + .1, .1, .2, { to: 104, wet: .7 })); x.pad([146.8, 220, 261.6], 0, 1.7, .06, .4); x.whisper(.5, 6, .12); },
        faces: x => { for (let i = 0; i < 5; i++) { x.swing(.05 + i * .11, .3); x.drum(.24 + i * .11, .5, 58); } x.drum(1.62, .9, 40); [220, 233].forEach(f => x.osc('triangle', f, 1.6, .9, .1, { to: f * .94, a: .05, wet: .7 })); },
        lake: x => { x.hiss('lowpass', 500, .1, 2, .28, { to: 2200, a: 1.2, wet: .5 }); x.splash(.5, .35); x.pad([261.6, 392, 523.3], .5, 4, .085, 1); x.sparkle(1.1, 8, .11, 1046); x.bell(523.3, 1.75, .34, 2.6); x.bell(261.6, 1.75, .3, 2.8); x.drum(1.75, .8, 48); x.fanfare(2.3, .19); x.sparkle(3.2, 8, .07, 1568); },
      };
      k.pad([73.4, 110], 0, end, .06, 3);
      l.forEach(([n, t, d, m = 1], i) => {
        if (i) { k.hiss('bandpass', 420, t - .1, .6, .26, { to: 2600, q: 1, a: .4, wet: .4 }); k.drum(t + .3, .6, 44); }
        CUE[n]?.(k.at(t, m));
        if (n !== 'lake') { const st = i < 2 ? 1.2 : i < 6 ? .8 : .5, v = .16 + .26 * t / end; for (let x = .8; x < d - .1; x += st) k.drum(t + x, v * (Math.round(x / st) % 2 ? .7 : 1), 58); }
      });
      k.hiss('bandpass', 300, end - 2.2, 2.2, .26, { to: 5000, q: 1.4, a: 1.9 });
    },
    // เผยจุดหมายบนแมพ: กล้องพุ่งไป แล้วหมุดปักลง
    see(k) { k.hiss('bandpass', 300, .45, 1.5, .3, { to: 2400, q: 1.2, a: .8, wet: .4 }); k.pad([146.8, 220, 293.7], 0, 3, .06, .8); k.drum(1.62, .85, 44); k.bell(587.3, 1.64, .28, 1.6); k.bell(880, 1.76, .16, 1.4); k.sparkle(1.9, 6, .07, 1175); k.hiss('bandpass', 600, 2.5, .9, .22, { to: 3200, a: .5, wet: .3 }); },
    // ทีมเดินทางบนแมพ: P = เวลาจาก Trek.plan  เสียงเท้าเกราะตรงกับจังหวะก้าว กลองเร่งขึ้นเรื่อย ๆ
    trek(k, P) {
      const st = 1 / (P.f * 2), beat = st * 2, B = [98, 98, 116.5, 110], stop = P.end + .35;
      for (let i = 0; i < Math.min(P.n, 9); i++) { const t = .5 + i * .09; k.drum(t, .34, 74); k.jingle(t + .01, 3, .05, 2600); }
      k.horn(196, 1.12, .16, .2); k.horn(293.7, 1.32, .5, .2); k.horn(392, 1.32, .5, .1); k.wind(0, Math.min(8, stop), .12, 380);
      for (let t = P.GO, i = 0; t < stop; t += st, i++) { if (P.jumps.some(([a, b]) => t > a && t < b + .1)) continue; const v = .8 + .2 * (i % 2); k.hiss('lowpass', i % 2 ? 420 : 340, t, .045, .34 * v); k.hiss('highpass', 5200, t + .012, .03, .055 * v); k.osc('triangle', i % 2 ? 1900 : 2250, t + .012, .035, .028, { wet: .2 }); }
      for (let t = P.GO, i = 0; t < P.end; t += beat, i++) { const u = (t - P.GO) / P.walk, v = .22 + .4 * u; k.drum(t, v, 52); if (u > .3) k.drum(t + beat * .5, v * .5, 66); if (u > .62) { k.drum(t + beat * .25, v * .4, 74); k.drum(t + beat * .75, v * .45, 74); } k.osc('sawtooth', B[(i >> 1) % 4], t, beat * .42, .055 + .03 * u, { a: .01 }); k.osc('triangle', B[(i >> 1) % 4] / 2, t, beat * .7, .16, { a: .01 }); }
      k.thunder(P.flash + .05, .85); [220, 233].forEach(f => k.osc('sawtooth', f, P.flash + .06, .5, .05, { a: .01, wet: .5 }));
      for (let i = 0; i < 8; i++) k.hiss('bandpass', 1100, P.GO + P.walk * .22 + .3 + i * .11, .05, .13, { to: 1900, a: .02 });
      P.jumps.forEach(([a, b]) => { k.hiss('bandpass', 500, a, b - a, .3, { to: 1700, q: 1.3, a: (b - a) * .4 }); k.drum(b + .02, .9, 46); k.jingle(b + .03, 5, .06, 2400); });
      k.horn(261.6, P.end + .4, .14, .17); k.horn(329.6, P.end + .55, .14, .17); k.horn(392, P.end + .7, .5, .18); k.drum(P.end + .7, .6, 52); k.sparkle(P.end + .75, 6, .07, 1047); AIR[P.r] && AIR[P.r](k.at(P.end - 1.2, .34));
      k.hiss('bandpass', 400, P.iris - .05, .7, .34, { to: 2800, q: 1.1, a: .55, wet: .3 }); k.drum(P.iris + .66, .95, 38);
    },
    // เปิดผลโหวตทีละเหรียญ: a = {y: [true/false ตามที่นั่ง], ok}
    votes(k, a) {
      const b = beat(a.y.length);
      a.y.forEach((y, i) => { k.osc('sine', y ? 700 : 300, .12 + i * b, .07, .26, { to: y ? 960 : 210 }); k.hiss('bandpass', y ? 2600 : 900, .12 + i * b, .025, .14); });
      const t = .3 + a.y.length * b;
      if (a.x3) { k.drum(t - .06, .8, 74); k.bell(523.3, t - .04, .16, .8); }
      if (a.c) k.hiss('bandpass', 900, t - .2, .5, .2, { to: 300, q: 3, wet: .5 });
      if (a.ok) { k.horn(293.7, t, .13, .2); [392, 493.9, 587.3].forEach(f => k.horn(f, t + .16, .4, .14)); } else { k.horn(293.7, t, .15, .2); [220, 261.6].forEach(f => k.horn(f, t + .18, .42, .17)); }
    },
    // ฉากเปิดภารกิจ r = ลำดับฉากใน Art.QUEST (0–9)
    quest(k, r) {
      k.horn(196, .1, .35, .22); k.horn(261.6, .5, 1.1, .2); k.horn(392, .5, 1.1, .11); k.drum(.5, .4);
      if (r === 0) { [0, 1.7].forEach(t => k.hiss('lowpass', 420, t, 1.6, .3, { to: 900, a: .8, wet: .3 })); k.horn(98, 1.9, 1.2, .2); }
      if (r === 1) { k.wind(0, 2.8, .3); for (let i = 0; i < 9; i++) k.osc('triangle', i % 2 ? 150 : 185, 1.1 + i * .17, .05, .14); [1.9, 2.3].forEach(t => { k.osc('sine', 1900, t, .1, .05, { to: 2700, wet: .5 }); k.osc('sine', 2300, t + .13, .1, .045, { to: 1700, wet: .5 }); }); [1.2, 1.55, 2.1, 2.5].forEach(t => k.osc('sawtooth', 74, t, .2, .1, { to: 98 })); }
      if (r === 2) { for (let i = 0; i < 11; i++) k.hiss('bandpass', 900, .3 + i * .23, .1, .2, { to: 420, q: 1.2, a: .03 }); k.sparkle(1.8, 4, .07); }
      if (r === 3) { k.wind(0, 3, .2, 420); [[587.3, 1], [698.5, 1.35], [523.3, 2.1]].forEach(([f, t]) => k.osc('sine', f, t, .3, .12, { a: .05, wet: .7 })); k.sparkle(1.6, 7, .07, 1174); for (let i = 0; i < 7; i++) k.osc('sine', 4300, .8 + i * .3, .05, .025); }
      if (r === 4) { [.9, 1.5, 1.75, 2.4, 2.85].forEach((t, i) => k.osc('sine', 900 + (i % 3) * 260, t, .07, .16, { to: 500, wet: .9 })); k.hiss('lowpass', 420, .3, 2.8, .2, { to: 700, a: .8, wet: .6 }); k.crackle(.6, 2.2, .08); k.osc('sawtooth', 88, 2.2, .7, .08, { to: 74, a: .15, wet: .6 }); }
      if (r === 5) { k.wind(0, 3, .24, 380); for (let i = 0; i < 10; i++) k.hiss('bandpass', 1400, .9 + i * .09, .05, .16, { to: 900, q: 1.1 }); [1.9, 2.7].forEach(t => k.osc('triangle', 130, t, .12, .1, { to: 118, wet: .5 })); }
      if (r === 6) { k.crackle(.2, 3, .2); [1, 2.3].forEach(t => k.hiss('lowpass', 240, t, 1.1, .5, { to: 420, a: .5, wet: .5 })); k.osc('sawtooth', 46, 1.1, 1.8, .13, { to: 42, a: .6, wet: .4 }); }
      if (r === 8) { k.crackle(.3, 2.8, .18); k.pad([146.8, 220, 261.6], .7, 2.6, .06, 1); k.bell(220, 1.6, .16, 2.2); }
      if (r === 7) { k.crackle(.6, 2.2, .1); for (let i = 0; i < 10; i++) { k.osc('square', 1500 + (i % 3) * 370, 1 + i * .15, .05, .045, { wet: .3 }); k.hiss('highpass', 3000, 1 + i * .15, .04, .1); } k.drum(2.6, .55, 46); }
      if (r === 9) { k.pad([261.6, 392, 523.3], .8, 2.4, .06, 1); k.sparkle(1.3, 8, .075); k.hiss('lowpass', 500, .4, 2.4, .2, { a: 1, wet: .4 }); }
    },
    // เปิดการ์ดภารกิจ: x = {t: ทีม, f: จำนวนล้มเหลว, ok, h: ถูกหมอกบัง} จังหวะตรงกับภาพ
    cards(k0, x) {
      if (x.duel) k0 = k0.loud(.8); const k = x.lead ? k0.at(x.lead) : k0;
      // เปิดการ์ดกลางทางก่อน แล้วค่อยนับการ์ดภารกิจ
      (x.at || []).forEach((t, i) => { const c = x.rd.c[i]; ROAD[x.rd.off?.[i] ? 'off' : c.replace(/\d$/, '')](k0.at(t), x.rd.will); });
      const n = x.t.length, step = per(n), end = .6 + n * step + .5;
      for (let t = 0, i = 0; t < end - .15; t += .085, i++) k.drum(t, .05 + .13 * (t / end) ** 1.6, 70);
      if (x.h) k.hiss('bandpass', 380, .3, end - .5, .22, { to: 1100, q: 1.4, a: .6, wet: .6 });
      else for (let i = 0; i < n; i++) {
        const t = .6 + i * step + .24;
        k.hiss('bandpass', 1300, t - .2, .14, .26, { to: 3200, a: .02 });
        if (x.duel) FOE[x.duel.ev[i]]?.(k, t + .08, x.duel.w);
        if (i < n - x.f) k.bell(659.3 * 2 ** ([0, 2, 4, 7, 9, 12, 14][i % 7] / 12), t, .2, .7); else { k.drum(t, .8, 48); k.osc('sawtooth', 116.5, t, .5, .2, { to: 92, wet: .3 }); k.osc('sawtooth', 123.5, t, .5, .18, { to: 96, wet: .3 }); }
      }
      // ไล่เสียงขึ้นก่อนรู้ผล เงียบชั่วอึดใจ แล้วกระแทก
      { const up = Math.min(2.2, end - .2); k.hiss('bandpass', 260, end - up, up - .12, .3, { to: 5200, q: 1.5, a: up * .85, wet: .3 }); k.osc('sawtooth', 98, end - up, up - .12, .06, { to: 392, a: up * .8, wet: .4 }); k.osc('sine', 60, end, 1.1, x.ok ? .7 : .42, { to: 30 }); k.hiss('lowpass', 2600, end, .5, x.ok ? .5 : .34, { to: 140, wet: .5 }); }
      if (x.duel) { const M = new Set(); x.duel.who.forEach((a, j) => { if (!a) return; MOVE[a[2]](k, .6 + a[0] * step + .32 + a[1], 1); if (x.ok && !M.has(a[2])) { M.add(a[2]); MOVE[a[2]](k, end + j % 4 * .05, .7); } }); if (x.ok) { k.osc('sawtooth', 130, end + .08, .9, .16, { to: 38, wet: .5 }); k.hiss('bandpass', 900, end + .1, .9, .3, { to: 160, q: 1.2, wet: .5 }); } else growl(k, end - .3, .5); }
      if (x.ok) k.fanfare(end + (x.duel ? .3 : 0), .24); else k.doom(end, .36);
      if (END[x.r]) END[x.r][x.ok ? 0 : 1](k, end + (x.ok ? 1.25 : .9));
      if (x.p) { k.bell(1568, end - .1, .2, 1.6); k.bell(2093, end, .16, 1.6); }
    },
    // บรรยากาศของแต่ละสถานที่ระหว่างรอทีมส่งการ์ด ยาว 10 วินาที เล่นวน  a = {r: ลำดับฉาก, n: วนมาแล้วกี่รอบ} หัวใจเต้นเร็วขึ้นทุกรอบ
    amb(k, a) {
      AIR[a.r] && AIR[a.r](k.loud(a.r === 0 || a.r === 5 ? 1.2 : 1.9)); const st = Math.max(.62, 1.12 - a.n * .1), v = Math.min(.46, .2 + a.n * .05);
      for (let t = .1; t < 9.7; t += st) { k.drum(t, v, 44); k.drum(t + .19, v * .62, 41); }
      const D = [73.4, 73.4, 77.8, 69.3]; for (let i = 0; i < 4; i++) { k.osc('sawtooth', D[i], i * 2.5, 2.3, .035 + .006 * Math.min(4, a.n), { a: .5, wet: .4 }); k.osc('sine', D[i], i * 2.5, 2.4, .12, { a: .5 }); }
      if (a.n > 0) for (let i = 0; i < 10; i++) k.osc('square', i % 2 ? 1180 : 1480, i + .55, .02, .035, { wet: .3 });
    },
    // ทุกคนหันมาคุยกันตอนผู้นำเริ่มเลือกทีม และเปิดร้านค้า
    council(k) { k.drum(0, .5, 60); k.drum(.24, .34, 60); k.whisper(.25, 11, .1); k.pad([146.8, 174.6, 220], .1, 1.6, .05, .4); },
    shop(k) { k.jingle(0, 5, .05, 2400); k.pluck([293.7, 440, 587.3, 440, 698.5, 587.3], .12, .16, .15, .6); k.drum(.12, .3, 92); k.drum(.44, .22, 92); k.drum(.76, .3, 92); k.whisper(.5, 6, .06); k.bell(1174, 1.12, .12, 1); },
    lay(k) { k.hiss('bandpass', 900, 0, .2, .4, { to: 3000, a: .02 }); k.drum(.2, .5, 84); k.hiss('lowpass', 900, .2, .08, .35); k.osc('sine', 330, .24, .5, .09, { to: 247, wet: .7 }); },
    // จั่วการ์ด (gold = ได้สมบัติ) และหีบสมบัติเปิด
    // ปากทางดินแดนสัตว์เทพ / วิ่งแย่งกันเข้า a = {n: กี่คน, r: ภารกิจ} / ผลจากรัง 0 ว่าง 1 ได้ไข่ 2 วิวัฒนาการ
    land(k) { k.pad([174.6, 261.6, 349.2], 0, 3.2, .06, 1); k.osc('sine', 87.3, 0, 3, .2, { a: .9 }); [.6, 1.5, 2.4].forEach(t => { k.drum(t, .4, 42); k.drum(t + .2, .28, 40); }); k.sparkle(1, 8, .06, 1046); k.hiss('lowpass', 300, .2, 2.4, .3, { to: 700, a: 1, wet: .5 }); },
    race(k, a) {
      for (let t = .25, i = 0; t < 3.1; t += .072, i++) { k.hiss('lowpass', 360 + i % 3 * 90, t, .04, .22 + .05 * Math.min(4, a.n)); if (i % 2) k.hiss('highpass', 5200, t + .02, .025, .05); }
      const B = [146.8, 146.8, 174.6, 164.8, 146.8, 196, 174.6, 220]; for (let i = 0; i < 22; i++) { const t = .2 + i * .13; k.drum(t, i % 4 ? .24 : .55, i % 4 ? 78 : 50); k.osc('sawtooth', B[(i >> 1) % 8], t, .1, .05 + .0015 * i, { a: .008 }); }
      [.9, 1.5, 2.2, 2.7].forEach((t, i) => { k.hiss('bandpass', 700 + i * 160, t, .12, .3, { q: 3, to: 420 }); k.clang(t + .04, .09); });
      k.hiss('bandpass', 300, 1.7, 1.4, .4, { to: 3600, q: 1.2, a: 1.1, wet: .4 }); k.horn(293.7, 2.75, .14, .16); k.horn(392, 2.92, .2, .18);
      k.hiss('bandpass', 600, 3.1, .5, .5, { to: 4800, a: .1, wet: .5 }); k.sparkle(3.5, 8, .11, 1174); k.pad([293.7, 440, 587.3], 3.55, 1.8, .08, .1); if (a.n > 1) { k.drum(3.85, .95, 40); k.hiss('lowpass', 900, 3.85, .3, .6, { to: 160 }); k.jingle(3.9, 7, .06, 1900); [0, .16, .3].forEach((s, i) => k.osc('triangle', 330 - i * 60, 4.05 + s, .12, .12, { to: 240 - i * 50 })); }
    },
    nest(k, w) {
      [0, .24, .9, 1.14].forEach((t, i) => k.drum(t, i % 2 ? .3 : .5, 42)); k.pad([130.8, 196], 0, 1.7, .06, .5);
      if (!w) { k.wind(.6, 2.6, .3, 300); [392, 349.2, 311.1, 261.6].forEach((f, i) => k.osc('sine', f, 1.6 + i * .34, .5, .14, { to: f * .96, wet: .7 })); return; }
      [1.1, 1.3, 1.45].forEach((t, i) => { k.hiss('highpass', 2200, t, .03, .4); k.osc('square', 520 + i * 160, t, .03, .09, { wet: .4 }); }); k.hiss('bandpass', 400, .9, .8, .4, { to: 5200, a: .7, wet: .4 }); k.osc('sine', 60, 1.7, .9, .55, { to: 30 }); k.pad([261.6, 329.6, 392, 523.3], 1.7, 2.6, .09, .1); k.sparkle(1.8, 8, .12, 1046); k.horn(392, 1.75, .2, .15); k.horn(523.3, 1.98, .8, .17);
      if (w > 1) { k.osc('sawtooth', 73, 2.3, 1.7, .2, { to: 118, a: .3, wet: .6 }); k.hiss('lowpass', 420, 2.3, 1.6, .8, { to: 1300, a: .3, wet: .5 }); k.thunder(2.2, .5); k.sparkle(3.1, 8, .1, 1568); }
    },
    draw(k, gold) { if (gold > 1) return S.nest(k, gold - 1); for (let i = 0; i < 3; i++) k.hiss('bandpass', 1200 + i * 500, i * .09, .12, .24, { to: 3600, a: .02 }); k.bell(659, .3, .16, .8); k.bell(988, .4, .12, .8); if (gold) { k.sparkle(.45, 8, .09, 1175); k.pad([392, 494, 587], .35, 1.1, .07, .2); } },
    coin(k) { k.jingle(0, 9, .06, 2800); k.bell(1318, .12, .14, .7); k.bell(1760, .24, .12, .8); k.drum(.3, .25, 90); },
    chest(k) { [.42, .56, .68].forEach(t => { k.drum(t, .4, 88); k.clang(t, .07); }); k.osc('sawtooth', 150, .85, .35, .1, { to: 320, a: .1 }); k.hiss('bandpass', 700, .85, .8, .34, { to: 4200, a: .12, wet: .4 }); k.sparkle(1.05, 8, .1, 1046); k.pad([261.6, 329.6, 392, 523.3], 1, 1.8, .08, .15); k.horn(392, 1.05, .18, .16); k.horn(523.3, 1.26, .7, .18); k.jingle(1.3, 14, .035, 3000); },
    // พลังที่ทุกคนเห็นผล
    power(k, kind) {
      k.hiss('bandpass', 280, 0, .7, .42, { to: 2900, q: 1.1, a: .12, wet: .5 });
      if (kind === 'ban') k.clang(.62, .2); else if (kind === 'curse') { [146.8, 155.6, 220].forEach(f => k.osc('sawtooth', f, .55, 1.3, .1, { to: f * .84, a: .08, wet: .5 })); k.bell(233, .6, .2, 1.6); } else { k.horn(293.7, .55, .16, .2); k.horn(440, .75, .55, .2); }
      k.sparkle(.7, 5, .06);
    },
    // มือสังหารชักดาบ แล้วเสียงหัวใจเต้น
    blade(k) { k.hiss('bandpass', 2400, .1, .5, .5, { to: 7200, q: 5, a: .04, wet: .4 }); k.clang(.55, .22); for (let i = 0; i < 4; i++) { k.drum(1.3 + i * .85, .62, 40); k.drum(1.52 + i * .85, .42, 38); } k.pad([110, 130.8], .9, 3, .07, 1); },
    win(k) {
      k.fanfare(0, .22);
      [[349.2, 440, 523.3], [392, 493.9, 587.3]].forEach((l, i) => l.forEach(f => k.horn(f, 1.75 + i * .5, .42, .13)));
      [261.6, 329.6, 392, 523.3, 659.3].forEach(f => k.horn(f, 2.8, 1.7, .11)); k.drum(2.8, .5); k.drum(1.75, .35); k.drum(2.25, .35); k.hiss('highpass', 5000, 2.8, 1.8, .09, { wet: .5 }); k.sparkle(2.95, 8, .06); k.sparkle(3.7, 8, .045, 1568);
    },
    lose(k) { k.doom(0, .32); [[146.8, 174.6, 220], [138.6, 174.6, 207.7], [146.8, 174.6, 220]].forEach((l, i) => l.forEach(f => k.horn(f / 2, 1.7 + i * .85, i === 2 ? 1.8 : .75, .15))); [1.7, 2.55, 3.4].forEach(t => k.bell(146.8, t, .26, 2)); k.drum(3.4, .7, 40); },
  };
  // เสียงบรรยากาศ 10 สถานที่ เรียงตามฉากใน Art.QUEST
  const owl = (k, t) => { k.osc('sine', 392, t, .22, .09, { a: .05, to: 370, wet: .8 }); k.osc('sine', 392, t + .42, .5, .09, { a: .08, to: 349, wet: .8 }); };
  const AIR = [
    k => { for (let i = 0; i < 4; i++) k.hiss('lowpass', 380, i * 2.5, 1.9, .42, { to: 950, a: 1, wet: .3 }); k.wind(0, 9, .14, 460); k.thunder(3.3, .6); k.thunder(8, .42); k.horn(98, 5.6, 1.5, .16); k.splash(2.4, .3); },
    k => { k.hiss('lowpass', 900, 0, 9.6, .16, { a: .8 }); for (let i = 0; i < 26; i++) k.osc('triangle', i % 2 ? 150 : 186, .5 + i * .35, .05, .1); [1.6, 4.4, 7.4].forEach(t => k.osc('sawtooth', 78, t, .45, .07, { to: 104, a: .1, wet: .3 })); k.osc('sine', 330, 5.4, 1.5, .08, { to: 540, a: .5, wet: .9 }); },
    k => { k.crackle(.1, 9, .07); for (let i = 0; i < 10; i++) { k.osc('square', i % 2 ? 900 : 1250, .3 + i, .02, .05, { wet: .4 }); k.hiss('highpass', 3000, .3 + i, .015, .1); } [2.6, 3, 7.6].forEach(t => { k.osc('sawtooth', 520, t, .24, .07, { to: 380, a: .02, wet: .5 }); k.hiss('bandpass', 1300, t, .22, .16, { q: 3, a: .02, wet: .4 }); }); for (let i = 0; i < 9; i++) k.hiss('bandpass', 2600, 4.6 + i * .11, .06, .09, { to: 3400, a: .02 }); },
    k => { k.wind(0, 9.4, .14, 360); for (let i = 0; i < 24; i++) k.osc('sine', 4200 + (i % 3) * 160, .2 + i * .4, .05, .02); owl(k, 1.7); owl(k, 6.3); k.whisper(4, 7, .09); [[587.3, 3.2], [698.5, 3.6], [523.3, 8.2]].forEach(([f, t]) => k.osc('sine', f, t, .5, .07, { a: .08, wet: .9 })); k.hiss('bandpass', 1500, 5.2, .09, .28, { q: 1.4 }); },
    k => { k.hiss('lowpass', 260, 0, 9.6, .3, { a: 1, wet: .5 }); [.7, 1.9, 2.3, 3.9, 5.1, 6.6, 7, 8.7].forEach((t, i) => k.osc('sine', 860 + (i % 4) * 210, t, .08, .14, { to: 480, wet: 1 })); k.jingle(3.1, 6, .04, 1500); k.jingle(7.8, 5, .04, 1300); k.osc('sawtooth', 62, 5.4, 1.6, .08, { to: 52, a: .5, wet: .8 }); },
    k => { k.wind(0, 9.4, .26, 340); k.bell(146.8, 1.2, .24, 3.4); k.bell(146.8, 6.2, .24, 3.4); [3.2, 8.4].forEach(t => k.osc('triangle', 128, t, .3, .1, { to: 112, a: .08, wet: .5 })); for (let i = 0; i < 11; i++) k.hiss('bandpass', 1500, 4.4 + i * .08, .05, .12, { to: 950, q: 1.1 }); },
    k => { k.crackle(0, 9.4, .13); [.4, 5.2].forEach(t => { k.hiss('lowpass', 210, t, 2, .7, { to: 480, a: 1, wet: .5 }); k.hiss('lowpass', 460, t + 2.3, 1.9, .5, { to: 180, a: .3, wet: .5 }); }); k.osc('sawtooth', 46, 2.4, 1.8, .16, { to: 39, a: .5, wet: .5 }); k.osc('sawtooth', 49, 7.2, 1.9, .16, { to: 40, a: .5, wet: .5 }); },
    k => { k.crackle(0, 9.4, .09); for (let i = 0; i < 16; i++) k.hiss('lowpass', 520, .3 + i * .58, .06, .3, { wet: .4 }); [2.2, 5.6, 8.6].forEach(t => k.clang(t, .05)); [3.4, 3.6, 7.2].forEach(t => k.hiss('bandpass', 2600, t, .22, .2, { to: 900, q: 3, wet: .4 })); k.horn(116.5, 6, 1.2, .1); },
    k => { k.crackle(0, 9.4, .07); k.pad([146.8, 174.6, 220], .3, 4, .045, 1.4); k.pad([138.6, 174.6, 207.7], 5, 4, .045, 1.4); [1.5, 2.2, 2.9, 3.6].forEach(t => { k.drum(t, .16, 90); k.hiss('bandpass', 1200, t, .03, .14, { wet: 1 }); }); k.bell(220, 7.2, .1, 3); },
    k => { for (let i = 0; i < 5; i++) k.hiss('bandpass', 620, i * 2, 1.3, .2, { to: 380, q: .8, a: .6 }); k.pad([261.6, 392, 523.3], .5, 4, .035, 1.6); k.pad([233.1, 349.2, 466.2], 5.2, 4, .035, 1.6); k.sparkle(2.6, 6, .05, 1046); k.sparkle(7.6, 5, .05, 1174); k.bubbles(4.6, 5, .07); },
  ];
  // การ์ดกลางทาง: พลิกการ์ดที่ 0 แล้วเอฟเฟกต์ลงราว .3 วินาที
  const flipHiss = k => { k.hiss('bandpass', 1100, 0, .2, .3, { to: 3400, a: .03 }); };
  // เสียงโจมตีของแต่ละอาชีพ (t = จังหวะที่โดน)
  const MOVE = {
    fire: (k, t, v) => { k.swing(t - .16, .5 * v); k.clang(t, .16 * v); k.hiss('lowpass', 1500, t, .4, .5 * v, { to: 220, wet: .3 }); k.crackle(t + .03, .35, .12 * v); },
    gale: (k, t, v) => { k.swing(t - .18, .4 * v); k.hiss('bandpass', 1900, t - .06, .4, .42 * v, { to: 5200, q: 2.4, wet: .4 }); k.clang(t, .15 * v); },
    moon: (k, t, v) => { k.swing(t - .16, .45 * v); k.bell(1318, t, .17 * v, .8); k.bell(1975, t + .06, .12 * v, .7); k.clang(t, .1 * v); },
    ham: (k, t, v) => { k.drum(t, 1.0 * v, 40); k.hiss('lowpass', 420, t, .5, .8 * v, { to: 90, wet: .3 }); k.clang(t, .14 * v); },
    bow: (k, t, v) => { k.osc('triangle', 210, t - .2, .12, .4 * v, { to: 120 }); k.hiss('bandpass', 2600, t - .18, .18, .4 * v, { to: 5600, q: 2 }); k.drum(t, .5 * v, 90); k.osc('sine', 1760, t, .22, .13 * v, { wet: .4 }); },
    ball: (k, t, v) => { k.osc('sine', 220, t - .32, .26, .16 * v, { to: 880, wet: .5 }); k.hiss('bandpass', 500, t - .22, .24, .4 * v, { to: 1500, q: 1.2 }); k.drum(t, .8 * v, 46); k.hiss('lowpass', 1800, t, .6, .6 * v, { to: 160, wet: .4 }); },
    ice: (k, t, v) => { k.sparkle(t - .3, 3, .1 * v, 1568); k.hiss('highpass', 5200, t, .28, .32 * v, { wet: .4 }); [2349, 3136, 3951].forEach((f, i) => k.osc('triangle', f, t + i * .025, .24, .1 * v, { wet: .5 })); k.drum(t, .4 * v, 80); },
    ray: (k, t, v) => { k.pad([523.3, 659.3, 784], t - .28, .7, .07 * v, .16); k.bell(1046.5, t, .18 * v, 1.1); k.hiss('highpass', 3000, t - .1, .5, .13 * v, { wet: .6 }); },
    note: (k, t, v) => { k.pluck([392, 523.3, 659.3, 784], t - .26, .06, .22 * v, .5); k.osc('sine', 98, t, .4, .5 * v, { to: 60 }); k.bell(1568, t, .1 * v, .6); },
  };
  // ศัตรู: f = ตีโดนทีม  w = โดนกันไว้  c = ปะทะในหมอก
  const growl = (k, t, v) => { [58, 61.5, 87].forEach((f, i) => k.osc('sawtooth', f, t, .55, v * (.34 - i * .07), { to: f * .7, a: .08, wet: .3 })); k.hiss('bandpass', 420, t, .5, v * .55, { to: 180, q: 3, a: .07, wet: .3 }); };
  const FOE = {
    f: (k, t, w) => { growl(k, t - .3, .6); if (w === 'bolt') k.hiss('bandpass', 700, t - .24, .24, .5, { to: 2400, q: 1.6 }); else if (w === 'slash') { k.swing(t - .14, .7); k.clang(t, .2); } else if (w === 'dive') { k.hiss('bandpass', 1500, t - .22, .3, .55, { to: 420, q: 1.4 }); k.swing(t - .05, .5); } k.drum(t, .62, 36); k.hiss('lowpass', 1300, t, .55, .5, { to: 100, wet: .3 }); },
    w: (k, t, w) => { growl(k, t - .3, .55); k.clang(t, .34); k.bell(987.8, t, .2, 1.1); k.drum(t, .5, 70); },
    c: (k, t) => { k.clang(t, .1); k.hiss('bandpass', 800, t - .1, .4, .24, { to: 300, q: 1, wet: .6 }); },
  };
  const ROAD = {
    shield(k) { flipHiss(k); k.bell(523.3, .3, .24, 1.6); k.bell(784, .38, .18, 1.6); k.clang(.32, .1); k.pad([261.6, 392, 523.3], .3, 1, .06, .15); },
    bread(k) { flipHiss(k); k.pluck([392, 494, 587, 784], .3, .09, .2, .5); k.drum(.34, .2, 90); },
    pit(k) { flipHiss(k); k.hiss('lowpass', 700, .3, .9, .7, { to: 90, wet: .3 }); k.drum(.32, .9, 38); k.osc('sawtooth', 98, .34, .8, .16, { to: 46, wet: .4 }); },
    fog(k) { flipHiss(k); k.wind(.2, 1.3, .3, 240); k.whisper(.35, 6, .16); k.osc('sine', 110, .3, 1, .14, { to: 98, a: .3, wet: .7 }); },
    net(k) { flipHiss(k); k.swing(.25, .4); k.hiss('bandpass', 900, .5, .25, .3, { to: 300 }); k.clang(.55, .12); k.drum(.55, .5, 60); },
    seal(k) { flipHiss(k); k.osc('sine', 220, .3, .9, .2, { to: 440, a: .1, wet: .7 }); k.jingle(.32, 6, .06, 2400); k.drum(.75, .7, 52); k.bell(330, .76, .22, 1.4); },
    mirror(k) { flipHiss(k); [1318, 1109, 880, 659].forEach((f, i) => k.bell(f, .3 + i * .08, .16, .9)); k.osc('sine', 1318, .3, .8, .08, { to: 330, wet: .8 }); },
    grail(k) { flipHiss(k); k.pad([261.6, 329.6, 392, 523.3, 659.3], .25, 1.1, .07, .1); k.bell(1046, .32, .2, 1.8); k.sparkle(.4, 8, .08, 1046); },
    key(k) { flipHiss(k); [0, .09, .2].forEach((t, i) => { k.osc('square', 1500 + i * 420, .28 + t, .04, .09, { wet: .3 }); k.hiss('highpass', 3600, .28 + t, .03, .2); }); k.clang(.55, .16); k.jingle(.6, 7, .06, 2600); k.bell(880, .62, .2, 1.4); k.bell(1174, .72, .16, 1.4); },
    rust(k) { flipHiss(k); k.osc('sawtooth', 233, .28, .9, .13, { to: 92, wet: .5 }); k.osc('sawtooth', 247, .28, .9, .11, { to: 98, wet: .5 }); k.hiss('bandpass', 2600, .3, .9, .34, { to: 420, q: 2.4 }); k.drum(.34, .8, 42); k.jingle(.5, 6, .05, 900); },
    lamp(k) { flipHiss(k); k.osc('sine', 392, .28, 1, .16, { to: 587, a: .2, wet: .8 }); k.osc('sine', 494, .45, .9, .12, { to: 740, a: .2, wet: .8 }); k.whisper(.5, 5, .1); },
    blade(k) { flipHiss(k); k.swing(.3, .6); k.clang(.48, .26); k.drum(.5, .9, 40); k.osc('sawtooth', 110, .5, .8, .14, { to: 82, wet: .4 }); },
    crown(k) { flipHiss(k); k.horn(392, .3, .14, .2); k.horn(523.3, .46, .14, .2); k.horn(659.3, .62, .6, .2); k.sparkle(.6, 6, .07); },
    wind(k) { flipHiss(k); k.wind(.15, 1.2, .5, 520); k.sparkle(.5, 5, .07); },
    snare(k) { flipHiss(k); k.swing(.28, .5); k.osc('triangle', 330, .3, .4, .16, { to: 660, wet: .5 }); k.jingle(.55, 9, .07, 2300); k.drum(.62, .6, 56); k.bell(659.3, .64, .16, 1.2); },
    cub(k) { flipHiss(k); [0, .16, .32].forEach((s, i) => { k.osc('sawtooth', 330 + i * 40, .35 + s, .3, .13, { to: 210, a: .03, wet: .5 }); k.hiss('bandpass', 900, .35 + s, .3, .5, { to: 500, q: 1.4, a: .04, wet: .5 }); }); k.drum(.36, .8, 50); k.hiss('bandpass', 500, .4, .9, .4, { to: 3600, a: .2 }); },
    god(k, ok) { flipHiss(k); k.hiss('bandpass', 240, .1, .8, .6, { to: 2400, a: .6, wet: .4 }); k.thunder(.75, .75); [0, .06].forEach(s => k.osc('sawtooth', 62 + s * 60, .8, 1.6, .2, { to: 104, a: .25, wet: .6 })); k.hiss('lowpass', 500, .8, 1.5, .9, { to: 1700, a: .3, wet: .5 }); (ok === 0 ? [146.8, 174.6, 207.7] : [261.6, 329.6, 392, 523.3]).forEach(f => k.horn(f, 1.25, 1.3, .13)); k.drum(.78, 1, 36); if (ok !== 0) k.sparkle(1.3, 8, .1, 1046); },
    off(k) { flipHiss(k); k.hiss('lowpass', 500, .3, .4, .3, { to: 120 }); k.osc('triangle', 196, .3, .35, .12, { to: 130 }); },
  };
  // ---------- เสียงประจำตัว 25 ตัวละคร (จังหวะท่าประจำตัวในฉาก 3D เริ่มราววินาทีที่ 2.4) ----------
  const CH = {
    merlin(k) { k.pad([293.7, 370, 440], .3, 2.6, .05, .7); k.sparkle(.5, 6, .08); k.hiss('bandpass', 400, 2.4, .7, .2, { to: 3200, q: 2, a: .3, wet: .6 }); k.sparkle(3, 8, .1, 1480); },
    percival(k) { k.pad([261.6, 329.6, 392, 523.3], .3, 3.2, .06, .9); k.bell(1046.5, 2.6, .24, 2); k.bell(1568, 2.75, .12, 1.6); },
    knight(k) { [.35, .65].forEach(t => k.clang(t, .1)); k.horn(261.6, 1.3, .14, .18); k.horn(261.6, 1.5, .14, .18); k.horn(392, 1.7, .5, .2); [2.55, 3.2].forEach(t => { k.drum(t, .4); k.clang(t, .08); }); },
    guinevere(k) { k.pluck([392, 493.9, 587.3, 740, 880, 1174.7], .5, .13, .2); k.pluck([1174.7, 987.8, 880, 740, 587.3, 392], 2.4, .15, .17); k.pad([196, 293.7], .5, 3, .04, 1); },
    gawain(k) { [[293.7, .4, .2], [370, .62, .2], [440, .84, .7]].forEach(([f, t, d]) => k.horn(f, t, d, .19)); k.swing(2.5, .5); k.drum(2.95, .6, 50); k.bell(880, 2.95, .1); },
    galahad(k) { k.pad([523.3, 659.3, 784], .3, 3, .045, 1); [1046.5, 1318.5, 1568, 2093].forEach((f, i) => k.bell(f, .7 + i * .2, .11, 1.4)); [2.5, 3.2].forEach(t => { k.hiss('bandpass', 800, t, .2, .22, { to: 420, a: .06 }); k.bell(1568, t + .1, .1); }); },
    lancelot(k) { k.hiss('bandpass', 2600, .4, .45, .34, { to: 6500, q: 5, a: .05, wet: .4 }); k.clang(.85, .14); k.swing(2.5, .5); k.swing(3.05, .65); k.clang(3.3, .24); },
    nimue(k) { k.bubbles(.3, 9, .16); k.pad([220, 329.6, 493.9], .5, 3, .05, 1); k.hiss('lowpass', 600, 2.3, 1.3, .24, { to: 1500, a: .5, wet: .5 }); k.sparkle(2.6, 8, .08, 1318); },
    bedivere(k) { k.hiss('bandpass', 3200, .4, .5, .22, { to: 6800, q: 6, a: .06, wet: .5 }); k.bell(988, .6, .12, 1.8); k.pluck([293.7, 349.2, 440, 587.3], 1, .22, .16); k.swing(2.6, .4); k.bell(1174.7, 2.9, .12, 2); k.pad([220, 293.7, 440], .5, 3, .04, 1); },
    arthur(k) { k.fanfare(.35, .19); k.drum(2.5, .5); [392, 523.3, 659.3].forEach(f => k.horn(f, 2.55, 1.1, .12)); k.clang(2.55, .1); },
    dagonet(k) { k.jingle(.3, 8, .11); k.pluck([523.3, 659.3, 587.3, 784, 659.3, 1046.5], 1, .13, .17, .25); k.osc('sine', 220, 2.4, .4, .24, { to: 880 }); k.osc('sine', 880, 2.85, .3, .22, { to: 300 }); k.jingle(3.2, 6, .12); },
    ector(k) { k.horn(146.8, .4, .6, .24); k.horn(196, 1.1, .7, .2); [2.6, 3.1].forEach(t => { k.drum(t, .75, 58); k.clang(t, .16); }); },
    kay(k) { [.35, .6].forEach(t => k.clang(t, .12)); k.crackle(.8, 1.6, .16); k.horn(196, 1, .5, .18); k.horn(174.6, 1.5, .6, .18); k.swing(2.5, .7); k.drum(3, .65, 48); k.clang(3.02, .22); },
    assassin(k) { [.4, .62, 1.3, 1.52].forEach((t, i) => k.drum(t, i % 2 ? .38 : .56, 40)); k.wind(.2, 2.2, .14, 260); k.hiss('bandpass', 2400, 2.3, .5, .5, { to: 7200, q: 5, a: .04, wet: .4 }); k.clang(2.75, .2); k.swing(3.05, .5); },
    morgana(k) { [[220, 233], [277.2, 261.6], [329.6, 349.2]].forEach(([a, b], i) => k.osc('triangle', a, .3 + i * .05, 2.8, .1, { to: b, a: .7, wet: .7 })); k.bell(622.3, 1.1, .13, 1.8); k.bell(880, 2.5, .15, 2); k.bell(830.6, 2.75, .13, 2); k.whisper(2.6, 5, .09); },
    mordred(k) { k.thunder(.35, .6); [73.4, 77.8].forEach(f => k.osc('sawtooth', f, 1, 2.2, .14, { to: f * .94, a: .4, wet: .3 })); k.swing(2.5, .6); k.thunder(3, .55); k.clang(3, .16); },
    oberon(k) { [[587.3, .4], [698.5, .75], [880, 1.1], [784, 1.6]].forEach(([f, t]) => { k.osc('sine', f, t, .34, .24, { a: .05, wet: .6 }); k.hiss('bandpass', f * 2, t, .28, .06, { q: 8, a: .04 }); }); for (let i = 0; i < 9; i++) k.osc('sine', 4300, .3 + i * .4, .05, .03); k.wind(2.3, 1.5, .16, 520); k.sparkle(2.7, 6, .12, 1174); },
    minion(k) { [.4, .75, 1.1, 1.45].forEach((t, i) => k.drum(t, i % 2 ? .3 : .48, 46)); k.wind(.2, 2.2, .14, 240); k.laugh(2.45, 150, 5, .3); k.swing(2.6, .55); k.clang(3.05, .14); },
    agravain(k) { k.whisper(.4, 8, .2); [.5, .7, .95, 1.15].forEach(t => k.clang(t, .06)); k.pluck([220, 233.1, 220, 207.7], 1.6, .2, .15, .3); k.whisper(2.5, 7, .26); k.clang(2.6, .16); k.drum(2.6, .5, 48); },
    vortigern(k) { [98, 103.8, 146.8].forEach((f, i) => k.horn(f, .35 + i * .12, 1.5, .19)); k.crackle(2.3, 1.2, .1); [116.5, 174.6, 246.9].forEach(f => k.horn(f, 2.5, 1.1, .13)); k.bell(311, 2.55, .13, 2); },
    morgause(k) { k.hiss('bandpass', 300, .3, .8, .3, { to: 1500, q: 1.2, a: .25, wet: .4 }); [622.3, 740, 622.3, 493.9].forEach((f, i) => k.bell(f, .9 + i * .28, .13, 1.4)); k.hiss('bandpass', 260, 2.4, 1.1, .42, { to: 2200, q: 1.1, a: .4, wet: .6 }); [146.8, 155.6].forEach(f => k.osc('sawtooth', f, 2.6, 1.2, .08, { a: .3, wet: .5 })); },
    accolon(k) { k.wind(.2, 1.8, .16, 420); k.pluck([196, 233.1, 293.7, 277.2], .9, .2, .15, .3); k.swing(2.45, .55); k.swing(2.85, .7); k.clang(3.1, .2); k.osc('triangle', 146.8, 3.1, .8, .12, { to: 138.6, wet: .5 }); },
    meleagant(k) { k.crackle(.2, 3.4, .22); k.pluck([146.8, 174.6, 207.7, 174.6, 146.8, 138.6], .4, .2, .19, .2); k.swing(2.4, .75); k.drum(2.95, .7, 44); k.laugh(2.7, 160, 6, .3); },
    claudas(k) { k.wind(.2, 2.4, .26, 280); k.horn(87.3, .9, 1.4, .24); k.wind(2.2, 1.8, .3, 340); k.thunder(2.75, .5); k.bell(349.2, 2.8, .08, 2); },
    annowre(k) { k.wind(.2, 2, .2, 460); [.6, 1.05, 1.2].forEach(t => k.hiss('bandpass', 1500, t, .03, .4, { q: 1.4 })); [880, 932.3].forEach((f, i) => k.osc('sine', f, 1.3 + i * .3, .25, .12, { a: 1, wet: .7 })); k.pad([207.7, 246.9, 311.1], 2.3, 1.8, .06, .6); k.sparkle(2.8, 5, .07, 1244); },
  };
  // ตอนปล่อยตัวละครขึ้นฐาน: ลอยขึ้น แล้วลงกระแทกฐานที่ 1.1 วินาที
  S.char = (k, id) => { k.hiss('bandpass', 320, .05, .75, .2, { to: 1700, q: 1, a: .3 }); k.drum(1.08, .5, 66); if (CH[id]) CH[id](k); };
  // ฉากจบของแต่ละภารกิจ
  // เรียงตามฉากใน Art.QUEST
  const END = [
    [(k, t) => { k.horn(116.5, t, .9, .22); k.bell(587.3, t + .5, .18); k.bell(587.3, t + 1.1, .16); k.hiss('lowpass', 700, t, 2, .2, { a: .6 }); }, (k, t) => { k.osc('sawtooth', 92, t, .4, .16, { to: 60 }); k.splash(t + .3, .6); k.splash(t + .9, .4); }],
    [(k, t) => { for (let i = 0; i < 8; i++) k.osc('triangle', i % 2 ? 150 : 190, t + i * .14, .05, .24); k.laugh(t + 1.1, 260, 3, .16); }, (k, t) => { [0, .12, .3, .42, .6].forEach(s => { k.hiss('bandpass', 1300, t + s, .06, .55, { q: 1.3 }); k.osc('square', 170 - s * 90, t + s, .07, .14); }); k.osc('sine', 300, t + .7, .7, .14, { to: 70 }); k.drum(t + 1.45, .8, 36); k.hiss('lowpass', 700, t + 1.45, .9, .5, { to: 110 }); }],
    [(k, t) => { for (let i = 0; i < 6; i++) k.hiss('bandpass', 900, t + i * .15, .08, .24, { to: 420, a: .03 }); k.drum(t + 1, .6, 70); k.bell(1046.5, t + 1.1, .16); }, (k, t) => { k.hiss('bandpass', 300, t, .5, .4, { to: 1700, a: .2 }); k.crackle(t + .3, 2, .36); }],
    [(k, t) => { k.pad([293.7, 440, 587.3, 740], t, 2.2, .07, .5); k.sparkle(t + .3, 9, .1, 1174); }, (k, t) => { k.wind(t, 2, .34, 300); [587.3, 554.4, 493.9].forEach((f, i) => k.osc('sine', f, t + i * .4, .4, .13, { to: f * .9, wet: .7 })); k.whisper(t + .6, 6, .14); }],
    [(k, t) => { for (let i = 0; i < 6; i++) k.clang(t + i * .13, .06); k.drum(t + .9, .7, 46); k.bell(587.3, t + 1, .14); }, (k, t) => { k.osc('square', 1800, t, .08, .08, { to: 900 }); k.clang(t + .35, .3); k.drum(t + .4, .8, 38); k.hiss('lowpass', 500, t + .6, 2, .45, { to: 1100, a: .4, wet: .4 }); k.splash(t + .8, .5); }],
    [(k, t) => { [0, .95, 1.9].forEach(s => { k.bell(146.8, t + s, .42, 2.6); k.bell(293.7, t + s, .14, 2); }); k.hiss('bandpass', 1500, t + .2, .8, .12, { to: 3200, a: .1 }); }, (k, t) => { k.drum(t, .5, 60); k.osc('triangle', 150, t + .1, .3, .16, { to: 90 }); k.wind(t + .3, 2, .3, 260); }],
    [(k, t) => { k.crackle(t, 1.8, .24); k.sparkle(t + .3, 7, .1, 988); k.hiss('lowpass', 260, t + .6, 1.4, .4, { a: .5, wet: .5 }); }, (k, t) => { [2093, 1864, 2349, 1976].forEach((f, i) => k.bell(f, t + i * .11, .07, .3)); [55, 58.3].forEach(f => k.osc('sawtooth', f, t + .7, 1.6, .24, { to: f * 1.7, a: .25, wet: .5 })); k.hiss('lowpass', 500, t + .9, 1.6, .6, { to: 2200, a: .3 }); k.crackle(t + .9, 1.8, .36); }],
    [(k, t) => { k.osc('sawtooth', 160, t, .3, .12, { to: 90 }); k.drum(t + .34, .66, 40); k.clang(t + .34, .3); k.laugh(t + 1, 240, 3, .16); }, (k, t) => { for (let i = 0; i < 12; i++) k.hiss('highpass', 2800, t + i * .1, .035, .24); k.osc('sawtooth', 58, t, 1.3, .15, { to: 84, a: .2 }); [1.2, 1.45, 1.7, 1.95].forEach(s => k.drum(t + s, .55, 52)); }],
    [(k, t) => { k.hiss('highpass', 2400, t, .9, .18, { a: .1 }); [196, 293.7, 392].forEach(f => k.horn(f, t + .5, 1.3, .13)); k.bell(784, t + .6, .12); }, (k, t) => { k.crackle(t, 2.4, .36); k.drum(t + .5, .7, 40); [116.5, 123.5].forEach(f => k.horn(f, t + .7, 1.4, .18)); k.laugh(t + 1.1, 150, 4, .22); }],
    [(k, t) => { k.hiss('bandpass', 500, t, .7, .3, { to: 4800, a: .4, wet: .6 }); k.sparkle(t + .6, 8, .13, 1046); k.pad([261.6, 392, 659.3], t + .4, 2, .08, .3); }, (k, t) => { k.osc('sine', 330, t, 1.4, .24, { to: 70, wet: .4 }); k.splash(t + .5, .5); k.pad([110, 116.5], t + .4, 1.8, .1, .5); }],
  ];
  // พลังของตัวเอง ใช้เฉพาะโหมดซ้อมคนเดียว
  S.use = (k, kind) => { k.hiss('bandpass', 400, 0, .4, .3, { to: 2600, a: .1, wet: .5 }); ({ look: () => S.mirror(k), cmp: () => k.jingle(.4, 6, .14, 2400), card: () => { for (let i = 0; i < 5; i++) k.hiss('highpass', 3000, .4 + i * .08, .06, .24); }, guard: () => { k.drum(.45, .7, 58); k.clang(.45, .16); }, x3: () => { k.drum(.45, .8, 70); k.bell(523.3, .5, .2); }, purge: () => { k.pad([523.3, 659.3, 784], .3, 1.6, .06, .2); k.sparkle(.5, 7, .1); }, hide: () => k.wind(.2, 1.6, .34, 320) }[kind] || (() => k.sparkle(.4, 5, .1)))(); };
  const SCENE = ['film', 'trek', 'see', 'story', 'char', 'use', 'amb', 'quest', 'cards', 'power', 'chest', 'race', 'nest', 'land', 'blade', 'win', 'lose']; // หยุดได้เมื่อผู้เล่นกดข้ามฉาก

  function chain(c) {
    const out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = .004; out.release.value = .2;
    const vol = c.createGain(); vol.gain.value = .8; out.connect(vol); vol.connect(c.destination);
    const len = Math.floor(c.sampleRate * 1.5), ir = c.createBuffer(2, len, c.sampleRate); let s = 11;
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; x[i] = (s / 1073741823 - 1) * (1 - i / len) ** 3; } }
    const wet = c.createConvolver(), g = c.createGain(); wet.buffer = ir; g.gain.value = .5; wet.connect(g); g.connect(out);
    return { out, wet, vol };
  }

  // ---------- เล่นเสียงจริง ----------
  let ctx = null, ch = null, scene = null, talk = null, turn = 0, mark = null, since = 0, hum = null; const clips = new Map(), raws = new Map();
  const AC = window.AudioContext || window.webkitAudioContext;
  // iPhone กับ iPad: เสียงจากเว็บจะเงียบตามสวิตช์ปิดเสียงข้างเครื่อง ถ้าไม่บอกว่าเป็นเสียงสื่อ รุ่นเก่าไม่มีคำสั่งนี้ จึงเปิดไฟล์เงียบคลอไว้แทน
  function media(on) {
    try { if (navigator.audioSession) { const t = on ? 'playback' : 'auto'; if (navigator.audioSession.type !== t) navigator.audioSession.type = t; return; } } catch { /* ใช้วิธีรุ่นเก่า */ }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return;
    if (!on) { hum?.pause(); return; }
    if (!hum) { const n = 4000, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); hum = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); hum.loop = true; }
    if (hum.paused) hum.play().catch(() => {});
  }
  // เปิดเครื่องเสียงใหม่ ใช้ตอนเริ่ม และตอนเครื่องเดิมค้างหลังสลับแอปหรือล็อกจอ
  function boot() {
    const old = ctx; talk = scene = mark = null; since = 0; turn++;
    ctx = new AC(); ch = chain(ctx); ctx.onstatechange = () => api.changed?.();
    if (old) { old.onstatechange = null; old.close?.().catch?.(() => {}); }
  }
  document.addEventListener('visibilitychange', () => { mark = null; since = 0; if (document.hidden) media(false); else if (api.on && ctx) { media(true); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } });
  const api = {
    on: false, beat, per,
    names: Object.keys(S),
    // ต้องเรียกจากการแตะจอ เบราว์เซอร์จึงยอมให้มีเสียง  tap = เป็นจังหวะที่เบราว์เซอร์นับว่าแตะจริง จึงเปิดเครื่องเสียงใหม่ได้
    unlock(tap, force) { // force = ผู้เล่นกดฟังเอง
      if (!AC) return; if (!api.on && !force) { if (ctx) media(false); return; }
      try {
        media(true); const now = performance.now();
        if (!ctx) boot();
        else if (ctx.state === 'running') { // บอกว่าเล่นอยู่ แต่นาฬิกาเสียงไม่เดิน = ค้าง
          since = 0; if (tap && mark && now - mark[0] > 400) { if (ctx.currentTime - mark[1] < .05) boot(); mark = null; }
          mark ||= [now, ctx.currentTime];
        } else if (tap) { if (since && now - since > 600) boot(); else since ||= now; } // สั่งให้เล่นต่อแล้วแต่ไม่ยอมตื่น
        if (ctx.state !== 'running') ctx.resume().catch(() => {});
      } catch { ctx = null; }
    },
    ready: () => !!ctx && ctx.state === 'running',
    play(name, arg) {
      if (!api.on || document.hidden) return false;
      if (!api.ready()) return false;
      const bus = ctx.createGain(); bus.connect(ch.out);
      if (SCENE.includes(name)) { api.stop(); scene = bus; }
      try { S[name](kit(ctx, bus, ch.wet, ctx.currentTime + .03), arg); } catch (e) { console.warn('เสียง', name, e); }
      return true;
    },
    // เสียงเล่าเรื่อง: เล่นไฟล์ต่อกันตามลำดับ เสียงอื่นเบาลงระหว่างพูด  wait = หน่วงกี่วินาที
    // raw = โหลดไฟล์มารอไว้เฉย ๆ (ทำได้ก่อนแตะจอ)  clip = พร้อมเล่น  load = เท่าที่ทำได้ตอนนี้  เน็ตสะดุดลองซ้ำให้ 1 ครั้ง
    raw(u) {
      const get = () => fetch(u, { priority: 'high' }).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(Error(u))));
      if (!raws.has(u)) raws.set(u, get().catch(() => new Promise(y => setTimeout(y, 900)).then(get)).catch(e => { raws.delete(u); throw e; }));
      return raws.get(u);
    },
    clip(u) { if (!ctx) return Promise.reject(Error('ยังไม่มีเครื่องเสียง')); if (!clips.has(u)) { if (clips.size > 24) clips.delete(clips.keys().next().value); clips.set(u, api.raw(u).then(b => new Promise((y, n) => ctx.decodeAudioData(b.slice(0), y, n))).catch(e => { clips.delete(u); throw e; })); } return clips.get(u); },
    load: u => (ctx ? api.clip(u) : api.raw(u)),
    // opt.start(วินาทีที่เหลือจนพูดจบ) เรียกตอนเสียงเริ่มจริง  opt.fail() เรียกเมื่อโหลดไฟล์ไม่ได้  opt.force = ผู้เล่นกดฟังเอง แม้เครื่องนี้ปิดเสียงเกมไว้
    say(list, wait = 0, opt = {}) {
      api.hush(); if (!(api.on || opt.force) || document.hidden || !ctx || !api.ready()) return false; const id = ++turn, t0 = ctx.currentTime + wait;
      Promise.all(list.map(u => api.clip(u))).then(bufs => { if (id !== turn || !(api.on || opt.force) || document.hidden) return; const g = ctx.createGain(); g.gain.value = 1.05; g.connect(ctx.destination); let t = Math.max(t0, ctx.currentTime + .04); const v = ch.vol.gain, s = t; const src = bufs.map(b => { const n = ctx.createBufferSource(); n.buffer = b; n.connect(g); n.start(t); t += b.duration + .22; return n; }); v.cancelScheduledValues(0); v.setTargetAtTime(.34, s, .12); v.setTargetAtTime(.8, t - .1, .35); talk = { g, src }; opt.start?.(t - ctx.currentTime); }).catch(() => { if (id === turn) opt.fail?.(); }); return true;
    },
    hush() { turn++; if (!talk) return; const { g, src } = talk, t = ctx.currentTime; talk = null; g.gain.setTargetAtTime(0, t, .05); src.forEach(n => { try { n.stop(t + .3); } catch {} }); const v = ch.vol.gain; v.cancelScheduledValues(0); v.setTargetAtTime(.8, t, .2); },
    stop() { if (!scene) return; const g = scene.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.0001, t + .35); const b = scene; setTimeout(() => b.disconnect(), 500); scene = null; },
    // เรนเดอร์เป็นคลื่นเสียงเพื่อทดสอบ
    async render(name, arg, sec = 9) { const c = new OfflineAudioContext(1, 44100 * sec, 44100), k = chain(c), bus = c.createGain(); bus.connect(k.out); S[name](kit(c, bus, k.wet, .03), arg); return (await c.startRendering()).getChannelData(0); },
  };
  return api;
})();
