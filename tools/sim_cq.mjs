// Conquest: AI vs AI matches (both sides run aiTick). node tools/sim_cq.mjs  (env DIFF_A, DIFF_B, RUNS, MAXT)
import { newMatch, step } from '../src/cq_sim.js';
import { aiTick } from '../src/cq_ai.js';
const RUNS = +(process.env.RUNS || 3), MAXT = +(process.env.MAXT || 1800);
for (let r = 0; r < RUNS; r++) {
  const S = newMatch({ seed: 100 + r * 37, diff: process.env.DIFF_B || 'normal', champ: { a: { id: 'kael', k: +(process.env.CK || 2) }, b: { id: 'vex', k: { easy: 1.3, normal: 1.8, hard: 1.8 }[process.env.DIFF_B || 'normal'] }, c: { id: 'ember', k: 1.8 } } });
  S.ai.a.gather = +(process.env.GA || 1);
  const log = []; let nextLog = 60, tick = 0, t0 = Date.now();
  while (!S.over && S.t < MAXT) {
    step(S, 0.1); tick += 0.1; if (tick >= 1) { tick = 0; aiTick(S, 'a', { diff: process.env.DIFF_A || 'normal', raid: +(process.env.RAID_A || 0), smart: process.env.SMART_A ? !!+process.env.SMART_A : undefined }); if (S.sides && S.sides.includes('c')) aiTick(S, 'c', {}); aiTick(S, 'b', { smart: process.env.SMART_B ? !!+process.env.SMART_B : undefined, counter: process.env.COUNTER_B ? !!+process.env.COUNTER_B : undefined }); }
    for (const e of S.ev) if (e.t === 'age') log.push(`${Math.round(S.t)}s age ${e.side} ${e.age}`); for (const e of S.ev) if (e.t === 'wave') log.push(`${Math.round(S.t)}s wave ${e.side} x${e.n}`); S.ev.length = 0;
    if (S.t >= nextLog) { nextLog += 300; const c = (s) => { const u = S.units.filter(x => x.side === s); return `v${u.filter(x => x.k === 'villager').length} m${u.filter(x => x.k !== 'villager').length} b${S.blds.filter(b => b.side === s).length} ${Object.entries(S.res[s]).map(([k, v]) => k[0] + Math.round(v)).join(' ')}`; }; log.push(`${Math.round(S.t)}s A[${c('a')}] B[${c('b')}]`); }
  }
  console.log(`run ${r}: ${S.over ? 'winner ' + S.win : 'no winner'} at ${Math.round(S.t)}s (${((Date.now() - t0) / 1000).toFixed(1)}s cpu) kills a${S.stats.a.kills} b${S.stats.b.kills} gathered a${Math.round(S.stats.a.gathered)} b${Math.round(S.stats.b.gathered)}`);
  if (process.env.LOG) console.log(log.join('\n'));
}
