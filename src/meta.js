// Hollowfire — the player's lasting progress (pure logic + localStorage). Saves must survive every update: only add fields, migrate in load().
import { HEROES, HERO_IDS, SUMMON, MAX_LV, MAX_STARS, lvCost, starNeed, UPGRADES, upCost } from './data.js';

export const META_KEY = 'hollowfire.meta.v1', RUN_KEY = 'hollowfire.run.v1';
export function fresh() {
  return { v: 1, embers: 0, shards: 200, heroes: { bran: { lv: 1, stars: 1, dupes: 0 }, wren: { lv: 1, stars: 1, dupes: 0 } }, pity: 0, pulls: 0,
    ups: {}, team: ['bran', 'wren'], diff: 'normal', best: {}, runs: 0, wins: 0, settings: { sound: true, music: true, gfx: 'high' }, seenHow: false, newHeroes: [] };
}
export function load(store = globalThis.localStorage) {
  let m = null; try { m = JSON.parse(store.getItem(META_KEY)); } catch (e) { m = null; }
  const f = fresh(); if (!m || typeof m !== 'object') return f;
  // fill any missing fields from a fresh save (forward compatible)
  for (const k of Object.keys(f)) if (m[k] === undefined) m[k] = f[k];
  m.settings = Object.assign({}, f.settings, m.settings || {});
  for (const id of Object.keys(m.heroes)) { if (!HEROES[id]) { delete m.heroes[id]; continue; } const h = m.heroes[id]; h.lv = Math.max(1, Math.min(MAX_LV, h.lv | 0 || 1)); h.stars = Math.max(1, Math.min(MAX_STARS, h.stars | 0 || 1)); h.dupes = h.dupes | 0; }
  m.team = (m.team || []).filter(id => m.heroes[id]);
  return m;
}
export function save(m, store = globalThis.localStorage) { try { store.setItem(META_KEY, JSON.stringify(m)); } catch (e) { /* storage full or blocked */ } }

export const teamSize = (m) => 2 + (m.ups.slot3 ? 1 : 0);
export function teamOpts(m) { return m.team.slice(0, teamSize(m)).filter(id => m.heroes[id]).map(id => ({ id, lv: m.heroes[id].lv, stars: m.heroes[id].stars })); }

// ---------- summoning ----------
export function rollOne(m, rnd = Math.random) {
  m.pity++; m.pulls++;
  let rar;
  if (m.pity >= SUMMON.pity) rar = 'SSR';
  else { const r = rnd(); rar = r < SUMMON.rates.SSR ? 'SSR' : r < SUMMON.rates.SSR + SUMMON.rates.SR ? 'SR' : 'R'; }
  if (rar === 'SSR') m.pity = 0;
  const pool = HERO_IDS.filter(id => HEROES[id].rar === rar), id = pool[Math.floor(rnd() * pool.length)];
  const owned = m.heroes[id]; let isNew = false;
  if (!owned) { m.heroes[id] = { lv: 1, stars: 1, dupes: 0 }; isNew = true; if (!m.newHeroes.includes(id)) m.newHeroes.push(id); }
  else owned.dupes++;
  return { id, rar, isNew };
}
export function summon(m, n, rnd) {
  const cost = n >= 10 ? SUMMON.cost10 : SUMMON.cost * n; if (m.shards < cost) return null;
  m.shards -= cost; const out = []; for (let i = 0; i < n; i++) out.push(rollOne(m, rnd)); return out;
}
// ---------- hero growth ----------
export function canLevel(m, id) { const h = m.heroes[id]; return h && h.lv < MAX_LV && m.embers >= lvCost(h.lv); }
export function levelUp(m, id) { if (!canLevel(m, id)) return false; const h = m.heroes[id]; m.embers -= lvCost(h.lv); h.lv++; return true; }
export function canStar(m, id) { const h = m.heroes[id]; return h && h.stars < MAX_STARS && h.dupes >= starNeed(h.stars); }
export function starUp(m, id) { if (!canStar(m, id)) return false; const h = m.heroes[id]; h.dupes -= starNeed(h.stars); h.stars++; return true; }
// ---------- tribe upgrades ----------
export function canUp(m, id) { const lv = m.ups[id] || 0; return lv < UPGRADES[id].max && m.embers >= upCost(id, lv); }
export function buyUp(m, id) { if (!canUp(m, id)) return false; const lv = m.ups[id] || 0; m.embers -= upCost(id, lv); m.ups[id] = lv + 1; return true; }
export function anyAffordable(m) { return Object.keys(UPGRADES).some(id => canUp(m, id)); }
export function heroBadge(m) { return Object.keys(m.heroes).some(id => canStar(m, id)) || m.newHeroes.length > 0; }
