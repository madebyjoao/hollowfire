// Hollowfire — a simple player bot, used by the balance sim and by browser tests (window.__auto).
import { BUILDINGS, PLOTS, ENEMIES, FEED, SHAMAN } from './data.js';
import { fireR, build, upgrade, feed, nova, skill2, canAfford, skipDay, choose } from './sim.js';

// what to build, in order: [type, plot] or ['up', plot]
export const PLAN = [
  ['tower', 6], ['hut', 0], ['tower', 11], ['torch', 8], ['lodge', 3], ['tower', 13], ['totem', 1], ['hut', 2],
  ['torch', 14], ['tower', 9], ['up', 6], ['up', 11], ['well', 4], ['totem', 5], ['up', 13], ['up', 1], ['torch', 10],
  ['tower', 15], ['tower', 7], ['up', 9], ['up', 0], ['up', 6], ['up', 11], ['up', 5], ['up', 1], ['tower', 12], ['up', 4],
  ['up', 13], ['up', 9], ['up', 15], ['up', 7], ['up', 3],
];
export function makeBot(opt = {}) {
  const skill = opt.skill ?? 0.8; let think = 0, step = 0, rnd = opt.rnd || Math.random;
  return function bot(S, dt) {
    if (S.choice) { choose(S, opt.pick ? opt.pick(S.choice) : S.choice[Math.floor(rnd() * S.choice.length)]); return; }
    think -= dt; const sh = S.sh;
    // economy: keep fuel healthy first, then build
    const fuelLow = S.fuel < S.fuelMax * (S.phase === 'night' ? 0.55 : 0.45);
    if (fuelLow && S.wood >= FEED) feed(S);
    else if (step < PLAN.length) {
      const [t, p] = PLAN[step], b = S.plots[p].b;
      if (t === 'up') { if (!b) step++; else if (b.lv >= 3) step++; else if (canAfford(S, BUILDINGS[b.type].cost[b.lv]) && (S.fuel > S.fuelMax * 0.5 || S.phase === 'day')) { upgrade(S, p); step++; } }
      else if (b) { step++; } else if (canAfford(S, BUILDINGS[t].cost[0]) && (S.fuel > S.fuelMax * 0.4)) { build(S, p, t); step++; }
    } else if (S.wood > 60 && S.fuel < S.fuelMax - 15) feed(S);
    // rebuild ruins from the plan
    if (S.phase === 'day' && step > 0) for (let k = 0; k < step; k++) { const [t, p] = PLAN[k]; if (t !== 'up' && !S.plots[p].b && canAfford(S, BUILDINGS[t].cost[0])) build(S, p, t); }
    if (think > 0) return; think = 0.25 + (1 - skill) * 0.3;
    if (sh.dead > 0) return;
    // movement: hold between the fire and the nearest threat; retreat when hurt
    const FR = fireR(S);
    let tgt = null, bd = 1e9;
    for (const e of S.en) { const r = Math.hypot(e.x, e.z); if (r > FR + 4) continue; const s = r - (ENEMIES[e.type].fly ? 2 : 0); if (s < bd) { bd = s; tgt = e; } }
    let gx = 0, gz = 1.8;
    const gob = S.en.find(e => ENEMIES[e.type].thief && e.hp > 0);
    if (sh.hp < sh.max * 0.35) { gx = 0; gz = 1.4; }
    else if (gob && rnd() < skill + 0.15) { gx = gob.x; gz = gob.z; }
    else if (tgt) { const r = Math.hypot(tgt.x, tgt.z) || 1, keep = Math.max(1.4, r - SHAMAN.range * 0.6); gx = tgt.x / r * keep; gz = tgt.z / r * keep; }
    const dx = gx - sh.x, dz = gz - sh.z, m = Math.hypot(dx, dz);
    if (m > 0.4) { sh.vx = dx / m; sh.vz = dz / m; } else { sh.vx = 0; sh.vz = 0; }
    // nova when it pays off
    let near = 0, boss = false; for (const e of S.en) if (Math.hypot(e.x - sh.x, e.z - sh.z) < SHAMAN.nova.r) { near++; if (ENEMIES[e.type].boss) boss = true; }
    if ((near >= 4 || boss) && rnd() < skill) nova(S);
    if (sh.s2 && sh.s2.cd <= 0 && (near >= 3 || boss || (sh.s2.id === 'totem' && sh.hp < sh.max * 0.6)) && rnd() < skill) skill2(S);
  };
}
