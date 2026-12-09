// Weekly boss damage race at recommended power: damage dealt as a multiple of the boss's normal health (to set the tiers).  node tools/sim_weekly.mjs
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { heroPower, recPower, WEEKLY, weeklyBase, weeklyTiers, stageInfo } from '../src/data.js';
const team = (process.env.TEAM || 'bran,wren,mira').split(','), RUNS = +(process.env.RUNS || 4), K = +(process.env.K || 1);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const pow = (t) => team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
for (const st of (process.env.STAGES || '11,20,30,40').split(',').map(Number)) for (const boss of (process.env.BOSSES || 'colossus,brood,frost,lich').split(',')) {
  let lv = 1; while (lv < 60 && pow(tier(lv)) < recPower(st) * K) lv++;
  const xs = []; for (let r = 0; r < RUNS; r++) { const S = newRun({ mode: 'weekly', weekly: { boss, stage: st }, heroes: team.map(id => ({ id, ...tier(lv) })), seed: 9 + r * 7919 }); const bot = makeBot();
    while (!S.over && S.t < 400) { bot(S, 1 / 20); update(S, 1 / 20); S.ev.length = 0; } xs.push(S.wk.dmg); }
  xs.sort((a, b) => a - b); const T = weeklyTiers(boss, st), tierOf = (d) => T.filter(t => d >= t).length; console.log(`stage ${stageInfo(st).name.padEnd(5)} ${boss.padEnd(9)} team lv ${lv} | tiers per run: ${xs.map(tierOf).join(' ')} (of 5)`);
}
