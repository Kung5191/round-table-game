// ตัวช่วยจำลองเกม: play(n, options, forced) เล่นจนจบด้วยบอทล้วน
const E = require('../public/engine.js');
exports.play = (n, o, forced) => {
  const G = E.create(Array.from({ length: n }, (_, i) => ({ n: 'P' + i, b: 1 })), o, Math.random, forced), all = [...Array(n).keys()];
  while (G.ph !== 'over') { const a = E.waiting(G).length ? E.step(G, all) : { i: -1, k: 'next' }; if (!E.apply(G, a.i, a.k, a.v)) throw new Error('step ' + G.ph + a.k); }
  return G;
};
