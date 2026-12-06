// For each stage: the lowest hero level (Bran+Wren, stars and gear growing with level) where the bot wins Normal >= 5/6. Prints team power there.
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { stageInfo, heroPower, recPower } from '../src/data.js';
const team = (process.env.TEAM || 'bran,wren').split(',');
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const win = (st, lv, runs = 6) => { let w = 0; const t = tier(lv); for (let r = 0; r < runs; r++) { const S = newRun({ stage: st, diff: process.env.DIFF || 'normal', heroes: team.map(id => ({ id, ...t })), ups: {}, seed: 77 + r * 7919 }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; } return w; };
let lv = 1;
for (const st of (process.env.STAGES || '1,3,5,8,10,13,15,18,20,23,25,28,30').split(',').map(Number)) {
  lv = Math.max(1, lv - 6); while (lv < 60 && win(st, lv) < 5) lv += lv < 10 ? 1 : 2;
  const t = tier(lv), P = team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
  console.log(`stage ${stageInfo(st).name.padEnd(5)} needs lv ${lv} stars ${t.stars} gear ${t.gm.dmg.toFixed(0)}%  power ${P}  (rec now ${recPower(st)})`);
}
