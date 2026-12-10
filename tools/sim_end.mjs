// Endgame check at fixed max-level teams (lv 60, 6 stars, gear G, awakening AW, shaman SH). node tools/sim_end.mjs  (env STAGES, TEAM, AW, G, RUNS)
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { stageInfo, heroPower, recPower, talentPoints, TALENTS } from '../src/data.js';
const team = (process.env.TEAM || 'kael,ember,seraph').split(','), RUNS = +(process.env.RUNS || 4), AW = +(process.env.AW || 0), G = +(process.env.G || 96);
const H = { lv: 60, stars: 6, aw: AW, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } };
const ORDER = ['bolt', 'rdmg', 'ember', 'quick', 'rcd', 'glow', 'burn', 'wide', 'hands', 'twin', 'mend', 'relight'];
const shaman = () => { const lv = 60; let pts = talentPoints(lv); const tal = {}; let go = true; while (pts > 0 && go) { go = false; for (const k of ORDER) { if (pts <= 0) break; if ((tal[k] || 0) < TALENTS[k].max) { tal[k] = (tal[k] || 0) + 1; pts--; go = true; } } } return { lv, tal, s2: 'wolves', mask: 'spirit', staff: 'oak' }; };
const pw = team.reduce((a, id) => a + heroPower(id, 60, 6, H.gm, AW), 0);
for (const st of (process.env.STAGES || '38,40,41,43,45,48,50').split(',').map(Number)) {
  const line = [];
  for (const diff of ['easy', 'normal', 'hard']) { let w = 0; for (let r = 0; r < RUNS; r++) { const S = newRun({ stage: st, diff, heroes: team.map(id => ({ id, ...H })), seed: 31 + r * 7919, shaman: shaman() }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; } line.push(`${diff[0].toUpperCase()} ${w}/${RUNS}`); }
  console.log(`stage ${stageInfo(st).name.padEnd(5)} rec ${String(recPower(st)).padStart(6)} | power ${pw} | ${line.join('  ')}`);
}
