// Balance sim: node tools/sim.mjs   env RUNS, DIFFS=easy,normal,hard, HEROES=bran:1:1,wren:1:1, UPS=roots:2,..., SKILL
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { NIGHTS, runReward } from '../src/data.js';
const RUNS = +(process.env.RUNS || 20), SKILL = +(process.env.SKILL || 0.8);
const heroes = (process.env.HEROES || 'bran:1:1,wren:1:1').split(',').filter(Boolean).map(s => { const [id, lv, st] = s.split(':'); return { id, lv: +lv || 1, stars: +st || 1 }; });
const ups = Object.fromEntries((process.env.UPS || '').split(',').filter(Boolean).map(s => s.split(':')).map(([k, v]) => [k, +v]));
for (const diff of (process.env.DIFFS || 'easy,normal,hard').split(',')) {
  let wins = 0; const nights = [], minFuel = [], kills = [], emb = [], sh = [], villEnd = [];
  for (let r = 0; r < RUNS; r++) {
    const S = newRun({ diff, heroes, ups, seed: 1000 + r * 7919 }); const bot = makeBot({ skill: SKILL });
    let mf = 999; const dt = 1 / 30;
    while (!S.over && S.t < 3600) { bot(S, dt); update(S, dt); S.ev.length = 0; if (S.phase === 'night') mf = Math.min(mf, S.fuel); }
    if (S.won) wins++; const n = S.won ? NIGHTS : S.night - 1; nights.push(S.won ? 'W' : S.night); minFuel.push(Math.round(mf)); kills.push(S.kills); villEnd.push(S.vill.length);
    const rw = runReward(n, S.won, S.kills, diff); emb.push(rw.embers); sh.push(rw.shards);
  }
  const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
  console.log(`${diff.padEnd(6)} wins ${wins}/${RUNS}  reached [${nights.join(' ')}]  minFuel avg ${avg(minFuel)}  kills ${avg(kills)}  villagers ${avg(villEnd)}  reward ${avg(emb)} embers ${avg(sh)} shards`);
}
