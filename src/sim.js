// Hollowfire — pure simulation. The whole run is one plain JSON object (saved at dawn), no DOM, no Three.js.
import { NIGHTS, MAP_R, FIRE_R0, FIRE_RK, FUEL_MAX, WOOD_FUEL, FEED, DIFFS, dayLen, nightLen, SHAMAN, BUILDINGS, PLOTS,
  VILLAGER, TREE_WOOD, TREE_REGROW, ENEMIES, LIGHT_DPS, LIGHT_SLOW, wavePlan, HEROES, HERO_RESPAWN, heroMul } from './data.js';

const TAU = Math.PI * 2;
const d2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const dist = (ax, az, bx, bz) => Math.sqrt(d2(ax, az, bx, bz));
// seeded random (mulberry32), state kept in the run so a saved run continues the same way
function rnd(S) { let t = (S.rng = (S.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---------- new run ----------
// opts: { diff, heroes: [{id, lv, stars}], ups: {roots, kindle, kin, mastery, axes, wards}, seed }
export function newRun(opts) {
  const ups = opts.ups || {};
  const S = {
    v: 1, rng: (opts.seed ?? (Math.random() * 1e9)) | 0, t: 0, diff: opts.diff || 'normal',
    night: 1, phase: 'day', pt: 0, plen: dayLen(1),
    fuelMax: FUEL_MAX + 10 * (ups.roots || 0), fuel: 0, wood: 30 + 15 * (ups.kindle || 0), souls: 0, kills: 0,
    mods: { sdmg: 1 + 0.1 * (ups.mastery || 0), chop: 1 + 0.08 * (ups.axes || 0), bhp: 1 + 0.12 * (ups.wards || 0) },
    baseCap: 3 + (ups.kin || 0),
    sh: { x: 0, z: 2.2, hp: SHAMAN.hp, max: SHAMAN.hp, at: 0, nova: 0, dead: 0, vx: 0, vz: 0, face: 0, hurtT: 0 },
    heroes: [], vill: [], trees: [], plots: PLOTS.map(() => ({ b: null })), en: [], shots: [], zones: [], spawnQ: [],
    paths: [], won: false, lost: false, over: false, nextId: 1, ev: [], best: { kills: 0 },
  };
  S.fuel = Math.min(S.fuelMax, 85);
  (opts.heroes || []).forEach((h, i) => {
    const D = HEROES[h.id], m = heroMul(h.lv, h.stars);
    const a = (i / Math.max(1, opts.heroes.length)) * TAU + 0.6;
    S.heroes.push({ id: h.id, lv: h.lv || 1, stars: h.stars || 1, m, x: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, hp: D.hp * m, max: D.hp * m,
      at: 0, cd: D.skill.cd * 0.5, ht: 0, dead: 0, follow: false, taunt: 0, face: a, st: 'idle', slot: i });
  });
  for (let i = 0; i < S.baseCap; i++) addVillager(S, Math.cos(i * 2.1) * 1.8, Math.sin(i * 2.1) * 1.8);
  // forest: trees from just outside the camp to the edge, denser further out
  let tries = 0;
  while (S.trees.length < 150 && tries++ < 4000) {
    const r = 5.2 + Math.pow(rnd(S), 0.8) * (MAP_R + 3 - 5.2), a = rnd(S) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (PLOTS.some(p => d2(p.x, p.z, x, z) < 1.6 * 1.6)) continue;
    if (S.trees.some(t => d2(t.x, t.z, x, z) < 1.25 * 1.25)) continue;
    S.trees.push({ x, z, wood: TREE_WOOD, regrow: 0, s: 0.8 + rnd(S) * 0.5 });
  }
  return S;
}
function addVillager(S, x, z) { S.vill.push({ id: S.nextId++, x, z, hp: VILLAGER.hp, st: 'idle', tree: -1, carry: 0, t: 0, home: -1, face: 0 }); }

// ---------- derived values ----------
export const fireR = (S) => FIRE_R0 + FIRE_RK * Math.max(0, S.fuel) / FUEL_MAX;
export function lights(S) {
  const L = [{ x: 0, z: 0, r: fireR(S), k: 1 }];
  S.plots.forEach((p, i) => { const b = p.b; if (b && b.type === 'torch') L.push({ x: PLOTS[i].x, z: PLOTS[i].z, r: BUILDINGS.torch.light[b.lv - 1], k: 1.5 }); });
  return L;
}
function lightAt(L, x, z) { let k = 0; for (const c of L) if (d2(c.x, c.z, x, z) < c.r * c.r && c.k > k) k = c.k; return k; }
export function villagerCap(S) { let c = S.baseCap; S.plots.forEach(p => { if (p.b && p.b.type === 'hut') c += BUILDINGS.hut.cap[p.b.lv - 1]; }); return c; }
function chopBonus(S) { let c = 0; S.plots.forEach(p => { if (p.b && p.b.type === 'lodge') c += BUILDINGS.lodge.chop[p.b.lv - 1]; }); return (1 + c) * S.mods.chop; }
const D_ = (S) => DIFFS[S.diff];

// ---------- player actions ----------
export function feed(S) { if (S.over || S.wood < FEED || S.fuel >= S.fuelMax - 0.5) return false; S.wood -= FEED; S.fuel = Math.min(S.fuelMax, S.fuel + FEED * WOOD_FUEL); S.ev.push({ t: 'feed' }); return true; }
export function canAfford(S, c) { return S.wood >= c[0] && S.souls >= c[1]; }
export function build(S, i, type) {
  const p = S.plots[i], B = BUILDINGS[type]; if (!p || p.b || !B || S.over) return false;
  const c = B.cost[0]; if (!canAfford(S, c)) return false;
  S.wood -= c[0]; S.souls -= c[1];
  const hp = B.hp[0] * S.mods.bhp; p.b = { type, lv: 1, hp, max: hp, t: 0, spent: c[0] };
  S.ev.push({ t: 'build', i, type }); return true;
}
export function upgrade(S, i) {
  const p = S.plots[i], b = p && p.b; if (!b || b.lv >= 3 || S.over) return false;
  const B = BUILDINGS[b.type], c = B.cost[b.lv]; if (!canAfford(S, c)) return false;
  S.wood -= c[0]; S.souls -= c[1]; b.spent += c[0]; b.lv++;
  const hp = B.hp[b.lv - 1] * S.mods.bhp; b.hp += hp - b.max; b.max = hp;
  S.ev.push({ t: 'upgrade', i, type: b.type, lv: b.lv }); return true;
}
export function demolish(S, i) {
  const p = S.plots[i]; if (!p || !p.b) return false;
  S.wood += Math.floor(p.b.spent * 0.5); kickOut(S, i); p.b = null; S.ev.push({ t: 'demolish', i }); return true;
}
export function nova(S) {
  const sh = S.sh, N = SHAMAN.nova; if (sh.dead > 0 || sh.nova > 0 || S.over) return false;
  sh.nova = N.cd;
  for (const e of S.en) {
    const dd = dist(sh.x, sh.z, e.x, e.z); if (dd > N.r + e.r) continue;
    hurt(S, e, N.dmg * S.mods.sdmg, 'nova');
    if (!ENEMIES[e.type].boss && dd > 0.01) { const k = N.push * (1 - dd / (N.r + e.r)) + 0.6; e.x += (e.x - sh.x) / dd * k; e.z += (e.z - sh.z) / dd * k; }
    e.slow = Math.max(e.slow, N.slow);
  }
  S.ev.push({ t: 'nova', x: sh.x, z: sh.z, r: N.r }); return true;
}
export function skipDay(S) { if (S.phase !== 'day' || S.over) return false; const left = S.plen - S.pt; S.souls += Math.floor(left / 3); S.pt = S.plen; return true; }
export function setFollow(S, i, v) { const h = S.heroes[i]; if (h) h.follow = v; }

// ---------- damage ----------
function hurt(S, e, dmg, src) {
  if (e.hp <= 0) return;
  if (e.hex > 0) dmg *= 1.3;
  e.hp -= dmg; if (src !== 'light' && src !== 'burn' && src !== 'poison') e.flash = 0.1;
  if (e.hp <= 0) {
    const D = ENEMIES[e.type];
    S.souls += D.souls; S.kills++;
    S.ev.push({ t: 'die', id: e.id, type: e.type, x: e.x, z: e.z, boss: !!D.boss, souls: D.souls });
  }
}
function hurtRef(S, ref, dmg) {
  if (ref.k === 's') { const sh = S.sh; if (sh.dead > 0 || sh.inv > 0) return; sh.hp -= dmg; sh.hurtT = 2; S.ev.push({ t: 'hurt', k: 's' }); if (sh.hp <= 0) { sh.hp = 0; sh.dead = SHAMAN.respawn; S.ev.push({ t: 'down', k: 's' }); } }
  else if (ref.k === 'h') { const h = S.heroes[ref.i]; if (!h || h.dead > 0) return; if (h.taunt > 0 && HEROES[h.id].role === 'tank') dmg *= 0.5; h.hp -= dmg; if (h.hp <= 0) { h.hp = 0; h.dead = HERO_RESPAWN; S.ev.push({ t: 'down', k: 'h', i: ref.i }); } }
  else if (ref.k === 'v') { const v = S.vill.find(v => v.id === ref.id); if (!v) return; v.hp -= dmg; if (v.hp <= 0) { S.vill.splice(S.vill.indexOf(v), 1); S.ev.push({ t: 'vdie', id: v.id, x: v.x, z: v.z }); } }
  else if (ref.k === 'b') { const p = S.plots[ref.p]; if (!p.b) return; p.b.hp -= dmg; p.b.hitT = 0.15; if (p.b.hp <= 0) { kickOut(S, ref.p); S.ev.push({ t: 'ruin', i: ref.p, type: p.b.type }); p.b = null; } }
  else if (ref.k === 'f') { S.fuel -= dmg; }
}
function kickOut(S, pi) { for (const v of S.vill) if (v.home === pi) { v.home = -1; v.st = 'idle'; v.x = PLOTS[pi].x; v.z = PLOTS[pi].z; } }
function refPos(S, ref) {
  if (!ref) return null;
  if (ref.k === 's') return S.sh.dead > 0 ? null : { x: S.sh.x, z: S.sh.z, r: 0.4 };
  if (ref.k === 'h') { const h = S.heroes[ref.i]; return !h || h.dead > 0 ? null : { x: h.x, z: h.z, r: 0.45 }; }
  if (ref.k === 'v') { const v = S.vill.find(v => v.id === ref.id); return !v || v.st === 'home' ? null : { x: v.x, z: v.z, r: 0.3 }; }
  if (ref.k === 'b') { const p = S.plots[ref.p]; return !p.b ? null : { x: PLOTS[ref.p].x, z: PLOTS[ref.p].z, r: 0.85 }; }
  if (ref.k === 'f') return { x: 0, z: 0, r: 1.1 };
  return null;
}

// ---------- spawning ----------
function startNight(S) {
  S.phase = 'night'; S.pt = 0; S.plen = nightLen(S.night);
  const D = D_(S); S.spawnQ = [];
  const np = S.night >= 5 ? 3 : 2; S.paths = [];
  const a0 = rnd(S) * TAU; for (let i = 0; i < np; i++) S.paths.push(a0 + (i / np) * TAU + (rnd(S) - 0.5) * 0.8);
  for (const g of wavePlan(S.night)) {
    const n = ENEMIES[g.type].boss ? g.n : Math.max(1, Math.round(g.n * D.count));
    for (let k = 0; k < n; k++) {
      const f = n === 1 ? g.t0 : g.t0 + (g.t1 - g.t0) * (k / (n - 1)) + (rnd(S) - 0.5) * 0.03;
      S.spawnQ.push({ type: g.type, at: Math.max(0, f) * S.plen, p: Math.floor(rnd(S) * S.paths.length) });
    }
  }
  S.spawnQ.sort((a, b) => a.at - b.at);
  // villagers go home
  S.ev.push({ t: 'night', n: S.night, paths: S.paths.slice() });
}
function spawn(S, type, x, z) {
  const E = ENEMIES[type], D = D_(S);
  const e = { id: S.nextId++, type, x, z, r: E.r, hp: E.hp * D.hp, max: E.hp * D.hp, at: rnd(S), tgt: null, rt: rnd(S) * 0.5, slow: 0, hex: 0, burn: 0, taunt: 0, tauntBy: -1, sp: 0, face: Math.atan2(-z, -x), flash: 0, act: 0 };
  S.en.push(e);
  if (E.boss) S.ev.push({ t: 'boss', type, id: e.id });
  return e;
}
function dawn(S) {
  // what is left of the night burns away in the dawn light
  for (const e of S.en) if (!ENEMIES[e.type].boss) { S.ev.push({ t: 'burnup', id: e.id, x: e.x, z: e.z, type: e.type }); }
  S.en = S.en.filter(e => ENEMIES[e.type].boss); S.shots = S.shots.filter(s => s.team !== 'e');
  if (S.night >= NIGHTS) { S.won = true; S.over = true; S.ev.push({ t: 'win' }); return; }
  S.night++; S.phase = 'day'; S.pt = 0; S.plen = dayLen(S.night);
  // repairs, newcomers, regrowth
  for (const p of S.plots) if (p.b) p.b.hp = p.b.max;
  const cap = villagerCap(S), add = Math.min(2, cap - S.vill.length);
  for (let i = 0; i < add; i++) { addVillager(S, (rnd(S) - 0.5) * 2, (rnd(S) - 0.5) * 2); }
  if (add > 0) S.ev.push({ t: 'recruit', n: add });
  for (const v of S.vill) if (v.st === 'home') { v.st = 'idle'; v.home = -1; }
  S.ev.push({ t: 'dawn', n: S.night });
}

// ---------- update ----------
export function update(S, dt) {
  if (S.over) return;
  S.t += dt; S.pt += dt;
  const L = lights(S), FR = L[0].r;
  // fire
  S.fuel -= (S.phase === 'night' ? 0.4 : 0.22) * dt;
  S.plots.forEach((p, i) => { if (p.b && p.b.type === 'well') S.fuel = Math.min(S.fuelMax, S.fuel + BUILDINGS.well.fuel[p.b.lv - 1] * dt); });
  if (S.fuel <= 0) { S.fuel = 0; S.lost = true; S.over = true; S.ev.push({ t: 'lose' }); return; }
  // phase changes
  if (S.phase === 'day' && S.pt >= S.plen) startNight(S);
  else if (S.phase === 'night') {
    while (S.spawnQ.length && S.spawnQ[0].at <= S.pt) {
      const q = S.spawnQ.shift(), a = S.paths[q.p] + (rnd(S) - 0.5) * 0.7, r = MAP_R + rnd(S) * 1.5;
      spawn(S, q.type, Math.cos(a) * r, Math.sin(a) * r);
    }
    if (S.pt >= S.plen && !S.spawnQ.length && !S.en.some(e => ENEMIES[e.type].boss)) { dawn(S); if (S.over) return; }
  }
  stepShaman(S, dt, L);
  stepHeroes(S, dt, L, FR);
  stepVillagers(S, dt, L);
  stepBuildings(S, dt);
  stepEnemies(S, dt, L);
  stepShots(S, dt);
  stepZones(S, dt);
  for (const t of S.trees) if (t.wood <= 0) { t.regrow += dt; if (t.regrow >= TREE_REGROW) { t.wood = TREE_WOOD; t.regrow = 0; } }
  if (S.en.length) S.en = S.en.filter(e => e.hp > 0);
}

function nearestEnemy(S, x, z, range, pred) {
  let best = null, bd = range * range;
  for (const e of S.en) { if (e.hp <= 0 || (pred && !pred(e))) continue; const dd = d2(x, z, e.x, e.z); if (dd < bd) { bd = dd; best = e; } }
  return best;
}
function shoot(S, from, e, dmg, kind, extra) { S.shots.push(Object.assign({ x: from.x, z: from.z, tid: e.id, tx: e.x, tz: e.z, dmg, k: kind, team: 'p', spd: 14, id: S.nextId++ }, extra || {})); }

function stepShaman(S, dt, L) {
  const sh = S.sh;
  if (sh.nova > 0) sh.nova -= dt;
  if (sh.dead > 0) { sh.dead -= dt; if (sh.dead <= 0) { sh.dead = 0; sh.hp = sh.max; sh.x = 0; sh.z = 1.6; sh.inv = 2.5; S.ev.push({ t: 'respawn', k: 's' }); } return; }
  if (sh.inv > 0) sh.inv -= dt;
  const m = Math.hypot(sh.vx, sh.vz);
  if (m > 0.01) {
    const k = Math.min(1, m); sh.x += (sh.vx / m) * k * SHAMAN.speed * dt; sh.z += (sh.vz / m) * k * SHAMAN.speed * dt;
    const r = Math.hypot(sh.x, sh.z); if (r > MAP_R - 1) { sh.x *= (MAP_R - 1) / r; sh.z *= (MAP_R - 1) / r; }
    if (r < 1.0) { sh.x *= 1.0 / (r || 1); sh.z *= 1.0 / (r || 1); }
    sh.face = Math.atan2(sh.vz, sh.vx); sh.moving = true;
  } else sh.moving = false;
  if (sh.hurtT > 0) sh.hurtT -= dt;
  if (lightAt(L, sh.x, sh.z) > 0 && sh.hurtT <= 0) sh.hp = Math.min(sh.max, sh.hp + SHAMAN.regen * dt);
  sh.at -= dt;
  if (sh.at <= 0) {
    const e = nearestEnemy(S, sh.x, sh.z, SHAMAN.range);
    if (e) { sh.at = 1 / SHAMAN.rate; shoot(S, sh, e, SHAMAN.dmg * S.mods.sdmg, 'skull'); if (!sh.moving) sh.face = Math.atan2(e.z - sh.z, e.x - sh.x); sh.cast = 0.3; S.ev.push({ t: 'cast', k: 's' }); }
  }
  if (sh.cast > 0) sh.cast -= dt;
}

function stepHeroes(S, dt, L, FR) {
  const sh = S.sh;
  S.heroes.forEach((h, i) => {
    const D = HEROES[h.id], m = h.m;
    if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.dead = 0; h.hp = h.max; h.x = Math.cos(i * 2) * 1.5; h.z = Math.sin(i * 2) * 1.5; S.ev.push({ t: 'respawn', k: 'h', i }); } return; }
    if (h.taunt > 0) h.taunt -= dt;
    if (h.act > 0) h.act -= dt;
    if (lightAt(L, h.x, h.z) > 0) h.hp = Math.min(h.max, h.hp + h.max * 0.012 * dt);
    // home point
    let hx, hz;
    if (h.follow && sh.dead <= 0) { const a = sh.face + Math.PI + (i - (S.heroes.length - 1) / 2) * 0.9; hx = sh.x + Math.cos(a) * 1.4; hz = sh.z + Math.sin(a) * 1.4; }
    else { const a = (i / S.heroes.length) * TAU + 0.6; hx = Math.cos(a) * 2.3; hz = Math.sin(a) * 2.3; }
    const cx = h.follow ? hx : 0, cz = h.follow ? hz : 0, leash = h.follow ? 7 : FR + 2.5;
    const e = nearestEnemy(S, h.x, h.z, 30, (en) => d2(cx, cz, en.x, en.z) < leash * leash);
    let tx = hx, tz = hz, want = 0.15;
    if (e) {
      tx = e.x; tz = e.z;
      want = (D.role === 'melee' || D.role === 'tank') ? D.range + e.r * 0.6 : D.range * 0.85;
    }
    const dd = dist(h.x, h.z, tx, tz);
    h.st = 'idle';
    if (dd > want) { const sp = D.speed * dt, k = Math.min(sp, dd - want) / dd; h.x += (tx - h.x) * k; h.z += (tz - h.z) * k; h.face = Math.atan2(tz - h.z, tx - h.x); h.st = 'run'; }
    // healer: mend the most hurt ally
    if (D.role === 'healer') {
      h.ht -= dt;
      if (h.ht <= 0) {
        let best = null, bp = 0.92;
        const cand = [...S.heroes.map((o, j) => ({ o, k: 'h', j })), { o: sh, k: 's' }];
        for (const c of cand) { if (c.o.dead > 0 || dist(h.x, h.z, c.o.x, c.o.z) > D.range + 1) continue; const p = c.o.hp / c.o.max; if (p < bp) { bp = p; best = c; } }
        if (best) { best.o.hp = Math.min(best.o.max, best.o.hp + D.heal * m); h.ht = 3; S.ev.push({ t: 'heal', x: best.o.x, z: best.o.z }); h.act = 0.4; }
      }
    }
    // attack
    h.at -= dt;
    if (e && h.at <= 0) {
      const de = dist(h.x, h.z, e.x, e.z);
      if (de <= D.range + e.r + 0.1) {
        h.at = 1 / D.rate; h.face = Math.atan2(e.z - h.z, e.x - h.x); h.act = 0.35;
        const dmg = D.dmg * m;
        if (D.role === 'melee' || D.role === 'tank') {
          for (const o of S.en) if (dist(e.x, e.z, o.x, o.z) < (D.cleave || 0) + o.r || o === e) hurt(S, o, o === e ? dmg : dmg * 0.6, h.id);
          S.ev.push({ t: 'swing', i, x: e.x, z: e.z });
        } else if (D.role === 'mage') shoot(S, h, e, dmg, h.id === 'ember' ? 'fire' : 'hex', { splash: D.splash, burn: D.burn || 0 });
        else if (D.role === 'healer') shoot(S, h, e, dmg, 'dart', { poison: dmg * 0.6 });
        else shoot(S, h, e, dmg, h.id === 'lyra' ? 'moon' : 'arrow', { pierce: !!D.pierce, spd: 18 });
        S.ev.push({ t: 'hattack', i });
      }
    }
    // skill
    h.cd -= dt;
    if (h.cd <= 0) { if (heroSkill(S, h, i, e, L)) { h.cd = D.skill.cd; h.act = 0.6; S.ev.push({ t: 'skill', i, id: h.id, name: D.skill.name }); } else h.cd = 0.5; }
  });
}
function heroSkill(S, h, i, e, L) {
  const D = HEROES[h.id], K = D.skill, m = h.m;
  const near = (x, z, r) => S.en.filter(o => o.hp > 0 && dist(x, z, o.x, o.z) < r + o.r);
  switch (h.id) {
    case 'bran': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !(t[0] && ENEMIES[t[0].type].boss)) return false; for (const o of t) hurt(S, o, D.dmg * m * K.k, 'bran'); S.ev.push({ t: 'whirl', x: h.x, z: h.z, r: K.r }); return true; }
    case 'wren': { if (!e || dist(h.x, h.z, e.x, e.z) > D.range + 1) return false; const t = near(h.x, h.z, D.range + 1).sort((a, b) => d2(h.x, h.z, a.x, a.z) - d2(h.x, h.z, b.x, b.z)); for (let k = 0; k < K.n; k++) { const o = t[k % t.length]; shoot(S, h, o, D.dmg * m, 'arrow', { spd: 18 }); } return true; }
    case 'moss': { const hurtAny = S.heroes.some(o => o.dead <= 0 && o.hp < o.max * 0.8) || S.sh.hp < S.sh.max * 0.8 || S.fuel < S.fuelMax - 8; if (!hurtAny) return false;
      for (const o of [...S.heroes, S.sh]) if (o.dead <= 0 && dist(h.x, h.z, o.x, o.z) < K.r) o.hp = Math.min(o.max, o.hp + K.heal * m);
      for (const v of S.vill) if (dist(h.x, h.z, v.x, v.z) < K.r) v.hp = Math.min(VILLAGER.hp, v.hp + K.heal);
      S.fuel = Math.min(S.fuelMax, S.fuel + K.fuel); S.ev.push({ t: 'grove', x: h.x, z: h.z, r: K.r }); return true; }
    case 'sable': { if (!e) return false; const t = near(e.x, e.z, K.r); if (t.length < 2 && !ENEMIES[e.type].boss) return false; S.zones.push({ k: 'hex', x: e.x, z: e.z, r: K.r, t: K.dur }); S.ev.push({ t: 'hexzone', x: e.x, z: e.z, r: K.r, dur: K.dur }); return true; }
    case 'kael': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !(t[0] && ENEMIES[t[0].type].boss)) return false; h.taunt = K.dur; for (const o of t) if (!ENEMIES[o.type].boss || true) { o.taunt = K.dur; o.tauntBy = i; } S.ev.push({ t: 'oath', x: h.x, z: h.z, r: K.r }); return true; }
    case 'lyra': { const t = S.en.filter(o => o.hp > 0 && lightAt(L, o.x, o.z) > 0); if (!t.length) return false; t.sort((a, b) => b.hp - a.hp); for (let k = 0; k < K.n; k++) { const o = t[k % t.length]; hurt(S, o, D.dmg * m * K.k, 'lyra'); S.ev.push({ t: 'moonbeam', x: o.x, z: o.z, d: k * 0.08 }); } return true; }
    case 'ember': { let best = null, bn = 0; for (const o of S.en) { if (o.hp <= 0 || lightAt(L, o.x, o.z) === 0 && dist(h.x, h.z, o.x, o.z) > D.range + 2) continue; const n = near(o.x, o.z, K.r).length + (ENEMIES[o.type].boss ? 4 : 0); if (n > bn) { bn = n; best = o; } } if (!best || bn < 3) return false;
      S.zones.push({ k: 'meteor', x: best.x, z: best.z, r: K.r, t: 0.7, dmg: D.dmg * m * K.k }); S.ev.push({ t: 'meteor', x: best.x, z: best.z, r: K.r }); return true; }
  }
  return false;
}

function stepVillagers(S, dt, L) {
  const night = S.phase === 'night', chopT = VILLAGER.chop / chopBonus(S);
  // hut space
  const space = S.plots.map(p => (p.b && p.b.type === 'hut') ? BUILDINGS.hut.cap[p.b.lv - 1] : 0);
  for (const v of S.vill) if (v.home >= 0) space[v.home]--;
  for (const v of S.vill) {
    if (v.st === 'home') continue;
    const goTo = (x, z, sp) => { const dd = dist(v.x, v.z, x, z); if (dd < 0.15) return true; const k = Math.min(sp * dt, dd) / dd; v.x += (x - v.x) * k; v.z += (z - v.z) * k; v.face = Math.atan2(z - v.z, x - v.x); v.moving = true; return dd < 0.3; };
    v.moving = false;
    if (night) {
      if (v.carry > 0) { S.wood += v.carry; v.carry = 0; }
      if (v.home < 0) { const h = space.findIndex(s => s > 0); if (h >= 0) { v.home = h; space[h]--; } }
      if (v.home >= 0) { const P = PLOTS[v.home]; if (goTo(P.x, P.z, VILLAGER.speed * 1.4)) v.st = 'home'; else v.st = 'flee'; }
      else { const a = v.id * 2.4; v.st = 'flee'; goTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5, VILLAGER.speed * 1.4); }
      continue;
    }
    if (v.st === 'flee' || v.st === 'home') v.st = 'idle';
    if (v.st === 'idle') {
      if (v.carry >= VILLAGER.carry) { v.st = 'back'; continue; }
      // nearest lit tree with wood, not crowded
      let best = -1, bd = 1e9;
      S.trees.forEach((t, j) => { if (t.wood <= 0 || lightAt(L, t.x, t.z) === 0) return; let crowd = 0; for (const o of S.vill) if (o.tree === j && o !== v) crowd++; if (crowd >= 2) return; const dd = d2(v.x, v.z, t.x, t.z) + crowd * 9; if (dd < bd) { bd = dd; best = j; } });
      if (best >= 0) { v.tree = best; v.st = 'go'; } else if (v.carry > 0) v.st = 'back'; else { const a = v.id * 2.4; goTo(Math.cos(a) * 1.7, Math.sin(a) * 1.7, VILLAGER.speed * 0.5); }
    }
    if (v.st === 'go') {
      const t = S.trees[v.tree]; if (!t || t.wood <= 0 || lightAt(L, t.x, t.z) === 0) { v.st = 'idle'; v.tree = -1; continue; }
      const dd = dist(v.x, v.z, t.x, t.z), ax = t.x + (v.x - t.x) / (dd || 1) * 0.55, az = t.z + (v.z - t.z) / (dd || 1) * 0.55;
      if (goTo(ax, az, VILLAGER.speed)) { v.st = 'chop'; v.t = 0; }
    }
    if (v.st === 'chop') {
      const t = S.trees[v.tree]; if (!t || t.wood <= 0) { v.st = v.carry > 0 ? 'back' : 'idle'; v.tree = -1; continue; }
      v.face = Math.atan2(t.z - v.z, t.x - v.x);
      v.t += dt; const per = chopT / VILLAGER.carry;
      while (v.t >= per && v.carry < VILLAGER.carry && t.wood > 0) { v.t -= per; v.carry++; t.wood--; if (t.wood <= 0) S.ev.push({ t: 'fell', j: v.tree }); }
      if (v.carry >= VILLAGER.carry || t.wood <= 0) { v.st = 'back'; v.tree = -1; }
    }
    if (v.st === 'back') {
      const dd = Math.hypot(v.x, v.z) || 1, ax = v.x / dd * 1.6, az = v.z / dd * 1.6;
      if (goTo(ax, az, VILLAGER.speed)) { S.wood += v.carry; S.ev.push({ t: 'wood', n: v.carry, x: v.x, z: v.z }); v.carry = 0; v.st = 'idle'; }
    }
  }
}

function stepBuildings(S, dt) {
  S.plots.forEach((p, i) => {
    const b = p.b; if (!b) return; const P = PLOTS[i], B = BUILDINGS[b.type], lv = b.lv - 1;
    if (b.hitT > 0) b.hitT -= dt;
    b.t -= dt; if (b.t > 0) return;
    if (b.type === 'tower') {
      const e = nearestEnemy(S, P.x, P.z, B.range[lv]);
      if (e) { b.t = 1 / B.rate[lv]; shoot(S, { x: P.x, z: P.z, y: 2.4 }, e, B.dmg[lv], 'tarrow', { spd: 18, y: 2.4 }); b.face = Math.atan2(e.z - P.z, e.x - P.x); }
    } else if (b.type === 'totem') {
      let e = nearestEnemy(S, P.x, P.z, B.range[lv]); if (!e) return;
      b.t = B.every[lv]; const chain = [{ x: P.x, z: P.z }], hit = new Set();
      for (let k = 0; k < B.jumps[lv] && e; k++) { hit.add(e); chain.push({ x: e.x, z: e.z }); hurt(S, e, B.dmg[lv], 'totem'); const from = e; e = nearestEnemy(S, from.x, from.z, 3.2, o => !hit.has(o)); }
      S.ev.push({ t: 'chain', pts: chain });
    }
  });
}

function pickTarget(S, e, E) {
  if (E.fly) return { k: 'f' };
  if (e.taunt > 0 && e.tauntBy >= 0) { const h = S.heroes[e.tauntBy]; if (h && h.dead <= 0) return { k: 'h', i: e.tauntBy }; }
  const ag = E.boss ? 3.5 : 3.0; let best = null, bd = ag * ag;
  const consider = (ref, x, z, bias) => { const dd = d2(e.x, e.z, x, z) * bias; if (dd < bd) { bd = dd; best = ref; } };
  if (S.sh.dead <= 0) consider({ k: 's' }, S.sh.x, S.sh.z, 1);
  S.heroes.forEach((h, i) => { if (h.dead <= 0) consider({ k: 'h', i }, h.x, h.z, h.taunt > 0 ? 0.4 : 1); });
  for (const v of S.vill) if (v.st !== 'home') consider({ k: 'v', id: v.id }, v.x, v.z, 0.8);
  S.plots.forEach((p, i) => { if (p.b) consider({ k: 'b', p: i }, PLOTS[i].x, PLOTS[i].z, E.wreck ? 0.35 : 1.1); });
  return best || { k: 'f' };
}

function stepEnemies(S, dt, L) {
  const D = D_(S);
  for (const e of S.en) {
    if (e.hp <= 0) continue;
    const E = ENEMIES[e.type];
    if (e.flash > 0) e.flash -= dt; if (e.slow > 0) e.slow -= dt; if (e.taunt > 0) e.taunt -= dt; if (e.act > 0) e.act -= dt;
    e.hex = 0;
    for (const z of S.zones) if (z.k === 'hex' && d2(z.x, z.z, e.x, e.z) < z.r * z.r) e.hex = 1;
    // light burns
    const lk = lightAt(L, e.x, e.z);
    if (lk > 0) { hurt(S, e, LIGHT_DPS * lk * E.burn * dt, 'light'); if (e.hp <= 0) continue; }
    if (e.burn > 0) { e.burn -= dt; hurt(S, e, (e.burnDps || 5) * dt, 'burn'); if (e.hp <= 0) continue; }
    if (e.poison > 0) { e.poison -= dt; hurt(S, e, (e.poisonDps || 4) * dt, 'poison'); if (e.hp <= 0) continue; }
    // brood mother lays spiders
    if (E.spawn) { e.sp += dt; if (e.sp >= E.spawn) { e.sp = 0; for (let k = 0; k < 4; k++) { const a = rnd(S) * TAU; spawn(S, 'spider', e.x + Math.cos(a) * 1.6, e.z + Math.sin(a) * 1.6); } S.ev.push({ t: 'brood', x: e.x, z: e.z }); } }
    // target (re-think twice a second)
    e.rt -= dt; if (e.rt <= 0 || !refPos(S, e.tgt)) { e.rt = 0.5; e.tgt = pickTarget(S, e, E); }
    const T = refPos(S, e.tgt) || { x: 0, z: 0, r: 1.1 };
    const reach = E.ranged ? E.ranged : (e.r + T.r + 0.25);
    const dd = dist(e.x, e.z, T.x, T.z);
    let spd = E.speed * (lk > 0 ? (E.boss ? 0.85 : LIGHT_SLOW) : 1) * (e.slow > 0 ? 0.6 : 1) * (e.hex ? 0.55 : 1);
    e.moving = false;
    if (dd > reach) { const k = Math.min(spd * dt, dd - reach) / dd; e.x += (T.x - e.x) * k; e.z += (T.z - e.z) * k; e.face = Math.atan2(T.z - e.z, T.x - e.x); e.moving = true; }
    else {
      e.face = Math.atan2(T.z - e.z, T.x - e.x);
      if (e.tgt.k === 'f') { S.fuel -= E.drain * D.drain * dt; e.draining = true; }
      else e.draining = false;
      e.at -= dt;
      if (E.rate > 0 && e.at <= 0 && e.tgt.k !== 'f') {
        e.at = 1 / E.rate; e.act = 0.4;
        if (E.ranged) S.shots.push({ x: e.x, z: e.z, tx: T.x, tz: T.z, ref: e.tgt, dmg: E.dmg * D.dmg, k: 'efire', team: 'e', spd: 9, id: S.nextId++ });
        else if (E.slam) { S.ev.push({ t: 'slam', x: T.x, z: T.z, r: E.slam }); slamAt(S, T.x, T.z, E.slam, E.dmg * D.dmg); }
        else hurtRef(S, e.tgt, E.dmg * D.dmg);
        S.ev.push({ t: 'eattack', id: e.id });
      }
      if (E.ranged && e.tgt.k === 'f' && dd > e.r + 1.35) { const k = Math.min(spd * dt, dd - e.r - 1.3) / dd; e.x += (T.x - e.x) * k; e.z += (T.z - e.z) * k; e.moving = true; }
    }
  }
  // keep walkers apart (cheap grid-free push, fine for ~150)
  const n = S.en.length;
  for (let a = 0; a < n; a++) { const A = S.en[a]; if (ENEMIES[A.type].fly) continue;
    for (let b = a + 1; b < n; b++) { const B = S.en[b]; if (ENEMIES[B.type].fly) continue; const dx = B.x - A.x, dz = B.z - A.z, rr = A.r + B.r, q = dx * dx + dz * dz; if (q > rr * rr || q < 1e-6) continue;
      const dd = Math.sqrt(q), push = (rr - dd) * 0.5, wa = ENEMIES[A.type].boss ? 0.05 : 0.5, wb = ENEMIES[B.type].boss ? 0.05 : 0.5; A.x -= dx / dd * push * wa * 2; A.z -= dz / dd * push * wa * 2; B.x += dx / dd * push * wb * 2; B.z += dz / dd * push * wb * 2; } }
}
function slamAt(S, x, z, r, dmg) {
  if (S.sh.dead <= 0 && dist(x, z, S.sh.x, S.sh.z) < r) hurtRef(S, { k: 's' }, dmg);
  S.heroes.forEach((h, i) => { if (h.dead <= 0 && dist(x, z, h.x, h.z) < r) hurtRef(S, { k: 'h', i }, dmg); });
  for (const v of S.vill.slice()) if (v.st !== 'home' && dist(x, z, v.x, v.z) < r) hurtRef(S, { k: 'v', id: v.id }, dmg);
  S.plots.forEach((p, i) => { if (p.b && dist(x, z, PLOTS[i].x, PLOTS[i].z) < r + 0.6) hurtRef(S, { k: 'b', p: i }, dmg); });
}

function stepShots(S, dt) {
  const keep = [];
  for (const s of S.shots) {
    if (s.team === 'p') { const e = S.en.find(o => o.id === s.tid && o.hp > 0); if (e) { s.tx = e.x; s.tz = e.z; } }
    else { const T = refPos(S, s.ref); if (T) { s.tx = T.x; s.tz = T.z; } }
    const dd = dist(s.x, s.z, s.tx, s.tz), st = s.spd * dt;
    if (dd > st + 0.05) { s.x += (s.tx - s.x) / dd * st; s.z += (s.tz - s.z) / dd * st; keep.push(s); continue; }
    s.x = s.tx; s.z = s.tz;
    if (s.team === 'e') { hurtRef(S, s.ref, s.dmg); S.ev.push({ t: 'ehit', x: s.x, z: s.z }); continue; }
    const e = S.en.find(o => o.id === s.tid && o.hp > 0);
    if (s.splash) { for (const o of S.en) if (o.hp > 0 && dist(s.x, s.z, o.x, o.z) < s.splash + o.r) { hurt(S, o, o === e ? s.dmg : s.dmg * 0.6, s.k); if (s.burn) { o.burn = 3; o.burnDps = s.burn; } } }
    else if (e) {
      hurt(S, e, s.dmg, s.k);
      if (s.poison) { e.poison = 3; e.poisonDps = s.poison / 3; }
      if (s.pierce) { let n = 0; for (const o of S.en) { if (o === e || o.hp <= 0 || n >= 2) continue; if (dist(e.x, e.z, o.x, o.z) < 1.8) { hurt(S, o, s.dmg * 0.7, s.k); n++; } } }
    }
    S.ev.push({ t: 'hit', x: s.x, z: s.z, k: s.k });
  }
  S.shots = keep;
}
function stepZones(S, dt) {
  for (const z of S.zones) {
    z.t -= dt;
    if (z.k === 'meteor' && z.t <= 0 && !z.done) { z.done = true; for (const o of S.en) if (o.hp > 0 && dist(z.x, z.z, o.x, o.z) < z.r + o.r) { hurt(S, o, z.dmg, 'meteor'); o.burn = 3; o.burnDps = 8; } S.ev.push({ t: 'boom', x: z.x, z: z.z, r: z.r }); }
  }
  S.zones = S.zones.filter(z => z.t > 0);
}

// ---------- save / load ----------
export function debugSpawn(S, type, x, z) { return spawn(S, type, x, z); }
export function serialize(S) { const c = Object.assign({}, S); c.ev = []; return JSON.stringify(c); }
export function deserialize(str) { const S = JSON.parse(str); S.ev = []; return S; }
export { dist, d2 };
