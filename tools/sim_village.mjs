// Village pacing: a player who plays RUNS battles a day (wins, one new stage every 2 wins, Normal) and checks in 3 times a day,
// collecting and upgrading (Keep first, then the cheapest useful building). Prints the day each Keep level is reached.  node tools/sim_village.mjs
import * as M from '../src/meta.js';
import { VB_ORDER, stageReward, STAGES } from '../src/data.js';
const RUNS = +(process.env.RUNS || 6), DAYS = +(process.env.DAYS || 40);
const store = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; } };
let t = Date.parse('2026-12-01T08:00:00Z'); const m = M.load(store, t); let wins = 0; const reached = { 1: 0 };
for (let day = 1; day <= DAYS; day++) {
  for (const hour of [8, 13, 20]) {
    t = Date.parse('2026-12-01T00:00:00Z') + (day - 1) * 864e5 + hour * 3600e3; M.vTick(m, t); M.vCollect(m, t);
    for (let r = 0; r < RUNS / 3; r++) { wins++; const n = wins % 2 ? Math.min(STAGES, m.stage) : Math.max(1, m.stage - 1); M.finishStage(m, n, 'normal', true, 4, 4, 2, 80, Math.random); }
    for (let k = 0; k < 4; k++) { M.vTick(m, t); const ids = ['keep', ...VB_ORDER.filter(i => i !== 'keep').sort((a, b) => (m.village.b[a] || 0) - (m.village.b[b] || 0))]; const id = ids.find(i => M.vCanUp(m, i, t).ok); if (!id) break; M.vUpgrade(m, id, t); }
    const kl = m.village.b.keep; if (!reached[kl]) reached[kl] = day; if (process.env.DBG && hour === 20 && day % 3 === 0) console.log(day, 'keep', kl, M.vCanUp(m, 'keep', t).why, JSON.stringify(m.village.res), 'cap', M.vCap(m), 'stage', m.stage);
  }
}
console.log(`runs/day ${RUNS}: Keep level reached on day ->`, JSON.stringify(reached), '| stage', m.stage, '| buildings', JSON.stringify(m.village.b));
