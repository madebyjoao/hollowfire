// Raid battles with and without village troops. node tools/sim_raidtroops.mjs
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { heroPower, LORDS, recPower } from '../src/data.js';
const team = ['bran', 'wren'], RUNS = +(process.env.RUNS || 4), K = +(process.env.K || 0.85);
const tier = (lv) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: G * 0.2 } }; };
const pow = (t) => team.reduce((a, id) => a + heroPower(id, t.lv, t.stars, t.gm), 0);
const BL = (L) => Math.ceil(L.lv / 2), ARMY = (L) => { const c = 15 * BL(L); return { spear: Math.round(c * 0.5), archer: Math.round(c * 0.35), knight: Math.round(c * 0.15) }; };
for (const L of LORDS.slice(0, 6)) {
  const need = recPower(3 * L.lv - 2) * K; let lv = 1; while (lv < 60 && pow(tier(lv)) < need) lv++;
  const out = [];
  for (const tr of [null, ARMY(L)]) { let w = 0, ally = 0; for (let r = 0; r < RUNS; r++) { const S = newRun({ mode: 'siege', siege: { raid: true, lv: L.lv, stage: 3 * L.lv - 2, lord: L.id }, heroes: team.map(id => ({ id, ...tier(lv) })), seed: 5 + r * 7919, troops: tr, troopK: 1 + 0.08 * (BL(L) - 1) }); const bot = makeBot(); while (!S.over && S.t < 3600) { bot(S, 1 / 30); update(S, 1 / 30); S.ev.length = 0; } if (S.won) w++; ally += S.allies.filter(a => a.kind === 'troop').length; } out.push(`${w}/${RUNS}` + (tr ? ` (alive ${(ally / RUNS).toFixed(1)})` : '')); }
  console.log(`${L.name.padEnd(17)} lv ${L.lv} team lv ${lv} | no troops ${out[0]} | troops ${out[1]}`);
}
