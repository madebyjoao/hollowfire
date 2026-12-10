// Hollowfire — pure simulation. The whole run is one plain JSON object (saved at dawn), no DOM, no Three.js.
import { MONSTER_EL, EL_WEAK, EL_RESIST, MAP_R, FIRE_R0, FIRE_RK, FUEL_MAX, WOOD_FUEL, FEED, DIFFS, dayLen, nightLen, SHAMAN, BUILDINGS, PLOTS,
  VILLAGER, TREE_WOOD, TREE_REGROW, ENEMIES, LIGHT_DPS, LIGHT_SLOW, wavePlan, stageInfo, HEROES, HERO_RESPAWN, heroMul, UNDEAD,
  shamanMul, MASKS, STAFFS, SKILL2, ROLE_TRAIT, RAR_BATTLE, AWAKEN, awakenK,
  ELITE, GOBLIN, eliteCount, BLESSINGS, RUSH, endlessStage, endlessK, endlessBoss, RUSH_K, WEEKLY, DAILY, TROOPS } from './data.js';

const TAU = Math.PI * 2;
const d2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const dist = (ax, az, bx, bz) => Math.sqrt(d2(ax, az, bx, bz));
// seeded random (mulberry32), state kept in the run so a saved run continues the same way
function rnd(S) { let t = (S.rng = (S.rng + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ---------- new run ----------
// opts: { stage, diff, heroes: [{id, lv, stars, gm:{dmg,hp,rate,cd}}], ups: {roots, kindle, kin, mastery, axes, wards}, seed }
export function newRun(opts) {
  const mode = opts.mode || 'stage', ups = opts.ups || {}, sg = opts.siege, stage = mode === 'endless' ? 1 : mode === 'rush' ? RUSH[0].stage : mode === 'siege' ? sg.stage : mode === 'weekly' ? opts.weekly.stage : mode === 'daily' ? opts.daily.stage : mode === 'tower' ? opts.tower.stage : (opts.stage || 1), I = stageInfo(stage);
  const S = {
    v: 2, rng: (opts.seed ?? (Math.random() * 1e9)) | 0, t: 0, mode, diff: mode === 'stage' ? (opts.diff || 'normal') : 'normal', stage, nights: mode === 'endless' ? 999 : mode === 'rush' ? RUSH.length : mode === 'weekly' ? 1 : mode === 'daily' ? DAILY.nights : mode === 'tower' ? opts.tower.nights : mode === 'siege' ? (sg.raid ? 3 : Math.min(6, 3 + Math.floor(sg.lv / 3))) : I.nights,
    siege: sg || null,
    theme: opts.theme || I.theme, extraK: 1,
    night: 1, phase: 'day', pt: 0, plen: dayLen(1),
    fuelMax: FUEL_MAX + 10 * (ups.roots || 0), fuel: 0, wood: 30 + 15 * (ups.kindle || 0), souls: 0, kills: 0,
    mods: { sdmg: 1 + 0.1 * (ups.mastery || 0), chop: 1 + 0.08 * (ups.axes || 0), bhp: 1 + 0.12 * (ups.wards || 0), srate: 1, novaDmg: 1, novaCd: 1, boltK: 1, srange: 0, burnBolt: 0, twin: 0, novaR: 0, mend: 0, tdmg: 1, trange: 0, zdmg: 1, jumps: 0, lightR: 1, burn: 1, fireR: 0, fuelBurn: 1, costK: 1 },
    bless: {}, choice: null, goldK: 1, loot: { gems: 0, gold: 0 }, elites: 0, goblins: 0, bossKills: 0, fireDealt: 0,
    baseCap: 3 + (ups.kin || 0), haste: 0, minFuelPct: 1, ruins: 0, campK: 1,
    sh: { x: 0, z: 2.2, hp: SHAMAN.hp, max: SHAMAN.hp, at: 0, nova: 0, dead: 0, vx: 0, vz: 0, face: 0, hurtT: 0, inv: 0, chill: 0 },
    heroes: [], allies: [], vill: [], trees: [], plots: PLOTS.map(() => ({ b: null })), en: [], shots: [], zones: [], spawnQ: [],
    paths: [], won: false, lost: false, over: false, nextId: 1, ev: [],
  };
  S.fuel = Math.min(S.fuelMax, 85);
  if (mode === 'weekly') { S.wk = { boss: opts.weekly.boss, dmg: 0, spawned: 0 }; S.plen = 3; }
  if (mode === 'tower') { S.twist = opts.tower.twist; S.extraK = opts.tower.k || 1; if (S.twist === 'dark') S.mods.lightR *= 0.6; }
  if (mode === 'daily') { S.twist = opts.daily.twist; if (S.twist === 'dark') S.mods.lightR *= 0.6; if (S.twist === 'treasure') S.goldK = (S.goldK || 1) * 3; }
  offerBlessings(S);
  // the heroes' levels empower the shaman and the camp
  const avgLv = (opts.heroes || []).reduce((a, h) => a + (h.lv || 1), 0) / Math.max(1, (opts.heroes || []).length) || 1;
  S.campK = 1 + 0.05 * (avgLv - 1); S.mods.sdmg *= S.campK; S.sh.max = S.sh.hp = SHAMAN.hp * S.campK; S.mods.bhp *= 1 + 0.03 * (avgLv - 1);
  (opts.heroes || []).forEach((h, i) => {
    const D = HEROES[h.id], m = heroMul(h.lv, h.stars) * (D.bk || 1) * RAR_BATTLE[D.rar] * awakenK(h.aw), gm = h.gm || { dmg: 0, hp: 0, rate: 0, cd: 0 };
    const a = (i / Math.max(1, opts.heroes.length)) * TAU + 0.6;
    const hp = D.hp * m * (1 + gm.hp / 100);
    S.heroes.push({ id: h.id, lv: h.lv || 1, stars: h.stars || 1, dm: m * (1 + gm.dmg / 100), rk: 1 + gm.rate / 100, ck: 1 - gm.cd / 100,
      x: Math.cos(a) * 2.2, z: Math.sin(a) * 2.2, hp, max: hp, at: 0, cd: D.skill.cd * 0.5, ht: 0, dead: 0, follow: false, taunt: 0, face: a, st: 'idle', slot: i, chill: 0, skin: h.skin, aw: h.aw || 0 });
  });
  if (opts.shaman) applyShaman(S, opts.shaman);
  for (let i = 0; i < S.baseCap; i++) addVillager(S, Math.cos(i * 2.1) * 1.8, Math.sin(i * 2.1) * 1.8);
  let tries = 0;
  while (S.trees.length < 150 && tries++ < 4000) {
    const r = 5.2 + Math.pow(rnd(S), 0.8) * (MAP_R + 3 - 5.2), a = rnd(S) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (PLOTS.some(p => d2(p.x, p.z, x, z) < 1.7 * 1.7)) continue;
    if (S.trees.some(t => d2(t.x, t.z, x, z) < 1.3 * 1.3)) continue;
    S.trees.push({ x, z, wood: TREE_WOOD, regrow: 0, s: 0.8 + rnd(S) * 0.5, v: Math.floor(rnd(S) * 6) });
  }
  if (sg && sg.raid && opts.troops) addTroops(S, opts.troops, opts.troopK || 1);
  return S;
}
// v0.12: village troops stand guard in raid battles. Up to 6 soldiers share the army's strength; they hold posts near the fire.
const TROOP_FIGHT = { spear: { hp: 3, dmg: 0.13, range: 0 }, archer: { hp: 2, dmg: 0.15, range: 5.5 }, knight: { hp: 3, dmg: 0.16, range: 0 } };
function addTroops(S, troops, k) {
  const tot = Object.values(troops).reduce((a, n) => a + (n || 0), 0); if (!tot) return;
  const slots = Math.min(6, Math.max(1, Math.ceil(tot / 8))), list = [];
  for (const [id, n] of Object.entries(troops)) { if (!n || !TROOPS[id]) continue; const c = Math.max(1, Math.round(slots * n / tot)); for (let j = 0; j < c; j++) list.push({ id, n: n / c }); }
  list.slice(0, 6).forEach((t, j, L) => { const T = TROOPS[t.id], F = TROOP_FIGHT[t.id], a = (j + 0.5) / L.length * Math.PI * 2 + 0.4, r = F.range ? 1.8 : 3.2;
    const hp = T.def * t.n * k * F.hp; S.allies.push({ id: S.nextId++, kind: 'troop', sub: t.id, x: Math.cos(a) * r, z: Math.sin(a) * r, px: Math.cos(a) * r, pz: Math.sin(a) * r, hp, max: hp, dmg: T.atk * t.n * k * F.dmg, range: F.range, t: 1e9, at: 0, face: a, owner: -1 }); });
}
function addVillager(S, x, z) { S.vill.push({ id: S.nextId++, x, z, hp: VILLAGER.hp, st: 'idle', tree: -1, carry: 0, t: 0, home: -1, face: 0, look: Math.floor(rnd(S) * 3) }); }

// ---------- derived values ----------
export const fireR = (S) => FIRE_R0 + (S.mods ? S.mods.fireR : 0) + FIRE_RK * Math.max(0, S.fuel) / FUEL_MAX;
export function lights(S) {
  const L = [{ x: 0, z: 0, r: fireR(S), k: 1 }];
  S.plots.forEach((p, i) => { const b = p.b; if (b && b.type === 'torch') L.push({ x: PLOTS[i].x, z: PLOTS[i].z, r: BUILDINGS.torch.light[b.lv - 1] * S.mods.lightR, k: 1.5, p: i }); });
  return L;
}
function lightAt(L, x, z) { let k = 0; for (const c of L) if (d2(c.x, c.z, x, z) < c.r * c.r && c.k > k) k = c.k; return k; }
function lanternAt(L, x, z) { for (let i = 1; i < L.length; i++) { const c = L[i]; if (d2(c.x, c.z, x, z) < c.r * c.r) return c.p; } return -1; }
export function villagerCap(S) { let c = S.baseCap; S.plots.forEach(p => { if (p.b && p.b.type === 'hut') c += BUILDINGS.hut.cap[p.b.lv - 1]; }); return c; }
function chopBonus(S) { let c = 0; S.plots.forEach(p => { if (p.b && p.b.type === 'lodge') c += BUILDINGS.lodge.chop[p.b.lv - 1]; }); return (1 + c) * S.mods.chop; }
const D_ = (S) => DIFFS[S.diff];

// ---------- player actions ----------
export function feed(S) { if (S.over || S.wood < FEED || S.fuel >= S.fuelMax - 0.5) return false; S.wood -= FEED; S.fuel = Math.min(S.fuelMax, S.fuel + FEED * WOOD_FUEL); S.ev.push({ t: 'feed' }); return true; }
export const costOf = (S, c) => S.mods.costK === 1 ? c : [Math.round(c[0] * S.mods.costK), Math.round(c[1] * S.mods.costK)];
export function canAfford(S, c) { c = costOf(S, c); return S.wood >= c[0] && S.souls >= c[1]; }
export function build(S, i, type) {
  const p = S.plots[i], B = BUILDINGS[type]; if (!p || p.b || !B || S.over) return false;
  const c = costOf(S, B.cost[0]); if (!canAfford(S, B.cost[0])) return false;
  S.wood -= c[0]; S.souls -= c[1];
  const hp = B.hp[0] * S.mods.bhp; p.b = { type, lv: 1, hp, max: hp, t: 0, spent: c[0], dealt: 0 };
  S.ev.push({ t: 'build', i, type }); return true;
}
export function upgrade(S, i) {
  const p = S.plots[i], b = p && p.b; if (!b || b.lv >= 3 || S.over) return false;
  const B = BUILDINGS[b.type], c = costOf(S, B.cost[b.lv]); if (!canAfford(S, B.cost[b.lv])) return false;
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
  sh.nova = N.cd * S.mods.novaCd;
  if (S.mods.mend) { for (const h of S.heroes) if (h.dead <= 0) h.hp = Math.min(h.max, h.hp + h.max * 0.15); for (const p of S.plots) if (p.b) p.b.hp = Math.min(p.b.max, p.b.hp + p.b.max * 0.15); }
  for (const e of S.en) {
    const dd = dist(sh.x, sh.z, e.x, e.z), NR = N.r + S.mods.novaR; if (dd > NR + e.r) continue;
    hurt(S, e, N.dmg * S.mods.sdmg * S.mods.novaDmg, 'nova');
    if (!ENEMIES[e.type].boss && dd > 0.01) { const k = N.push * (1 - dd / (NR + e.r)) + 0.6; e.x += (e.x - sh.x) / dd * k; e.z += (e.z - sh.z) / dd * k; }
    e.slow = Math.max(e.slow, N.slow);
  }
  S.ev.push({ t: 'nova', x: sh.x, z: sh.z, r: N.r + S.mods.novaR }); return true;
}
export function skipDay(S) { if (S.phase !== 'day' || S.over) return false; const left = S.plen - S.pt; S.souls += Math.floor(left / 3); S.pt = S.plen; return true; }
export function setFollow(S, i, v) { const h = S.heroes[i]; if (h) h.follow = v; }

// ---------- shaman level, talents, looks, second skill (set from the meta at the start of a battle) ----------
function applyShaman(S, o) {
  const M = S.mods, t = o.tal || {}, mk = MASKS[o.mask] || {}, sf = STAFFS[o.staff] || {}, mul = shamanMul(o.lv || 1), sh = S.sh;
  sh.max = sh.hp = Math.round(sh.max * mul * (1 + (mk.hp || 0) / 100));
  M.sdmg *= mul * (1 + (mk.dmg || 0) / 100);
  M.boltK *= (1 + 0.08 * (t.bolt || 0)) * (1 + (sf.bolt || 0) / 100); M.srate *= (1 + 0.06 * (t.quick || 0)) * (1 + (sf.rate || 0) / 100); M.srange += sf.range || 0;
  M.burnBolt = 4 * (t.burn || 0); M.twin = t.twin ? 1 : 0;
  M.novaDmg *= (1 + 0.12 * (t.rdmg || 0)) * (1 + (mk.ring || 0) / 100); M.novaCd *= 1 - 0.08 * (t.rcd || 0); M.novaR += 0.4 * (t.wide || 0); M.mend = t.mend ? 1 : 0;
  M.fuelBurn *= 1 - 0.05 * (t.ember || 0); M.fireR += 0.4 * (t.glow || 0); M.chop *= 1 + 0.08 * (t.hands || 0); S.relight = t.relight ? 1 : 0;
  sh.s2 = o.s2 && SKILL2[o.s2] ? { id: o.s2, cd: 0 } : null; sh.bc = 0; S.look = { mask: o.mask || 'spirit', staff: o.staff || 'oak' };
}
export function skill2(S) {
  const sh = S.sh; if (S.over || S.choice || !sh.s2 || sh.s2.cd > 0 || sh.dead > 0) return false;
  const id = sh.s2.id, K = SKILL2[id], m = S.mods.sdmg; sh.s2.cd = K.cd;
  if (id === 'wall') { for (let k = -1; k <= 1; k++) { const a = sh.face + k * 0.55, x = sh.x + Math.cos(a) * 2.6, z = sh.z + Math.sin(a) * 2.6; S.zones.push({ k: 'flame', x, z, r: 1.3, t: 6, dps: 45 * m }); } S.ev.push({ t: 's2', id, x: sh.x + Math.cos(sh.face) * 2.6, z: sh.z + Math.sin(sh.face) * 2.6, face: sh.face }); }
  if (id === 'wolves') { for (let k = 0; k < 2; k++) { const a = sh.face + (k ? 0.8 : -0.8); S.allies.push({ id: S.nextId++, x: sh.x + Math.cos(a) * 1.2, z: sh.z + Math.sin(a) * 1.2, hp: 260 * m, max: 260 * m, dmg: 26 * m, t: 15, at: 0, face: a, owner: -1, kind: 'wolf' }); } S.ev.push({ t: 's2', id, x: sh.x, z: sh.z }); }
  if (id === 'totem') { S.zones.push({ k: 'totem', x: sh.x, z: sh.z, r: 3.2, t: 8, dps: 6 * m }); S.ev.push({ t: 's2', id, x: sh.x, z: sh.z }); }
  sh.cast = 0.4; return true;
}
// ---------- dawn blessings ----------
function offerBlessings(S) {
  const ids = Object.keys(BLESSINGS).filter(id => (S.bless[id] || 0) < BLESSINGS[id].max && !(id === 'storm' && false));
  const out = []; while (out.length < 3 && ids.length) out.push(ids.splice(Math.floor(rnd(S) * ids.length), 1)[0]);
  S.choice = out; S.ev.push({ t: 'choice', ids: out.slice() });
}
export function choose(S, id) {
  if (!S.choice || !S.choice.includes(id)) return false;
  S.choice = null; S.bless[id] = (S.bless[id] || 0) + 1; const M = S.mods;
  switch (id) {
    case 'kindling': S.wood += 40; break;
    case 'souls': S.souls += 15; break;
    case 'roots': S.fuelMax += 20; S.fuel = Math.min(S.fuelMax, S.fuel + 20); break;
    case 'bright': M.fireR += 1; break;
    case 'slow': M.fuelBurn *= 0.8; break;
    case 'bolts': M.sdmg *= 1.3; break;
    case 'haste': M.srate *= 1.25; break;
    case 'ring': M.novaDmg *= 1.4; M.novaCd *= 0.8; break;
    case 'valor': for (const h of S.heroes) h.dm *= 1.2; break;
    case 'vigor': for (const h of S.heroes) { h.max *= 1.25; h.hp = h.max; } break;
    case 'archers': M.tdmg *= 1.35; M.trange += 1; break;
    case 'storm': M.zdmg *= 1.25; M.jumps += 1; break;
    case 'lanterns': M.lightR *= 1.25; M.burn *= 1.3; break;
    case 'masons': M.bhp *= 1.3; M.costK *= 0.8; for (const p of S.plots) if (p.b) { p.b.max *= 1.3; p.b.hp *= 1.3; } break;
    case 'woodsmen': M.chop *= 1.3; addVillager(S, 0.8, 0.8); S.baseCap++; break;
    case 'bounty': S.goldK += 0.25; break;
  }
  S.ev.push({ t: 'blessed', id }); return true;
}

// ---------- damage ----------
const DOT = { light: 1, burn: 1, poison: 1 };
// v0.14 elements: hero damage against a monster's weakness / resistance (curEl is set while a hero's shot or zone hits)
let curEl = null;
export const elK = (el, type) => { const W = MONSTER_EL[type]; return !el || !W ? 1 : W[0] === el ? EL_WEAK : W[1] === el ? EL_RESIST : 1; };
function hurt(S, e, dmg, src, by) {
  if (e.hp <= 0) return;
  if (e.hex > 0) dmg *= 1.3;
  { const el = curEl || (HEROES[src] && HEROES[src].el); if (el) dmg *= elK(el, e.type); }
  { const ar = ENEMIES[e.type].armor; if (ar && (src === 'light' || (by !== undefined && by >= 0))) dmg *= 1 - ar; }
  const real = Math.min(e.hp, dmg); e.hp -= dmg; if (e.wk) S.wk.dmg += real;
  if (by !== undefined && by >= 0) { const b = S.plots[by].b; if (b) b.dealt = (b.dealt || 0) + real; } else if (src === 'light' && by === -1) S.fireDealt += real;
  if (!DOT[src]) { e.flash = 0.1; S.ev.push({ t: 'dn', x: e.x, z: e.z, n: Math.round(dmg), s: src, big: dmg >= 120 }); }
  if (e.hp <= 0) {
    const D = ENEMIES[e.type], souls = D.souls * (e.elite ? ELITE.souls : 1);
    S.souls += souls; S.kills++;
    S.ev.push({ t: 'die', id: e.id, type: e.type, x: e.x, z: e.z, boss: !!D.boss, souls, elite: !!e.elite });
    if (D.boss) S.bossKills++;
    if (D.blast) { slamAt(S, e.x, e.z, D.blast, D.dmg * D_(S).dmg * e.dk * 2.5); S.ev.push({ t: 'blast', x: e.x, z: e.z, r: D.blast }); }
    if (e.elite) { const g = (ELITE.gems + stageInfo(S.stage).c - 1) * (S.twist === 'treasure' ? 2 : 1); S.loot.gems += g; S.elites++; S.ev.push({ t: 'loot', x: e.x, z: e.z, gems: g }); }
    if (D.thief) { const g = GOBLIN.gems + 5 * (stageInfo(S.stage).c - 1), gold = Math.round(GOBLIN.gold * (1 + S.stage * 0.1)); S.loot.gems += g; S.loot.gold += gold; S.goblins++; S.ev.push({ t: 'loot', x: e.x, z: e.z, gems: g, gold, goblin: true }); }
  }
}
function hurtRef(S, ref, dmg, chill) {
  if (S.aegis > 0 && (ref.k === 'h' || ref.k === 's')) dmg *= 1 - (S.aegisCut || 0);
  if (ref.k === 's') { const sh = S.sh; if (sh.dead > 0 || sh.inv > 0) return; sh.hp -= dmg; sh.hurtT = 2; if (chill) sh.chill = 2.5; S.ev.push({ t: 'hurt', k: 's' }); if (sh.hp <= 0) { sh.hp = 0; sh.dead = SHAMAN.respawn; S.ev.push({ t: 'down', k: 's' }); } }
  else if (ref.k === 'h') { const h = S.heroes[ref.i]; if (!h || h.dead > 0) return; if (h.taunt > 0) dmg *= 1 - (HEROES[h.id].skill.cut || 0); dmg *= 1 - (ROLE_TRAIT[HEROES[h.id].role].cut || 0); h.hp -= dmg; if (chill) h.chill = 2.5; S.ev.push({ t: 'hhurt', i: ref.i }); if (h.hp <= 0) { h.hp = 0; h.dead = HERO_RESPAWN; S.ev.push({ t: 'down', k: 'h', i: ref.i }); } }
  else if (ref.k === 'a') { const a = S.allies.find(a => a.id === ref.id); if (!a) return; a.hp -= dmg; }
  else if (ref.k === 'v') { const v = S.vill.find(v => v.id === ref.id); if (!v) return; v.hp -= dmg; if (v.hp <= 0) { S.vill.splice(S.vill.indexOf(v), 1); S.ev.push({ t: 'vdie', id: v.id, x: v.x, z: v.z }); } }
  else if (ref.k === 'b') { const p = S.plots[ref.p]; if (!p.b) return; p.b.hp -= dmg; p.b.hitT = 0.15; if (p.b.hp <= 0) { kickOut(S, ref.p); S.ruins++; S.ev.push({ t: 'ruin', i: ref.p, type: p.b.type }); p.b = null; } }
  else if (ref.k === 'f') { S.fuel -= dmg; }
}
function kickOut(S, pi) { for (const v of S.vill) if (v.home === pi) { v.home = -1; v.st = 'idle'; v.x = PLOTS[pi].x; v.z = PLOTS[pi].z; } }
function refPos(S, ref) {
  if (!ref) return null;
  if (ref.k === 's') return S.sh.dead > 0 ? null : { x: S.sh.x, z: S.sh.z, r: 0.4 };
  if (ref.k === 'h') { const h = S.heroes[ref.i]; return !h || h.dead > 0 ? null : { x: h.x, z: h.z, r: 0.45 }; }
  if (ref.k === 'a') { const a = S.allies.find(a => a.id === ref.id); return !a || a.hp <= 0 ? null : { x: a.x, z: a.z, r: 0.4 }; }
  if (ref.k === 'v') { const v = S.vill.find(v => v.id === ref.id); return !v || v.st === 'home' ? null : { x: v.x, z: v.z, r: 0.3 }; }
  if (ref.k === 'b') { const p = S.plots[ref.p]; return !p.b ? null : { x: PLOTS[ref.p].x, z: PLOTS[ref.p].z, r: 0.9 }; }
  if (ref.k === 'f') return { x: 0, z: 0, r: 1.1 };
  return null;
}

// ---------- spawning ----------
function nightPlan(S) {
  if (S.mode === 'endless') { S.stage = endlessStage(S.night); S.extraK = endlessK(S.night); const I = stageInfo(S.stage), B = endlessBoss(S.night) || []; return wavePlan(S.stage, I.nights).filter(g => !ENEMIES[g.type].boss).concat(B.map((b, i) => ({ type: b, n: 1, t0: 0.3 + i * 0.12, t1: 0.3 + i * 0.12 }))); }
  if (S.mode === 'siege') { const last = S.night === S.nights; return wavePlan(S.stage, Math.min(S.night, stageInfo(S.stage).nights)).filter(g => !ENEMIES[g.type].boss).concat(last ? [{ type: 'warlord', n: 1, t0: 0.3, t1: 0.3 }] : []); }
  if (S.mode === 'weekly') { const w = wavePlan(S.stage, 3).map(g => ({ ...g, n: Math.max(1, Math.round(g.n * 0.8)) })); return [{ type: S.wk.boss, n: 1, t0: 0.03, t1: 0.03 }, ...w.map(g => ({ ...g, t0: g.t0 * 0.45, t1: g.t1 * 0.45 })), ...w.map(g => ({ ...g, t0: 0.5 + g.t0 * 0.45, t1: 0.5 + g.t1 * 0.45 }))]; }
  if (S.mode === 'rush') { const Rd = RUSH[S.night - 1]; S.stage = Rd.stage; S.extraK = RUSH_K; return wavePlan(Rd.stage, 1).map(g => ({ ...g, n: Math.max(1, Math.round(g.n * 0.7)) })).concat(Rd.bosses.map((b, i) => ({ type: b, n: 1, t0: 0.12 + i * 0.12, t1: 0.12 + i * 0.12 }))); }
  if (S.mode === 'daily' || S.mode === 'tower') { const I = stageInfo(S.stage), nn = Math.min(I.nights, S.night + Math.floor(I.nights / 2)); let w = wavePlan(S.stage, nn).filter(g => !ENEMIES[g.type].boss);
    if (S.twist === 'swarm') w = w.map(g => ({ ...g, n: g.n * 2 }));
    if (S.twist === 'bosses') { const C = I.chapter.bosses, b = (S.night === 1 ? C[5] : C[10])[0]; w = w.concat([{ type: b, n: 1, t0: 0.4, t1: 0.4 }]); }
    return w; }
  return wavePlan(S.stage, S.night);
}
export const bossNight = (S) => S.mode === 'weekly' ? [S.wk.boss] : S.mode === 'siege' ? (S.night === S.nights ? ['warlord'] : null) : S.mode === 'rush' ? RUSH[S.night - 1].bosses : S.mode === 'endless' ? endlessBoss(S.night) : (stageInfo(S.stage).boss && S.night === S.nights ? stageInfo(S.stage).boss : null);
function startNight(S) {
  const plan = nightPlan(S);
  S.phase = 'night'; S.pt = 0; S.plen = S.mode === 'weekly' ? WEEKLY.len : S.mode === 'rush' ? 40 : nightLen(S.mode === 'endless' ? S.night : S.night + (stageInfo(S.stage).k - 1) * 0.3);
  const D = D_(S); S.spawnQ = [];
  const np = S.night >= 4 || S.stage > 10 ? 3 : 2; S.paths = [];
  const a0 = rnd(S) * TAU; for (let i = 0; i < np; i++) S.paths.push(a0 + (i / np) * TAU + (rnd(S) - 0.5) * 0.8);
  for (const g of plan) {
    const n = ENEMIES[g.type].boss ? g.n : Math.max(1, Math.round(g.n * D.count));
    for (let k = 0; k < n; k++) {
      const f = n === 1 ? g.t0 : g.t0 + (g.t1 - g.t0) * (k / (n - 1)) + (rnd(S) - 0.5) * 0.03;
      S.spawnQ.push({ type: g.type, at: Math.max(0, f) * S.plen, p: Math.floor(rnd(S) * S.paths.length) });
    }
  }
  // elites: the toughest kinds in the queue get promoted
  const cand = S.spawnQ.filter(q => !ENEMIES[q.type].boss && q.type !== 'spider');
  for (let k = S.twist === 'giants' ? Math.ceil(cand.length * 0.3) : eliteCount(S.mode, S.night, S.diff); k > 0 && cand.length; k--) cand.splice(Math.floor(rnd(S) * cand.length), 1)[0].elite = true;
  if (S.twist === 'thieves') for (let g = 0; g < 2; g++) S.spawnQ.push({ type: 'goblin', at: (0.15 + g * 0.35) * S.plen, p: Math.floor(rnd(S) * S.paths.length) });
  else if (S.mode !== 'rush' && S.mode !== 'weekly' && S.night >= 2 && rnd(S) < 0.55) S.spawnQ.push({ type: 'goblin', at: (0.15 + rnd(S) * 0.35) * S.plen, p: Math.floor(rnd(S) * S.paths.length) });
  S.spawnQ.sort((a, b) => a.at - b.at);
  S.ev.push({ t: 'night', n: S.night, of: S.nights, mode: S.mode, paths: S.paths.slice(), boss: bossNight(S) });
}
function spawn(S, type, x, z, elite) {
  const E = ENEMIES[type], D = D_(S), I = stageInfo(S.stage), xk = S.extraK || 1;
  const hp = E.hp * D.hp * (E.boss ? Math.pow(I.hpK, 0.75) : E.thief ? Math.pow(I.hpK, 0.6) : I.hpK) * xk * (elite ? ELITE.hp : 1);
  const e = { id: S.nextId++, type, x, z, r: E.r * (elite ? ELITE.r : 1), hp, max: hp, dk: I.dmgK * Math.sqrt(xk) * (elite ? ELITE.dmg : 1), at: rnd(S), tgt: null, rt: rnd(S) * 0.5, slow: 0, hex: 0, burn: 0, taunt: 0, tauntBy: -1, sp: 0, face: Math.atan2(-z, -x), flash: 0, act: 0 };
  if (elite) e.elite = 1;
  if (S.twist === 'swarm' && !ENEMIES[type].boss) { e.hp = e.max = e.max * 0.5; }
  if (S.mode === 'weekly' && type === S.wk.boss && !S.wk.spawned) { S.wk.spawned = 1; e.hp = e.max = hp * WEEKLY.hp; e.wk = 1; }
  if (E.thief) { e.life = GOBLIN.life; e.ang = Math.atan2(z, x); e.dir = rnd(S) < 0.5 ? 1 : -1; }
  S.en.push(e);
  if (E.boss) S.ev.push({ t: 'boss', type, id: e.id });
  if (E.thief) S.ev.push({ t: 'goblin', id: e.id });
  return e;
}
function dawn(S) {
  for (const e of S.en) if (!ENEMIES[e.type].boss) S.ev.push(ENEMIES[e.type].thief ? { t: 'escape', id: e.id, x: e.x, z: e.z } : { t: 'burnup', id: e.id, x: e.x, z: e.z, type: e.type });
  S.en = S.en.filter(e => ENEMIES[e.type].boss); S.shots = S.shots.filter(s => s.team !== 'e');
  if (S.night >= S.nights) { S.won = true; S.over = true; S.ev.push({ t: 'win' }); return; }
  S.night++; S.phase = 'day'; S.pt = 0; S.plen = dayLen(S.night);
  for (const p of S.plots) if (p.b) p.b.hp = p.b.max;
  const cap = villagerCap(S), add = Math.min(2, cap - S.vill.length);
  for (let i = 0; i < add; i++) addVillager(S, (rnd(S) - 0.5) * 2, (rnd(S) - 0.5) * 2);
  if (add > 0) S.ev.push({ t: 'recruit', n: add });
  for (const v of S.vill) if (v.st === 'home') { v.st = 'idle'; v.home = -1; }
  S.ev.push({ t: 'dawn', n: S.night, of: S.nights, mode: S.mode });
  offerBlessings(S);
}
// stars: 1 win, +1 fire never below 40%, +1 no building lost
export const starsOf = (S) => !S.won ? 0 : 1 + (S.minFuelPct >= 0.4 ? 1 : 0) + (S.ruins === 0 ? 1 : 0);

// ---------- update ----------
export function update(S, dt) {
  if (S.over || S.choice) return;
  S.t += dt; S.pt += dt;
  const L = lights(S), FR = L[0].r;
  S.fuel -= (S.phase === 'night' ? 0.4 : 0.22) * S.mods.fuelBurn * dt;
  S.plots.forEach((p) => { if (p.b && p.b.type === 'well') { const f = Math.min(S.fuelMax - S.fuel, BUILDINGS.well.fuel[p.b.lv - 1] * dt); if (f > 0) { S.fuel += f; p.b.dealt = (p.b.dealt || 0) + f; } } });
  if (S.fuel <= 0 && S.relight) { S.relight = 0; S.fuel = 30; S.ev.push({ t: 'relight' }); }
  if (S.fuel <= 0) { S.fuel = 0; S.lost = true; S.over = true; S.ev.push({ t: 'lose' }); return; }
  if (S.phase === 'night') S.minFuelPct = Math.min(S.minFuelPct, S.fuel / S.fuelMax);
  if (S.haste > 0) S.haste -= dt; if (S.aegis > 0) S.aegis -= dt;
  if (S.mode === 'weekly' && S.phase === 'night' && (S.pt >= S.plen || (S.wk.spawned && !S.en.some(e => e.wk && e.hp > 0)))) { S.won = true; S.over = true; S.ev.push({ t: 'win' }); return; }
  if (S.phase === 'day' && S.pt >= S.plen) startNight(S);
  else if (S.phase === 'night') {
    while (S.spawnQ.length && S.spawnQ[0].at <= S.pt) {
      const q = S.spawnQ.shift(), a = S.paths[q.p] + (rnd(S) - 0.5) * 0.7, r = MAP_R + rnd(S) * 1.5;
      spawn(S, q.type, Math.cos(a) * r, Math.sin(a) * r, q.elite);
    }
    if (S.pt >= S.plen && !S.spawnQ.length && !S.en.some(e => ENEMIES[e.type].boss)) { dawn(S); if (S.over) return; }
  }
  stepShaman(S, dt, L);
  stepHeroes(S, dt, L, FR);
  stepAllies(S, dt);
  stepVillagers(S, dt, L);
  stepBuildings(S, dt);
  stepEnemies(S, dt, L);
  stepShots(S, dt);
  stepZones(S, dt);
  for (const t of S.trees) if (t.wood <= 0) { t.regrow += dt; if (t.regrow >= TREE_REGROW) { t.wood = TREE_WOOD; t.regrow = 0; } }
  if (S.en.length) S.en = S.en.filter(e => e.hp > 0);
}

// only the shaman can hurt the treasure goblin: heroes, buildings and allies ignore it
const THIEF = (e) => ENEMIES[e.type].thief;
function nearestEnemy(S, x, z, range, pred, thief) {
  let best = null, bd = range * range;
  for (const e of S.en) { if (e.hp <= 0 || (pred && !pred(e)) || (!thief && THIEF(e))) continue; const dd = d2(x, z, e.x, e.z); if (dd < bd) { bd = dd; best = e; } }
  return best;
}
function shoot(S, from, e, dmg, kind, extra) { S.shots.push(Object.assign({ x: from.x, z: from.z, tid: e.id, tx: e.x, tz: e.z, dmg, k: kind, team: 'p', spd: 14, id: S.nextId++, el: (HEROES[from.id] && HEROES[from.id].el) || null }, extra || {})); }

function stepShaman(S, dt, L) {
  const sh = S.sh;
  if (sh.nova > 0) sh.nova -= dt;
  if (sh.s2 && sh.s2.cd > 0) sh.s2.cd -= dt;
  if (sh.dead > 0) { sh.dead -= dt; if (sh.dead <= 0) { sh.dead = 0; sh.hp = sh.max; sh.x = 0; sh.z = 1.6; sh.inv = 2.5; S.ev.push({ t: 'respawn', k: 's' }); } return; }
  if (sh.inv > 0) sh.inv -= dt;
  if (sh.chill > 0) sh.chill -= dt;
  const m = Math.hypot(sh.vx, sh.vz);
  if (m > 0.01) {
    const k = Math.min(1, m) * (sh.chill > 0 ? 0.6 : 1); sh.x += (sh.vx / m) * k * SHAMAN.speed * dt; sh.z += (sh.vz / m) * k * SHAMAN.speed * dt;
    const r = Math.hypot(sh.x, sh.z); if (r > MAP_R - 1) { sh.x *= (MAP_R - 1) / r; sh.z *= (MAP_R - 1) / r; }
    if (r < 1.0) { sh.x *= 1.0 / (r || 1); sh.z *= 1.0 / (r || 1); }
    sh.face = Math.atan2(sh.vz, sh.vx); sh.moving = true;
  } else sh.moving = false;
  if (sh.hurtT > 0) sh.hurtT -= dt;
  if (lightAt(L, sh.x, sh.z) > 0 && sh.hurtT <= 0) sh.hp = Math.min(sh.max, sh.hp + SHAMAN.regen * dt);
  sh.at -= dt * (S.haste > 0 ? 1.4 : 1);
  if (sh.at <= 0) {
    const e = nearestEnemy(S, sh.x, sh.z, SHAMAN.range + S.mods.srange, null, true);
    if (e) { sh.at = 1 / (SHAMAN.rate * S.mods.srate); const bd = SHAMAN.dmg * S.mods.sdmg * S.mods.boltK, bx = S.mods.burnBolt ? { burn: S.mods.burnBolt * S.campK } : null; shoot(S, sh, e, bd, 'skull', bx);
      if (S.mods.twin && (sh.bc = (sh.bc || 0) + 1) % 4 === 0) { let n = 0; for (const o of S.en) { if (n >= 2 || o === e || o.hp <= 0 || THIEF(o) || dist(sh.x, sh.z, o.x, o.z) > SHAMAN.range + S.mods.srange) continue; shoot(S, sh, o, bd, 'skull', bx); n++; } } if (!sh.moving) sh.face = Math.atan2(e.z - sh.z, e.x - sh.x); sh.cast = 0.3; S.ev.push({ t: 'cast', k: 's' }); }
  }
  if (sh.cast > 0) sh.cast -= dt;
}

const isMeleeRole = (r) => r === 'melee' || r === 'tank';
function stepHeroes(S, dt, L, FR) {
  const sh = S.sh;
  S.heroes.forEach((h, i) => {
    const D = HEROES[h.id];
    if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.dead = 0; h.hp = h.max; h.x = Math.cos(i * 2) * 1.5; h.z = Math.sin(i * 2) * 1.5; S.ev.push({ t: 'respawn', k: 'h', i }); } return; }
    if (h.taunt > 0) h.taunt -= dt;
    if (h.rage > 0) h.rage -= dt; if (h.fury > 0) h.fury -= dt;
    if (h.chill > 0) h.chill -= dt;
    if (lightAt(L, h.x, h.z) > 0) h.hp = Math.min(h.max, h.hp + h.max * 0.012 * dt);
    if (D.aura) for (const o of [...S.heroes, sh]) if (o.dead <= 0 && o !== h && dist(h.x, h.z, o.x, o.z) < 3) o.hp = Math.min(o.max, o.hp + D.aura * h.dm * 0.3 * dt);
    let hx, hz;
    if (h.follow && sh.dead <= 0) { const a = sh.face + Math.PI + (i - (S.heroes.length - 1) / 2) * 0.9; hx = sh.x + Math.cos(a) * 1.4; hz = sh.z + Math.sin(a) * 1.4; }
    else { const a = (i / S.heroes.length) * TAU + 0.6; hx = Math.cos(a) * 2.3; hz = Math.sin(a) * 2.3; }
    const cx = h.follow ? hx : 0, cz = h.follow ? hz : 0, leash = h.follow ? 7 : FR + 2.5;
    const e = nearestEnemy(S, h.x, h.z, 30, (en) => d2(cx, cz, en.x, en.z) < leash * leash);
    let tx = hx, tz = hz, want = 0.15;
    if (e) { tx = e.x; tz = e.z; want = isMeleeRole(D.role) ? D.range + e.r * 0.6 : D.range * 0.85; }
    const dd = dist(h.x, h.z, tx, tz);
    h.st = 'idle';
    if (dd > want) { const sp = D.speed * (h.chill > 0 ? 0.6 : 1) * dt, k = Math.min(sp, dd - want) / dd; h.x += (tx - h.x) * k; h.z += (tz - h.z) * k; h.face = Math.atan2(tz - h.z, tx - h.x); h.st = 'run'; }
    if (D.role === 'healer') {
      h.ht -= dt;
      if (h.ht <= 0) {
        let best = null, bp = 0.92;
        for (const o of [...S.heroes, sh]) { if (o.dead > 0 || dist(h.x, h.z, o.x, o.z) > D.range + 1) continue; const p = o.hp / o.max; if (p < bp) { bp = p; best = o; } }
        if (best) { best.hp = Math.min(best.max, best.hp + D.heal * h.dm); h.ht = 3; S.ev.push({ t: 'heal', x: best.x, z: best.z }); h.act = 0.4; }
      }
    }
    h.at -= dt * h.rk * (S.haste > 0 ? 1.4 : 1) * (S.twist === 'haste' ? 1.25 : 1) * (h.rage > 0 ? 1 + D.skill.k : 1) * (h.fury > 0 ? 1 + D.skill.rate : 1);
    if (e && h.at <= 0) {
      const de = dist(h.x, h.z, e.x, e.z);
      if (de <= D.range + e.r + 0.1) {
        h.at = 1 / D.rate; h.face = Math.atan2(e.z - h.z, e.x - h.x);
        let dmg = D.dmg * h.dm * (h.fury > 0 ? 1 + D.skill.k : 1) * (1 + (ROLE_TRAIT[D.role].dmg || 0)); if (D.crit && rnd(S) < D.crit) dmg *= 2;
        if (isMeleeRole(D.role)) {
          let dealt = 0;
          for (const o of S.en) if (o === e || (!THIEF(o) && dist(e.x, e.z, o.x, o.z) < (D.cleave || 0) + o.r)) { const d = o === e ? dmg : dmg * 0.6; hurt(S, o, d, h.id); dealt += d; if (D.poison) { o.poison = 3; o.poisonDps = D.poison * h.dm; } }
          const stl = (D.steal || 0) + (h.fury > 0 ? D.skill.steal : 0) + (ROLE_TRAIT[D.role].steal || 0); if (stl) h.hp = Math.min(h.max, h.hp + dealt * stl);
          S.ev.push({ t: 'swing', i, x: e.x, z: e.z });
        } else if (D.role === 'mage') shoot(S, h, e, dmg, D.el === 'fire' ? 'fire' : D.el === 'frost' || h.id === 'elder' ? 'arcane' : D.el === 'light' ? 'holy' : 'hex', { splash: D.splash, burn: D.burn || 0, bounce: D.bounce || 0 });
        else if (D.role === 'healer') shoot(S, h, e, dmg, 'holy');
        else if (D.role === 'summoner') shoot(S, h, e, dmg, 'soul');
        else shoot(S, h, e, dmg, h.id === 'corvin' ? 'bolt' : 'arrow', { pierce: !!D.pierce, spd: 18 });
        S.ev.push({ t: 'hattack', i });
      }
    }
    h.cd -= dt;
    if (h.cd <= 0) { if (heroSkill(S, h, i, e, L)) { h.cd = D.skill.cd * h.ck * AWAKEN.cd[h.aw || 0]; S.ev.push({ t: 'skill', i, id: h.id, name: D.skill.name }); } else h.cd = 0.5; }
  });
}
function heroSkill(S, h, i, e, L) {
  const D = HEROES[h.id], K = D.skill, m = h.dm * AWAKEN.skill[h.aw || 0];
  const near = (x, z, r) => S.en.filter(o => o.hp > 0 && !THIEF(o) && dist(x, z, o.x, o.z) < r + o.r);
  const isBoss = (o) => o && ENEMIES[o.type].boss;
  switch (K.id) {
    case 'whirl': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !isBoss(t[0])) return false; for (const o of t) hurt(S, o, D.dmg * m * K.k, h.id); S.ev.push({ t: 'whirl', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'volley': { if (!e || dist(h.x, h.z, e.x, e.z) > D.range + 1) return false; const t = near(h.x, h.z, D.range + 1).sort((a, b) => d2(h.x, h.z, a.x, a.z) - d2(h.x, h.z, b.x, b.z)); for (let k = 0; k < K.n; k++) shoot(S, h, t[k % t.length], D.dmg * m, 'arrow', { spd: 18 }); return true; }
    case 'step': { const t = near(h.x, h.z, 5); if (!t.length) return false; const o = t.sort((a, b) => a.hp - b.hp)[0]; h.x = o.x - Math.cos(h.face) * 0.6; h.z = o.z - Math.sin(h.face) * 0.6; hurt(S, o, D.dmg * m * K.k, h.id); S.ev.push({ t: 'blink', i, x: o.x, z: o.z }); return true; }
    case 'wall': case 'oath': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !isBoss(t[0])) return false; h.taunt = K.dur; for (const o of t) { o.taunt = K.dur; o.tauntBy = i; if (K.k) hurt(S, o, D.dmg * m * K.k, h.id); o.slow = Math.max(o.slow, 1.5); } S.ev.push({ t: 'oath', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'bless': { const need = S.heroes.some(o => o.dead <= 0 && o.hp < o.max * 0.8) || S.sh.hp < S.sh.max * 0.8 || S.fuel < S.fuelMax - 8; if (!need) return false;
      for (const o of [...S.heroes, S.sh]) if (o.dead <= 0 && dist(h.x, h.z, o.x, o.z) < K.r) o.hp = Math.min(o.max, o.hp + K.heal * m);
      for (const v of S.vill) if (dist(h.x, h.z, v.x, v.z) < K.r) v.hp = Math.min(VILLAGER.hp, v.hp + K.heal);
      S.fuel = Math.min(S.fuelMax, S.fuel + K.fuel); S.ev.push({ t: 'grove', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'hex': { if (!e) return false; const t = near(e.x, e.z, K.r); if (t.length < 2 && !isBoss(e)) return false; S.zones.push({ k: 'hex', x: e.x, z: e.z, r: K.r, t: K.dur }); S.ev.push({ t: 'hexzone', i, x: e.x, z: e.z, r: K.r, dur: K.dur }); return true; }
    case 'deadeye': { const t = near(h.x, h.z, D.range + 1); if (!t.length) return false; const o = t.sort((a, b) => b.hp - a.hp)[0]; shoot(S, h, o, D.dmg * m * K.k, 'deadeye', { spd: 26 }); S.ev.push({ t: 'charge', i }); return true; }
    case 'bramble': { if (!e) return false; const t = near(e.x, e.z, K.r); if (t.length < 2 && !isBoss(e)) return false; S.zones.push({ el: D.el, k: 'bramble', x: e.x, z: e.z, r: K.r, t: K.dur, dps: K.dps * m }); S.ev.push({ t: 'bramble', i, x: e.x, z: e.z, r: K.r, dur: K.dur }); return true; }
    case 'nova': { if (!e) return false; const t = near(e.x, e.z, K.r); if (t.length < 2 && !isBoss(e)) return false; for (const o of t) { hurt(S, o, D.dmg * m * K.k, h.id); o.stun = Math.max(o.stun || 0, K.dur * (isBoss(o) ? 0.35 : 1)); o.slow = Math.max(o.slow, 2); } S.ev.push({ t: 'quake', i, x: e.x, z: e.z, r: K.r }); return true; }
    case 'aegis': { if (!e) return false; S.aegis = K.dur; S.aegisCut = K.cut; S.ev.push({ t: 'holy', i, x: h.x, z: h.z, r: 4 }); return true; }
    case 'lore': { if (!e) return false; S.haste = K.dur; S.ev.push({ t: 'lore', i, x: h.x, z: h.z }); return true; }
    case 'meteor': { let best = null, bn = 0; for (const o of S.en) { if (o.hp <= 0 || THIEF(o) || lightAt(L, o.x, o.z) === 0 && dist(h.x, h.z, o.x, o.z) > D.range + 2) continue; const n = near(o.x, o.z, K.r).length + (isBoss(o) ? 4 : 0); if (n > bn) { bn = n; best = o; } } if (!best || bn < 3) return false;
      S.zones.push({ el: D.el, k: 'meteor', x: best.x, z: best.z, r: K.r, t: 0.7, dmg: D.dmg * m * K.k }); S.ev.push({ t: 'meteor', i, x: best.x, z: best.z, r: K.r }); return true; }
    case 'holy': { const hurtAny = S.heroes.some(o => o.dead <= 0 && o.hp < o.max * 0.75) || S.sh.hp < S.sh.max * 0.75; const all = near(h.x, h.z, K.r), und = all.filter(o => UNDEAD.has(o.type)); if (!hurtAny && all.length < 3) return false;
      for (const o of [...S.heroes, S.sh]) if (o.dead <= 0) o.hp = Math.min(o.max, o.hp + o.max * K.heal);
      for (const o of all) hurt(S, o, D.dmg * m * (UNDEAD.has(o.type) ? K.k : K.k * 0.5), h.id); S.ev.push({ t: 'holy', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'leap': { const t = near(h.x, h.z, 8); if (!t.length) return false; const o = t.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; h.x = o.x; h.z = o.z;
      for (const q of near(o.x, o.z, K.r)) hurt(S, q, D.dmg * m * K.k, h.id); S.ev.push({ t: 'leap', i, x: o.x, z: o.z, r: K.r }); return true; }
    case 'raise': { if (!e) return false; for (let k = 0; k < K.n; k++) { const a = h.face + (k - 1) * 0.9; S.allies.push({ id: S.nextId++, x: h.x + Math.cos(a) * 1.2, z: h.z + Math.sin(a) * 1.2, hp: K.hp * m, max: K.hp * m, dmg: K.dmg * m, t: K.dur, at: 0, face: a, owner: i, kind: K.kind }); } S.ev.push({ t: 'raise', i, x: h.x, z: h.z }); return true; }
    case 'rage': { if (!e || dist(h.x, h.z, e.x, e.z) > 3) return false; h.rage = K.dur; S.ev.push({ t: 'rage', i, x: h.x, z: h.z }); return true; }
    case 'quake': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !isBoss(t[0])) return false; for (const o of t) { hurt(S, o, D.dmg * m * K.k, h.id); o.stun = Math.max(o.stun || 0, K.dur * (isBoss(o) ? 0.35 : 1)); } S.ev.push({ t: 'quake', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'shuriken': { const t = near(h.x, h.z, K.r).sort((a, b) => d2(h.x, h.z, a.x, a.z) - d2(h.x, h.z, b.x, b.z)); if (!t.length) return false; for (let k = 0; k < K.n; k++) shoot(S, h, t[k % t.length], D.dmg * m * K.k, 'shuriken', { spd: 20 }); S.ev.push({ t: 'shuriken', i }); return true; }
    case 'dive': { const t = near(h.x, h.z, K.len); if (!t.length) return false; const o = t.sort((a, b) => d2(h.x, h.z, b.x, b.z) - d2(h.x, h.z, a.x, a.z))[0];
      const dx = o.x - h.x, dz = o.z - h.z, L0 = Math.hypot(dx, dz) || 1, ux = dx / L0, uz = dz / L0, len = Math.min(K.len, L0 + 1), x0 = h.x, z0 = h.z;
      for (const q of S.en) { if (q.hp <= 0 || THIEF(q)) continue; const px = q.x - x0, pz = q.z - z0, along = px * ux + pz * uz; if (along < -0.3 || along > len + 0.3) continue; if (Math.abs(px * uz - pz * ux) < K.w + q.r) hurt(S, q, D.dmg * m * K.k, h.id); }
      h.x = x0 + ux * len; h.z = z0 + uz * len; const r = Math.hypot(h.x, h.z); if (r > MAP_R - 1) { h.x *= (MAP_R - 1) / r; h.z *= (MAP_R - 1) / r; } h.face = Math.atan2(uz, ux); S.ev.push({ t: 'dive', i, x0, z0, x: h.x, z: h.z }); return true; }
    case 'drain': { const t = near(h.x, h.z, K.r); if (t.length < 2 && !isBoss(t[0])) return false; let tot = 0; for (const o of t) { const d = Math.min(o.hp, D.dmg * m * K.k); hurt(S, o, D.dmg * m * K.k, h.id); tot += d; }
      const team = [...S.heroes, S.sh].filter(o => o.dead <= 0); for (const o of team) o.hp = Math.min(o.max, o.hp + tot * 0.5 / team.length); S.ev.push({ t: 'drain', i, x: h.x, z: h.z, r: K.r }); return true; }
    case 'moon': { if (!e || dist(h.x, h.z, e.x, e.z) > 4) return false; h.fury = K.dur; h.hp = Math.min(h.max, h.hp + h.max * K.heal); S.ev.push({ t: 'moon', i, x: h.x, z: h.z }); return true; }
    case 'hellfire': { const t = S.en.filter(o => o.hp > 0 && !THIEF(o) && lightAt(L, o.x, o.z) > 0); if (t.length < 2) return false; for (let k = 0; k < K.n; k++) { const o = t[Math.floor(rnd(S) * t.length)]; S.zones.push({ el: D.el, k: 'strike', x: o.x + (rnd(S) - 0.5), z: o.z + (rnd(S) - 0.5), r: 1.2, t: 0.25 + k * 0.12, dmg: D.dmg * m * K.k }); } S.ev.push({ t: 'hellfire', i }); return true; }
  }
  return false;
}
function stepTroop(S, a, dt) {
  a.moving = false; const e = nearestEnemy(S, a.x, a.z, a.range ? a.range : 7), hold = e && Math.hypot(e.x, e.z) < 7.5;
  let tx = a.px, tz = a.pz;
  if (hold) { a.face = Math.atan2(e.z - a.z, e.x - a.x); const dd = dist(a.x, a.z, e.x, e.z), want = a.range || 0.8 + e.r * 0.5;
    if (dd <= want) { a.at -= dt; if (a.at <= 0) { a.at = 1; if (a.range) shoot(S, a, e, a.dmg, 'arrow', { spd: 16 }); else hurt(S, e, a.dmg, 'ally'); S.ev.push({ t: 'aattack', id: a.id }); } return; }
    tx = e.x; tz = e.z; }
  const dd = dist(a.x, a.z, tx, tz); if (dd > 0.15) { const k = Math.min(2.6 * dt, dd) / dd; a.x += (tx - a.x) * k; a.z += (tz - a.z) * k; a.moving = true; if (!hold) a.face = Math.atan2(tz - a.z, tx - a.x); }
}
function stepAllies(S, dt) {
  for (const a of S.allies) {
    a.t -= dt; if (a.t <= 0 || a.hp <= 0) { a.hp = 0; S.ev.push({ t: 'adie', id: a.id, x: a.x, z: a.z }); continue; }
    if (a.kind === 'troop') { stepTroop(S, a, dt); continue; }
    const e = nearestEnemy(S, a.x, a.z, 9);
    a.moving = false;
    if (e) { const dd = dist(a.x, a.z, e.x, e.z), want = 0.8 + e.r * 0.5; a.face = Math.atan2(e.z - a.z, e.x - a.x);
      if (dd > want) { const k = Math.min((a.kind === 'wolf' ? 4.6 : 2.8) * dt, dd - want) / dd; a.x += (e.x - a.x) * k; a.z += (e.z - a.z) * k; a.moving = true; }
      else { a.at -= dt; if (a.at <= 0) { a.at = a.kind === 'wolf' ? 0.7 : 1; hurt(S, e, a.dmg, a.kind === 'wolf' ? 'wolf' : 'ally'); S.ev.push({ t: 'aattack', id: a.id }); } } }
  }
  S.allies = S.allies.filter(a => a.hp > 0);
}

function stepVillagers(S, dt, L) {
  const night = S.phase === 'night', chopT = VILLAGER.chop / chopBonus(S);
  const space = S.plots.map(p => (p.b && p.b.type === 'hut') ? BUILDINGS.hut.cap[p.b.lv - 1] : 0);
  for (const v of S.vill) if (v.home >= 0) space[v.home]--;
  for (const v of S.vill) {
    if (v.st === 'home') continue;
    const goTo = (x, z, sp) => { const dd = dist(v.x, v.z, x, z); if (dd < 0.15) return true; const k = Math.min(sp * dt, dd) / dd; v.x += (x - v.x) * k; v.z += (z - v.z) * k; v.face = Math.atan2(z - v.z, x - v.x); v.moving = true; return dd < 0.3; };
    v.moving = false;
    if (night) {
      if (v.carry > 0) { S.wood += v.carry; v.carry = 0; }
      if (v.home < 0) { const hh = space.findIndex(s => s > 0); if (hh >= 0) { v.home = hh; space[hh]--; } }
      if (v.home >= 0) { const P = PLOTS[v.home]; if (goTo(P.x, P.z, VILLAGER.speed * 1.4)) v.st = 'home'; else v.st = 'flee'; }
      else { const a = v.id * 2.4; v.st = 'flee'; goTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5, VILLAGER.speed * 1.4); }
      continue;
    }
    if (v.st === 'flee' || v.st === 'home') v.st = 'idle';
    if (v.st === 'idle') {
      if (v.carry >= VILLAGER.carry) { v.st = 'back'; continue; }
      let best = -1, bd = 1e9;
      S.trees.forEach((t, j) => { if (t.wood <= 0 || lightAt(L, t.x, t.z) === 0) return; let crowd = 0; for (const o of S.vill) if (o.tree === j && o !== v) crowd++; if (crowd >= 2) return; const dd = d2(v.x, v.z, t.x, t.z) + crowd * 9; if (dd < bd) { bd = dd; best = j; } });
      if (best >= 0) { v.tree = best; v.st = 'go'; } else if (v.carry > 0) v.st = 'back'; else { const a = v.id * 2.4; goTo(Math.cos(a) * 1.7, Math.sin(a) * 1.7, VILLAGER.speed * 0.5); }
    }
    if (v.st === 'go') {
      const t = S.trees[v.tree]; if (!t || t.wood <= 0 || lightAt(L, t.x, t.z) === 0) { v.st = 'idle'; v.tree = -1; continue; }
      const dd = dist(v.x, v.z, t.x, t.z), ax = t.x + (v.x - t.x) / (dd || 1) * 0.6, az = t.z + (v.z - t.z) / (dd || 1) * 0.6;
      if (goTo(ax, az, VILLAGER.speed)) { v.st = 'chop'; v.t = 0; }
    }
    if (v.st === 'chop') {
      const t = S.trees[v.tree]; if (!t || t.wood <= 0) { v.st = v.carry > 0 ? 'back' : 'idle'; v.tree = -1; continue; }
      v.face = Math.atan2(t.z - v.z, t.x - v.x);
      v.t += dt; const per = chopT / VILLAGER.carry;
      while (v.t >= per && v.carry < VILLAGER.carry && t.wood > 0) { v.t -= per; v.carry++; t.wood--; S.ev.push({ t: 'chop', j: v.tree }); if (t.wood <= 0) S.ev.push({ t: 'fell', j: v.tree }); }
      if (v.carry >= VILLAGER.carry || t.wood <= 0) { v.st = 'back'; v.tree = -1; }
    }
    if (v.st === 'back') {
      const dd = Math.hypot(v.x, v.z) || 1, ax = v.x / dd * 1.7, az = v.z / dd * 1.7;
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
      const e = nearestEnemy(S, P.x, P.z, B.range[lv] + S.mods.trange);
      if (e) { b.t = 1 / B.rate[lv]; shoot(S, { x: P.x, z: P.z }, e, B.dmg[lv] * S.campK * S.mods.tdmg, 'tarrow', { spd: 18, y: 2.6, by: i }); b.face = Math.atan2(e.z - P.z, e.x - P.x); S.ev.push({ t: 'tshot', i }); }
    } else if (b.type === 'totem') {
      let e = nearestEnemy(S, P.x, P.z, B.range[lv]); if (!e) return;
      b.t = B.every[lv]; const chain = [{ x: P.x, z: P.z }], hit = new Set();
      for (let k = 0; k < B.jumps[lv] + S.mods.jumps && e; k++) { hit.add(e); chain.push({ x: e.x, z: e.z }); hurt(S, e, B.dmg[lv] * S.campK * S.mods.zdmg, 'totem', i); const from = e; e = nearestEnemy(S, from.x, from.z, 3.2, o => !hit.has(o)); }
      S.ev.push({ t: 'chain', pts: chain });
    }
  });
}

function pickTarget(S, e, E) {
  if (E.fly) return { k: 'f' };
  if (e.taunt > 0 && e.tauntBy >= 0) { const h = S.heroes[e.tauntBy]; if (h && h.dead <= 0) return { k: 'h', i: e.tauntBy }; }
  const ag = E.boss ? 3.5 : E.ranged ? E.ranged : 3.0; let best = null, bd = ag * ag;
  const consider = (ref, x, z, bias) => { const dd = d2(e.x, e.z, x, z) * bias; if (dd < bd) { bd = dd; best = ref; } };
  if (S.sh.dead <= 0) consider({ k: 's' }, S.sh.x, S.sh.z, 1);
  S.heroes.forEach((h, i) => { if (h.dead <= 0) consider({ k: 'h', i }, h.x, h.z, h.taunt > 0 ? 0.4 : ROLE_TRAIT[HEROES[h.id].role].guard || 1); });
  for (const a of S.allies) consider({ k: 'a', id: a.id }, a.x, a.z, 0.9);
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
    e.hex = 0; let bram = 0;
    for (const z of S.zones) { if (d2(z.x, z.z, e.x, e.z) >= z.r * z.r) continue; if (z.k === 'hex') e.hex = 1; else if (z.k === 'bramble') { bram = 1; curEl = z.el || null; hurt(S, e, z.dps * dt, 'poison'); curEl = null; } else if (z.k === 'flame') { hurt(S, e, z.dps * dt, 'burn'); e.slow = Math.max(e.slow, 0.3); } }
    if (e.hp <= 0) continue;
    const lk = lightAt(L, e.x, e.z);
    if (lk > 0) { hurt(S, e, LIGHT_DPS * lk * E.burn * S.mods.burn * dt, 'light', lk > 1 ? lanternAt(L, e.x, e.z) : -1); if (e.hp <= 0) continue; }
    if (E.thief) { stepThief(S, e, E, dt, lk); continue; }
    if (e.burn > 0) { e.burn -= dt; hurt(S, e, (e.burnDps || 5) * dt, 'burn'); if (e.hp <= 0) continue; }
    if (e.poison > 0) { e.poison -= dt; hurt(S, e, (e.poisonDps || 4) * dt, 'poison'); if (e.hp <= 0) continue; }
    if (e.stun > 0) { e.stun -= dt; e.moving = false; e.draining = false; continue; }
    if (E.spawn) { e.sp += dt; if (e.sp >= E.spawn) { e.sp = 0; for (let k = 0; k < 4; k++) { const a = rnd(S) * TAU; spawn(S, 'spider', e.x + Math.cos(a) * 1.6, e.z + Math.sin(a) * 1.6); } S.ev.push({ t: 'brood', x: e.x, z: e.z }); } }
    if (E.raise) { e.sp += dt; if (e.sp >= E.raise) { e.sp = 0; for (let k = 0; k < 2; k++) { const a = rnd(S) * TAU; spawn(S, E.raiseType || 'husk', e.x + Math.cos(a) * 1.5, e.z + Math.sin(a) * 1.5); } S.ev.push({ t: 'raiseE', id: e.id, x: e.x, z: e.z }); } }
    if (E.heal) { e.ht = (e.ht || 0) + dt; if (e.ht >= 2) { e.ht = 0; let n = 0; for (const o of S.en) { if (o === e || o.hp <= 0 || o.hp >= o.max || ENEMIES[o.type].thief || dist(e.x, e.z, o.x, o.z) > 3.5) continue; o.hp = Math.min(o.max, o.hp + o.max * E.heal / 100 * 2 * (ENEMIES[o.type].boss ? 0.25 : 1)); n++; } if (n) S.ev.push({ t: 'healE', x: e.x, z: e.z }); } }
    if (E.enrage && !e.rage && e.hp < e.max * E.enrage) { e.rage = 1; S.ev.push({ t: 'enrage', id: e.id, x: e.x, z: e.z }); }
    e.rt -= dt; if (e.rt <= 0 || !refPos(S, e.tgt)) { e.rt = 0.5; e.tgt = pickTarget(S, e, E); }
    const T = refPos(S, e.tgt) || { x: 0, z: 0, r: 1.1 };
    const reach = E.ranged && e.tgt.k !== 'f' ? E.ranged : (e.r + T.r + 0.25);
    const dd = dist(e.x, e.z, T.x, T.z);
    const spd = E.speed * (e.rage ? 1.45 : 1) * (S.twist === 'haste' ? 1.35 : 1) * (lk > 0 ? (E.boss ? 0.85 : LIGHT_SLOW) : 1) * (e.slow > 0 ? 0.6 : 1) * (e.hex ? 0.55 : 1) * (bram ? 0.6 : 1);
    e.moving = false;
    if (dd > reach) { const k = Math.min(spd * dt, dd - reach) / dd; e.x += (T.x - e.x) * k; e.z += (T.z - e.z) * k; e.face = Math.atan2(T.z - e.z, T.x - e.x); e.moving = true; }
    else {
      e.face = Math.atan2(T.z - e.z, T.x - e.x);
      if (e.tgt.k === 'f') { S.fuel -= E.drain * D.drain * dt; e.draining = true; } else e.draining = false;
      e.at -= dt;
      if (E.rate > 0 && e.at <= 0 && e.tgt.k !== 'f') {
        e.at = 1 / (E.rate * (e.rage ? 1.45 : 1)); e.act = 0.4;
        const dmg = E.dmg * D.dmg * e.dk;
        if (E.ranged) S.shots.push({ x: e.x, z: e.z, tx: T.x, tz: T.z, ref: e.tgt, dmg, k: e.type === 'necro' || e.type === 'caster' ? 'esoul' : 'efire', team: 'e', spd: 9, id: S.nextId++, splash: E.splash || 0 });
        else if (E.slam) { S.ev.push({ t: 'slam', x: T.x, z: T.z, r: E.slam, chill: !!E.chill }); slamAt(S, T.x, T.z, E.slam, dmg, E.chill); }
        else { hurtRef(S, e.tgt, dmg); if (e.tgt.k === 'h') { const th = ROLE_TRAIT[HEROES[S.heroes[e.tgt.i].id].role].thorns; if (th) hurt(S, e, dmg * th, 'thorns', e.tgt.i); } }
        S.ev.push({ t: 'eattack', id: e.id });
      }
    }
  }
  const n = S.en.length;
  for (let a = 0; a < n; a++) { const A = S.en[a]; if (ENEMIES[A.type].fly) continue;
    for (let b = a + 1; b < n; b++) { const B = S.en[b]; if (ENEMIES[B.type].fly) continue; const dx = B.x - A.x, dz = B.z - A.z, rr = A.r + B.r, q = dx * dx + dz * dz; if (q > rr * rr || q < 1e-6) continue;
      const dd = Math.sqrt(q), push = (rr - dd) * 0.5, wa = ENEMIES[A.type].boss ? 0.05 : 0.5, wb = ENEMIES[B.type].boss ? 0.05 : 0.5; A.x -= dx / dd * push * wa * 2; A.z -= dz / dd * push * wa * 2; B.x += dx / dd * push * wb * 2; B.z += dz / dd * push * wb * 2; } }
}
// the treasure goblin circles the camp just outside the light, then runs off into the forest
function stepThief(S, e, E, dt, lk) {
  e.life -= dt; e.moving = true;
  const spd = E.speed * (lk > 0 ? LIGHT_SLOW : 1) * (e.slow > 0 ? 0.6 : 1) * (e.hex ? 0.55 : 1);
  let tx, tz;
  if (e.life <= 0) { const r = Math.hypot(e.x, e.z) || 1; tx = e.x / r * (MAP_R + 4); tz = e.z / r * (MAP_R + 4); if (r > MAP_R + 2) { e.hp = 0; S.ev.push({ t: 'escape', id: e.id, x: e.x, z: e.z }); return; } }
  else { const want = Math.max(5.5, fireR(S) - 0.6 + Math.sin(S.t * 0.8 + e.id) * 1.4); e.ang += e.dir * spd * dt / Math.max(4, want); tx = Math.cos(e.ang) * want; tz = Math.sin(e.ang) * want; }
  const dd = dist(e.x, e.z, tx, tz); if (dd > 0.01) { const k = Math.min(spd * dt, dd) / dd; e.x += (tx - e.x) * k; e.z += (tz - e.z) * k; e.face = Math.atan2(tz - e.z, tx - e.x); }
}
function slamAt(S, x, z, r, dmg, chill) {
  if (S.sh.dead <= 0 && dist(x, z, S.sh.x, S.sh.z) < r) hurtRef(S, { k: 's' }, dmg, chill);
  S.heroes.forEach((h, i) => { if (h.dead <= 0 && dist(x, z, h.x, h.z) < r) hurtRef(S, { k: 'h', i }, dmg, chill); });
  for (const a of S.allies) if (dist(x, z, a.x, a.z) < r) a.hp -= dmg;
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
    s.x = s.tx; s.z = s.tz; curEl = s.team === 'p' ? s.el || null : null;
    if (s.team === 'e') { if (s.splash) slamAt(S, s.x, s.z, s.splash, s.dmg); else hurtRef(S, s.ref, s.dmg); S.ev.push({ t: 'ehit', x: s.x, z: s.z, k: s.k }); continue; }
    const e = S.en.find(o => o.id === s.tid && o.hp > 0);
    if (s.splash) { for (const o of S.en) if (o.hp > 0 && dist(s.x, s.z, o.x, o.z) < s.splash + o.r) { hurt(S, o, o === e ? s.dmg : s.dmg * 0.6, s.k); if (s.burn) { o.burn = 3; o.burnDps = s.burn; } } }
    else if (e) {
      hurt(S, e, s.dmg, s.k, s.by); if (s.burn && e.hp > 0) { e.burn = 3; e.burnDps = Math.max(e.burn > 0 ? e.burnDps || 0 : 0, s.burn); }
      if (s.pierce) { let n = 0; for (const o of S.en) { if (o === e || o.hp <= 0 || n >= 2) continue; if (dist(e.x, e.z, o.x, o.z) < 1.8) { hurt(S, o, s.dmg * 0.7, s.k); n++; } } }
    }
    if (s.bounce > 0 && e) { const nx = nearestEnemy(S, s.x, s.z, 3.5, o => o !== e); if (nx) keep.push(Object.assign({}, s, { tid: nx.id, tx: nx.x, tz: nx.z, bounce: s.bounce - 1, dmg: s.dmg * 0.8, splash: 0, id: S.nextId++ })); }
    S.ev.push({ t: 'hit', x: s.x, z: s.z, k: s.k });
  }
  curEl = null; S.shots = keep;
}
function stepZones(S, dt) {
  for (const z of S.zones) {
    z.t -= dt;
    if (z.k === 'totem') { const hl = (u) => { if (dist(z.x, z.z, u.x, u.z) < z.r) u.hp = Math.min(u.max, u.hp + u.max * 0.06 * dt); }; if (S.sh.dead <= 0) hl(S.sh); for (const h of S.heroes) if (h.dead <= 0) hl(h); for (const a of S.allies) hl(a); }
    if ((z.k === 'meteor' || z.k === 'strike') && z.t <= 0 && !z.done) { z.done = true; curEl = z.el || null; for (const o of S.en) if (o.hp > 0 && dist(z.x, z.z, o.x, o.z) < z.r + o.r) { hurt(S, o, z.dmg, z.k); if (z.k === 'meteor') { o.burn = 3; o.burnDps = 8; } } curEl = null; S.ev.push({ t: 'boom', x: z.x, z: z.z, r: z.r, small: z.k === 'strike' }); }
  }
  S.zones = S.zones.filter(z => z.t > 0);
}

// ---------- save / load ----------
export function debugSpawn(S, type, x, z, elite) { return spawn(S, type, x, z, elite); }
export function serialize(S) { const c = Object.assign({}, S); c.ev = []; return JSON.stringify(c); }
export function deserialize(str) {
  const S = JSON.parse(str); S.ev = []; if (S.v !== 2) return null;
  // runs saved by 0.2.x: add the fields 0.3 expects
  const d = newRun({ stage: S.stage, seed: 1 }); S.mode = S.mode || 'stage'; S.mods = Object.assign({}, d.mods, S.mods);
  for (const k of ['bless', 'goldK', 'loot', 'elites', 'goblins', 'bossKills', 'fireDealt', 'extraK']) if (S[k] === undefined) S[k] = d[k];
  if (S.choice === undefined) S.choice = null;
  return S;
}
export { dist, d2 };
