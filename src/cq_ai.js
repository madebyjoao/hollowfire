// Conquest AI (v0.15): runs one side with the same commands the player has. Called about once a second.
import { ally, baseOf, research, canResearch, ageOf, upOf, unlocked, jobTo, CQ, BASE, popCap, popUsed, canPay, place, train, cmdGather, cmdFarm, cmdMove, cmdAttack, nearestNode, canPlace, snap, dist, autoJob, other } from './cq_sim.js';
const B = CQ.B, U = CQ.U;
const mine = (S, side) => ({ u: S.units.filter(u => u.side === side), b: S.blds.filter(b => b.side === side) });
const count = (L, k) => L.filter(x => x.k === k).length;

// find a free spot for a building near (x, z), searching outward
// (v0.17.2) the search is mirrored per side, so every lord lays out its town the same way relative to its corner
function spot(S, k, x, z, minR = 3, maxR = 14, side = 'b') {
  const P = baseOf(S, side), sx = -Math.sign(P.x) || 1, sz = -Math.sign(P.z) || 1;
  for (let r = minR; r <= maxR; r += 1) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + r * 0.7, p = snap(k, x + Math.cos(a) * r * sx, z + Math.sin(a) * r * sz); if (canPlace(S, k, p.x, p.z)) return p; }
  return null;
}
function build(S, side, k, near, builders, minR, maxR) {
  if (!canPay(S, side, B[k].cost)) return false;
  const p = spot(S, k, near.x, near.z, minR, maxR, side); if (!p) return false;
  const b = place(S, side, k, p.x, p.z); if (!b) return false;
  for (const u of builders) { u.task = { t: 'build', bid: b.id }; u.path = null; }
  return true;
}
export function aiTick(S, side, opt = {}) {
  const D = CQ.DIFF[opt.diff || S.diff], A = S.ai[side], me = mine(S, side), tc = me.b.find(b => b.k === 'tc'); if (!tc) return;
  A.t = (A.t || 0); const now = S.t;
  const vills = me.u.filter(u => u.k === 'villager'), army = me.u.filter(u => U[u.k].mil), R = S.res[side];
  const building = me.b.filter(b => !b.done);
  // 1. economy: villagers from the Town Center, idle villagers back to work
  if (vills.length + tc.q.filter(k => k === 'villager').length < (opt.vill || D.vill) && tc.q.length < 2) train(S, side, tc.id, 'villager');
  for (const u of vills) if (!u.task) autoJob(S, u);
  const free = () => vills.filter(u => u.task && u.task.t === 'gather');
  // unfinished buildings without a builder get one
  for (const b of building) if (!vills.some(u => u.task && u.task.t === 'build' && u.task.bid === b.id)) { const u = free().sort((p, q) => dist(p.x, p.z, b.x, b.z) - dist(q.x, q.z, b.x, b.z))[0]; if (u) { u.task = { t: 'build', bid: b.id }; u.path = null; } }
  // 2. houses before the cap
  if (popCap(S, side) - popUsed(S, side) <= 3 && popCap(S, side) < CQ.popMax && !building.some(b => b.k === 'house')) build(S, side, 'house', tc, free().slice(0, 1), 5, 12);
  // 3. camps by the work, farms when berries run low, military buildings
  const n = vills.length;
  if (n >= 7 && !count(me.b, 'lumber')) { const t = nearestNode(S, 'tree', tc.x, tc.z, 30); if (t) build(S, side, 'lumber', t, free().slice(0, 1), 2, 6); }
  if (n >= 11 && !count(me.b, 'mine')) { const g = nearestNode(S, 'gold', tc.x, tc.z, 30); if (g) build(S, side, 'mine', g, free().slice(0, 1), 2, 6); }
  const farms = count(me.b, 'farm'), berries = nearestNode(S, 'berry', tc.x, tc.z, 14);
  const farmCap = R.wood > 250 && R.food < 250 ? 14 : Math.min(8, Math.floor(n / 3));
  if (n >= 9 && farms < farmCap && (!berries || farms < 2) && !building.some(b => b.k === 'farm') && R.wood >= 120) build(S, side, 'farm', tc, free().slice(0, 1), 4, 12);
  // too much wood and too little food or gold: move two woodcutters
  if (now - (A.rebal || 0) > 20 && R.wood > 500 && (R.food < 200 || R.gold < 100)) { A.rebal = now; const wc = vills.filter(u => u.task && u.task.t === 'gather' && (S.nodes.find(q => q.id === u.task.nid) || {}).k === 'tree').slice(0, 2); for (const u of wc) { u.task = null; jobTo(S, u, R.food < 200 ? 'food' : 'gold'); } }
  if (n >= 10 && !count(me.b, 'barracks') && !building.some(b => b.k === 'barracks')) build(S, side, 'barracks', tc, free().slice(0, 2), 6, 13);
  if (n >= 14 && count(me.b, 'barracks') && !count(me.b, 'range') && !building.some(b => b.k === 'range')) build(S, side, 'range', tc, free().slice(0, 2), 6, 13);
  if (opt.towers !== false && n >= 18 && count(me.b, 'tower') < (S.diff === 'hard' ? 2 : 1) && !building.some(b => b.k === 'tower') && R.stone >= 150) build(S, side, 'tower', { x: tc.x * 0.8, z: tc.z * 0.8 }, free().slice(0, 1), 2, 6);
  // saving up for the next age: no new soldiers or upgrades until it is paid for
  const ag = ageOf(S, side), a2 = opt.age2 ?? D.age2, a3 = opt.age3 ?? D.age3;
  const nextAge = ag === 1 && a2 && now >= a2 && n >= 12 ? 'age2' : ag === 2 && a3 && now >= a3 && n >= 18 ? 'age3' : null;
  const saving = nextAge && !canResearch(S, side, nextAge) && !A.defending && army.length >= 8;
  // 4. army: keep the barracks and range busy, mixed by what we can afford
  if (n >= 10 && !saving) for (const b of me.b.filter(b => b.done && (b.k === 'barracks' || b.k === 'range') && b.q.length < 2)) {
    let pick = b.k === 'range' ? 'archer' : (unlocked(S, side, 'knight') && R.gold > 150 && army.filter(u => u.k === 'knight').length < army.length / 3 ? 'knight' : 'spear');
    // counter what the enemy fields (seen units only): archers -> knights, knights -> spears, siege -> knights
    if (b.k === 'barracks' && (opt.counter ?? D.counter)) { const fc = { archer: 0, knight: 0, spear: 0, siege: 0 }; for (const u of S.units) if (!ally(u.side, side) && A.seenU && A.seenU.includes(u.id)) { if (U[u.k].siege) fc.siege++; else if (fc[u.k] !== undefined) fc[u.k]++; }
      if (fc.knight >= 3 && fc.knight >= fc.archer) pick = 'spear'; else if ((fc.archer >= 3 || fc.siege) && unlocked(S, side, 'knight') && R.gold >= 70) pick = 'knight'; }
    if (pick === 'archer' && R.gold < 60) continue;
    train(S, side, b.id, pick);
  }
  // 4b. ages, Blacksmith upgrades, siege (v0.16)
  const age = ageOf(S, side), age2 = opt.age2 ?? D.age2, age3 = opt.age3 ?? D.age3, upLv = opt.upLv ?? D.upLv, siege = opt.siege ?? D.siege;
  if (age === 1 && age2 && now >= age2 && n >= 12 && !canResearch(S, side, 'age2')) research(S, side, tc.id, 'age2');
  if (age === 2 && age3 && now >= age3 && n >= 18 && !canResearch(S, side, 'age3')) research(S, side, tc.id, 'age3');
  if (age >= 2 && n >= 14 && !count(me.b, 'smith') && !building.some(b => b.k === 'smith')) build(S, side, 'smith', tc, free().slice(0, 1), 5, 13);
  const smith = me.b.find(b => b.k === 'smith' && b.done);
  if (smith && !saving && !smith.q.length && R.food > 350 && R.gold > 180) { const up = upOf(S, side), k = up.atk <= up.arm ? 'atk' : 'arm', lv = up[k] + 1; if (lv <= upLv) research(S, side, smith.id, k + lv); }
  if (age >= 3 && siege && !count(me.b, 'workshop') && !building.some(b => b.k === 'workshop')) build(S, side, 'workshop', tc, free().slice(0, 2), 6, 13);
  const ws = me.b.find(b => b.k === 'workshop' && b.done);
  if (ws && ws.q.length < 1 && army.filter(u => U[u.k].siege).length < siege) train(S, side, ws.id, siege >= 3 && army.filter(u => u.k === 'catapult').length < 1 ? 'catapult' : 'ram');
  // 4c. what this side has seen (it plays by the same fog as you), scouting, raids, pulling hurt units back (v0.17)
  const smart = opt.smart ?? D.smart;
  if (smart) {
    const eyes = [...me.u, ...me.b.filter(b => b.done)], see = (o) => eyes.some(e => dist(e.x, e.z, o.x, o.z) < ((U[e.k] || B[e.k]).sight || 5) + 0.5);
    A.seenB = A.seenB || []; for (const b of S.blds) if (!ally(b.side, side) && !A.seenB.includes(b.id) && see(b)) A.seenB.push(b.id);
    A.seenB = A.seenB.filter(id => S.blds.some(b => b.id === id)); A.seenU = S.units.filter(u => !ally(u.side, side) && see(u)).map(u => u.id);
    // scout: the first soldier walks a loop through the middle to your side and back
    if (!A.scouted && now > 100) { const sc = army.find(u => u.k !== 'champion' && !U[u.k].siege && !u.task); if (sc) { A.scouted = true; A.scout = sc.id; A.scoutI = 0; } }
    const sc = A.scout && S.units.find(u => u.id === A.scout);
    if (sc) { const foe = baseOf(S, other(side)), pts = [[0, 0], [foe.x * 0.55 + foe.z * 0.25, foe.z * 0.55 - foe.x * 0.25], [foe.x * 0.7, foe.z * 0.7], [foe.x * 0.55 - foe.z * 0.25, foe.z * 0.55 + foe.x * 0.25], [tc.x, tc.z]];
      if (sc.hp < sc.max * 0.5 || A.scoutI >= pts.length) A.scout = null; else if (!sc.task || (sc.task.t === 'move' && dist(sc.x, sc.z, sc.task.x, sc.task.z) < 1.5)) { const q = pts[A.scoutI++]; sc.task = { t: 'move', x: q[0], z: q[1] }; sc.path = null; } }
    // raid: a few fast soldiers go for villagers working away from their Town Center, and come back when hurt
    const raidT = opt.raid ?? D.raid;
    if (raidT && age >= 2 && now >= (A.nextRaid ?? (age2 + 60))) {
      const ftc = S.blds.find(b => !ally(b.side, side) && b.k === 'tc'), prey = S.units.filter(u => !ally(u.side, side) && u.k === 'villager' && A.seenU.includes(u.id) && (!ftc || dist(u.x, u.z, ftc.x, ftc.z) > 10) && !S.units.some(o => !ally(o.side, side) && U[o.k].mil && dist(o.x, o.z, u.x, u.z) < 6));
      const pool = army.filter(u => (u.k === 'knight' || u.k === 'spear') && !u.raid && u.id !== A.scout && (!u.task || u.task.auto || u.task.t === 'move')).sort((p, q) => (q.k === 'knight') - (p.k === 'knight')).slice(0, 3);
      if (prey.length && pool.length >= 2) { A.nextRaid = now + raidT; for (const u of pool) { u.raid = now; u.task = { t: 'attack', tk: 'u', tid: prey[0].id }; u.path = null; } }
      else if (!prey.length && A.seenU.length === 0) A.nextRaid = now + 20;   // look again later
    }
    for (const u of army) if (u.raid) { if (now - u.raid > 45 || u.hp < u.max * 0.4) { u.raid = 0; u.task = { t: 'move', x: tc.x, z: tc.z }; u.path = null; } else if (!u.task || u.task.t !== 'attack') { const v = S.units.filter(o => !ally(o.side, side) && o.k === 'villager' && dist(o.x, o.z, u.x, u.z) < 9).sort((p, q) => dist(p.x, p.z, u.x, u.z) - dist(q.x, q.z, u.x, u.z))[0]; if (v) { u.task = { t: 'attack', tk: 'u', tid: v.id }; u.path = null; } } }
    // a badly hurt champion walks home to heal
    for (const u of army) { if (u.k !== 'champion' || u.retreat) continue; const low = 0.25; if (u.hp < u.max * low && u.task && u.task.t === 'attack' && dist(u.x, u.z, tc.x, tc.z) > 12) { u.retreat = true; u.raid = 0; u.task = { t: 'move', x: tc.x, z: tc.z }; u.path = null; } }
    for (const u of army) if (u.retreat && u.hp > u.max * 0.85) u.retreat = false;
  }
  // 5. defend the base, then attack in waves
  const home = baseOf(S, side), foe = S.units.filter(u => !ally(u.side, side) && dist(u.x, u.z, home.x, home.z) < 15);
  if (foe.length) { const fighters = army.filter(u => !U[u.k].onlyBld && (!u.task || u.task.t !== 'attack' || u.task.auto)); if (fighters.length) cmdAttack(S, fighters.map(u => u.id), 'u', foe[0].id); A.defending = true; return; }
  A.defending = false;
  const first = opt.first ?? D.first, every = opt.every ?? D.every, wave = opt.wave ?? D.wave;
  if (A.nextWave === undefined) A.nextWave = first;
  if (now >= A.nextWave && army.length >= Math.min(wave + (A.waves || 0) * 2, 24)) {
    A.waves = (A.waves || 0) + 1; A.nextWave = now + every;
    const tgt = S.blds.filter(b => !ally(b.side, side) && (!smart || (A.seenB || []).includes(b.id))).sort((a, b) => dist(a.x, a.z, home.x, home.z) - dist(b.x, b.z, home.x, home.z))[0];
    const go = army.filter(u => !u.retreat && !u.raid && u.id !== A.scout); const foeB = baseOf(S, other(side)), to = tgt || foeB; cmdMove(S, go.map(u => u.id), to.x, to.z, true);
    S.ev.push({ t: 'wave', side, n: army.length });
  } else if (army.length && now > A.nextWave + 60) A.nextWave = now;   // never wait forever
  // armies on the way keep marching; idle soldiers gather by the Town Center
  for (const u of army) if (!u.task && !u.retreat && dist(u.x, u.z, tc.x, tc.z) > 10) cmdMove(S, [u.id], tc.x - Math.sign(tc.x) * 5, tc.z - Math.sign(tc.z) * 5);
}
