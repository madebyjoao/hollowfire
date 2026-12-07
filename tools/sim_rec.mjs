// Balance at the recommended power: for each stage, give Bran+Wren the level/stars/gear whose power just reaches the stage's
// recommended power, then the bot plays Easy/Normal/Hard. node tools/sim_rec.mjs  (env STAGES, RUNS, TEAM)
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { stageInfo, heroPower, recPower, talentPoints, TALENTS, SKILL2 } from '../src/data.js';
const team = (process.env.TEAM || 'bran,wren').split(','), RUNS = +(process.env.RUNS || 8);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const pow = (t) => team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
const K = +(process.env.K || 1), SH = +(process.env.SH || 0);
// SH=1: the shaman's level follows the stage (about where souls put you), talents spent in a fixed order, best skill unlocked
const ORDER = ['bolt', 'rdmg', 'ember', 'quick', 'rcd', 'glow', 'burn', 'wide', 'hands', 'twin', 'mend', 'relight'];
const shamanAt = (st) => { if (!SH) return null; const lv = Math.min(60, Math.max(1, Math.round(st * SH))); let pts = talentPoints(lv); const tal = {}, tierOk = (k) => { const T = TALENTS[k]; if (T.tier === 1) return true; return Object.keys(TALENTS).filter(j => TALENTS[j].br === T.br && TALENTS[j].tier === T.tier - 1).every(j => (tal[j] || 0) >= 1); };
  let go = true; while (pts > 0 && go) { go = false; for (const k of ORDER) { if (pts <= 0) break; if ((tal[k] || 0) < TALENTS[k].max && tierOk(k)) { tal[k] = (tal[k] || 0) + 1; pts--; go = true; } } }
  const s2 = lv >= 15 ? 'wolves' : lv >= 5 ? 'wall' : null; return { lv, tal, s2, mask: 'spirit', staff: 'oak' }; };
for (const st of (process.env.STAGES || '1,3,5,8,10,13,15,18,20,23,25,28,30').split(',').map(Number)) {
  let lv = 1; while (lv < 60 && pow(tier(lv)) < recPower(st) * K) lv++;
  const t = tier(lv), line = [];
  for (const diff of ['easy', 'normal', 'hard']) { let w = 0; for (let r = 0; r < RUNS; r++) { const S = newRun({ stage: st, diff, heroes: team.map(id => ({ id, ...t })), seed: 31 + r * 7919, shaman: shamanAt(st) }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; } line.push(`${diff[0].toUpperCase()} ${w}/${RUNS}`); }
  console.log(`stage ${stageInfo(st).name.padEnd(5)}${SH ? ' sh' + shamanAt(st).lv : ''} rec ${String(recPower(st)).padStart(6)} | team lv ${String(lv).padStart(2)} ★${t.stars} power ${String(pow(t)).padStart(6)} | ${line.join('  ')}`);
}
