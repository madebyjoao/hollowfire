// Endless and Boss rush with the bot at several team levels: average nights survived / rounds cleared.  node tools/sim_modes.mjs  (env LVS, RUNS, TEAM)
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { heroPower } from '../src/data.js';
const team = (process.env.TEAM || 'bran,wren').split(','), RUNS = +(process.env.RUNS || 4);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
for (const lv of (process.env.LVS || '10,25,40,60').split(',').map(Number)) {
  const t = tier(lv), pw = team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0), out = [];
  for (const mode of ['endless', 'rush']) {
    const res = [];
    for (let r = 0; r < RUNS; r++) { const S = newRun({ mode, heroes: team.map(id => ({ id, ...t })), seed: 11 + r * 7919 }); const bot = makeBot(); while (!S.over && S.t < 7200) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } res.push(S.won ? S.nights : S.night - 1); }
    out.push(`${mode} ${res.join(',')} (avg ${(res.reduce((a, b) => a + b, 0) / res.length).toFixed(1)})`);
  }
  console.log(`lv ${String(lv).padStart(2)} power ${String(pw).padStart(6)} | ${out.join(' | ')}`);
}
