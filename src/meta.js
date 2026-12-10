// Hollowfire — the player's lasting progress (pure logic + localStorage). Saves must survive every update:
// only add fields, and migrate older saves in load(). Everything is bought with in-game currency only.
import { AWAKEN, HEROES, HERO_IDS, SUMMON, MAX_LV, MAX_STARS, STAR_COST, DUPE_SHARDS, lvCost, UPGRADES, upCost, heroPower, GEAR_SLOTS, GEAR_RAR, GEAR_MAXLV, gearLvCost, gearStats,
  STAGES, stageInfo, stageReward, recPower, endlessReward, rushReward, MODE_UNLOCK, runResources, DIFFS,
  VB, VB_ORDER, VRES, vCost, vTime, vCapLv, storeCap, vRate, V_HOURS, SPEEDUP_GEMS, BUILDER2_GEMS, KEEP_STAGE,
  SHAMAN_MAX_LV, shamanLvCost, talentPoints, TALENTS, SKILL2, MASKS, STAFFS, RESPEC_GEMS,
  LORDS, PLOT_KIND, WORLD_UNLOCK_KEEP, worldReach, marchSlots, marchTime, LAIR_RESPAWN, RUIN_RESPAWN, genWorld, genIsle, ISLES, EVENTS, EVENT_GAP, EVENT_MAX, eventLv, nodeStage, nodePower, winChance, nodeReward, plotRate, fortGold, EMBLEM_BONUS,
  FACTION_BONUS, SEASON, seasonNo, seasonTheme, seasonEnds, seasonNeed, seasonStep, RAR_BATTLE, ARENA, arenaLeague, arenaPower, arenaDelta, xRng, xSeedOf, EXPED, expMission, expChance, TOWER, towerFloor, towerReward, DAILY, dailyTwist, dailyStage, dailyHero, dailyReward, WEEKLY, weekNo, weeklyBoss, weeklyStage, weeklyTiers, mythicNeed, MYTHIC_REWARD, medalsFor, BOSS_SHOP, weeklyRivals, RANK_REWARD, SKINS, TROOPS, TROOP_IDS, troopCap, troopK, WALL_PCT, towerDef, HERO_DEF, RAID_FIRST, RAID_GAP, raidWarn, raidLords, raidPower, RAID_LOSS, raidReward } from './data.js';

export const META_KEY = 'hollowfire.meta.v1', RUN_KEY = 'hollowfire.run.v1';
const today = (now = Date.now()) => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const seedOf = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function fresh(now = Date.now()) {
  return { v: 2, gold: 1500, gems: 600, scrolls: 3, stones: 20,
    heroes: { bran: { lv: 1, stars: 1, shards: 0 }, wren: { lv: 1, stars: 1, shards: 0 } }, gear: [], gid: 1, pity: 0, pulls: 0,
    ups: {}, team: ['bran', 'wren'], diff: 'normal', stage: 1, stars: {}, runs: 0, wins: 0,
    settings: { sound: true, music: true, gfx: 'high' }, seenHow: false, newHeroes: [],
    stats: { wins: 0, kills: 0, summons: 0, levels: 0, chests: 0, afk: 0, buys: 0, gearUps: 0, stars: 0, nights: 0, bosses: 0, elites: 0, goblins: 0 },
    records: { endless: 0, rush: 0 }, starChests: 0, ach: {}, village: freshVillage(now), world: freshWorld(now), souls: 0, shaman: freshShaman(), army: freshArmy(),
    daily: null, dung: null, tower: { best: 0 }, exped: null, arena: null, season: null, cq: null, login: { day: 0, last: '' }, pass: { xp: 0, prem: false, free: [], paid: [] },
    shop: { day: '', bought: [], freeChest: 0 }, offers: { bought: [] }, afk: { since: now }, firstGear: false };
}
export const freshShaman = () => ({ lv: 1, tal: {}, s2: null, masks: ['spirit'], mask: 'spirit', staffs: ['oak'], staff: 'oak' });
export function freshWorld(now = Date.now()) { return { seed: (now % 100000) + 7, own: {}, col: {}, lairAt: {}, marches: [], reports: [], lords: {}, taken: 0, raid: freshRaid(), events: [], evNext: 0, evN: 0 }; }
// map events: up to EVENT_MAX at a time, each near one of your lands (or a free site in reach), a new one every 3-6 h
export function evTick(m, now = Date.now(), rnd = Math.random) {
  const w = m.world; if (!wOpen(m)) return; w.events = (w.events || []).filter(e => e.until > now || w.marches.some(x => x.node === e.id));
  if (!w.evNext) { w.evNext = now + 20 * 60e3; return; }
  if (now < w.evNext || w.events.length >= EVENT_MAX) return;
  const isl = isleOpen(m) && rnd() < 0.4 ? 2 : 1, reach = wReach(m), base = worldNodes(m).filter(n => (n.isl || 1) === isl && n.t !== 'capital' && n.t !== 'event' && Math.hypot(n.x, n.y) < reach - 0.6);
  if (!base.length) { w.evNext = now + 3600e3; return; }
  const all = worldNodes(m).filter(n => (n.isl || 1) === isl), kinds = Object.keys(EVENTS), kind = kinds[Math.floor(rnd() * kinds.length)];
  for (let t = 0; t < 30; t++) { const b = base[Math.floor(rnd() * base.length)], a = rnd() * Math.PI * 2, x = b.x + Math.cos(a) * 0.8, y = b.y + Math.sin(a) * 0.8;
    if (Math.hypot(x, y) < 1.6 || all.some(n => n !== b && Math.hypot(n.x - x, n.y - y) < 0.75)) continue;
    w.evN = (w.evN || 0) + 1; w.events.push({ id: 'E' + w.evN, t: 'event', kind, lv: eventLv(m.stage, isl), x, y, isl, until: now + EVENTS[kind].h * 3600e3, near: b.id, power: Math.max(400, Math.round(teamPower(m) * ({ boss: 1.15, caravan: 0.75, treasure: 0.1 })[kind] / 10) * 10) }); break; }
  w.evNext = now + (EVENT_GAP[0] + rnd() * (EVENT_GAP[1] - EVENT_GAP[0])) * 3600e3;
}
export const freshRaid = () => ({ next: 0, cur: null, strikes: {}, won: 0, lost: 0 });
export const freshArmy = () => ({ home: { spear: 0, archer: 0, knight: 0 }, q: [] });
export function freshVillage(now = Date.now()) {
  const b = { keep: 1, lumber: 1, quarry: 1, farm: 1, store: 1, market: 1, forge: 1, altar: 1, tavern: 1 }, col = {};
  for (const id of Object.keys(VB)) col[id] = now;
  return { b, res: { wood: 500, stone: 400, food: 300 }, jobs: [], builders: 1, col, frac: {} };
}
// 0.2/0.3 saves: the Tribe upgrades become village buildings, the camp income becomes the Market
function migrateVillage(m, now) {
  const v = freshVillage(now), u = m.ups || {}, b = v.b;
  b.hearth = Math.max(u.roots || 0, u.kindle || 0); b.workshop = Math.max(u.axes || 0, u.wards || 0); b.longhouse = u.kin || 0; b.shrine = u.mastery || 0; b.warhall = u.slot3 ? 1 : 0;
  let keep = 1; for (const id of ['hearth', 'workshop', 'longhouse', 'shrine', 'warhall']) if (b[id] > 0) keep = Math.max(keep, VB[id].unlock, b[id]);
  b.keep = Math.min(10, keep); if (m.runs > 0) { b.market = Math.min(b.keep, 3); b.forge = Math.min(b.keep, 3); }
  for (const id of ['hearth', 'workshop', 'longhouse', 'shrine', 'warhall']) if (!b[id]) delete b[id];
  if (m.afk && m.afk.since) v.col.market = v.col.forge = m.afk.since;
  m.village = v; syncUps(m);
}
export function load(store = globalThis.localStorage, now = Date.now()) {
  let m = null; try { m = JSON.parse(store.getItem(META_KEY)); } catch (e) { m = null; }
  if (!m || typeof m !== 'object') return fresh(now);
  if (!m.v || m.v < 2) m = migrate1(m, now);
  const f = fresh(now);
  const hadVillage = !!m.village;
  for (const k of Object.keys(f)) if (m[k] === undefined && k !== 'village') m[k] = f[k];
  if (!hadVillage) migrateVillage(m, now);
  else { const v = m.village, fv = freshVillage(now); v.b = Object.assign({}, v.b); v.res = Object.assign({}, fv.res, v.res); v.col = Object.assign({}, fv.col, v.col); v.jobs = v.jobs || []; v.frac = v.frac || {}; v.builders = v.builders || 1; }
  m.settings = Object.assign({}, f.settings, m.settings || {}); m.stats = Object.assign({}, f.stats, m.stats || {});
  for (const k of ['login', 'pass', 'shop', 'offers', 'afk', 'records', 'ach']) m[k] = Object.assign({}, f[k], m[k] || {});
  m.world = Object.assign(freshWorld(now), m.world || {}); m.world.raid = Object.assign(freshRaid(), m.world.raid || {});
  if (!m.skinRefund) { m.skinRefund = 1; for (const h of Object.values(m.heroes)) if (h.skins && h.skins.length) { h.skinAt = h.skinAt || {}; for (const k of h.skins) if (!h.skinAt[k]) h.skinAt[k] = now; } }   // v0.11.1: skins bought before the confirm step can be returned for 24 h
  m.army = Object.assign(freshArmy(), m.army || {}); m.army.home = Object.assign(freshArmy().home, m.army.home);
  m.shaman = Object.assign(freshShaman(), m.shaman || {}); if (m.souls === undefined) m.souls = 0;
  for (const id of Object.keys(m.heroes)) { if (!HEROES[id]) { delete m.heroes[id]; continue; } const h = m.heroes[id]; h.lv = Math.max(1, Math.min(MAX_LV, h.lv | 0 || 1)); h.stars = Math.max(1, Math.min(MAX_STARS, h.stars | 0 || 1)); h.shards = h.shards | 0; }
  m.team = (m.team || []).filter(id => m.heroes[id]);
  if (!m.team.length) m.team = Object.keys(m.heroes).slice(0, 2);
  m.gear = (m.gear || []).filter(g => GEAR_SLOTS[g.slot] && GEAR_RAR.includes(g.rar)).map(g => (g.eq && !m.heroes[g.eq] ? Object.assign(g, { eq: null }) : g));
  m.stage = Math.max(1, Math.min(STAGES, m.stage | 0 || 1));
  return m;
}
// v0.1 save: embers/shards and the old heroes carry over
function migrate1(o, now) {
  const m = fresh(now), map = { moss: 'mira', lyra: 'corvin' };
  m.gold += Math.round((o.embers || 0) * 8); m.gems += Math.round((o.shards || 0) * 3);
  m.heroes = {};
  for (const [id, h] of Object.entries(o.heroes || {})) { const nid = map[id] || id; if (!HEROES[nid]) continue; m.heroes[nid] = { lv: Math.max(1, h.lv | 0), stars: Math.max(1, Math.min(MAX_STARS, h.stars | 0 || 1)), shards: (h.dupes | 0) * 10 }; }
  if (!Object.keys(m.heroes).length) m.heroes = fresh(now).heroes;
  m.team = (o.team || []).map(id => map[id] || id).filter(id => m.heroes[id]);
  m.ups = o.ups || {}; m.pity = o.pity | 0; m.pulls = o.pulls | 0; m.runs = o.runs | 0; m.wins = o.wins | 0; m.diff = o.diff || 'normal';
  m.settings = Object.assign(m.settings, o.settings || {}); m.seenHow = !!o.seenHow;
  if ((o.best && Object.values(o.best).some(v => v >= 8))) { m.stage = 3; m.gems += 200; }
  return m;
}
// ---------- save backup code: the whole meta save, compressed, as text to copy somewhere safe ----------
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(T)).arrayBuffer());
export async function exportCode(m) {
  const raw = new TextEncoder().encode(JSON.stringify(m));
  if (typeof CompressionStream === 'function') return 'HFZ1.' + b64(await pipe(raw, new CompressionStream('deflate-raw')));
  return 'HFP1.' + b64(raw);
}
// returns a migrated meta, or null if the code is not a Hollowfire save
export async function importCode(code, now = Date.now()) {
  try {
    code = String(code || '').replace(/\s+/g, ''); const [tag, body] = [code.slice(0, 5), code.slice(5)]; let raw;
    if (tag === 'HFZ1.') raw = await pipe(unb64(body), new DecompressionStream('deflate-raw')); else if (tag === 'HFP1.') raw = unb64(body); else return null;
    const o = JSON.parse(new TextDecoder().decode(raw)); if (!o || typeof o !== 'object' || !o.heroes || !o.team) return null;
    return load({ getItem: () => JSON.stringify(o), setItem() {} }, now);
  } catch (e) { return null; }
}
export function save(m, store = globalThis.localStorage) { try { store.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* storage full or blocked */ } }

// ---------- heroes, gear and power ----------
export const teamSize = (m) => 2 + (m.ups.slot3 ? 1 : 0);
export function heroGear(m, id) { return m.gear.filter(g => g.eq === id); }
export function gearMods(m, id) { const o = { dmg: 0, hp: 0, rate: 0, cd: 0 }; for (const g of heroGear(m, id)) { const s = gearStats(g); for (const k in o) o[k] += s[k]; } const kb = 2 * (vLv(m, 'keep') - 1) + EMBLEM_BONUS * Object.values((m.world && m.world.lords) || {}).filter(Boolean).length; o.dmg += kb; o.hp += kb; const sk = m.heroes[id] && SKINS[m.heroes[id].skin]; if (sk) { o.dmg += sk.bonus; o.hp += sk.bonus; } const cb = codexBonus(m, id); o.dmg += cb; o.hp += cb; return o; }
// v0.14 collection book: +1% health and damage per 5 heroes found (all heroes), +5% for heroes of a faction you have completed
export const codexCount = (m) => HERO_IDS.filter(id => m.heroes[id]).length;
export const factionDone = (m, f) => HERO_IDS.every(id => HEROES[id].faction !== f || m.heroes[id]);
export function codexBonus(m, id) { return Math.floor(codexCount(m) / 5) + (HEROES[id] && factionDone(m, HEROES[id].faction) ? 5 : 0); }
// v0.14 faction bonus: 2 or 3 team heroes of one faction get +8% / +18% health and damage
export function teamFactions(m, team = m.team.slice(0, teamSize(m)).filter(id => m.heroes[id])) { const c = {}; for (const id of team) { const f = HEROES[id].faction; c[f] = (c[f] || 0) + 1; } return c; }
export function factionBonus(m, id, team) { const c = teamFactions(m, team), n = c[HEROES[id].faction] || 0; return FACTION_BONUS[Math.min(3, n)] || 0; }
function teamGm(m, id, team) { const g = { ...gearMods(m, id) }, fb = factionBonus(m, id, team); g.dmg += fb; g.hp += fb; return g; }
export const vLv = (m, id) => (m.village && m.village.b[id]) || 0;
export const heroLvCost = (m, lv) => Math.round(lvCost(lv) * (1 - 0.03 * vLv(m, 'tavern')));
export function power(m, id) { const h = m.heroes[id]; return h ? heroPower(id, h.lv, h.stars, gearMods(m, id), h.aw || 0) : 0; }
export function awakenCan(m, id) { const h = m.heroes[id]; if (!h) return 'Not owned'; if (h.stars < MAX_STARS) return `Reach ${MAX_STARS} stars first`; const a = h.aw || 0; if (a >= AWAKEN.max) return 'Fully awakened'; if (h.shards < AWAKEN.shards[a]) return `Need ${AWAKEN.shards[a]} shards`; if (m.gold < AWAKEN.gold[a]) return 'Not enough gold'; return ''; }
export function awaken(m, id) { if (awakenCan(m, id)) return false; const h = m.heroes[id], a = h.aw || 0; h.shards -= AWAKEN.shards[a]; m.gold -= AWAKEN.gold[a]; h.aw = a + 1; m.stats.awaken = (m.stats.awaken || 0) + 1; return true; }
export function teamPower(m) { const t = m.team.slice(0, teamSize(m)).filter(id => m.heroes[id]); return t.reduce((a, id) => { const h = m.heroes[id]; return a + heroPower(id, h.lv, h.stars, teamGm(m, id, t), h.aw || 0); }, 0); }
export function teamOpts(m) { const t = m.team.slice(0, teamSize(m)).filter(id => m.heroes[id]); return t.map(id => ({ id, lv: m.heroes[id].lv, stars: m.heroes[id].stars, gm: teamGm(m, id, t), skin: m.heroes[id].skin || undefined, aw: m.heroes[id].aw || 0 })); }
export const SKIN_RETURN = 24 * 3600e3;
export function buySkin(m, id, k, now = Date.now(), coupon = false) { const h = m.heroes[id], S = SKINS[k]; if (!h || !S) return false; h.skins = h.skins || []; if (!h.skins.includes(k)) { if (coupon) { if (!(m.skinTokens > 0)) return false; m.skinTokens--; h.skins.push(k); h.skin = k; return true; } if (m.gems < S.gems) return false; m.gems -= S.gems; h.skins.push(k); h.skinAt = h.skinAt || {}; h.skinAt[k] = now; m.stats.buys++; } h.skin = k; return true; }
// a skin can be returned for all its gems within 24 h of buying it
export const skinReturnable = (m, id, k, now = Date.now()) => { const h = m.heroes[id], t = h && h.skinAt && h.skinAt[k]; return h && SKINS[k] && (h.skins || []).includes(k) && t && now - t < SKIN_RETURN ? SKIN_RETURN - (now - t) : 0; };
export function returnSkin(m, id, k, now = Date.now()) { if (!skinReturnable(m, id, k, now)) return 0; const h = m.heroes[id], g = SKINS[k].gems; h.skins = h.skins.filter(x => x !== k); delete h.skinAt[k]; if (h.skin === k) h.skin = null; m.gems += g; return g; }
export function wearSkin(m, id, k) { const h = m.heroes[id]; if (!h) return false; if (k && !(h.skins || []).includes(k)) return false; h.skin = k || null; return true; }
export function canLevel(m, id) { const h = m.heroes[id]; return !!h && h.lv < MAX_LV && m.gold >= heroLvCost(m, h.lv); }
export function levelUp(m, id) { if (!canLevel(m, id)) return false; const h = m.heroes[id]; m.gold -= heroLvCost(m, h.lv); h.lv++; m.stats.levels++; return true; }
export function canStar(m, id) { const h = m.heroes[id]; return !!h && h.stars < MAX_STARS && h.shards >= STAR_COST[h.stars]; }
export function starUp(m, id) { if (!canStar(m, id)) return false; const h = m.heroes[id]; h.shards -= STAR_COST[h.stars]; h.stars++; return true; }
function giveShards(m, id, n) { if (m.heroes[id]) m.heroes[id].shards += n; else { m.heroes[id] = { lv: 1, stars: 1, shards: Math.max(0, n - DUPE_SHARDS[HEROES[id].rar] * 2) }; if (!m.newHeroes.includes(id)) m.newHeroes.push(id); } }

// gear items: { uid, slot, rar, lv, eq }
export function addGear(m, slot, rar) { const g = { uid: m.gid++, slot, rar, lv: 1, eq: null }; m.gear.push(g); return g; }
export const gearName = (g) => GEAR_SLOTS[g.slot].names[GEAR_RAR.indexOf(g.rar)];
export function equip(m, uid, heroId) {
  const g = m.gear.find(x => x.uid === uid); if (!g || !m.heroes[heroId]) return false;
  for (const o of m.gear) if (o.eq === heroId && o.slot === g.slot) o.eq = null;
  g.eq = heroId; return true;
}
export function unequip(m, uid) { const g = m.gear.find(x => x.uid === uid); if (g) g.eq = null; }
export function canGearUp(m, g) { const c = gearLvCost(g.lv); return g.lv < GEAR_MAXLV[g.rar] && m.gold >= c.gold && m.stones >= c.stones; }
export function gearUp(m, uid) { const g = m.gear.find(x => x.uid === uid); if (!g || !canGearUp(m, g)) return false; const c = gearLvCost(g.lv); m.gold -= c.gold; m.stones -= c.stones; g.lv++; m.stats.gearUps++; return true; }
// 3 items of the same slot and rarity merge into one of the next rarity (the best one's level carries over at 70%)
export function mergeGroups(m) {
  const groups = {};
  for (const g of m.gear) { if (g.rar === 'M') continue; const k = g.slot + g.rar; (groups[k] ||= []).push(g); }
  return Object.values(groups).filter(a => a.length >= 3);
}
export function merge(m, slot, rar) {
  const pool = m.gear.filter(g => g.slot === slot && g.rar === rar).sort((a, b) => (b.eq ? 1 : 0) - (a.eq ? 1 : 0) || b.lv - a.lv);
  if (pool.length < 3 || rar === 'M') return null;
  const [keep, ...rest] = pool.slice(0, 3); const nr = GEAR_RAR[GEAR_RAR.indexOf(rar) + 1];
  for (const g of rest) m.gear.splice(m.gear.indexOf(g), 1);
  keep.rar = nr; keep.lv = Math.max(1, Math.round(keep.lv * 0.7)); return keep;
}
export function mergeAll(m) { const out = []; let g; let guard = 0; while (guard++ < 200) { const gr = mergeGroups(m)[0]; if (!gr) break; g = merge(m, gr[0].slot, gr[0].rar); if (g) out.push(g); } return out; }

// ---------- loot tables ----------
const SLOTS = Object.keys(GEAR_SLOTS);
function pickRar(r, table) { let a = 0; for (const [k, p] of table) { a += p; if (r < a) return k; } return table[table.length - 1][0]; }
export const CHESTS = {
  wood:   { name: 'Wooden Chest', gems: 60, free: 4 * 3600e3, gear: [1, [['C', 0.7], ['R', 0.28], ['E', 0.02]]], gold: [300, 700], stones: 6, shards: 0 },
  silver: { name: 'Silver Chest', gems: 180, gear: [2, [['C', 0.25], ['R', 0.55], ['E', 0.18], ['L', 0.02]]], gold: [800, 1500], stones: 15, shards: 10 },
  gold:   { name: 'Golden Chest', gems: 480, gear: [3, [['R', 0.35], ['E', 0.5], ['L', 0.14], ['M', 0.01]]], gold: [2000, 3500], stones: 35, shards: 30, scroll: 1 },
};
export function openChest(m, type, rnd = Math.random) {
  const C = CHESTS[type], out = [];
  for (let i = 0; i < C.gear[0]; i++) { const g = addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], pickRar(rnd(), C.gear[1])); out.push({ k: 'gear', g }); }
  const gold = Math.round(C.gold[0] + rnd() * (C.gold[1] - C.gold[0])); m.gold += gold; out.push({ k: 'gold', n: gold });
  m.stones += C.stones; out.push({ k: 'stones', n: C.stones });
  if (C.shards) { const pool = HERO_IDS.filter(id => HEROES[id].rar !== 'R' || rnd() < 0.5); const id = pool[Math.floor(rnd() * pool.length)]; giveShards(m, id, C.shards); out.push({ k: 'shards', id, n: C.shards }); }
  if (C.scroll) { m.scrolls += C.scroll; out.push({ k: 'scrolls', n: C.scroll }); }
  m.stats.chests++;
  return out;
}
export function buyChest(m, type, now = Date.now(), rnd) {
  const C = CHESTS[type];
  if (type === 'wood' && now - (m.shop.freeChest || 0) >= C.free) { m.shop.freeChest = now; return openChest(m, type, rnd); }
  if (m.gems < C.gems) return null; m.gems -= C.gems; m.stats.buys++; return openChest(m, type, rnd);
}
export const freeChestIn = (m, now = Date.now()) => Math.max(0, CHESTS.wood.free - (now - (m.shop.freeChest || 0)));

// ---------- summoning (scrolls or gems) ----------
export function rollOne(m, rnd = Math.random) {
  m.pity++; m.pulls++; m.stats.summons++;
  let rar;
  if (m.pity >= SUMMON.pity) rar = 'SSR';
  else { const r = rnd(); rar = r < SUMMON.rates.SSR ? 'SSR' : r < SUMMON.rates.SSR + SUMMON.rates.SR ? 'SR' : 'R'; }
  if (rar === 'SSR') m.pity = 0;
  const pool = HERO_IDS.filter(id => HEROES[id].rar === rar), id = pool[Math.floor(rnd() * pool.length)];
  const isNew = !m.heroes[id];
  if (isNew) { m.heroes[id] = { lv: 1, stars: 1, shards: 0 }; if (!m.newHeroes.includes(id)) m.newHeroes.push(id); }
  else m.heroes[id].shards += DUPE_SHARDS[rar];
  return { id, rar, isNew, shards: isNew ? 0 : DUPE_SHARDS[rar] };
}
export function summon(m, n, rnd) {
  if (m.scrolls >= n) m.scrolls -= n;
  else { const cost = n >= 10 ? SUMMON.gems10 : SUMMON.gems * n; if (m.gems < cost) return null; m.gems -= cost; }
  const out = []; for (let i = 0; i < n; i++) out.push(rollOne(m, rnd)); return out;
}

// ---------- tribe upgrades (gold) ----------
export function canUp(m, id) { const lv = m.ups[id] || 0; return lv < UPGRADES[id].max && m.gold >= upCost(id, lv); }
export function buyUp(m, id) { if (!canUp(m, id)) return false; const lv = m.ups[id] || 0; m.gold -= upCost(id, lv); m.ups[id] = lv + 1; return true; }

// ---------- campaign ----------
export const bestStars = (m, n) => { const s = m.stars[n] || {}; return Math.max(s.easy || 0, s.normal || 0, s.hard || 0); };
export const unlocked = (m, n) => n <= m.stage;
export function finishStage(m, n, diff, won, nightsDone, nights, stars, kills, rnd = Math.random, run = {}) {
  const rec = m.stars[n] || (m.stars[n] = {}); const firstClear = won && !(rec[diff] > 0);
  const rw = stageReward(n, diff, won, nightsDone, nights, firstClear, stars);
  addRun(m, rw, run);
  m.gold += rw.gold; m.stones += rw.stones; m.gems += rw.gems; m.scrolls += rw.scrolls; m.pass.xp += rw.passXp;
  const items = [];
  for (let i = 0; i < rw.gear; i++) { const r = rnd(), I = stageInfo(n); const rar = pickRar(r, I.c === 1 ? [['C', 0.65], ['R', 0.3], ['E', 0.05]] : I.c === 2 ? [['C', 0.35], ['R', 0.45], ['E', 0.17], ['L', 0.03]] : [['R', 0.45], ['E', 0.42], ['L', 0.12], ['M', 0.01]]); items.push(addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], rar)); }
  if (!m.firstGear && won) { m.firstGear = true; items.push(addGear(m, 'weapon', 'R')); }
  m.runs++; m.stats.kills += kills; m.stats.nights += nightsDone;
  let newStage = false;
  if (won) { m.wins++; m.stats.wins++; const prev = rec[diff] || 0; if (stars > prev) { m.stats.stars += stars - prev; rec[diff] = stars; } if (n === m.stage && n < STAGES) { m.stage = n + 1; newStage = true; } }
  return { rw, items, firstClear, newStage };
}
export const stageReady = (m, n) => ({ power: teamPower(m), rec: recPower(n) });
// what a run carries home on top of the reward table: loot (elites, treasure goblins), the Bounty blessing, kill counters
function addRes(m, r) { const v = m.village.res; for (const k of VRES) if (r[k]) v[k] += r[k]; }
function addRun(m, rw, run) {
  addRes(m, rw); if (rw.souls) m.souls += rw.souls;
  rw.gold = Math.round(rw.gold * (run.goldK || 1)) + (run.loot ? run.loot.gold : 0); rw.gems += run.loot ? run.loot.gems : 0;
  rw.loot = run.loot ? run.loot.gems : 0;
  m.stats.bosses += run.bossKills || 0; m.stats.elites += run.elites || 0; m.stats.goblins += run.goblins || 0;
}

// ---------- endless nights and boss rush ----------
export const modeOpen = (m, mode) => m.stage >= MODE_UNLOCK[mode];
export function finishMode(m, mode, done, kills, rnd = Math.random, run = {}) {
  const best = m.records[mode] || 0, rw = (mode === 'endless' ? endlessReward : rushReward)(done, best);
  addRun(m, rw, run);
  m.gold += rw.gold; m.stones += rw.stones; m.gems += rw.gems; m.scrolls += rw.scrolls; m.pass.xp += rw.passXp;
  const items = []; for (let i = 0; i < rw.gear; i++) items.push(addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], pickRar(rnd(), [['R', 0.5], ['E', 0.38], ['L', 0.11], ['M', 0.01]])));
  m.runs++; m.stats.kills += kills; if (mode === 'endless') m.stats.nights += done;
  const record = done > best; if (record) m.records[mode] = done;
  return { rw, items, record, best: Math.max(best, done), prev: best };
}

// ---------- daily dungeon: 2 tries a day (+1 for gems), the day's twist, a featured hero's shards ----------
export const DAILY_TRY_GEMS = 40;
const dayNo = (now) => Math.floor(now / 86400000);
// own save slot `m.dung` (v0.12.1: v0.12.0 shared m.daily with the daily quests)
export function dailyState(m, now = Date.now()) { const o = m.daily, D = m.dung = m.dung || (o && o.tries > 0 ? { day: o.day, tries: o.tries, extra: o.extra || 0, best: o.best || 0 } : { day: 0, tries: 0, extra: 0, best: 0 }), d = dayNo(now); if (D.day !== d) { D.day = d; D.tries = 0; D.extra = 0; D.best = 0; } D.tries = D.tries || 0; D.extra = D.extra || 0; return D; }
export const dailyLeft = (m, now = Date.now()) => { const D = dailyState(m, now); return Math.max(0, DAILY.tries + D.extra - D.tries); };
export const dailyInfo = (m, now = Date.now()) => ({ twist: dailyTwist(now), stage: dailyStage(m.stage), hero: dailyHero(dayNo(now)) });
export function dailyBuyTry(m, now = Date.now()) { if (m.gems < DAILY_TRY_GEMS) return false; m.gems -= DAILY_TRY_GEMS; dailyState(m, now).extra++; return true; }
export function dailyStart(m, now = Date.now()) { if (!modeOpen(m, 'daily') || dailyLeft(m, now) <= 0) return null; dailyState(m, now).tries++; const I = dailyInfo(m, now); return { twist: I.twist.id, stage: I.stage, hero: I.hero }; }
export function finishDaily(m, info, won, nights, kills, run = {}, rnd = Math.random) {
  const R = dailyReward(info.stage, nights, won), out = [];
  giveShards(m, info.hero, R.shards); out.push({ k: 'shards', id: info.hero, n: R.shards });
  const rw = { gold: R.gold, gems: R.gems }; addRun(m, rw, run); m.gold += rw.gold; m.gems += rw.gems; out.push({ k: 'gold', n: rw.gold }, { k: 'gems', n: rw.gems });
  if (R.gear) { const g = addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], rnd() < 0.25 ? 'L' : 'E'); out.push({ k: 'gear', g }); }
  m.runs++; m.stats.kills += kills; m.stats.daily = (m.stats.daily || 0) + 1; if (won) m.stats.wins = (m.stats.wins || 0) + 1; const D = dailyState(m); D.best = Math.max(D.best, nights + (won ? 1 : 0));
  return { won, nights, rw: out };
}
// ---------- expeditions: heroes outside the team go on timed missions (result rolled when sent, shown on return) ----------
const EXP_MS = 3600e3;
export const expBoard = (now = Date.now()) => Math.floor(now / (EXPED.refreshH * EXP_MS));
export function expState(m, now = Date.now()) {
  const X = m.exped = m.exped || { board: -1, taken: [], active: [] }, b = expBoard(now);
  if (X.board !== b) { X.board = b; X.taken = []; X.st = Math.max(1, m.stage); }
  return X;
}
export const expList = (m, now = Date.now()) => { const X = expState(m, now); return Array.from({ length: EXPED.board }, (_, i) => expMission(X.board, i, X.st)).filter(x => !X.taken.includes(x.id)); };
export const expSlots = (m) => EXPED.slots(vLv(m, 'keep'));
export const expBusy = (m) => new Set((m.exped ? m.exped.active : []).flatMap(a => a.heroes));
export const expPick = (m, now = Date.now()) => HERO_IDS.filter(id => m.heroes[id] && !m.team.includes(id) && !expBusy(m).has(id));
export function expOdds(m, mis, heroes) { const pw = heroes.reduce((a, id) => a + power(m, id), 0), hits = heroes.filter(id => HEROES[id].role === mis.role).length; return expChance(pw, mis.need, hits); }
export function expSend(m, mid, heroes, now = Date.now(), rnd = Math.random) {
  const X = expState(m, now), mis = expList(m, now).find(x => x.id === mid);
  if (!mis || X.active.length >= expSlots(m) || heroes.length !== mis.n || heroes.some(id => !expPick(m, now).includes(id))) return false;
  const chance = expOdds(m, mis, heroes); X.taken.push(mid); X.active.push({ mis, heroes: heroes.slice(), start: now, end: now + mis.dur * EXP_MS, chance, ok: rnd() < chance });
  m.stats.exped = (m.stats.exped || 0) + 1; return true;
}
export const expDone = (a, now = Date.now()) => now >= a.end;
export const expFinishGems = (a, now = Date.now()) => Math.max(1, Math.ceil((a.end - now) / 120e3));
export function expFinishNow(m, i, now = Date.now()) { const a = m.exped && m.exped.active[i]; if (!a || expDone(a, now)) return false; const g = expFinishGems(a, now); if (m.gems < g) return false; m.gems -= g; a.end = now; return true; }
export function expCollect(m, i, now = Date.now()) {
  const X = m.exped, a = X && X.active[i]; if (!a || !expDone(a, now)) return null;
  X.active.splice(i, 1); const R = a.mis.rew, k = a.ok ? 1 : 0.5, out = [], take = (key, n) => { n = Math.round(n * k); if (!n) return; out.push({ k: key, n }); };
  take('gold', R.gold); m.gold += Math.round(R.gold * k);
  if (R.gems) { take('gems', R.gems); m.gems += Math.round(R.gems * k); }
  if (R.stones) { take('stones', R.stones); m.stones += Math.round(R.stones * k); }
  if (R.scrolls) { const n = a.ok ? R.scrolls : 0; if (n) { m.scrolls += n; out.push({ k: 'scrolls', n }); } }
  if (R.souls) { take('souls', R.souls); m.souls = (m.souls || 0) + Math.round(R.souls * k); }
  if (R.shards) { const n = Math.round(R.shards * k); giveShards(m, R.hero, n); out.push({ k: 'shards', id: R.hero, n }); }
  if (R.wood) { const V = m.village.res; for (const r of ['wood', 'stone', 'food']) { const n = Math.round(R[r] * k); V[r] = (V[r] || 0) + n; out.push({ k: r, n }); } }
  const tk = seasonGain(m, 'exped', true, a.mis.dur, now); if (tk) out.push({ k: 'token', n: tk });
  return { ok: a.ok, mis: a.mis, heroes: a.heroes, rw: out };
}
export const expReady = (m, now = Date.now()) => (m.exped ? m.exped.active : []).filter(a => expDone(a, now)).length;
// ---------- season events: tokens from battles; 20-step track (by tokens earned), shop (spends tokens), quests ----------
export function seasonState(m, now = Date.now()) {
  const n = seasonNo(now), E = m.season = m.season || { n: -999 };
  if (E.n !== n) { const base = {}; for (const q of SEASON.quests) base[q.id] = m.stats[q.stat] || 0; Object.assign(E, { n, earned: 0, tokens: 0, got: [], shop: {}, qbase: base, qdone: [] }); }
  return E;
}
export const seasonInfo = (m, now = Date.now()) => { const E = seasonState(m, now), T = seasonTheme(E.n); return { E, T, ends: seasonEnds(E.n) }; };
export function seasonGain(m, kind, won, n = 0, now = Date.now()) {
  const g = SEASON.gain[kind]; let t = g ? g[won ? 0 : 1] : 0;
  if (kind === 'endless') t = Math.round(n * 2); if (kind === 'rush') t = Math.round(n * 3); if (kind === 'exped') t = Math.round(n * 5);
  if (kind === 'stage' && won) t += Math.floor((m.stage || 1) / 4);
  if (!t) return 0; const E = seasonState(m, now); E.earned += t; E.tokens += t; return t;
}
export const seasonReady = (m, now = Date.now()) => { const E = seasonState(m, now); let k = 0; for (let i = 0; i < 20; i++) if (E.earned >= seasonNeed(i) && !E.got.includes(i)) k++; return k + seasonQuests(m, now).filter(q => q.ready).length; };
function giveBag(m, g, hero, rnd = Math.random) {
  const out = [];
  for (const k of ['gems', 'gold', 'stones', 'scrolls', 'souls']) if (g[k]) { m[k] = (m[k] || 0) + g[k]; out.push({ k, n: g[k] }); }
  if (g.shards) { giveShards(m, g.hero || hero, g.shards); out.push({ k: 'shards', id: g.hero || hero, n: g.shards }); }
  if (g.skinTokens) { m.skinTokens = (m.skinTokens || 0) + g.skinTokens; out.push({ k: 'coupon', n: g.skinTokens }); }
  if (g.gear) { const x = addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], g.gear); out.push({ k: 'gear', g: x }); }
  return out;
}
export function seasonClaim(m, i, now = Date.now()) { const { E, T } = seasonInfo(m, now); if (E.got.includes(i) || E.earned < seasonNeed(i)) return null; E.got.push(i); return giveBag(m, seasonStep(i, T.hero), T.hero); }
export function seasonClaimAll(m, now = Date.now()) { const out = []; for (let i = 0; i < 20; i++) { const r = seasonClaim(m, i, now); if (r) out.push(...r); } for (const q of seasonQuests(m, now)) if (q.ready) { const r = seasonQuestClaim(m, q.id, now); if (r) out.push(...r); } return out; }
export function seasonBuy(m, id, now = Date.now()) {
  const { E, T } = seasonInfo(m, now), it = SEASON.shop.find(x => x.id === id); if (!it) return null;
  if ((E.shop[id] || 0) >= it.max || E.tokens < it.cost) return null; E.tokens -= it.cost; E.shop[id] = (E.shop[id] || 0) + 1; return giveBag(m, it.give, T.hero);
}
export const seasonQuests = (m, now = Date.now()) => { const E = seasonState(m, now); return SEASON.quests.map(q => { const prog = Math.min(q.n, (m.stats[q.stat] || 0) - (E.qbase[q.id] || 0)); return { ...q, prog, done: E.qdone.includes(q.id), ready: prog >= q.n && !E.qdone.includes(q.id) }; }); };
export function seasonQuestClaim(m, id, now = Date.now()) { const E = seasonState(m, now), q = seasonQuests(m, now).find(x => x.id === id); if (!q || !q.ready) return null; E.qdone.push(id); E.earned += q.tokens; E.tokens += q.tokens; return [{ k: 'token', n: q.tokens }]; }
// ---------- Conquest (v0.15): champion strength from a team hero, rewards for a match ----------
export const CQ_REWARD = { easy: { gold: 2500, gems: 30, souls: 20, first: 100 }, normal: { gold: 5000, gems: 60, souls: 40, first: 200 }, hard: { gold: 9000, gems: 120, souls: 80, first: 400 } };
export const cqState = (m) => (m.cq = m.cq || { wins: {}, played: 0 });
export function cqChampion(m, id) { const h = m.heroes[id]; if (!h) return null; const D = HEROES[id]; return { id, k: Math.min(3.2, (1 + h.lv / 30) * RAR_BATTLE[D.rar] * (1 + 0.05 * (h.stars - 1))), ranged: !['tank', 'melee'].includes(D.role) }; }
export function finishConquest(m, diff, won, st) {
  const C = cqState(m), R = CQ_REWARD[diff], out = []; C.played++; const first = won && !C.wins[diff];
  if (won) C.wins[diff] = (C.wins[diff] || 0) + 1;
  const gold = won ? R.gold : Math.round(R.gold * 0.2), gems = won ? R.gems + (first ? R.first : 0) : 0, souls = won ? R.souls : Math.round(R.souls / 4);
  m.gold += gold; m.gems += gems; m.souls = (m.souls || 0) + souls; out.push({ k: 'gold', n: gold }); if (gems) out.push({ k: 'gems', n: gems }); out.push({ k: 'souls', n: souls });
  const tk = seasonGain(m, 'conquest', won); if (tk) out.push({ k: 'token', n: tk });
  m.runs++; m.stats.kills += st.kills || 0; if (won) { m.stats.wins = (m.stats.wins || 0) + 1; m.stats.cqWins = (m.stats.cqWins || 0) + 1; }
  return { won, first, rw: out };
}
// ---------- arena: 5 tickets a day, three AI teams to pick from, league reward paid each day ----------
export function arenaState(m, now = Date.now()) {
  // first visit: start where the ladder matches your team, so the first rivals are not level-1 teams
  if (!m.arena) { const r0 = Math.round(Math.min(1600, Math.max(ARENA.start, ARENA.start + Math.log(Math.max(1, teamPower(m)) * 0.85 / 1500) / Math.log(1.0035)))); m.arena = { r: r0, best: r0 }; }
  const A = m.arena, d = dayNo(now); for (const [k, v] of Object.entries({ r: ARENA.start, best: ARENA.start, day: 0, used: 0, extra: 0, ref: 0, w: 0, l: 0, pay: null })) if (A[k] === undefined) A[k] = v; if (!A.log) A.log = [];
  if (A.day !== d) { if (A.day && (A.used > 0 || A.w + A.l > 0)) { const L = arenaLeague(A.r); A.pay = { league: L.id, gems: L.gems + (A.pay ? A.pay.gems : 0), scrolls: L.scrolls + (A.pay ? A.pay.scrolls : 0) }; } A.day = d; A.used = 0; A.extra = 0; A.ref = 0; }
  return A;
}
export const arenaLeft = (m, now = Date.now()) => { const A = arenaState(m, now); return Math.max(0, ARENA.tickets + A.extra - A.used); };
export function arenaBuyTicket(m, now = Date.now()) { if (m.gems < ARENA.ticketGems) return false; m.gems -= ARENA.ticketGems; arenaState(m, now).extra++; return true; }
// an AI team of 3 at the power its rating stands for
function aiTeam(r, seedStr, P) {
  const R = xRng(xSeedOf(seedStr)), ids = HERO_IDS.slice().sort(() => R() - 0.5).slice(0, 3);
  const mk = (lv) => ids.map(id => { const stars = Math.min(6, 1 + Math.floor(lv / 10)), G = lv * 1.4; return { id, lv, stars, gm: { dmg: G, hp: G * 1.2, rate: G * 0.3, cd: 0 } }; });
  let lv = 1; while (lv < 60 && mk(lv).reduce((a, h) => a + heroPower(h.id, h.lv, h.stars, h.gm), 0) < P) lv++;
  const team = mk(lv); return { team, power: team.reduce((a, h) => a + heroPower(h.id, h.lv, h.stars, h.gm), 0) };
}
export function arenaOpps(m, now = Date.now()) {
  const A = arenaState(m, now), R = xRng(xSeedOf(`ar${A.day}:${A.ref}:${A.w + A.l}`));
  const names = ARENA.names.slice().sort(() => R() - 0.5);
  return [-60, 20, 100].map((dr, i) => { const r = Math.max(800, Math.round(A.r + dr + (R() - 0.5) * 30)), name = names[i];
    const T = aiTeam(r, `${A.day}:${A.ref}:${A.w + A.l}:${i}`, arenaPower(r) * (0.95 + R() * 0.1)); return { i, r, name, ...T }; });
}
export function arenaRefresh(m, now = Date.now()) { arenaState(m, now).ref++; }
export function arenaReward(m, win) { const st = Math.max(1, m.stage); return win ? { gold: Math.round(600 * (1 + st / 6)), gems: 8 } : { gold: Math.round(150 * (1 + st / 6)), gems: 0 }; }
// resolve a fight now (seeded) and pay; the UI replays the same seed
export function arenaFight(m, i, runFight, now = Date.now()) {
  if (!modeOpen(m, 'arena') || arenaLeft(m, now) <= 0) return null;
  const A = arenaState(m, now), O = arenaOpps(m, now)[i]; if (!O) return null;
  const mine = teamOpts(m), seed = xSeedOf(`fight${A.day}:${A.used}:${A.w + A.l}:${i}`), win = runFight(mine, O.team, seed) === 'a';
  const d = arenaDelta(A.r, O.r, win), was = arenaLeague(A.r); A.used++; A.r = Math.max(800, A.r + d); A.best = Math.max(A.best, A.r); win ? A.w++ : A.l++;
  const rw = arenaReward(m, win); m.gold += rw.gold; m.gems += rw.gems; m.stats.arenaWins = (m.stats.arenaWins || 0) + (win ? 1 : 0);
  const tk = seasonGain(m, 'arena', win, 0, now); if (win) m.stats.wins = (m.stats.wins || 0) + 1;
  A.log.unshift({ t: now, name: O.name, win, d }); A.log.length = Math.min(A.log.length, 8);
  return { win, d, r: A.r, opp: O, mine, seed, rw: [{ k: 'gold', n: rw.gold }, ...(rw.gems ? [{ k: 'gems', n: rw.gems }] : []), ...(tk ? [{ k: 'token', n: tk }] : [])], up: arenaLeague(A.r).at > was.at };
}
export function arenaClaim(m) { const A = arenaState(m); if (!A.pay) return null; const p = A.pay; A.pay = null; m.gems += p.gems; const out = [{ k: 'gems', n: p.gems }]; if (p.scrolls) { m.scrolls += p.scrolls; out.push({ k: 'scrolls', n: p.scrolls }); } return out; }
// ---------- the Hollow Spire: climb one floor at a time, any number of tries; first clears pay ----------
export const towerState = (m) => (m.tower = m.tower || { best: 0 });
export const towerNext = (m) => towerFloor(towerState(m).best + 1);
export function towerStart(m) { if (!modeOpen(m, 'tower')) return null; return towerNext(m); }
export function finishTower(m, info, won, nights, kills, run = {}, rnd = Math.random) {
  const T = towerState(m), out = [], first = won && info.f === T.best + 1;
  const rw = { gold: 0, gems: 0 }; addRun(m, rw, run);
  if (first) { T.best = info.f; const R = towerReward(info.f); rw.gold += R.gold; rw.gems += R.gems; m.souls = (m.souls || 0) + R.souls; out.push({ k: 'souls', n: R.souls });
    if (R.stones) { m.stones += R.stones; out.push({ k: 'stones', n: R.stones }); }
    if (R.scrolls) { m.scrolls += R.scrolls; out.push({ k: 'scrolls', n: R.scrolls }); }
    if (R.chest) out.push(...openChest(m, R.chest, rnd)); }
  m.gold += rw.gold; m.gems += rw.gems; out.unshift({ k: 'gold', n: rw.gold }, { k: 'gems', n: rw.gems });
  m.runs++; m.stats.kills += kills; if (won) { m.stats.tower = (m.stats.tower || 0) + 1; m.stats.wins = (m.stats.wins || 0) + 1; }
  return { won, nights, first, floor: info.f, rw: out };
}
// ---------- weekly boss: 3 tries a day (more for gems), damage tiers paid once a week ----------
export const WEEKLY_TRY_GEMS = 50;
export function weeklyState(m, now = Date.now()) {
  const W = m.weekly = m.weekly || { week: 0, best: 0, claimed: 0, tries: 0, day: '', extra: 0 }, wk = weekNo(now), d = new Date(now).toISOString().slice(0, 10);
  if (W.week !== wk) {
    // pay last week's rank against the rivals (if you fought), then start the new week
    if (W.week && W.best > 0 && W.T) { const rank = weeklyRank(W.week, W.T, W.best), R = RANK_REWARD(rank); m.gems += R.gems; m.medals = (m.medals || 0) + R.medals; W.last = { week: W.week, rank, rw: R, seen: false }; }
    W.week = wk; W.best = 0; W.claimed = 0; W.shop = {}; W.T = null;
  }
  if (W.day !== d) { W.day = d; W.tries = 0; W.extra = 0; } W.shop = W.shop || {}; return W;
}
export const weeklyRank = (week, T, best) => 1 + weeklyRivals(week, T).filter(r => r.dmg > best).length;
// tier i (0-based): 0-4 Bronze..Diamond, 5+ Mythic I, II...
export const tierNeed = (T, i) => i < 5 ? T[i] : mythicNeed(T, i - 4);
export const tierCount = (T, dmg) => { let i = 0; while (dmg >= tierNeed(T, i) && i < 99) i++; return i; };
export function bossShopBuy(m, id, now = Date.now(), rnd = Math.random) {
  const W = weeklyState(m, now), it = BOSS_SHOP.find(x => x.id === id); if (!it) return null;
  if ((W.shop[id] || 0) >= it.limit || (m.medals || 0) < it.cost) return null;
  m.medals -= it.cost; W.shop[id] = (W.shop[id] || 0) + 1;
  if (it.give.skinTokens) { m.skinTokens = (m.skinTokens || 0) + it.give.skinTokens; return [{ k: 'skin', n: 1 }]; }
  const extra = it.give.shards ? { hero: (() => { const ids = HERO_IDS.filter(h => HEROES[h].rar === it.give.shards); return ids[Math.floor(rnd() * ids.length)]; })() } : null;
  return grant(m, it.give, extra, rnd);
}
export const weeklyTriesLeft = (m, now = Date.now()) => { const W = weeklyState(m, now); return Math.max(0, WEEKLY.tries + W.extra - W.tries); };
export function weeklyBuyTry(m, now = Date.now()) { if (m.gems < WEEKLY_TRY_GEMS) return false; m.gems -= WEEKLY_TRY_GEMS; weeklyState(m, now).extra++; return true; }
export function weeklyStart(m, now = Date.now()) { if (!modeOpen(m, 'weekly') || weeklyTriesLeft(m, now) <= 0) return null; weeklyState(m, now).tries++; return { boss: weeklyBoss(now), stage: weeklyStage(m.stage) }; }
export function finishWeekly(m, boss, stage, dmg, kills, run = {}, now = Date.now(), rnd = Math.random) {
  const W = weeklyState(m, now), T = W.T || weeklyTiers(boss, stage), tier = tierCount(T, dmg), from = W.claimed, out = []; W.T = T;
  for (let i = from; i < tier; i++) { if (i < 5) out.push(...grant(m, WEEKLY.rewards[i], null, rnd)); else { m.gems += MYTHIC_REWARD.gems; m.medals = (m.medals || 0) + MYTHIC_REWARD.medals; out.push({ k: 'gems', n: MYTHIC_REWARD.gems }, { k: 'medals', n: MYTHIC_REWARD.medals }); } }
  const md = medalsFor(dmg, T); m.medals = (m.medals || 0) + md; out.push({ k: 'medals', n: md });
  W.claimed = Math.max(W.claimed, tier); const record = dmg > W.best; W.best = Math.max(W.best, dmg);
  const rw = { souls: Math.min(60, Math.round(dmg / 3000) + 3), gold: 0, gems: 0 }; addRun(m, rw, run); m.gold += rw.gold; m.gems += rw.gems; out.push({ k: 'souls', n: rw.souls }); if (rw.gold) out.push({ k: 'gold', n: rw.gold }); if (rw.gems) out.push({ k: 'gems', n: rw.gems });
  m.runs++; m.stats.kills += kills; m.stats.weekly = (m.stats.weekly || 0) + 1;
  return { dmg, tier, newTiers: Math.max(0, tier - from), rw: out, record, best: W.best, tiers: T, rank: weeklyRank(W.week, T, W.best), medals: md };
}
// ---------- star chests: every 15 stars on the campaign map (all difficulties count) ----------
export const STAR_CHEST = 15;
export const totalStars = (m) => Object.values(m.stars).reduce((a, s) => a + (s.easy || 0) + (s.normal || 0) + (s.hard || 0), 0);
export const starChestReward = (i) => (i + 1) % 3 === 0 ? { gems: 200, scrolls: 1, chests: { gold: 1 } } : { gems: 150, scrolls: 1 };
export const canStarChest = (m) => totalStars(m) >= (m.starChests + 1) * STAR_CHEST;
export function claimStarChest(m, rnd = Math.random) { if (!canStarChest(m)) return null; const R = starChestReward(m.starChests); m.starChests++; return grant(m, R, {}, rnd); }

// ---------- achievements: tiers of one-time gem rewards ----------
export const ACH = [
  { id: 'stage', name: 'Pathfinder', text: 'Clear campaign stages', tiers: [5, 10, 20, 30, 40, 50], gems: [50, 100, 150, 300, 400, 500], val: (m) => m.stage - 1 + (m.stars[STAGES] && bestStars(m, STAGES) ? 1 : 0) },
  { id: 'kills', name: 'Monster Bane', text: 'Defeat monsters', tiers: [500, 2000, 8000, 25000], gems: [50, 100, 200, 300], val: (m) => m.stats.kills },
  { id: 'heroes', name: 'Gathering', text: 'Own different heroes', tiers: [4, 8, 12, 15], gems: [50, 100, 200, 400], val: (m) => Object.keys(m.heroes).length },
  { id: 'bosses', name: 'Giant Slayer', text: 'Defeat bosses', tiers: [3, 10, 30, 80], gems: [50, 100, 200, 300], val: (m) => m.stats.bosses },
  { id: 'elites', name: 'Glow Hunter', text: 'Defeat elite monsters', tiers: [10, 50, 200, 600], gems: [50, 100, 200, 300], val: (m) => m.stats.elites },
  { id: 'goblins', name: 'Thief Catcher', text: 'Catch treasure goblins', tiers: [3, 15, 50, 120], gems: [50, 100, 200, 300], val: (m) => m.stats.goblins },
  { id: 'stars3', name: 'Perfectionist', text: 'Stages with 3 stars', tiers: [5, 15, 30], gems: [80, 150, 300], val: (m) => Object.keys(m.stars).filter(n => bestStars(m, +n) >= 3).length },
  { id: 'endless', name: 'Night Watch', text: 'Endless: best night', tiers: [5, 10, 15, 20, 25], gems: [50, 100, 150, 250, 400], val: (m) => m.records.endless || 0 },
  { id: 'rush', name: 'Boss Breaker', text: 'Boss rush: best round', tiers: [2, 4, 6, 8], gems: [60, 120, 200, 400], val: (m) => m.records.rush || 0 },
  { id: 'conquest', name: 'Conqueror', text: 'Take plots and forts on the world map', tiers: [3, 10, 20, 35, 60, 90], gems: [60, 120, 200, 350, 500, 700], val: (m) => m.world ? m.world.taken : 0 },
  { id: 'lords', name: 'Kingslayer', text: 'Defeat enemy lords', tiers: [1, 2, 3, 4, 5, 6], gems: [150, 250, 400, 600, 800, 1000], val: (m) => m.world ? lordsBeaten(m) : 0 },
  { id: 'summons', name: 'Spirit Caller', text: 'Summon heroes', tiers: [10, 50, 150], gems: [50, 120, 250], val: (m) => m.stats.summons },
  { id: 'power', name: 'Rising Power', text: 'Reach team power', tiers: [2000, 5000, 10000, 20000], gems: [50, 100, 200, 300], val: (m) => teamPower(m) },
];
export function achList(m) {
  return ACH.map(A => { const t = m.ach[A.id] || 0, v = A.val(m), done = t >= A.tiers.length, goal = A.tiers[Math.min(t, A.tiers.length - 1)];
    return { id: A.id, name: A.name, text: A.text, tier: t, tiers: A.tiers.length, val: v, goal, gems: done ? 0 : A.gems[t], done, ready: !done && v >= goal }; });
}
export function claimAch(m, id) { const a = achList(m).find(x => x.id === id); if (!a || !a.ready) return null; m.ach[id] = a.tier + 1; m.gems += a.gems; return [{ k: 'gems', n: a.gems }]; }

// ---------- camp income while away ----------
export function afkRates(m) { return { gold: 240 + 45 * m.stage, stones: 1 + Math.floor(m.stage / 6) }; }
export function afkPending(m, now = Date.now()) { const h = Math.min(12, (now - m.afk.since) / 3600e3), r = afkRates(m); return { hours: h, gold: Math.floor(r.gold * h), stones: Math.floor(r.stones * h) }; }
export function claimAfk(m, now = Date.now()) { const p = afkPending(m, now); if (p.gold < 1) return null; m.gold += p.gold; m.stones += p.stones; m.afk.since = now; m.stats.afk++; return p; }

// ---------- daily login (7-day calendar, never resets, one step per day claimed) ----------
export const LOGIN = [{ gems: 100 }, { gold: 5000 }, { scrolls: 1 }, { chest: 'silver' }, { gems: 200 }, { stones: 40 }, { chest: 'gold', scrolls: 2 }];
export const canLogin = (m, now = Date.now()) => m.login.last !== today(now);
export function claimLogin(m, now = Date.now(), rnd) {
  if (!canLogin(m, now)) return null; const R = LOGIN[m.login.day % 7], out = [];
  if (R.gems) { m.gems += R.gems; out.push({ k: 'gems', n: R.gems }); } if (R.gold) { m.gold += R.gold; out.push({ k: 'gold', n: R.gold }); }
  if (R.scrolls) { m.scrolls += R.scrolls; out.push({ k: 'scrolls', n: R.scrolls }); } if (R.stones) { m.stones += R.stones; out.push({ k: 'stones', n: R.stones }); }
  if (R.chest) out.push(...openChest(m, R.chest, rnd));
  m.login.day = (m.login.day + 1) % 7; m.login.last = today(now); return out;
}

// ---------- daily quests ----------
const QUESTS = [
  { id: 'win', text: 'Win {n} stages', stat: 'wins', n: 2, gems: 30, xp: 30 },
  { id: 'kill', text: 'Defeat {n} monsters', stat: 'kills', n: 250, gems: 20, xp: 20 },
  { id: 'nights', text: 'Survive {n} nights', stat: 'nights', n: 6, gems: 20, xp: 20 },
  { id: 'summon', text: 'Summon {n} hero', stat: 'summons', n: 1, gems: 30, xp: 20 },
  { id: 'level', text: 'Level up heroes {n} times', stat: 'levels', n: 3, gems: 20, xp: 20 },
  { id: 'chest', text: 'Open {n} chest', stat: 'chests', n: 1, gems: 20, xp: 20 },
  { id: 'afk', text: 'Collect from your village', stat: 'afk', n: 1, gems: 20, xp: 20 },
  { id: 'gear', text: 'Upgrade gear {n} times', stat: 'gearUps', n: 2, gems: 20, xp: 20 },
  { id: 'stars', text: 'Earn {n} new stars', stat: 'stars', n: 2, gems: 40, xp: 30 },
];
export function daily(m, now = Date.now()) {
  const d = today(now);
  if (!m.daily || m.daily.day !== d || !Array.isArray(m.daily.quests)) {
    const r = rng(seedOf(d)), pool = QUESTS.slice(), pick = [];
    while (pick.length < 5) pick.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    m.daily = { day: d, quests: pick.map(q => ({ id: q.id, base: m.stats[q.stat], done: false })), bonus: false };
  }
  return m.daily;
}
export function questList(m, now) { const D = daily(m, now); return D.quests.map(q => { const Q = QUESTS.find(x => x.id === q.id); const prog = Math.min(Q.n, m.stats[Q.stat] - q.base); return { ...Q, text: Q.text.replace('{n}', Q.n), prog, ready: prog >= Q.n && !q.done, done: q.done }; }); }
export function claimQuest(m, id, now) { const D = daily(m, now), q = D.quests.find(x => x.id === id), L = questList(m, now).find(x => x.id === id); if (!q || !L || !L.ready) return null; q.done = true; m.gems += L.gems; m.pass.xp += L.xp; return [{ k: 'gems', n: L.gems }, { k: 'xp', n: L.xp }]; }
export function claimQuestBonus(m, now, rnd) { const D = daily(m, now); if (D.bonus || !D.quests.every(q => q.done)) return null; D.bonus = true; return openChest(m, 'silver', rnd); }

// ---------- Spirit Pass: 30 tiers, free track + premium track (gems) ----------
export const PASS = { tiers: 30, xp: 100, premGems: 1200 };
export function passReward(track, t) { // t = 1..30
  if (track === 'free') return t % 10 === 0 ? { chest: 'gold' } : t % 5 === 0 ? { scrolls: 1 } : t % 2 ? { gold: 1000 + t * 100 } : { gems: 40 };
  return t === 30 ? { ssr: 1 } : t % 5 === 0 ? { scrolls: 2, gems: 150 } : t % 3 === 0 ? { chest: 'silver' } : t % 2 ? { stones: 25 } : { gems: 80 };
}
export const passLevel = (m) => Math.min(PASS.tiers, Math.floor(m.pass.xp / PASS.xp));
export function canClaimTier(m, track, t) { return t <= passLevel(m) && !(m.pass[track === 'free' ? 'free' : 'paid'].includes(t)) && (track === 'free' || m.pass.prem); }
export function claimTier(m, track, t, rnd = Math.random) {
  if (!canClaimTier(m, track, t)) return null; m.pass[track === 'free' ? 'free' : 'paid'].push(t);
  const R = passReward(track, t), out = [];
  if (R.gems) { m.gems += R.gems; out.push({ k: 'gems', n: R.gems }); } if (R.gold) { m.gold += R.gold; out.push({ k: 'gold', n: R.gold }); }
  if (R.scrolls) { m.scrolls += R.scrolls; out.push({ k: 'scrolls', n: R.scrolls }); } if (R.stones) { m.stones += R.stones; out.push({ k: 'stones', n: R.stones }); }
  if (R.chest) out.push(...openChest(m, R.chest, rnd));
  if (R.ssr) { const pool = HERO_IDS.filter(id => HEROES[id].rar === 'SSR'), id = pool.find(x => !m.heroes[x]) || pool[Math.floor(rnd() * pool.length)]; giveShards(m, id, 60); out.push({ k: 'hero', id }); }
  return out;
}
export function buyPremium(m) { if (m.pass.prem || m.gems < PASS.premGems) return false; m.gems -= PASS.premGems; m.pass.prem = true; m.stats.buys++; return true; }
export function claimAllPass(m, rnd) { const out = []; for (let t = 1; t <= passLevel(m); t++) for (const tr of ['free', 'prem']) { const r = canClaimTier(m, tr, t) && claimTier(m, tr, t, rnd); if (r) out.push(...r); } return out; }

// ---------- shop: daily deals + limited offers ----------
const DEALS = [
  { id: 'gold5', name: 'Pile of Gold', give: { gold: 5000 }, gems: 80 },
  { id: 'gold20', name: 'Chest of Gold', give: { gold: 22000 }, gems: 300, tag: '-25%' },
  { id: 'scroll1', name: 'Spirit Scroll', give: { scrolls: 1 }, gems: 240, tag: '-20%' },
  { id: 'scroll5', name: 'Bundle of Scrolls', give: { scrolls: 5 }, gems: 1150, tag: '-23%' },
  { id: 'stones', name: 'Forge Stones', give: { stones: 60 }, gold: 6000 },
  { id: 'stones2', name: 'Forge Stones', give: { stones: 120 }, gems: 150 },
  { id: 'epic', name: 'Epic Gear', give: { gear: 'E' }, gems: 520 },
  { id: 'rare', name: 'Rare Gear', give: { gear: 'R' }, gold: 9000 },
  { id: 'shardsSR', name: 'SR Hero Shards', give: { shards: 'SR', n: 15 }, gems: 260 },
  { id: 'shardsSSR', name: 'SSR Hero Shards', give: { shards: 'SSR', n: 15 }, gems: 520, tag: 'HOT' },
];
// v0.14: new deals for gems; the Daily Gift stays claimed
export const DEAL_REFRESH = 50;
export function refreshDeals(m, now = Date.now()) { deals(m, now); if (m.gems < DEAL_REFRESH) return false; m.gems -= DEAL_REFRESH; m.shop.ref = (m.shop.ref || 0) + 1; m.shop.bought = m.shop.bought.filter(id => id === 'gift'); m.stats.buys++; return true; }
export function deals(m, now = Date.now()) {
  const d = today(now); if (m.shop.day !== d) { m.shop.day = d; m.shop.bought = []; m.shop.ref = 0; }
  const r = rng(seedOf('deals' + d + (m.shop.ref ? ':' + m.shop.ref : ''))), pool = DEALS.slice(), out = [{ id: 'gift', name: 'Daily Gift', give: { gems: 50 }, free: true }];
  while (out.length < 6) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  // shard deals name a hero
  return out.map(x => x.give.shards ? { ...x, hero: HERO_IDS.filter(id => HEROES[id].rar === x.give.shards)[Math.floor(r() * HERO_IDS.filter(id => HEROES[id].rar === x.give.shards).length)] } : x);
}
function grant(m, give, extra, rnd) {
  const out = [];
  if (give.gold) { m.gold += give.gold; out.push({ k: 'gold', n: give.gold }); } if (give.gems) { m.gems += give.gems; out.push({ k: 'gems', n: give.gems }); }
  if (give.scrolls) { m.scrolls += give.scrolls; out.push({ k: 'scrolls', n: give.scrolls }); } if (give.stones) { m.stones += give.stones; out.push({ k: 'stones', n: give.stones }); }
  if (give.gear) { const g = addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], give.gear); out.push({ k: 'gear', g }); }
  if (give.shards && extra.hero) { giveShards(m, extra.hero, give.n); out.push({ k: 'shards', id: extra.hero, n: give.n }); }
  if (give.chests) for (const [t, n] of Object.entries(give.chests)) for (let i = 0; i < n; i++) out.push(...openChest(m, t, rnd));
  if (give.souls) { m.souls = (m.souls || 0) + give.souls; out.push({ k: 'souls', n: give.souls }); }
  for (const r of ['wood', 'stone', 'food']) if (give[r] && m.village) { m.village.res[r] = (m.village.res[r] || 0) + give[r]; out.push({ k: r, n: give[r] }); }
  return out;
}
export function buyDeal(m, id, now = Date.now(), rnd = Math.random) {
  const D = deals(m, now).find(x => x.id === id); if (!D || m.shop.bought.includes(id)) return null;
  if (D.gems && m.gems < D.gems) return null; if (D.gold && m.gold < D.gold) return null;
  if (D.gems) m.gems -= D.gems; if (D.gold) m.gold -= D.gold; m.shop.bought.push(id); if (!D.free) m.stats.buys++;
  return grant(m, D.give, D, rnd);
}
// ---------- limited offers: 3 rotating slots (+ the one-time Starter Pack). Each slot has its own timer; buying one or letting it
// run out puts a new offer in that slot with a fresh timer.
export const OFFERS = [
  { id: 'starter', name: 'Starter Pack', give: { scrolls: 5, gold: 20000, chests: { gold: 1 } }, gems: 980, value: 'x5 VALUE', once: true },
  { id: 'hero', name: 'Hero Bundle', give: { scrolls: 10, chests: { silver: 2 } }, gems: 2200, value: 'x3 VALUE', h: 48 },
  { id: 'forge', name: 'Forge Bundle', give: { stones: 300, gold: 40000, gear: 'L' }, gems: 1500, value: 'x4 VALUE', h: 48 },
  { id: 'chests', name: 'Treasure Hoard', give: { chests: { gold: 3, silver: 3 } }, gems: 1800, value: 'x2 VALUE', h: 36 },
  { id: 'satchel', name: "Summoner's Satchel", give: { scrolls: 5, gold: 10000 }, gems: 1100, value: 'x2 VALUE', h: 24 },
  { id: 'builder', name: "Builder's Crate", give: { wood: 3000, stone: 3000, food: 2000, gold: 15000 }, gems: 700, value: 'x3 VALUE', h: 24 },
  { id: 'spirit', name: 'Spirit Offering', give: { souls: 150, gold: 30000 }, gems: 1000, value: 'x3 VALUE', h: 36 },
  { id: 'ssrpack', name: 'SSR Hero Pack', give: { shards: 'SSR', n: 30, scrolls: 3 }, gems: 1600, value: 'x3 VALUE', h: 48 },
  { id: 'srpack', name: 'SR Hero Pack', give: { shards: 'SR', n: 40, gold: 20000 }, gems: 900, value: 'x3 VALUE', h: 36 },
  { id: 'armory', name: 'Legend Armory', give: { gear: 'L', stones: 500, gold: 25000 }, gems: 1900, value: 'x3 VALUE', h: 48 },
  { id: 'vault', name: 'Royal Vault', give: { gold: 120000, stones: 200 }, gems: 1300, value: 'x3 VALUE', h: 24 },
  { id: 'night', name: 'Night Watch', give: { souls: 80, scrolls: 3, chests: { silver: 2 } }, gems: 1200, value: 'x2 VALUE', h: 24 },
];
const OF = Object.fromEntries(OFFERS.map(o => [o.id, o]));
const pickHero = (rar, rnd) => { const ids = HERO_IDS.filter(id => HEROES[id].rar === rar); return ids[Math.floor(rnd() * ids.length)]; };
function newSlot(m, now, rnd, avoid) {
  const pool = OFFERS.filter(o => !o.once && !avoid.includes(o.id)), o = pool[Math.floor(rnd() * pool.length)];
  const ends = now + o.h * 3600e3; return { id: o.id, key: o.id + '-' + ends, ends, hero: o.give.shards ? pickHero(o.give.shards, rnd) : undefined };
}
export function offers(m, now = Date.now(), rnd = Math.random) {
  const O = m.offers; O.bought = O.bought || []; O.slots = O.slots || [];
  for (let i = 0; i < 3; i++) { const sl = O.slots[i]; if (!sl || sl.ends <= now || !OF[sl.id]) O.slots[i] = newSlot(m, now, rnd, O.slots.filter((x, j) => x && j !== i && x.ends > now).map(x => x.id)); }
  const list = O.bought.includes('starter') ? [] : [{ ...OF.starter, key: 'starter', ends: 0 }];
  return list.concat(O.slots.map((sl, i) => ({ ...OF[sl.id], key: sl.key, ends: sl.ends, hero: sl.hero, slot: i })));
}
// v0.14: swap the 3 rotating offers for new ones (the Starter Pack stays)
export const OFFER_REFRESH = 50;
export function refreshOffers(m, now = Date.now(), rnd = Math.random) { offers(m, now, rnd); if (m.gems < OFFER_REFRESH) return false; m.gems -= OFFER_REFRESH; m.stats.buys++; const old = m.offers.slots.map(x => x.id); for (let i = 0; i < 3; i++) m.offers.slots[i] = newSlot(m, now, rnd, [...old, ...m.offers.slots.slice(0, i).map(x => x.id)]); return true; }
export function buyOffer(m, key, now = Date.now(), rnd = Math.random) {
  const O = offers(m, now, rnd).find(o => o.key === key); if (!O || m.gems < O.gems) return null;
  m.gems -= O.gems; m.stats.buys++;
  if (O.once) m.offers.bought.push(O.id); else m.offers.slots[O.slot] = newSlot(m, now, rnd, m.offers.slots.map(x => x.id));
  return grant(m, O.give, O, rnd);
}

// ---------- flash deals: a crazy discount for 45 min; a new one comes 3-5 h after the last one ends (one is waiting when you come back)
export const FLASH = [
  { id: 'f_scrolls', name: '10 Summon Scrolls', give: { scrolls: 10 }, gems: 900, was: 3000 },
  { id: 'f_gold', name: '3 Golden Chests', give: { chests: { gold: 3 } }, gems: 450, was: 1440 },
  { id: 'f_ssr', name: 'SSR Shard Haul', give: { shards: 'SSR', n: 40 }, gems: 650, was: 2400 },
  { id: 'f_forge', name: 'Legendary Forge', give: { gear: 'L', stones: 400 }, gems: 480, was: 1800 },
  { id: 'f_souls', name: 'Soul Surge', give: { souls: 250 }, gems: 500, was: 1700 },
  { id: 'f_build', name: 'Builder Rush', give: { wood: 5000, stone: 5000, food: 5000 }, gems: 300, was: 1100 },
  { id: 'f_mix', name: 'Lucky Bundle', give: { scrolls: 4, souls: 60, gold: 50000 }, gems: 520, was: 2000 },
];
export const FLASH_MIN = 45, FLASH_GAP = [3, 5];
export function flash(m, now = Date.now(), rnd = Math.random) {
  const F = m.flash = m.flash || { next: now + 10 * 60e3 };
  if (F.id && (F.ends <= now || F.bought)) { F.next = Math.max(F.ends, F.boughtAt || 0) + (FLASH_GAP[0] + rnd() * (FLASH_GAP[1] - FLASH_GAP[0])) * 3600e3; F.id = null; F.bought = false; }
  if (!F.id && now >= F.next) { const D = FLASH.filter(x => x.id !== F.last)[Math.floor(rnd() * (FLASH.length - 1))]; F.id = D.id; F.last = D.id; F.ends = now + FLASH_MIN * 60e3; F.hero = D.give.shards ? pickHero(D.give.shards, rnd) : undefined; F.seen = false; }
  if (!F.id) return null; const D = FLASH.find(x => x.id === F.id); return { ...D, ends: F.ends, hero: F.hero, off: Math.round((1 - D.gems / D.was) * 100) };
}
export function buyFlash(m, now = Date.now(), rnd = Math.random) {
  const D = flash(m, now, rnd); if (!D || m.gems < D.gems) return null;
  m.gems -= D.gems; m.stats.buys++; m.flash.bought = true; m.flash.boughtAt = now; return grant(m, D.give, D, rnd);
}

// ---------- pop-up deals after a big moment (lost battle, new chapter, Keep level-up): one at a time, 30 min, each kind at most every 8 h
export const POPS = {
  lose:    { name: 'Comeback Pack', why: 'Tough night. Come back stronger:', give: { souls: 60, stones: 150, scrolls: 2 }, gems: 300, was: 1000 },
  chapter: { name: 'New Chapter Pack', why: 'A new land opens. Gear up for it:', give: { scrolls: 5, shards: 'SSR', n: 20, gold: 50000 }, gems: 800, was: 2800 },
  keep:    { name: 'Keep Celebration', why: 'Your Keep grew. Build on it:', give: { wood: 4000, stone: 4000, food: 3000, scrolls: 2 }, gems: 400, was: 1400 },
};
export const POP_MIN = 30, POP_CD = 8;
export function popTrigger(m, kind, now = Date.now(), rnd = Math.random) {
  const P = m.pop = m.pop || { cd: {} }; if (!POPS[kind]) return null;
  if (P.id && P.ends > now && !P.bought) return null; if ((P.cd[kind] || 0) > now) return null;
  const D = POPS[kind]; P.id = kind; P.ends = now + POP_MIN * 60e3; P.bought = false; P.seen = false; P.hero = D.give.shards ? pickHero(D.give.shards, rnd) : undefined; P.cd[kind] = now + POP_CD * 3600e3;
  return popDeal(m, now);
}
export function popDeal(m, now = Date.now()) {
  const P = m.pop; if (!P || !P.id || P.bought || P.ends <= now) return null; const D = POPS[P.id];
  return { ...D, kind: P.id, ends: P.ends, hero: P.hero, off: Math.round((1 - D.gems / D.was) * 100) };
}
export function buyPop(m, now = Date.now(), rnd = Math.random) {
  const D = popDeal(m, now); if (!D || m.gems < D.gems) return null;
  m.gems -= D.gems; m.stats.buys++; m.pop.bought = true; return grant(m, D.give, D, rnd);
}

// ---------- badges ----------
export function badges(m, now = Date.now()) {
  const q = questList(m, now);
  return {
    heroes: Object.keys(m.heroes).some(id => canStar(m, id)) || m.newHeroes.length > 0 || expReady(m, now) > 0,
    summon: m.scrolls > 0 || m.gems >= SUMMON.gems,
    quests: q.some(x => x.ready) || (!m.daily.bonus && q.every(x => x.done)) || achList(m).some(a => a.ready),
    battle: canStarChest(m),
    village: vAnyUp(m, now) || (vLv(m, 'barracks') > 0 && !m.army.q.length && armyRoom(m) >= 5 && !trainCan(m, 'spear', 5)) || Object.values(vPending(m, now).by).some(n => n >= 1),
    world: wOpen(m) && (!!m.world.raid.cur || m.world.reports.some(r => !r.seen) || (m.world.marches.length < wSlots(m) && worldNodes(m).some(n => wCan(m, n.id, now).ok && wCan(m, n.id, now).chance >= 0.7))),
    login: canLogin(m, now),
    pass: Array.from({ length: passLevel(m) }, (_, i) => i + 1).some(t => canClaimTier(m, 'free', t) || canClaimTier(m, 'prem', t)),
    shop: freeChestIn(m, now) === 0 || !deals(m, now).length || !m.shop.bought.includes('gift') || !!flash(m, now) || !!popDeal(m, now),
    tribe: Object.keys(UPGRADES).some(id => canUp(m, id)),
    gear: mergeGroups(m).length > 0,
  };
}
export { today };

// ---------- village ----------
// building levels set the Tribe upgrade values that battles read (m.ups)
export function syncUps(m) {
  const b = m.village.b; m.ups = m.ups || {};
  m.ups.roots = m.ups.kindle = b.hearth || 0; m.ups.axes = m.ups.wards = b.workshop || 0; m.ups.kin = b.longhouse || 0; m.ups.mastery = b.shrine || 0; m.ups.slot3 = b.warhall ? 1 : 0;
}
export const vJob = (m, id) => m.village.jobs.find(j => j.id === id);
export const vCap = (m) => storeCap(vLv(m, 'store'));
// finish upgrades whose timer ran out; returns the ids that finished
export function vTick(m, now = Date.now()) {
  const done = [];
  m.village.jobs = m.village.jobs.filter(j => { if (j.until > now) return true; vFinish(m, j, now); done.push(j.id); return false; });
  return done;
}
function vFinish(m, j, now) {
  const v = m.village; if (VB[j.id].prod) { vCollect(m, now, j.id); }
  v.b[j.id] = j.to; v.col[j.id] = v.col[j.id] || now; syncUps(m); m.stats.vups = (m.stats.vups || 0) + 1;
}
// what each producing building has piled up (capped at V_HOURS; wood/stone/food also by free storage when collected)
export function vPending(m, now = Date.now()) {
  const v = m.village, out = { wood: 0, stone: 0, food: 0, gold: 0, stones: 0, scrolls: 0, by: {} };
  for (const id of VB_ORDER) { const B = VB[id]; if (!B.prod || !v.b[id] || vJob(m, id)) continue;
    const h = Math.min(V_HOURS, Math.max(0, (now - (v.col[id] || now)) / 3600e3)), n = vRate(id, v.b[id], m.stage) * h;
    out[B.prod] += n; out.by[id] = n; }
  if (m.world) for (const nd of worldNodes(m)) { if (m.world.own[nd.id] !== 'you' || (nd.t !== 'plot' && nd.t !== 'fort')) continue; const k = wProd(nd), h = Math.min(V_HOURS, Math.max(0, (now - (m.world.col[nd.id] || now)) / 3600e3)), n = wRate(nd) * h; out[k] = (out[k] || 0) + n; out.by['w:' + nd.id] = n; }
  return out;
}
export const vFull = (m, id, now = Date.now()) => { const v = m.village, B = VB[id]; if (!B.prod || !v.b[id]) return false; return (now - (v.col[id] || now)) / 3600e3 >= V_HOURS || (VRES.includes(B.prod) && v.res[B.prod] >= vCap(m)); };
// collect one building, or every building when id is omitted; returns what was added
export function vCollect(m, now = Date.now(), only) {
  const v = m.village, P = vPending(m, now), cap = vCap(m), got = {};
  for (const [id, n] of Object.entries(P.by)) {
    if (only === 'world' ? !id.startsWith('w:') : only && id !== only) continue; const wn = id.startsWith('w:') ? worldNodes(m).find(x => x.id === id.slice(2)) : null, k = wn ? wProd(wn) : VB[id].prod;
    if (wn) m.world.col[wn.id] = now; else v.col[id] = now;
    if (VRES.includes(k)) { const add = Math.max(0, Math.min(Math.floor(n), cap - v.res[k])); v.res[k] += add; if (add) got[k] = (got[k] || 0) + add; }
    else if (k === 'scrolls') { v.frac.scrolls = (v.frac.scrolls || 0) + n; const w = Math.floor(v.frac.scrolls); if (w) { v.frac.scrolls -= w; m.scrolls += w; got.scrolls = w; } }
    else if (k === 'gems') { v.frac.gems = (v.frac.gems || 0) + n; const w = Math.floor(v.frac.gems); if (w) { v.frac.gems -= w; m.gems += w; got.gems = (got.gems || 0) + w; } }
    else if (k === 'souls') { v.frac.souls = (v.frac.souls || 0) + n; const w = Math.floor(v.frac.souls); if (w) { v.frac.souls -= w; m.souls = (m.souls || 0) + w; got.souls = (got.souls || 0) + w; } }
    else { const w = Math.floor(n); if (k === 'gold') m.gold += w; else m.stones += w; if (w) got[k] = (got[k] || 0) + w; }
  }
  if (Object.keys(got).length && !only) m.stats.afk++;
  return got;
}
export const wPendingN = (m, now = Date.now()) => Object.entries(vPending(m, now).by).filter(([id, n]) => id.startsWith('w:') && n >= 1).length;
// can this building be built / raised now? { ok, why, cost, time }
export function vCanUp(m, id, now = Date.now()) {
  const v = m.village, B = VB[id], lv = v.b[id] || 0, keep = v.b.keep, cost = vCost(id, lv), time = vTime(id, lv);
  const r = { ok: false, why: '', cost, time, lv };
  if (lv >= B.max) { r.why = 'Max level'; return r; }
  if (vJob(m, id)) { r.why = 'Upgrading'; return r; }
  if (keep < B.unlock) { r.why = `Needs Keep level ${B.unlock}`; return r; }
  if (id === 'keep' && m.stage < KEEP_STAGE[lv + 1]) { r.why = `Reach stage ${stageInfo(KEEP_STAGE[lv + 1]).name} first`; return r; }
  if (id !== 'keep' && lv >= vCapLv(id, keep)) { r.why = `Raise the Keep first`; return r; }
  if (v.jobs.length >= v.builders) { r.why = 'Your builder is busy'; return r; }
  for (const [k, n] of Object.entries(cost)) { const have = k === 'gold' ? m.gold : v.res[k]; if (have < n) { r.why = `Not enough ${k}`; return r; } }
  r.ok = true; return r;
}
export function vUpgrade(m, id, now = Date.now()) {
  const c = vCanUp(m, id, now); if (!c.ok) return false; const v = m.village;
  for (const [k, n] of Object.entries(c.cost)) { if (k === 'gold') m.gold -= n; else v.res[k] -= n; }
  if (VB[id].prod && v.b[id]) vCollect(m, now, id);
  v.jobs.push({ id, to: c.lv + 1, until: now + c.time * 1000, total: c.time }); return true;
}
export const vSpeedCost = (m, id, now = Date.now()) => { const j = vJob(m, id); return j ? SPEEDUP_GEMS(Math.max(0, (j.until - now) / 1000)) : 0; };
export function vSpeed(m, id, now = Date.now()) {
  const j = vJob(m, id); if (!j) return false; const g = vSpeedCost(m, id, now); if (m.gems < g) return false;
  m.gems -= g; j.until = now; vTick(m, now); return true;
}
export function buyBuilder(m) { if (m.village.builders >= 2 || m.gems < BUILDER2_GEMS) return false; m.gems -= BUILDER2_GEMS; m.village.builders = 2; m.stats.buys++; return true; }
export const vFullAny = (m, now = Date.now()) => VB_ORDER.some(id => VB[id].prod && VRES.includes(VB[id].prod) && m.village.res[VB[id].prod] >= vCap(m));
export const vAnyUp = (m, now = Date.now()) => VB_ORDER.some(id => vCanUp(m, id, now).ok);

// ---------- world map ----------
let _wn = null, _ws = null;
export function worldNodes(m) { if (_ws !== m.world.seed) { _wn = genWorld(m.world.seed).concat(genIsle(m.world.seed)); _ws = m.world.seed; } const ev = m.world.events; return ev && ev.length ? _wn.concat(ev) : _wn; }
export const isleOpen = (m) => m.stage >= ISLES[2].stage;
export const isleNodes = (m, isl) => worldNodes(m).filter(n => (n.isl || 1) === isl);
export const wProd = (nd) => nd.t === 'fort' ? 'gold' : PLOT_KIND[nd.kind].prod;
export const wRate = (nd) => nd.t === 'fort' ? fortGold(nd) : nd.t === 'plot' ? plotRate(nd) : 0;
export const wOpen = (m) => vLv(m, 'keep') >= WORLD_UNLOCK_KEEP;
export const wReach = (m) => worldReach(vLv(m, 'keep'), vLv(m, 'tower'));
export const wSlots = (m) => marchSlots(vLv(m, 'keep'));
export const wNode = (m, id) => worldNodes(m).find(n => n.id === id);
export const lordLeft = (m, lord) => worldNodes(m).filter(n => n.t === 'fort' && n.lord === lord && m.world.own[n.id] !== 'you').length;
// can the player attack (march) or siege this node now? { ok, why, power, enemy, chance, time }
export function wCan(m, id, now = Date.now(), troops = false) {
  const n = wNode(m, id), w = m.world, power = teamPower(m) + (troops ? armyAtk(m) : 0), enemy = nodePower(n), r = { ok: false, why: '', power, enemy, chance: n.t === 'event' && n.kind === 'treasure' ? 1 : winChance(power, enemy), time: marchTime(n.x, n.y, n.isl), siege: n.t === 'capital' };
  if (!wOpen(m)) { r.why = `Raise the Keep to level ${WORLD_UNLOCK_KEEP}`; return r; }
  if (n.isl === 2 && !isleOpen(m)) { r.why = `Reach chapter 4 to sail to the ${ISLES[2].name}`; return r; }
  if (w.own[id] === 'you' || (n.t === 'capital' && w.lords[n.lord])) { r.why = 'Already yours'; return r; }
  if (Math.hypot(n.x, n.y) > wReach(m)) { r.why = 'Too far: raise your Keep or Watchtower to reach it'; return r; }
  if ((n.t === 'lair' || n.t === 'ruin') && (w.lairAt[id] || 0) > now) { r.why = n.t === 'ruin' ? 'Already searched: new treasure in a while' : 'The lair is empty for now'; return r; }
  if (w.marches.some(x => x.node === id)) { r.why = 'Your army is on its way'; return r; }
  if (n.t === 'capital') { const left = lordLeft(m, n.lord); if (left) { r.why = `Take the lord's ${left} fort${left > 1 ? 's' : ''} first`; return r; } r.ok = true; return r; }
  if (w.marches.length >= wSlots(m)) { r.why = 'All armies are marching'; return r; }
  r.ok = true; return r;
}
export function wMarch(m, id, now = Date.now(), troops = false) {
  troops = troops && troopsHome(m) > 0; const c = wCan(m, id, now, troops); if (!c.ok || c.siege) return false;
  const x = { node: id, until: now + c.time * 1000, total: c.time, power: c.power };
  if (troops) { x.troops = { ...m.army.home }; for (const k of TROOP_IDS) m.army.home[k] = 0; }
  m.world.marches.push(x); return true;
}
export const wSpeedCost = (m, id, now = Date.now()) => { const x = m.world.marches.find(q => q.node === id); return x ? SPEEDUP_GEMS(Math.max(0, (x.until - now) / 1000)) : 0; };
export function wSpeed(m, id, now = Date.now(), rnd = Math.random) { const x = m.world.marches.find(q => q.node === id); if (!x) return null; const g = wSpeedCost(m, id, now); if (m.gems < g) return null; m.gems -= g; x.until = now; return wTick(m, now, rnd); }
function grantNode(m, n, rnd) {
  const R = nodeReward(n), out = [], v = m.village.res;
  for (const k of VRES) if (R[k]) { v[k] += R[k]; out.push({ k, n: R[k] }); }
  if (R.souls) { m.souls += R.souls; out.push({ k: 'souls', n: R.souls }); }
  if (R.gold) { m.gold += R.gold; out.push({ k: 'gold', n: R.gold }); } if (R.gems) { m.gems += R.gems; out.push({ k: 'gems', n: R.gems }); } if (R.scrolls) { m.scrolls += R.scrolls; out.push({ k: 'scrolls', n: R.scrolls }); }
  for (let i = 0; i < (R.gear || 0); i++) out.push({ k: 'gear', g: addGear(m, SLOTS[Math.floor(rnd() * SLOTS.length)], pickRar(rnd(), n.t === 'capital' ? (n.lv >= 8 ? [['E', 0.4], ['L', 0.5], ['M', 0.1]] : [['R', 0.4], ['E', 0.5], ['L', 0.1]]) : n.lv >= 8 ? [['E', 0.6], ['L', 0.35], ['M', 0.05]] : n.lv >= 5 ? [['R', 0.5], ['E', 0.42], ['L', 0.08]] : [['C', 0.4], ['R', 0.45], ['E', 0.15]])) });
  return out;
}
function takeNode(m, n, now, rnd) {
  const w = m.world, rw = grantNode(m, n, rnd);
  if (n.t === 'plot' || n.t === 'fort') { w.own[n.id] = 'you'; w.col[n.id] = now; w.taken++; }
  if (n.t === 'lair') { w.lairAt[n.id] = now + LAIR_RESPAWN; m.stats.lairs = (m.stats.lairs || 0) + 1; }
  if (n.t === 'ruin') { w.lairAt[n.id] = now + RUIN_RESPAWN; m.stats.ruins = (m.stats.ruins || 0) + 1; }
  if (n.t === 'event') { w.events = w.events.filter(e => e.id !== n.id); m.stats.events = (m.stats.events || 0) + 1; }
  if (n.t === 'capital') { w.lords[n.lord] = true; w.own[n.id] = 'you'; }
  return rw;
}
// resolve armies that arrived; returns the new reports
export function wTick(m, now = Date.now(), rnd = Math.random) {
  const w = m.world, out = []; evTick(m, now, rnd);
  w.marches = w.marches.filter(x => { if (x.until > now) return true; const n = wNode(m, x.node); if (!n) return false;
    const chance = n.t === 'event' && n.kind === 'treasure' ? 1 : winChance(x.power, nodePower(n)), won = rnd() < chance, rep = { node: n.id, won, chance, at: now, rw: won ? takeNode(m, n, now, rnd) : [], seen: false };
    if (x.troops) { const loss = won ? 0.4 * (1 - chance) : 0.6; rep.lost = {}; for (const k of TROOP_IDS) { const n0 = x.troops[k] || 0, dead = Math.round(n0 * loss); m.army.home[k] += n0 - dead; if (dead) rep.lost[k] = dead; } }
    w.reports.unshift(rep); out.push(rep); return false; });
  w.reports = w.reports.slice(0, 20); return out;
}
export function finishSiege(m, id, won, kills, run = {}, now = Date.now(), rnd = Math.random) {
  const n = wNode(m, id); m.runs++; m.stats.kills += kills; m.stats.bosses += run.bossKills || 0; m.stats.elites += run.elites || 0; m.stats.goblins += run.goblins || 0;
  const loot = []; if (run.loot && run.loot.gems) { m.gems += run.loot.gems; loot.push({ k: 'gems', n: run.loot.gems }); } if (run.loot && run.loot.gold) { m.gold += run.loot.gold; loot.push({ k: 'gold', n: run.loot.gold }); }
  const rw = won ? takeNode(m, n, now, rnd) : [];
  m.world.reports.unshift({ node: id, won, chance: 0, at: now, rw, seen: true, siege: true }); m.world.reports = m.world.reports.slice(0, 20);
  return { rw: rw.concat(loot), won, lord: LORDS.find(L => L.id === n.lord) };
}
// ---------- army: troops trained in the Barracks with food, one at a time from a queue ----------
export const troopsHome = (m) => TROOP_IDS.reduce((a, k) => a + m.army.home[k], 0);
export const troopsAway = (m) => m.world.marches.reduce((a, x) => a + (x.troops ? TROOP_IDS.reduce((b, k) => b + (x.troops[k] || 0), 0) : 0), 0);
export const troopsQueued = (m) => m.army.q.reduce((a, b) => a + b.n, 0);
export const armyCap = (m) => troopCap(vLv(m, 'barracks'));
export const armyRoom = (m) => armyCap(m) - troopsHome(m) - troopsAway(m) - troopsQueued(m);
export const armyAtk = (m) => Math.round(TROOP_IDS.reduce((a, k) => a + m.army.home[k] * TROOPS[k].atk, 0) * troopK(vLv(m, 'barracks')));
export const troopsK = (m) => troopK(vLv(m, 'barracks'));
export const armyDef = (m) => Math.round(TROOP_IDS.reduce((a, k) => a + m.army.home[k] * TROOPS[k].def, 0) * troopK(vLv(m, 'barracks')));
export const defPower = (m) => Math.round((armyDef(m) + towerDef(vLv(m, 'tower'))) * (1 + WALL_PCT * vLv(m, 'wall') / 100) + HERO_DEF * teamPower(m));
export const trainCost = (k, n) => { const o = {}; for (const [r, c] of Object.entries(TROOPS[k].c)) o[r] = c * n; return o; };
export function trainCan(m, k, n) {
  const T = TROOPS[k], b = vLv(m, 'barracks');
  if (!b) return 'Build the Barracks first'; if (b < T.lv) return `Needs Barracks level ${T.lv}`; if (n < 1 || n > armyRoom(m)) return armyRoom(m) <= 0 ? 'The Barracks is full' : `Room for ${armyRoom(m)} more`;
  for (const [r, c] of Object.entries(trainCost(k, n))) { const have = r === 'gold' ? m.gold : m.village.res[r]; if (have < c) return `Not enough ${r}`; }
  return '';
}
export function train(m, k, n, now = Date.now()) {
  if (trainCan(m, k, n)) return false;
  for (const [r, c] of Object.entries(trainCost(k, n))) { if (r === 'gold') m.gold -= c; else m.village.res[r] -= c; }
  const last = m.army.q[m.army.q.length - 1]; if (last && last.k === k) last.n += n; else m.army.q.push({ k, n, start: m.army.q.length ? null : now });
  return true;
}
// move trained troops home; returns how many finished
export function armyTick(m, now = Date.now()) {
  let got = 0; const q = m.army.q;
  while (q.length) { const b = q[0], per = TROOPS[b.k].t * 1000; if (b.start == null) b.start = now;
    const done = Math.min(b.n, Math.floor((now - b.start) / per)); if (done > 0) { m.army.home[b.k] += done; b.n -= done; b.start += done * per; got += done; }
    if (b.n > 0) break; q.shift(); if (q.length) q[0].start = b.start; }
  if (got) m.stats.troops = (m.stats.troops || 0) + got;
  return got;
}
export const trainLeft = (m, now = Date.now()) => m.army.q.reduce((a, b, i) => a + b.n * TROOPS[b.k].t * 1000 - (i === 0 && b.start != null ? now - b.start : 0), 0);
export const trainSpeedCost = (m, now = Date.now()) => m.army.q.length ? SPEEDUP_GEMS(Math.max(0, trainLeft(m, now) / 1000)) : 0;
export function trainSpeed(m, now = Date.now()) {
  const g = trainSpeedCost(m, now); if (!m.army.q.length || m.gems < g) return false; m.gems -= g;
  for (const b of m.army.q) m.army.home[b.k] += b.n; m.stats.troops = (m.stats.troops || 0) + troopsQueued(m); m.army.q = []; return true;
}

// ---------- raids: lords still standing attack your village (or a plot / fort you took from them) on a timer ----------
export const raidOn = (m) => wOpen(m) && m.world.taken > 0;
export const raidCur = (m) => m.world.raid.cur;
export const raidLord = (m) => m.world.raid.cur && LORDS.find(L => L.id === m.world.raid.cur.lord);
export const raidChance = (m) => { const c = m.world.raid.cur; return c ? winChance(defPower(m), c.power) : 0; };
// starts and resolves raids; returns { t: 'incoming' | 'report', ... } or null
export function raidTick(m, now = Date.now(), rnd = Math.random) {
  if (!raidOn(m)) return null; const w = m.world, R = w.raid;
  if (R.cur && w.lords[R.cur.lord]) { R.cur = null; R.next = now + RAID_GAP[0] * 3600e3; }
  if (!R.cur) {
    if (!R.next) { R.next = now + RAID_FIRST; return null; }
    if (now < R.next) return null;
    const Ls = raidLords(m.stage, w.lords); if (!Ls.length) { R.next = now + 3600e3; return null; }
    const L = Ls[Math.floor(rnd() * Ls.length)], mine = worldNodes(m).filter(n => w.own[n.id] === 'you' && (n.t === 'plot' || (n.t === 'fort' && n.lord === L.id)));
    const target = mine.length && rnd() < 0.35 ? mine[Math.floor(rnd() * mine.length)].id : 'village';
    R.cur = { lord: L.id, target, power: raidPower(L, R.strikes[L.id] || 0, target !== 'village'), arrive: now + raidWarn(vLv(m, 'tower')), at: now, seen: false };
    return { t: 'incoming', cur: R.cur };
  }
  if (now < R.cur.arrive) return null;
  const cur = R.cur, L = LORDS.find(x => x.id === cur.lord), chance = winChance(defPower(m), cur.power), won = rnd() < chance;
  return { t: 'report', rep: raidResolve(m, cur, L, won, chance, now, false) };
}
function raidResolve(m, cur, L, won, chance, now, battle) {
  const w = m.world, R = w.raid, rep = { raid: true, lord: L.id, target: cur.target, won, chance, at: now, rw: [], lost: {}, seen: false, battle };
  if (won) { const G = raidReward(L, battle); m.gold += G.gold; m.souls += G.souls; m.village.res.food += G.food; rep.rw = [{ k: 'gold', n: G.gold }, { k: 'souls', n: G.souls }, { k: 'food', n: G.food }];
    if (!battle) for (const k of TROOP_IDS) { const d = Math.round(m.army.home[k] * 0.3 * (1 - chance)); m.army.home[k] -= d; if (d) rep.lost[k] = d; }
    R.won++; m.stats.raidsWon = (m.stats.raidsWon || 0) + 1; }
  else {
    for (const k of TROOP_IDS) { const d = Math.round(m.army.home[k] * RAID_LOSS.troops); m.army.home[k] -= d; if (d) rep.lost[k] = d; }
    if (cur.target === 'village') { rep.stolen = {}; for (const k of VRES) { const d = Math.floor(m.village.res[k] * RAID_LOSS.res); m.village.res[k] -= d; if (d) rep.stolen[k] = d; }
      const g = Math.min(RAID_LOSS.goldCap(L.lv), Math.floor(m.gold * RAID_LOSS.gold)); m.gold -= g; if (g) rep.stolen.gold = g; }
    else { delete w.own[cur.target]; rep.retaken = cur.target; }
    R.lost++; }
  R.strikes[L.id] = (R.strikes[L.id] || 0) + 1; R.cur = null; R.next = now + (RAID_GAP[0] + Math.random() * (RAID_GAP[1] - RAID_GAP[0])) * 3600e3;
  w.reports.unshift(rep); w.reports = w.reports.slice(0, 20); return rep;
}
// the raid battle (play the night defense yourself before the raid arrives): a win stops the raid with double rewards;
// a loss changes nothing, your defenders still meet the raid when it arrives
export function finishRaidBattle(m, won, kills, run = {}, now = Date.now()) {
  m.runs++; m.stats.kills += kills; m.stats.bosses += run.bossKills || 0; m.stats.elites += run.elites || 0; m.stats.goblins += run.goblins || 0;
  const loot = []; if (run.loot && run.loot.gems) { m.gems += run.loot.gems; loot.push({ k: 'gems', n: run.loot.gems }); } if (run.loot && run.loot.gold) { m.gold += run.loot.gold; loot.push({ k: 'gold', n: run.loot.gold }); }
  const cur = m.world.raid.cur; if (!cur) return { won, rw: loot, lord: null };
  const L = LORDS.find(x => x.id === cur.lord);
  if (!won) { m.world.raid.tried = cur.at; return { won, rw: loot, lord: L, arrive: cur.arrive }; }
  const rep = raidResolve(m, cur, L, true, 1, now, true); rep.seen = true; return { won, rw: rep.rw.concat(loot), lord: L };
}
export const lordsBeaten = (m) => Object.values(m.world.lords).filter(Boolean).length;

// ---------- shaman ----------
export const shamanCanLevel = (m) => m.shaman.lv < SHAMAN_MAX_LV && m.gold >= shamanLvCost(m.shaman.lv).gold && m.souls >= shamanLvCost(m.shaman.lv).souls;
export function shamanLevelUp(m) { if (!shamanCanLevel(m)) return false; const c = shamanLvCost(m.shaman.lv); m.gold -= c.gold; m.souls -= c.souls; m.shaman.lv++; return true; }
export const talentSpent = (m, br) => Object.entries(m.shaman.tal).filter(([id]) => !br || TALENTS[id].br === br).reduce((a, [, r]) => a + r, 0);
export const talentFree = (m) => talentPoints(m.shaman.lv) - talentSpent(m);
export function talentCan(m, id) { const T = TALENTS[id], r = m.shaman.tal[id] || 0; if (r >= T.max) return 'Maxed'; if (talentFree(m) <= 0) return 'No points: level up the shaman'; const need = (T.tier - 1) * 3; if (talentSpent(m, T.br) < need) return `Spend ${need} points in this branch first`; return ''; }
export function talentAdd(m, id) { if (talentCan(m, id)) return false; m.shaman.tal[id] = (m.shaman.tal[id] || 0) + 1; return true; }
export function talentReset(m) { if (!talentSpent(m) || m.gems < RESPEC_GEMS) return false; m.gems -= RESPEC_GEMS; m.shaman.tal = {}; return true; }
export const skill2Open = (m, id) => m.shaman.lv >= SKILL2[id].lv;
export function setSkill2(m, id) { if (id && !skill2Open(m, id)) return false; m.shaman.s2 = id; return true; }
export function buyLook(m, kind, id) {
  const T = kind === 'mask' ? MASKS : STAFFS, own = kind === 'mask' ? m.shaman.masks : m.shaman.staffs; if (!T[id]) return false;
  if (!own.includes(id)) { if (m.gems < T[id].gems) return false; m.gems -= T[id].gems; own.push(id); m.stats.buys++; }
  m.shaman[kind] = id; return true;
}
// what a battle needs to know about the shaman
export const shamanOpts = (m) => ({ lv: m.shaman.lv, tal: { ...m.shaman.tal }, s2: m.shaman.s2, mask: m.shaman.mask, staff: m.shaman.staff });
