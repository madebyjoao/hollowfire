// Fight value per Power point, for D.pk. For each hero (+ partner wren) at K x recommended power (K = 0.9, 1.1, 1.3),
// Hard, stages 12/18/25: score = share of nights survived (+ fire left if won). Fits score = a + b ln K and prints the K
// where the hero reaches the reference score REF; suggested factor = current pk x 1.1 / K*.  node tools/sim_pk.mjs [ids]
import { newRun, update } from '../src/sim.js';
import { makeBot } from '../src/bot.js';
import { HEROES, HERO_IDS, heroPower, recPower, MONSTER_EL } from '../src/data.js';
// measure without elements (weakness depends on the chapter, not the hero)
if (!process.env.ELEMENTS) for (const k of Object.keys(MONSTER_EL)) MONSTER_EL[k] = [null, null];
const IDS = process.argv[2] ? process.argv[2].split(',') : HERO_IDS, PART = 'wren', RUNS = +(process.env.RUNS || 6), REF = +(process.env.REF || 0.95);
const STAGES = (process.env.STAGES || '12,18,25').split(',').map(Number), KS = [0.9, 1.1, 1.3];
// continuous power: pick the level just under the target, then top up with gear
const tierAt = (lv, g) => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.6 * g; return { lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: lv * 0.32 } }; };
const pw = (id, t) => heroPower(id, t.lv, t.stars, t.gm) + heroPower(PART, t.lv, t.stars, t.gm);
function fit(id, need) { let lv = 1; while (lv < 60 && pw(id, tierAt(lv + 1, 1)) < need) lv++; let g = 1; while (g < 4 && pw(id, tierAt(lv, g)) < need) g += 0.02; return tierAt(lv, g); }
for (const id of IDS) {
  const pts = [];
  for (const K of KS) { let s = 0, n = 0; for (const st of STAGES) { const t = fit(id, recPower(st) * K); for (let r = 0; r < RUNS; r++) {
    const S = newRun({ stage: st, diff: 'hard', heroes: [id, PART].map(h => ({ id: h, ...t })), seed: 91 + r * 7919 + st * 13 }); const bot = makeBot();
    while (!S.over && S.t < 3600) { bot(S, 1 / 20); update(S, 1 / 20); S.ev.length = 0; } s += S.won ? 1 + 0.5 * S.fuel / S.fuelMax : (S.night - 1) / S.nights; n++; } } pts.push([Math.log(K), s / n]); }
  const mx = pts.reduce((a, p) => a + p[0], 0) / 3, my = pts.reduce((a, p) => a + p[1], 0) / 3, b = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), a = my - b * mx;
  const Kstar = Math.exp((REF - a) / Math.max(0.05, b)), sug = (HEROES[id].pk || 1) * 1.1 / Kstar;
  console.log(`${id.padEnd(8)} ${HEROES[id].rar.padEnd(3)} ${HEROES[id].role.padEnd(8)} s ${pts.map(p => p[1].toFixed(2)).join('/')}  K* ${Kstar.toFixed(2)}  pk ${sug.toFixed(2)}`);
}
