// Conquest (v0.15): a small real-time strategy match against one AI lord. Pure JSON state, no DOM, no Three.js.
// Side 'a' is the player, side 'b' the AI. Map is N x N cells of 1 unit, x and z in [-N/2, N/2].

export const CQ = {
  N: 72, carry: 10, popMax: 60,
  start: { wood: 300, food: 250, stone: 100, gold: 100 },
  RES: { tree: { k: 'wood', amt: 100, rate: 1.0 }, berry: { k: 'food', amt: 250, rate: 1.0 }, stone: { k: 'stone', amt: 800, rate: 0.75 }, gold: { k: 'gold', amt: 800, rate: 0.75 } },
  FARM_RATE: 0.8,
  B: {
    tc:       { name: 'Town Center', size: 4, hp: 2400, cost: { wood: 275, stone: 100 }, time: 90, pop: 5, drop: ['wood', 'food', 'stone', 'gold'], trains: ['villager'], research: ['age2', 'age3'], arrows: { dmg: 6, range: 8, cd: 1.6 }, sight: 9, age: 2 },
    house:    { name: 'House', size: 2, hp: 500, cost: { wood: 30 }, time: 15, pop: 5, sight: 4 },
    farm:     { name: 'Farm', size: 3, hp: 300, cost: { wood: 60 }, time: 12, farm: true, walk: true, sight: 3 },
    lumber:   { name: 'Lumber Camp', size: 2, hp: 600, cost: { wood: 100 }, time: 20, drop: ['wood'], sight: 5 },
    mine:     { name: 'Mining Camp', size: 2, hp: 600, cost: { wood: 100 }, time: 20, drop: ['stone', 'gold'], sight: 5 },
    barracks: { name: 'Barracks', size: 3, hp: 1200, cost: { wood: 175 }, time: 35, trains: ['spear', 'knight'], sight: 6 },
    range:    { name: 'Archery Range', size: 3, hp: 1200, cost: { wood: 175 }, time: 35, trains: ['archer'], sight: 6 },
    tower:    { name: 'Tower', size: 2, hp: 1000, cost: { wood: 50, stone: 125 }, time: 40, arrows: { dmg: 7, range: 7.5, cd: 1.4 }, sight: 9, age: 2 },
    smith:    { name: 'Blacksmith', size: 2, hp: 900, cost: { wood: 150 }, time: 30, research: ['atk1', 'atk2', 'atk3', 'arm1', 'arm2', 'arm3'], sight: 5, age: 2 },
    wall:     { name: 'Stone Wall', size: 1, hp: 450, cost: { stone: 6 }, time: 4, wall: true, sight: 2, age: 2 },
    workshop: { name: 'Siege Workshop', size: 3, hp: 1200, cost: { wood: 200, gold: 50 }, time: 40, trains: ['ram', 'catapult'], sight: 6, age: 3 },
  },
  BUILD_ORDER: ['house', 'farm', 'lumber', 'mine', 'barracks', 'range', 'smith', 'tower', 'wall', 'tc', 'workshop'],
  AGES: ['', 'Village Age', 'Castle Age', 'Kingdom Age'],
  AGE_GATHER: 0.1,   // each age after the first: villagers gather 10% faster
  // research: queued in a building like a unit, done once per side
  R: {
    age2: { name: 'Castle Age', cost: { food: 400, gold: 150 }, time: 50, age: 1, desc: 'Towers, knights, walls, Blacksmith; gather 10% faster' },
    age3: { name: 'Kingdom Age', cost: { food: 700, gold: 350, stone: 100 }, time: 70, age: 2, desc: 'Siege Workshop, last upgrades; gather 10% faster' },
    atk1: { name: 'Attack I', cost: { food: 100, gold: 50 }, time: 25, age: 2, desc: 'Soldiers +15% damage' },
    atk2: { name: 'Attack II', cost: { food: 200, gold: 120 }, time: 35, age: 2, need: 'atk1', desc: 'Soldiers +15% damage' },
    atk3: { name: 'Attack III', cost: { food: 300, gold: 220 }, time: 45, age: 3, need: 'atk2', desc: 'Soldiers +15% damage' },
    arm1: { name: 'Armour I', cost: { food: 100, wood: 60 }, time: 25, age: 2, desc: 'Soldiers take 12% less damage' },
    arm2: { name: 'Armour II', cost: { food: 200, wood: 120, gold: 60 }, time: 35, age: 2, need: 'arm1', desc: 'Soldiers take 12% less damage' },
    arm3: { name: 'Armour III', cost: { food: 300, wood: 160, gold: 160 }, time: 45, age: 3, need: 'arm2', desc: 'Soldiers take 12% less damage' },
  },
  U: {
    villager: { name: 'Villager', hp: 40, dmg: 3, range: 0.5, cd: 1.5, speed: 2.3, cost: { food: 50 }, time: 12, sight: 5 },
    spear:    { name: 'Spearman', hp: 55, dmg: 6, range: 0.6, cd: 1.4, speed: 2.5, cost: { food: 35, wood: 25 }, time: 11, bonus: { knight: 3, champion: 2 }, sight: 6, mil: true },
    archer:   { name: 'Archer', hp: 32, dmg: 5, range: 6, cd: 1.7, speed: 2.4, cost: { wood: 30, gold: 35 }, time: 13, sight: 7, ranged: true, mil: true },
    knight:   { name: 'Knight', hp: 120, dmg: 10, range: 0.6, cd: 1.6, speed: 3.4, cost: { food: 60, gold: 70 }, time: 18, bonus: { archer: 1.6, catapult: 2 }, sight: 6, mil: true, age: 2 },
    ram:      { name: 'Battering Ram', hp: 260, dmg: 30, range: 0.6, cd: 2.5, speed: 1.7, cost: { wood: 160, gold: 60 }, time: 24, sight: 4, mil: true, siege: true, onlyBld: true, pierce: 0.25, age: 3 },
    catapult: { name: 'Catapult', hp: 80, dmg: 22, range: 8.5, cd: 4.5, speed: 1.4, cost: { wood: 150, gold: 110 }, time: 28, sight: 9, mil: true, siege: true, ranged: true, splash: 1.6, age: 3 },
    champion: { name: 'Champion', hp: 420, dmg: 15, range: 0.7, cd: 1.3, speed: 2.8, cost: {}, time: 0, sight: 7, mil: true, hero: true },
  },
  BLD_DMG: { villager: 1, spear: 0.9, archer: 0.35, knight: 1.2, champion: 2, ram: 3, catapult: 2.5 },   // damage against buildings
  DIFF: {
    easy:   { gather: 0.75, vill: 14, first: 480, every: 200, wave: 4, champ: 10, name: 'Easy', age2: 420, age3: 0, upLv: 1, siege: 0, smart: true, raid: 0, counter: false },
    normal: { gather: 1.0, vill: 22, first: 360, every: 160, wave: 6, champ: 30, name: 'Normal', age2: 300, age3: 600, upLv: 2, siege: 2, smart: true, raid: 200, counter: true },
    // Hard (v0.17.2): two allied lords (sides b and c), each playing exactly like Normal; no bonus resources
    hard:   { gather: 1.0, vill: 22, first: 390, every: 170, wave: 6, champ: 30, name: 'Hard', age2: 300, age3: 600, upLv: 2, siege: 2, smart: true, raid: 220, counter: true, lords: 2, stagger: 85 },
  },
};
const U = CQ.U, B = CQ.B, N = CQ.N, H = N / 2;
const rngOf = (seed) => () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = (S) => { S.rs = (S.rs + 0x6D2B79F5) | 0; let t = S.rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const cellOf = (v) => Math.max(0, Math.min(N - 1, Math.floor(v + H)));
const idx = (cx, cz) => cz * N + cx;
const cx2x = (c) => c - H + 0.5;
export const BASE = { a: { x: -24, z: 24 }, b: { x: 24, z: -24 } };
// with two lords: you in one corner, the lords in the two corners next to you; the far corner is free land
export const BASE3 = { a: { x: -24, z: 24 }, b: { x: 24, z: 24 }, c: { x: -24, z: -24 } };
export const other = (side) => (side === 'a' ? 'b' : 'a');
// the lords (b, c) are one team against you (a)
export const ally = (p, q) => p === q || (p !== 'a' && q !== 'a');
export const baseOf = (S, side) => (S.base || BASE)[side];
export const sidesOf = (S) => S.sides || ['a', 'b'];

// ---------------------------------------------------------------- new match
export function newMatch(o = {}) {
  const seed = (o.seed ?? (Math.random() * 1e9)) | 0, r = rngOf(seed);
  const diff = o.diff || 'normal', quad = (CQ.DIFF[diff].lords || 1) > 1, sides = quad ? ['a', 'b', 'c'] : ['a', 'b'], BS = quad ? BASE3 : BASE;
  const per = (f) => Object.fromEntries(sides.map(k => [k, f(k)]));
  const S = { v: 1, seed, rs: seed ^ 0x9e3779b9, t: 0, nid: 1, diff, over: false, win: null, sides, base: BS, dead: {},
    res: per(() => ({ ...CQ.start })), units: [], blds: [], nodes: [], blk: new Array(N * N).fill(0), ev: [], ai: {}, stats: per(() => ({ kills: 0, lost: 0, gathered: 0 })) };
  // mirrored map: everything placed at (x, z) is also placed at (-x, -z); with two lords at all four mirror images
  const free = (x, z, s = 1) => { for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { const c = cellOf(x + i), d = cellOf(z + j); if (S.blk[idx(c, d)]) return false; } return Math.abs(x) < H - 2 && Math.abs(z) < H - 2; };
  const corners = quad ? [[-24, 24], [24, 24], [-24, -24], [24, -24]] : [[BASE.a.x, BASE.a.z], [BASE.b.x, BASE.b.z]];
  const nearBase = (x, z, r0) => corners.some(([cx, cz]) => dist(x, z, cx, cz) < r0);
  const addNode = (k, x, z) => { const s = k === 'stone' || k === 'gold' ? 2 : 1; if (!free(x, z, s)) return false; const n = { id: S.nid++, k, x: Math.floor(x) + s / 2, z: Math.floor(z) + s / 2, amt: CQ.RES[k].amt, s }; S.nodes.push(n); block(S, n.x, n.z, s, 1); return true; };
  const pair = (k, x, z) => { const s = k === 'stone' || k === 'gold' ? 2 : 1; x = Math.floor(x); z = Math.floor(z); if (addNode(k, x, z)) { addNode(k, -x - s, -z - s); if (quad) { addNode(k, -x - s, z); addNode(k, x, -z - s); } } };
  // bases: Town Center, 4 villagers and a champion each (placed below, after the map)
  // home resources near each base (player side, mirrored for the AI)
  const bx = BASE.a.x, bz = BASE.a.z;
  for (let i = 0; i < 6; i++) pair('berry', bx + 7 + (i % 3), bz - 3 + Math.floor(i / 3));
  pair('gold', bx - 2, bz - 11); pair('gold', bx + 11, bz + 3); pair('stone', bx - 8, bz - 7);
  // a forest edge behind each base, then forests across the map from noise
  for (let i = -10; i < 12; i++) for (let w = 0; w < 3; w++) { const x = bx - 12 - w + Math.floor(r() * 2), z = bz + i; if (r() < 0.85) pair('tree', x, z); }
  for (let i = -8; i < 10; i++) for (let w = 0; w < 3; w++) { const x = bx + i, z = bz + 9 + w; if (r() < 0.85) pair('tree', x, z); }
  const blobs = []; for (let i = 0; i < (quad ? 5 : 9); i++) blobs.push({ x: (r() - 0.5) * (N - 14), z: (r() - 0.5) * (N - 14), rr: 2.5 + r() * 4 });
  for (const b of blobs) for (let x = Math.floor(b.x - b.rr); x <= b.x + b.rr; x++) for (let z = Math.floor(b.z - b.rr); z <= b.z + b.rr; z++) { if (dist(x, z, b.x, b.z) > b.rr * (0.8 + r() * 0.3) || nearBase(x, z, 14) || nearBase(-x, -z, 14)) continue; pair('tree', x, z); }
  // contested mines in the middle
  pair('gold', 3 + Math.floor(r() * 4), -1 - Math.floor(r() * 4)); pair('stone', -9 - Math.floor(r() * 4), -6 - Math.floor(r() * 4)); pair('gold', 13 + Math.floor(r() * 4), 6 + Math.floor(r() * 4));
  // trees scattered along the map edge
  for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, d = H - 2 - r() * 3, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!nearBase(x, z, 12)) pair('tree', x, z); }
  for (const side of sides) {
    const P = BS[side], tc = addBld(S, side, 'tc', P.x, P.z, true);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; addUnit(S, side, 'villager', P.x + Math.cos(a) * 3.6, P.z + Math.sin(a) * 3.6); }
    const ch = o.champ && o.champ[side]; if (ch) { const u = addUnit(S, side, 'champion', P.x - Math.sign(P.x) * 4, P.z - Math.sign(P.z) * 4); u.hero = ch.id; u.max = u.hp = Math.round(U.champion.hp * ch.k); u.dk = ch.k; u.rangeK = ch.ranged ? 1 : 0; }
    S.ai[side] = { gather: side !== 'a' ? CQ.DIFF[S.diff].gather : 1 };
    if (side === 'c') S.ai.c.nextWave = CQ.DIFF[S.diff].first + (CQ.DIFF[S.diff].stagger || 0);   // the two lords take turns
  }
  return S;
}
function block(S, x, z, s, v) { const x0 = Math.round(x - s / 2), z0 = Math.round(z - s / 2); for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { const c = cellOf(x0 + i), d = cellOf(z0 + j); S.blk[idx(c, d)] = v; } }
export function addUnit(S, side, k, x, z) { const D = U[k], u = { id: S.nid++, side, k, x, z, hp: D.hp, max: D.hp, task: null, path: null, at: 0, face: side === 'a' ? -0.8 : 2.3, carry: null, moving: false, dk: 1 }; S.units.push(u); return u; }
function addBld(S, side, k, x, z, done) { const D = B[k], b = { id: S.nid++, side, k, x, z, hp: done ? D.hp : 1, max: D.hp, done: !!done, prog: done ? 1 : 0, q: [], qt: 0, rally: null, at: 0 }; S.blds.push(b); if (!D.walk) block(S, x, z, D.size, 2); return b; }

// ---------------------------------------------------------------- queries
export const popCap = (S, side) => Math.min(CQ.popMax, S.blds.filter(b => b.side === side && b.done).reduce((a, b) => a + (B[b.k].pop || 0), 0));
export const popUsed = (S, side) => S.units.filter(u => u.side === side && u.k !== 'champion').length + S.blds.filter(b => b.side === side).reduce((a, b) => a + b.q.filter(k => U[k]).length, 0);
export const ageOf = (S, side) => (S.age && S.age[side]) || 1;
export const upOf = (S, side) => (S.up && S.up[side]) || { atk: 0, arm: 0 };
export const done = (S, side, k) => !!(S.done && S.done[side] && S.done[side].includes(k));
const queued = (S, side, k) => S.blds.some(b => b.side === side && b.q.includes(k));
const itemOf = (k) => U[k] || CQ.R[k];
// can this side research k now (age, prerequisite, not done or queued)? returns '' or the reason
export function canResearch(S, side, k) { const r = CQ.R[k]; if (!r) return 'no'; if (done(S, side, k)) return 'done'; if (queued(S, side, k)) return 'queued';
  if (k === 'age2' || k === 'age3') { if (ageOf(S, side) !== r.age) return ageOf(S, side) > r.age ? 'done' : 'age'; } else if (ageOf(S, side) < r.age) return 'age';
  if (r.need && !done(S, side, r.need)) return 'need'; return ''; }
export const unlocked = (S, side, k) => ageOf(S, side) >= ((B[k] || U[k] || {}).age || 1);
export const canPay = (S, side, cost) => Object.entries(cost).every(([k, n]) => S.res[side][k] >= n);
const pay = (S, side, cost) => { for (const [k, n] of Object.entries(cost)) S.res[side][k] -= n; };
const refund = (S, side, cost) => { for (const [k, n] of Object.entries(cost)) S.res[side][k] += n; };
export const unitById = (S, id) => S.units.find(u => u.id === id);
export const bldById = (S, id) => S.blds.find(b => b.id === id);
export const nodeById = (S, id) => S.nodes.find(n => n.id === id);
export function canPlace(S, k, x, z) {
  const s = B[k].size, x0 = Math.round(x - s / 2), z0 = Math.round(z - s / 2);
  if (Math.abs(x) > H - s - 1 || Math.abs(z) > H - s - 1) return false;
  for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) { const c = x0 + i + H, d = z0 + j + H; if (c < 0 || d < 0 || c >= N || d >= N) return false; const inner = i >= 0 && j >= 0 && i < s && j < s; if (inner && S.blk[idx(c, d)]) return false; }
  // farms may not overlap other farms
  if (S.blds.some(b => B[b.k].walk && Math.abs(b.x - x) < (s + B[b.k].size) / 2 && Math.abs(b.z - z) < (s + B[b.k].size) / 2)) return false;
  if (S.units.some(u => !U[u.k].mil && false)) return false;
  return true;
}
// snap a building to the grid: even sizes sit on cell corners, odd on cell centres
export const snap = (k, x, z) => { const s = B[k].size, o = s % 2 ? 0.5 : 0; return { x: Math.round(x - o) + o, z: Math.round(z - o) + o }; };

// ---------------------------------------------------------------- pathfinding: A* on the grid, then straightened
function walk(S, c, d) { return c >= 0 && d >= 0 && c < N && d < N && !S.blk[idx(c, d)]; }
function los(S, x0, z0, x1, z1) { const n = Math.ceil(dist(x0, z0, x1, z1) * 2.5); for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (!walk(S, cellOf(x), cellOf(z))) return false; } return true; }
export function findPath(S, x0, z0, x1, z1, reach = 0.6) {
  if (los(S, x0, z0, x1, z1) && walk(S, cellOf(x1), cellOf(z1))) return [[x1, z1]];
  let sc = cellOf(x0), sd = cellOf(z0);
  if (!walk(S, sc, sd)) { let best = null, bd = 1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (walk(S, sc + i, sd + j) && i * i + j * j < bd) { bd = i * i + j * j; best = [sc + i, sd + j]; } if (best) { sc = best[0]; sd = best[1]; } }
  const goal = (c, d) => dist(cx2x(c), cx2x(d), x1, z1) <= reach + 0.42;
  const open = [idx(sc, sd)], g = new Map([[idx(sc, sd), 0]]), from = new Map(), fsc = new Map([[idx(sc, sd), dist(cx2x(sc), cx2x(sd), x1, z1)]]), closed = new Set();
  let end = null, nearest = idx(sc, sd), nh = 1e9, steps = 0;
  while (open.length && steps++ < 5000) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (fsc.get(open[i]) < fsc.get(open[bi])) bi = i;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (closed.has(cur)) continue; closed.add(cur);
    const c = cur % N, d = (cur / N) | 0, hh = dist(cx2x(c), cx2x(d), x1, z1); if (hh < nh) { nh = hh; nearest = cur; }
    if (goal(c, d)) { end = cur; break; }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (!i && !j) continue; const nc = c + i, nd = d + j; if (!walk(S, nc, nd)) continue; if (i && j && (!walk(S, c + i, d) || !walk(S, c, d + j))) continue;
      const k = idx(nc, nd); if (closed.has(k)) continue; const ng = g.get(cur) + (i && j ? 1.414 : 1); if (ng < (g.get(k) ?? 1e9)) { g.set(k, ng); from.set(k, cur); fsc.set(k, ng + dist(cx2x(nc), cx2x(nd), x1, z1)); open.push(k); } }
  }
  if (end === null) end = nearest;
  const cells = []; for (let k = end; k !== undefined && k !== idx(sc, sd); k = from.get(k)) cells.push([cx2x(k % N), cx2x((k / N) | 0)]); cells.reverse();
  // straighten: keep only the points we cannot see past
  const out = []; let px = x0, pz = z0, i = 0;
  while (i < cells.length) { let j = cells.length - 1; while (j > i && !los(S, px, pz, cells[j][0], cells[j][1])) j--; out.push(cells[j]); px = cells[j][0]; pz = cells[j][1]; i = j + 1; }
  if (end !== null && goal(end % N, (end / N) | 0) && walk(S, cellOf(x1), cellOf(z1)) && out.length && los(S, out[out.length - 1][0], out[out.length - 1][1], x1, z1)) out.push([x1, z1]);
  return out;
}

// ---------------------------------------------------------------- commands (used by the player UI and the AI)
const setTask = (S, u, task) => { u.task = task; u.path = null; u.pathFor = null; };
export function cmdMove(S, ids, x, z, aggro = false) {
  const us = ids.map(id => unitById(S, id)).filter(Boolean); const n = us.length, cols = Math.ceil(Math.sqrt(n));
  us.forEach((u, i) => { const ox = n > 1 ? ((i % cols) - (cols - 1) / 2) * 0.9 : 0, oz = n > 1 ? (Math.floor(i / cols) - (cols - 1) / 2) * 0.9 : 0; setTask(S, u, { t: 'move', x: x + ox, z: z + oz, aggro }); });
}
export function cmdAttack(S, ids, tk, tid) { for (const id of ids) { const u = unitById(S, id); if (u) setTask(S, u, { t: 'attack', tk, tid }); } }
export function cmdGather(S, ids, nid) { for (const id of ids) { const u = unitById(S, id); if (u && u.k === 'villager') setTask(S, u, { t: 'gather', nid, ph: 'go' }); } }
export function cmdBuild(S, ids, bid) { for (const id of ids) { const u = unitById(S, id); if (!u || u.k !== 'villager') continue; if (u.task && (u.task.t === 'gather' || u.task.t === 'farm')) u.prev = { ...u.task, ph: 'go' }; else if (!u.task || u.task.t !== 'build') u.prev = null; setTask(S, u, { t: 'build', bid }); } }
export function cmdFarm(S, ids, bid) { const u = unitById(S, ids[0]); if (u && u.k === 'villager') setTask(S, u, { t: 'farm', bid, ph: 'go' }); }
export function place(S, side, k, x, z) {
  const p = snap(k, x, z); if (!unlocked(S, side, k) || !canPlace(S, k, p.x, p.z) || !canPay(S, side, B[k].cost)) return null;
  pay(S, side, B[k].cost); const b = addBld(S, side, k, p.x, p.z, false); S.ev.push({ t: 'place', id: b.id, side }); return b;
}
// a line of wall pieces from (x0, z0) to (x1, z1); cells already blocked are skipped. Returns the new pieces
export function wallCells(S, x0, z0, x1, z1) {
  const out = [], seen = new Set(), n = Math.min(60, Math.ceil(dist(x0, z0, x1, z1) * 2) + 1);
  for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, p = snap('wall', x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), key = p.x + ',' + p.z; if (seen.has(key)) continue; seen.add(key); out.push({ ...p, ok: canPlace(S, 'wall', p.x, p.z) }); if (out.length >= 30) break; }
  return out;
}
export function placeWall(S, side, x0, z0, x1, z1) { const out = []; for (const c of wallCells(S, x0, z0, x1, z1)) { if (!c.ok) continue; const b = place(S, side, 'wall', c.x, c.z); if (!b) break; out.push(b); } return out; }
export function research(S, side, bid, k) {
  const b = bldById(S, bid); if (!b || b.side !== side || !b.done || !(B[b.k].research || []).includes(k) || b.q.length >= 5 || canResearch(S, side, k) || !canPay(S, side, CQ.R[k].cost)) return false;
  pay(S, side, CQ.R[k].cost); b.q.push(k); return true;
}
function finishResearch(S, side, k) {
  S.done = S.done || {}; (S.done[side] = S.done[side] || []).push(k);
  if (k === 'age2' || k === 'age3') { S.age = S.age || {}; S.age[side] = k === 'age2' ? 2 : 3; S.ev.push({ t: 'age', side, age: S.age[side] }); return; }
  S.up = S.up || {}; S.up[side] = S.up[side] || { atk: 0, arm: 0 }; S.up[side][k.slice(0, 3)] = +k[3]; S.ev.push({ t: 'research', side, k });
}
export function train(S, side, bid, k) {
  const b = bldById(S, bid); if (!b || b.side !== side || !b.done || !(B[b.k].trains || []).includes(k) || b.q.length >= 5 || !unlocked(S, side, k)) return false;
  if (popUsed(S, side) >= popCap(S, side) || !canPay(S, side, U[k].cost)) return false;
  pay(S, side, U[k].cost); b.q.push(k); return true;
}
export function cancelTrain(S, side, bid) { const b = bldById(S, bid); if (!b || !b.q.length) return false; const k = b.q.pop(); refund(S, side, itemOf(k).cost); if (!b.q.length) b.qt = 0; return true; }
// what a tap at (x, z) means for these units
export function thingAt(S, x, z, side) {
  let best = null, bd = 1e9;
  for (const u of S.units) { const d = dist(u.x, u.z, x, z); if (d < 1.1 && d < bd) { bd = d; best = { k: 'u', o: u }; } }
  if (best) return best;
  for (const b of S.blds) { const s = B[b.k].size / 2 + 0.3; if (Math.abs(b.x - x) < s && Math.abs(b.z - z) < s) return { k: 'b', o: b }; }
  for (const n of S.nodes) { const d = dist(n.x, n.z, x, z); if (d < n.s * 0.6 + 0.5 && d < bd) { bd = d; best = { k: 'n', o: n }; } }
  return best;
}
export function smart(S, side, ids, x, z) {
  const th = thingAt(S, x, z, side), vills = ids.filter(id => (unitById(S, id) || {}).k === 'villager'), army = ids.filter(id => !vills.includes(id));
  if (th && th.o.side && !ally(th.o.side, side)) { cmdAttack(S, ids, th.k, th.o.id); return 'attack'; }
  if (th && th.k === 'n') { cmdGather(S, vills, th.o.id); if (army.length) cmdMove(S, army, x, z); return vills.length ? 'gather' : 'move'; }
  if (th && th.k === 'b' && th.o.side === side) {
    const b = th.o; if (vills.length && !b.done) { cmdBuild(S, vills, b.id); if (army.length) cmdMove(S, army, x, z); return 'build'; }
    if (vills.length && b.done && B[b.k].farm) { cmdFarm(S, vills, b.id); return 'farm'; }
  }
  cmdMove(S, ids, x, z, true); return 'move';
}

// ---------------------------------------------------------------- simulation
const dropFor = (S, side, k, x, z) => { let best = null, bd = 1e9; for (const b of S.blds) { if (b.side !== side || !b.done || !(B[b.k].drop || []).includes(k)) continue; const d = dist(b.x, b.z, x, z); if (d < bd) { bd = d; best = b; } } return best; };
// a node can be worked when a free cell touches it (trees deep in a forest cannot)
export function reachable(S, n) { const s = n.s, x0 = Math.round(n.x - s / 2) + H, z0 = Math.round(n.z - s / 2) + H; for (let i = -1; i <= s; i++) for (let j = -1; j <= s; j++) { if (i >= 0 && j >= 0 && i < s && j < s) continue; if (walk(S, x0 + i, z0 + j)) return true; } return false; }
export const nearestNode = (S, k, x, z, maxD = 99, skip) => { let best = null, bd = 1e9; for (const n of S.nodes) { if (n.k !== k || n.amt <= 0 || n === skip || (n.bad || 0) > S.t) continue; const d0 = dist(n.x, n.z, x, z); if (d0 >= bd || d0 >= maxD || !reachable(S, n)) continue; const d = dist(n.x, n.z, x, z); if (d < bd && d < maxD) { bd = d; best = n; } } return best; };
const rOf = (S, tk, o) => (tk === 'b' ? B[o.k].size / 2 : 0.35);
function goTo(S, u, x, z, reach, dt) {
  const key = `${x.toFixed(1)},${z.toFixed(1)}`;
  if (!u.path || u.pathFor !== key) { u.path = findPath(S, u.x, u.z, x, z, reach); u.pathFor = key; }
  const sp = U[u.k].speed * (u.slow > 0 ? 0.6 : 1) * dt;
  while (u.path.length) { const [px, pz] = u.path[0], d = dist(u.x, u.z, px, pz); if (d < 0.08) { u.path.shift(); continue; } const k = Math.min(sp, d) / d; u.x += (px - u.x) * k; u.z += (pz - u.z) * k; u.face = Math.atan2(pz - u.z, px - u.x) || u.face; u.moving = true; return false; }
  const d = dist(u.x, u.z, x, z); if (d > reach + 0.5) { u.stuck = (u.stuck || 0) + dt; if (u.stuck < 2) { const k = Math.min(sp, d - reach) / d; const nx = u.x + (x - u.x) * k, nz = u.z + (z - u.z) * k; if (walk(S, cellOf(nx), cellOf(nz))) { u.x = nx; u.z = nz; u.moving = true; return false; } } }
  u.stuck = 0; return true;
}
function enemyNear(S, u, r) {
  let best = null, bd = 1e9;
  if (!U[u.k].onlyBld) for (const o of S.units) { if (ally(o.side, u.side) || o.hp <= 0) continue; const d = dist(u.x, u.z, o.x, o.z); if (d < r && d < bd) { bd = d; best = { tk: 'u', o }; } }
  if (best) return best;
  for (const b of S.blds) { if (ally(b.side, u.side) || b.hp <= 0) continue; const d = dist(u.x, u.z, b.x, b.z) - B[b.k].size / 2; if (d < r && d < bd) { bd = d; best = { tk: 'b', o: b }; } }
  return best;
}
function hurt(S, o, tk, dmg, by) {
  if (o.hp <= 0) return; if (tk === 'u' && U[o.k].mil) dmg *= 1 - 0.12 * upOf(S, o.side).arm; o.hp -= dmg; o.lastHit = S.t; o.hitT = 0.15; S.ev.push({ t: 'hit', tk, id: o.id, side: o.side, n: Math.round(dmg) });
  if (tk === 'u' && by && o.task === null && U[o.k].mil && !(U[o.k].onlyBld && by.tk === 'u')) setTask(S, o, { t: 'attack', tk: by.tk, tid: by.id });
  if (o.hp <= 0) { if (by) S.stats[by.side].kills++; S.stats[o.side].lost++; S.ev.push({ t: tk === 'u' ? 'die' : 'fall', id: o.id, x: o.x, z: o.z, k: o.k, side: o.side }); }
}
function strike(S, u, tk, o) {
  const D = U[u.k]; let dmg = D.dmg * (u.dk || 1);
  if (tk === 'u' && D.bonus && D.bonus[o.k]) dmg *= D.bonus[o.k];
  if (tk === 'b') dmg *= CQ.BLD_DMG[u.k];
  if (D.mil) dmg *= 1 + 0.15 * upOf(S, u.side).atk;
  const rng = D.ranged || u.rangeK;
  if (tk === 'u' && rng && U[o.k].pierce) dmg *= U[o.k].pierce;   // arrows barely hurt rams
  if (rng) S.ev.push({ t: 'shot', from: u.id, x: u.x, z: u.z, tx: o.x, tz: o.z, k: D.splash ? 'rock' : 'arrow' });
  else S.ev.push({ t: 'swing', id: u.id });
  const by = { side: u.side, tk: 'u', id: u.id };
  hurt(S, o, tk, dmg, by);
  if (D.splash) { // catapult: the others near the target take 60%
    for (const e of S.units) if (e !== o && !ally(e.side, u.side) && e.hp > 0 && dist(e.x, e.z, o.x, o.z) < D.splash) hurt(S, e, 'u', D.dmg * 0.6 * (U[e.k].pierce || 1), by);
    for (const b of S.blds) if (b !== o && !ally(b.side, u.side) && b.hp > 0 && dist(b.x, b.z, o.x, o.z) < D.splash + B[b.k].size / 2) hurt(S, b, 'b', D.dmg * 0.6 * CQ.BLD_DMG[u.k], by);
    S.ev.push({ t: 'boom', x: o.x, z: o.z }); }
}
function stepUnit(S, u, dt) {
  const D = U[u.k]; u.moving = false; u.work = null; if (u.at > 0) u.at -= dt; if (u.hitT > 0) u.hitT -= dt;
  const range = D.range + (u.rangeK ? 5 : 0), T = u.task;
  // military units look for a fight when idle or on an attack-move
  if (D.onlyBld && T && T.t === 'attack' && T.tk === 'u') { setTask(S, u, null); return; }
  if (D.mil && (!T || (T.t === 'move' && T.aggro))) { const e = enemyNear(S, u, D.sight); if (e) { setTask(S, u, { t: 'attack', tk: e.tk, tid: e.o.id, auto: true, back: T }); } }
  const t = u.task; if (!t) { if (u.k === 'villager' && u.side === 'a') u.idleT = (u.idleT || 0) + dt; return; }
  u.idleT = 0;
  if (t.t === 'move') { if (goTo(S, u, t.x, t.z, 0.2, dt)) setTask(S, u, null); return; }
  if (t.t === 'attack') {
    const o = t.tk === 'u' ? unitById(S, t.tid) : bldById(S, t.tid);
    if (!o || o.hp <= 0) { const nx = D.mil ? enemyNear(S, u, D.sight) : null; setTask(S, u, nx ? { t: 'attack', tk: nx.tk, tid: nx.o.id, auto: true, back: t.back } : t.back && t.back.t === 'move' ? t.back : null); return; }
    const d = dist(u.x, u.z, o.x, o.z) - rOf(S, t.tk, o);
    if (t.auto && d > D.sight + 3) { setTask(S, u, t.back && t.back.t === 'move' ? t.back : null); return; }
    if (d <= range + 0.5) { u.face = Math.atan2(o.z - u.z, o.x - u.x); u.path = null; if (u.at <= 0) { u.at = D.cd; strike(S, u, t.tk, o); } return; }
    if (t.tk === 'u' && u.pathFor && u.path && u.path.length && dist(o.x, o.z, +u.pathFor.split(',')[0], +u.pathFor.split(',')[1]) > 1.5) u.path = null;
    goTo(S, u, o.x, o.z, range + rOf(S, t.tk, o), dt); return;
  }
  if (t.t === 'build') {
    const b = bldById(S, t.bid); if (!b || b.done || b.hp <= 0) { setTask(S, u, null); autoAfterBuild(S, u, b); return; }
    const reach = B[b.k].size / 2 + 0.4; if (dist(u.x, u.z, b.x, b.z) > reach + 0.6) { goTo(S, u, b.x, b.z, reach, dt); return; }
    u.face = Math.atan2(b.z - u.z, b.x - u.x); u.work = 'build'; u.path = null;
    const add = dt / B[b.k].time; b.prog = Math.min(1, b.prog + add); b.hp = Math.min(b.max, b.hp + b.max * add);
    if (b.prog >= 1) { b.done = true; S.ev.push({ t: 'built', id: b.id, side: b.side, k: b.k }); setTask(S, u, null); autoAfterBuild(S, u, b); }
    return;
  }
  if (t.t === 'gather' || t.t === 'farm') {
    const farm = t.t === 'farm', src = farm ? bldById(S, t.bid) : nodeById(S, t.nid), rk = farm ? 'food' : src ? CQ.RES[src.k].k : (u.carry && u.carry.k);
    if (t.ph === 'go' || t.ph === 'work') {
      // the tree/bush/mine ran out (it may be gone by the time the villager is back from dropping off): find the next one of the same kind
      // near where it was, then further out (v0.17.3: villagers used to stop after their first tree)
      if (!src || (!farm && src.amt <= 0) || (farm && (src.hp <= 0 || !src.done))) { const kind = farm ? null : (src ? src.k : t.k);
        if (u.carry && u.carry.n > 0) { t.ph = 'back'; u.path = null; return; }
        const nx = kind ? nearestNode(S, kind, t.x ?? u.x, t.z ?? u.z, 12, src) || nearestNode(S, kind, u.x, u.z, 30, src) : null;
        if (nx) { t.nid = nx.id; t.ph = 'go'; u.path = null; return; } setTask(S, u, null); return; }
      if (!farm) { t.k = src.k; t.x = src.x; t.z = src.z; }
      if (u.carry && u.carry.k !== rk) u.carry = null;
      if ((u.carry ? u.carry.n : 0) >= CQ.carry) { t.ph = 'back'; u.path = null; return; }
      const reach = farm ? 0.3 : src.s / 2 + 0.25, tx = farm ? src.x : src.x, tz = farm ? src.z : src.z;
      if (dist(u.x, u.z, tx, tz) > reach + (farm ? 0.9 : 0.55)) { t.ph = 'go'; if (goTo(S, u, tx, tz, reach, dt) && !farm) { // cannot get there: try another for a while
        src.bad = S.t + 30; const nx = nearestNode(S, src.k, u.x, u.z, 14, src) || nearestNode(S, src.k, u.x, u.z, 30, src); if (nx) { t.nid = nx.id; u.path = null; } else setTask(S, u, null); } return; }
      t.ph = 'work'; u.work = farm ? 'farm' : src.k; u.face = Math.atan2(tz - u.z, tx - u.x); u.path = null;
      const rate = (farm ? CQ.FARM_RATE : CQ.RES[src.k].rate) * (S.ai[u.side].gather || 1) * (1 + CQ.AGE_GATHER * (ageOf(S, u.side) - 1)) * dt, n = farm ? rate : Math.min(rate, src.amt);
      if (!farm) { src.amt -= n; if (src.amt <= 0) { S.ev.push({ t: 'gone', id: src.id, x: src.x, z: src.z }); block(S, src.x, src.z, src.s, 0); S.nodes = S.nodes.filter(x => x !== src); } }
      u.carry = { k: rk, n: (u.carry ? u.carry.n : 0) + n };
      return;
    }
    if (t.ph === 'back') {
      const dp = dropFor(S, u.side, u.carry ? u.carry.k : rk, u.x, u.z); if (!dp) { setTask(S, u, null); return; }
      const reach = B[dp.k].size / 2 + 0.3; if (dist(u.x, u.z, dp.x, dp.z) > reach + 0.6) { goTo(S, u, dp.x, dp.z, reach, dt); return; }
      if (u.carry) { S.res[u.side][u.carry.k] += u.carry.n; S.stats[u.side].gathered += u.carry.n; S.ev.push({ t: 'drop', id: u.id, k: u.carry.k, n: Math.round(u.carry.n), side: u.side }); u.carry = null; }
      t.ph = 'go'; u.path = null; return;
    }
  }
}
// after building a camp or farm, start working there
function autoAfterBuild(S, u, b) {
  if (b && B[b.k].wall) { const nx = S.blds.filter(o => o.side === u.side && o.k === 'wall' && !o.done && o.hp > 0).sort((p, q) => dist(p.x, p.z, u.x, u.z) - dist(q.x, q.z, u.x, u.z))[0]; if (nx && dist(nx.x, nx.z, u.x, u.z) < 12) { setTask(S, u, { t: 'build', bid: nx.id }); return; } }
  if (!b || !b.done) return;
  if (B[b.k].farm && !S.units.some(o => o !== u && o.task && o.task.t === 'farm' && o.task.bid === b.id)) { setTask(S, u, { t: 'farm', bid: b.id, ph: 'go' }); return; }
  const k = b.k === 'lumber' ? 'tree' : b.k === 'mine' ? (nearestNode(S, 'gold', b.x, b.z, 8) ? 'gold' : 'stone') : null;
  if (k) { const n = nearestNode(S, k, b.x, b.z, 10); if (n) { setTask(S, u, { t: 'gather', nid: n.id, ph: 'go' }); u.prev = null; return; } }
  // anything else: back to the job it had before building (v0.17.1), so a house doesn't leave a villager standing idle
  const pv = u.prev; u.prev = null;
  if (pv && ((pv.t === 'gather' && nodeById(S, pv.nid)) || (pv.t === 'farm' && bldById(S, pv.bid)))) setTask(S, u, pv);
}
function stepBld(S, b, dt) {
  const D = B[b.k]; if (!b.done) return;
  if (b.q.length) {
    const k = b.q[0]; b.qt += dt;
    if (CQ.R[k] && b.qt >= CQ.R[k].time) { b.qt = 0; b.q.shift(); finishResearch(S, b.side, k); }
    else if (U[k] && b.qt >= U[k].time) {
      b.qt = 0; b.q.shift();
      const a = rnd(S) * Math.PI * 2, r0 = D.size / 2 + 0.8; let x = b.x + Math.cos(a) * r0, z = b.z + Math.sin(a) * r0;
      if (!walk(S, cellOf(x), cellOf(z))) for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; x = b.x + Math.cos(a2) * (r0 + 0.5); z = b.z + Math.sin(a2) * (r0 + 0.5); if (walk(S, cellOf(x), cellOf(z))) break; }
      const u = addUnit(S, b.side, k, x, z); S.ev.push({ t: 'spawn', id: u.id, k, side: b.side });
      if (b.rally) { if (b.rally.nid && k === 'villager' && nodeById(S, b.rally.nid)) setTask(S, u, { t: 'gather', nid: b.rally.nid, ph: 'go' }); else setTask(S, u, { t: 'move', x: b.rally.x, z: b.rally.z, aggro: true }); }
      else if (k === 'villager') autoJob(S, u);
    }
  }
  if (D.arrows) { if (b.at > 0) b.at -= dt; if (b.at <= 0) { let best = null, bd = 1e9; for (const o of S.units) { if (ally(o.side, b.side) || o.hp <= 0) continue; const d = dist(o.x, o.z, b.x, b.z); if (d < D.arrows.range && d < bd) { bd = d; best = o; } }
    if (best) { b.at = D.arrows.cd; S.ev.push({ t: 'shot', from: b.id, x: b.x, z: b.z, tx: best.x, tz: best.z, y: 3 }); hurt(S, best, 'u', D.arrows.dmg * (U[best.k].pierce || 1), { side: b.side, tk: 'b', id: b.id }); } } }
}
// send a villager to a kind of work (food: a free farm or berries)
export function jobTo(S, u, k) {
  if (k === 'food') { const farm = S.blds.find(b => b.side === u.side && b.done && B[b.k].farm && !S.units.some(o => o.task && o.task.t === 'farm' && o.task.bid === b.id)); if (farm) { setTask(S, u, { t: 'farm', bid: farm.id, ph: 'go' }); return true; } }
  const n = nearestNode(S, { food: 'berry', wood: 'tree', gold: 'gold', stone: 'stone' }[k], u.x, u.z, 40); if (n) { setTask(S, u, { t: 'gather', nid: n.id, ph: 'go' }); return true; } return false;
}
// a new villager with no rally point picks the job with the fewest workers
export function autoJob(S, u) {
  const vs = S.units.filter(o => o.side === u.side && o.k === 'villager' && o !== u), cnt = { food: 0, wood: 0, gold: 0, stone: 0 };
  for (const o of vs) { const t = o.task; if (!t) continue; if (t.t === 'farm') cnt.food++; else if (t.t === 'gather') { const n = nodeById(S, t.nid); if (n) cnt[CQ.RES[n.k].k]++; } }
  const want = { food: 0.4, wood: 0.38, gold: 0.14, stone: 0.08 }, tot = vs.length + 1;
  const order = Object.keys(want).sort((a, b) => (cnt[a] - want[a] * tot) - (cnt[b] - want[b] * tot));
  for (const k of order) {
    if (k === 'food') { const farm = S.blds.find(b => b.side === u.side && b.done && B[b.k].farm && !S.units.some(o => o.task && o.task.t === 'farm' && o.task.bid === b.id)); if (farm) { setTask(S, u, { t: 'farm', bid: farm.id, ph: 'go' }); return; } }
    const nk = { food: 'berry', wood: 'tree', gold: 'gold', stone: 'stone' }[k], n = nearestNode(S, nk, u.x, u.z, 22); if (n) { setTask(S, u, { t: 'gather', nid: n.id, ph: 'go' }); return; }
  }
}
export function step(S, dt) {
  if (S.over) return;
  S.t += dt;
  for (const u of S.units) if (u.hp > 0) stepUnit(S, u, dt);
  for (const b of S.blds) if (b.hp > 0) stepBld(S, b, dt);
  // healing (v0.17): soldiers rest by their Town Center, a champion heals slowly anywhere, 6 s after the last hit
  if (Math.floor(S.t * 2) !== Math.floor((S.t - dt) * 2)) for (const u of S.units) { if (u.hp <= 0 || u.hp >= u.max || S.t - (u.lastHit || -99) < 6 || U[u.k].siege) continue;
    let k = u.k === 'champion' ? 0.006 : 0; if (U[u.k].mil || u.k === 'villager') { const tc = S.blds.find(b => b.side === u.side && b.k === 'tc' && b.done && dist(b.x, b.z, u.x, u.z) < 8); if (tc) k = Math.max(k, 0.012); }
    if (k) u.hp = Math.min(u.max, u.hp + u.max * k * 0.5); }
  // keep units apart a little
  const us = S.units; for (let i = 0; i < us.length; i++) { const a = us[i]; if (a.hp <= 0) continue; for (let j = i + 1; j < us.length; j++) { const b = us[j]; if (b.hp <= 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 0.36 || d2 < 1e-6) continue; const d = Math.sqrt(d2), p = (0.6 - d) * 0.5; const ax = dx / d * p, az = dz / d * p;
    if (!a.work || a.moving) { a.x -= ax; a.z -= az; } if (!b.work || b.moving) { b.x += ax; b.z += az; } } }
  for (const u of us) { if (!walk(S, cellOf(u.x), cellOf(u.z)) && u.hp > 0) { // pushed into a wall: step out
    let best = null, bd = 1e9; const c = cellOf(u.x), d = cellOf(u.z); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (walk(S, c + i, d + j)) { const dd = dist(u.x, u.z, cx2x(c + i), cx2x(d + j)); if (dd < bd) { bd = dd; best = [cx2x(c + i), cx2x(d + j)]; } } if (best) { u.x += (best[0] - u.x) * 0.3; u.z += (best[1] - u.z) * 0.3; } } }
  // the dead and the fallen
  for (const b of S.blds) if (b.hp <= 0 && !b.gone) { b.gone = true; if (!B[b.k].walk) block(S, b.x, b.z, B[b.k].size, 0); for (const k of b.q) refund(S, b.side, itemOf(k).cost); }
  S.blds = S.blds.filter(b => !b.gone);
  S.units = S.units.filter(u => u.hp > 0);
  // a side whose last Town Center falls is out: a lord's remaining army and buildings go with it (v0.17.2)
  S.dead = S.dead || {};
  for (const side of sidesOf(S)) { if (S.dead[side] || S.blds.some(b => b.side === side && b.k === 'tc')) continue;
    if (side === 'a') { S.over = true; S.win = 'b'; S.ev.push({ t: 'end', win: 'b' }); return; }
    S.dead[side] = true; S.units = S.units.filter(u => u.side !== side); for (const b of S.blds) if (b.side === side) block(S, b.x, b.z, B[b.k].size, 0); S.blds = S.blds.filter(b => b.side !== side);
    S.ev.push({ t: 'defeat', side });
    if (sidesOf(S).every(k => k === 'a' || S.dead[k])) { S.over = true; S.win = 'a'; S.ev.push({ t: 'end', win: 'a' }); return; } }
}
export function serialize(S) { const c = Object.assign({}, S); c.ev = []; return JSON.stringify(c); }
export function deserialize(str) { const S = JSON.parse(str); S.ev = []; return S; }
