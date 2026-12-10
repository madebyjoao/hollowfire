// Arena win rate by power ratio (random teams). node tools/sim_arena.mjs
import { runFight, newFight, stepFight } from '../src/arena.js';
import { HERO_IDS, heroPower } from '../src/data.js';
const r0 = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647; const R = r0(12345);
const team = () => { const ids = HERO_IDS.slice().sort(() => R() - 0.5).slice(0, 3); return ids; };
const atPower = (ids, P) => { let lv = 1; const mk = (lv) => ids.map(id => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.4; return { id, lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3 } }; }); while (lv < 60 && mk(lv).reduce((a, h) => a + heroPower(h.id, h.lv, h.stars, h.gm), 0) < P) lv++; return mk(lv); };
const N = +(process.env.N || 300);
for (const ratio of [0.7, 0.85, 0.95, 1, 1.05, 1.15, 1.3]) {
  let w = 0, T = 0; for (let i = 0; i < N; i++) { const P = 3000 + R() * 15000; const A = atPower(team(), P * ratio), B = atPower(team(), P); const F = newFight(A, B, i * 7 + 1); while (!F.over) { stepFight(F, 0.1); F.ev.length = 0; } if (F.win === 'a') w++; T += F.t; }
  console.log(`power x${ratio}: win ${(w / N * 100).toFixed(0)}%  avg ${(T / N).toFixed(1)} s`);
}
if (process.env.HEROES) { const S = {}; for (let i = 0; i < 2000; i++) { const P = 3000 + R() * 15000, a = team(), b = team(); const w = runFight(atPower(a, P), atPower(b, P), i * 3 + 5); for (const id of a) { S[id] = S[id] || [0, 0]; S[id][1]++; if (w === 'a') S[id][0]++; } for (const id of b) { S[id] = S[id] || [0, 0]; S[id][1]++; if (w === 'b') S[id][0]++; } }
  console.log(Object.entries(S).map(([id, [w, n]]) => [id, w / n]).sort((x, y) => y[1] - x[1]).map(([id, r]) => `${id} ${(r * 100).toFixed(0)}`).join(' | ')); }
