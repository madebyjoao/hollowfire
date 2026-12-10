// Per-hero strength at equal power: hero H + partner (default wren) scaled to K x recommended power, Hard difficulty.
// Score per run = share of nights survived, + fire left if won. Higher = stronger for its power.  node tools/sim_heroes.mjs [ids]
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { HEROES, HERO_IDS, heroPower, recPower } from '../src/data.js';
const IDS = process.argv[2] ? process.argv[2].split(',') : HERO_IDS, PART = process.env.PART || 'wren', RUNS = +(process.env.RUNS || 4), K = +(process.env.K || 1.25), DIFF = process.env.DIFF || 'hard';
const STAGES = (process.env.STAGES || '12,18').split(',').map(Number);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
for (const id of IDS) {
  let tot = 0, n = 0; const parts = [];
  for (const st of STAGES) {
    const need = recPower(st) * K; let lv = 1; while (lv < 60 && heroPower(id, lv, tier(lv).stars, tier(lv).gm) + heroPower(PART, lv, tier(lv).stars, tier(lv).gm) < need) lv++;
    let s = 0; for (let r = 0; r < RUNS; r++) {
      const S = newRun({ stage: st, diff: DIFF, heroes: [id, PART].map(h => ({ id: h, ...tier(lv) })), seed: 77 + r * 7919 }); const bot = makeBot();
      while (!S.over && S.t < 3600) { bot(S, 1 / 20); update(S, 1 / 20); S.ev.length = 0; }
      s += S.won ? 1 + S.fuel / S.fuelMax : (S.night - 1) / S.nights;
    }
    parts.push((s / RUNS).toFixed(2)); tot += s / RUNS; n++;
  }
  console.log(`${id.padEnd(8)} ${HEROES[id].rar.padEnd(3)} ${HEROES[id].role.padEnd(7)} score ${(tot / n).toFixed(2)}  (${parts.join(' / ')})`);
}
