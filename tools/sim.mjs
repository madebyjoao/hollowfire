// Balance sim: node tools/sim.mjs   env STAGES=1,5,10 DIFFS=easy,normal,hard RUNS=12 HEROES=bran:1:1,wren:1:1 GEAR=0 (gear % to dmg/hp/rate) UPS=roots:2,...
import { newRun, update, starsOf } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { stageInfo, stageReward, heroPower, recPower } from '../src/data.js';
const RUNS = +(process.env.RUNS || 12), SKILL = +(process.env.SKILL || 0.8), G = +(process.env.GEAR || 0);
const gm = { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 };
const heroes = (process.env.HEROES ?? 'bran:1:1,wren:1:1').split(',').filter(Boolean).map(s => { const [id, lv, st] = s.split(':'); return { id, lv: +lv || 1, stars: +st || 1, gm }; });
const ups = Object.fromEntries((process.env.UPS || '').split(',').filter(Boolean).map(s => s.split(':')).map(([k, v]) => [k, +v]));
const power = heroes.reduce((a, h) => a + heroPower(h.id, h.lv, h.stars, gm), 0);
console.log(`team ${heroes.map(h => h.id + h.lv + '*' + h.stars).join(' ')} gear ${G}% power ${power}`);
for (const st of (process.env.STAGES || '1,5,10').split(',').map(Number)) {
  const I = stageInfo(st); const line = [];
  for (const diff of (process.env.DIFFS || 'easy,normal,hard').split(',')) {
    let wins = 0, stars = 0; const reached = [];
    for (let r = 0; r < RUNS; r++) {
      const S = newRun({ stage: st, diff, heroes, ups, seed: 1000 + r * 7919 }); const bot = makeBot({ skill: SKILL });
      while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; }
      if (S.won) { wins++; stars += starsOf(S); } reached.push(S.won ? 'W' : S.night);
    }
    line.push(`${diff[0].toUpperCase()} ${String(wins).padStart(2)}/${RUNS}${process.env.V ? ' [' + reached.join('') + ']' : ''}`);
  }
  console.log(`stage ${I.name.padEnd(5)} nights ${I.nights} rec ${String(recPower(st)).padStart(5)} | ${line.join('  ')}`);
}
