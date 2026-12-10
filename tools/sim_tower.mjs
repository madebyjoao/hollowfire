// Spire floors at recommended power (K x rec). node tools/sim_tower.mjs  (env FLOORS, TEAM, RUNS, K)
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { heroPower, towerFloor, stageInfo } from '../src/data.js';
const team = (process.env.TEAM || 'bran,wren,mira').split(','), RUNS = +(process.env.RUNS || 4), K = +(process.env.K || 1);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const pow = (t) => team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
for (const f of (process.env.FLOORS || '1,3,9,10,20,30,40').split(',').map(Number)) {
  const F = towerFloor(f); let lv = 1; while (lv < 60 && pow(tier(lv)) < F.rec * K) lv++;
  let w = 0, ns = 0; for (let r = 0; r < RUNS; r++) { const S = newRun({ mode: 'tower', tower: F, heroes: team.map(id => ({ id, ...tier(lv) })), seed: 17 + r * 7919 }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; ns += S.won ? S.nights : S.night - 1; }
  console.log(`floor ${String(f).padStart(3)} stage ${stageInfo(F.stage).name.padEnd(5)} ${(F.twist || '-').padEnd(7)} rec ${String(F.rec).padStart(6)} | lv ${lv} power ${pow(tier(lv))} | won ${w}/${RUNS}`);
}
