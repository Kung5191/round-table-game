// วัดสมดุล:  node test/balance.js measure 3000   → แต้มพลังของแต่ละตัว (นำไปใส่ POWER / TARGET ใน engine.js)
//            node test/balance.js check 1500     → อัตราชนะหลังคุมการสุ่มแล้ว
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const E = require('../public/engine.js'), { play } = require('./sim.js');
if (!isMainThread) {
  const { mode, jobs } = workerData, out = [];
  for (const [n, count, hard] of jobs) for (let g = 0; g < count; g++) {
    const G = play(n, { ...E.recommend(n), len: Number(process.env.LEN) || 10, road: process.env.ROAD !== '0', hard, free: mode === 'measure' });
    out.push([n, hard ? 1 : 0, G.win === 'good' ? 1 : 0, G.roles.map(r => E.ALL.indexOf(r)), G.why]);
  }
  parentPort.postMessage(out);
} else {
  const len = Number(process.env.LEN) || 10, mode = process.argv[2] || 'check', N = Number(process.argv[3]) || 1000, hardToo = process.argv[4] === 'hard';
  const cpus = require('os').cpus().length, cfg = [];
  for (let n = Number(process.env.FROM) || 5; n <= (Number(process.env.TO) || E.MAX); n++) { cfg.push([n, Math.ceil(N / cpus), false]); if (hardToo && n >= 11) cfg.push([n, Math.ceil(N / cpus), true]); }
  Promise.all(Array.from({ length: cpus }, () => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { mode, jobs: cfg } }); w.on('message', ok); w.on('error', no); }))).then(r => {
    const all = r.flat();
    const group = (f, key) => all.filter(f).reduce((m, x) => { for (const k of key(x)) { (m[k] ||= [0, 0]); m[k][0] += x[2]; m[k][1]++; } return m; }, {});
    const by = group(() => true, x => [x[0] + (x[1] ? '+' : '')]);
    console.log('ฝ่ายดีชนะ % ตามจำนวนผู้เล่น'); console.log(Object.entries(by).sort((a, b) => parseFloat(a[0]) - parseFloat(b[0])).map(([k, v]) => `${k}: ${(v[0] / v[1] * 100).toFixed(1)}`).join('  '));
    if (mode === 'measure') {
      // ถดถอยเชิงเส้น: ผลชนะ ~ จำนวนผู้เล่น + ตัวละครที่อยู่ในเกม
      const ks = Object.keys(by), feats = E.ALL.map((_, i) => i).filter(i => !['merlin', 'assassin'].includes(E.ALL[i])), D = ks.length + feats.length;
      const A = Array.from({ length: D }, () => new Float64Array(D + 1));
      for (const x of all) { const on = [ks.indexOf(x[0] + (x[1] ? '+' : '')), ...feats.map((f, i) => (x[3].includes(f) ? ks.length + i : -1)).filter(i => i >= 0)]; for (const i of on) { for (const j of on) A[i][j]++; A[i][D] += x[2]; } }
      for (let i = 0; i < D; i++) A[i][i] += 1; // ridge
      for (let i = 0; i < D; i++) { let p = i; for (let k = i; k < D; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; for (let k = 0; k < D; k++) if (k !== i) { const f = A[k][i] / A[i][i]; if (f) for (let j = i; j <= D; j++) A[k][j] -= f * A[i][j]; } }
      const b = A.map((r, i) => r[D] / r[i] * 100), eff = feats.map((f, i) => [E.ALL[f], b[ks.length + i]]);
      const mg = eff.filter(e => E.isGood(e[0])), me = eff.filter(e => !E.isGood(e[0]));
      const ag = mg.reduce((s, e) => s + e[1], 0) / mg.length, ae = me.reduce((s, e) => s + e[1], 0) / me.length;
      console.log('POWER ดี ', mg.map(e => `${e[0]}: ${(e[1] - ag).toFixed(1)}`).join(', ')); // เทียบกับค่าเฉลี่ยของฝ่าย เพราะจำนวนคนต่อฝ่ายคงที่
      console.log('POWER ร้าย', me.map(e => `${e[0]}: ${(ae - e[1]).toFixed(1)}`).join(', '));
    } else {
      const rr = group(() => true, x => x[3].map(i => E.ALL[i]));
      console.log('อัตราชนะของแต่ละตัวละคร %'); console.log(E.ALL.map(k => { const v = rr[k]; const w = v[0] / v[1] * 100; return `${k}: ${(E.isGood(k) ? w : 100 - w).toFixed(1)} (n=${v[1]})`; }).join('  '));
    }
  });
}
