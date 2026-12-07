// Lord sieges at the node's power (RAID=1: raid battles at the recommended power of the lord's first stage): team (Bran+Wren, or TEAM) levelled until its power reaches the capital's power x K.  node tools/sim_siege.mjs
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { heroPower, LORDS, nodePower, nodeStage, recPower } from '../src/data.js';
const RAID = +(process.env.RAID || 0);
const team = (process.env.TEAM || 'bran,wren').split(','), RUNS = +(process.env.RUNS || 6), K = +(process.env.K || 1);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const pow = (t) => team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
for (const L of LORDS) {
  const node = { t: 'capital', lv: L.lv }, need = (RAID ? recPower(3 * L.lv - 2) : nodePower(node)) * K; let lv = 1; while (lv < 60 && pow(tier(lv)) < need) lv++;
  let w = 0; for (let r = 0; r < RUNS; r++) { const S = newRun({ mode: 'siege', siege: RAID ? { raid: true, lv: L.lv, stage: 3 * L.lv - 2, lord: L.id } : { lv: L.lv, stage: nodeStage(node), lord: L.id }, heroes: team.map(id => ({ id, ...tier(lv) })), seed: 5 + r * 7919 }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; }
  console.log(`${L.name.padEnd(17)} lv ${L.lv} power ${nodePower(node)} | team lv ${lv} power ${pow(tier(lv))} | wins ${w}/${RUNS}`);
}
