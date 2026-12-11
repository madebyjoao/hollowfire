// v0.17.3 regression: villagers keep gathering after their first tree / bush runs out. node tests/cq_gather.mjs
import * as C from '../src/cq_sim.js';
let bad = 0;
for (const [k, seed] of [['tree', 3], ['tree', 9], ['gold', 4]]) {
  const S = C.newMatch({ seed }); const tc = S.blds[0]; const vs = S.units.filter(u => u.side === 'a' && u.k === 'villager');
  const n = S.nodes.filter(n => n.k === k).sort((a, b) => Math.hypot(a.x - tc.x, a.z - tc.z) - Math.hypot(b.x - tc.x, b.z - tc.z))[0];
  C.cmdGather(S, vs.map(v => v.id), n.id); let idleAt = null;
  for (let i = 0; i < 9000 && !idleAt; i++) { C.step(S, 0.1); if (vs.some(v => !v.task)) idleAt = Math.round(S.t); }
  if (idleAt) bad++;
  console.log(k, 'seed', seed, idleAt ? 'a villager went idle at ' + idleAt + 's' : 'all 4 still working after 15 min', 'gathered', Math.round(S.stats.a.gathered));
}
console.log(bad ? 'FAIL' : 'PASS');
