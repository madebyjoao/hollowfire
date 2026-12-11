// Hollowfire — all game data (pure, shared by the game and the balance sim).
import { NEW_HEROES, OLD_TAGS, FACTIONS, ELEMENTS, FACTION_BONUS, MONSTER_EL, EL_WEAK, EL_RESIST } from './heroes2.js';
export const VERSION = '0.17.0';

export const MAP_R = 21;            // forest edge where monsters appear
export const FIRE_R0 = 4.2;         // light radius with an empty fire
export const FIRE_RK = 7.0;         // extra radius at full fuel
export const FUEL_MAX = 100;
export const WOOD_FUEL = 1.5;       // fuel per wood
export const FEED = 10;             // wood per tap on "Feed"

export const DIFFS = {
  easy:   { name: 'Easy',   hp: 0.75, dmg: 0.78, count: 0.8,  drain: 0.75, reward: 0.7 },
  normal: { name: 'Normal', hp: 1.18, dmg: 1.12, count: 1.04, drain: 1.08, reward: 1 },
  hard:   { name: 'Hard',   hp: 1.55, dmg: 1.4,  count: 1.2,  drain: 1.3,  reward: 1.6 },
};

// day / night lengths (seconds)
export const dayLen = (n) => (n === 1 ? 40 : 28);
export const nightLen = (n) => 46 + Math.min(n, 7) * 4;

// ---------- the shaman (player) ----------
export const SHAMAN = { hp: 220, speed: 4.3, dmg: 18, rate: 1.6, range: 6.2, regen: 4, respawn: 6,
  nova: { cd: 13, dmg: 70, r: 3.8, push: 2.2, slow: 2.5 } };

// ---------- buildings (on plots around the fire); models per level are in render.js ----------
export const BUILDINGS = {
  hut:   { name: 'Hut', desc: 'Room for more villagers. They hide inside at night.', cost: [[20, 0], [30, 10], [50, 25]], hp: [140, 220, 320], cap: [2, 3, 4] },
  torch: { name: 'Lantern', desc: 'Spreads light around it. Light burns and slows monsters.', cost: [[12, 0], [20, 8], [32, 20]], hp: [70, 110, 160], light: [3.2, 3.8, 4.4] },
  tower: { name: 'Watchtower', desc: 'An archer shoots monsters in range.', cost: [[30, 0], [35, 15], [55, 35]], hp: [160, 240, 340], dmg: [15, 24, 36], rate: [1.0, 1.2, 1.45], range: [7, 7.6, 8.2] },
  totem: { name: 'Spirit Shrine', desc: 'Chain lightning jumps between monsters.', cost: [[25, 12], [35, 25], [55, 45]], hp: [130, 200, 290], dmg: [30, 46, 66], jumps: [3, 4, 5], every: [2.6, 2.3, 2.0], range: [5.5, 6, 6.5] },
  lodge: { name: 'Lumber Mill', desc: 'Villagers chop faster.', cost: [[25, 0], [30, 10], [45, 25]], hp: [110, 170, 240], chop: [0.3, 0.5, 0.75] },
  well:  { name: 'Ember Well', desc: 'Slowly feeds the fire by itself.', cost: [[40, 20], [45, 35], [60, 55]], hp: [120, 180, 260], fuel: [0.25, 0.45, 0.7] },
};
export const BUILD_ORDER = ['hut', 'torch', 'tower', 'totem', 'lodge', 'well'];
export const PLOTS = (() => {
  const p = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; p.push({ x: Math.cos(a) * 3.8, z: Math.sin(a) * 3.8 }); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.push({ x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2 }); }
  return p;
})();

// ---------- villagers ----------
export const VILLAGER = { hp: 40, speed: 2.3, chop: 2.6, carry: 4 };
export const TREE_WOOD = 20, TREE_REGROW = 70;

// ---------- monsters ----------
// hp, speed, dmg (per hit), rate (hits/s), drain (fuel/s at the fire), souls, r (radius); flags: fly, wreck (prefers buildings), ranged, boss, slam, spawn, raise
export const ENEMIES = {
  spider:  { name: 'Gloom Spider', hp: 34, speed: 3.0, dmg: 5, rate: 1.2, drain: 0.7, souls: 1, r: 0.35, burn: 1 },
  husk:    { name: 'Ghoul', hp: 110, speed: 1.6, dmg: 12, rate: 0.9, drain: 1.4, souls: 2, r: 0.45, burn: 1 },
  rogue:   { name: 'Bone Stalker', hp: 75, speed: 3.2, dmg: 9, rate: 1.4, drain: 1.2, souls: 2, r: 0.4, burn: 1 },
  caster:  { name: 'Grave Caster', hp: 95, speed: 1.7, dmg: 13, rate: 0.6, drain: 1.5, souls: 3, r: 0.45, burn: 1, ranged: 5 },
  shade:   { name: 'Shade', hp: 62, speed: 2.5, dmg: 0, rate: 0, drain: 2.6, souls: 3, r: 0.45, burn: 2, fly: true },
  wolf:    { name: 'Dire Wolf', hp: 150, speed: 3.7, dmg: 14, rate: 1.1, drain: 2, souls: 4, r: 0.55, burn: 0.8 },
  brute:   { name: 'Bone Brute', hp: 480, speed: 1.25, dmg: 28, rate: 0.8, drain: 4, souls: 8, r: 0.7, burn: 0.6, wreck: true },
  fiend:   { name: 'Hollow Fiend', hp: 300, speed: 1.6, dmg: 18, rate: 0.6, drain: 3, souls: 6, r: 0.8, burn: 0.6, ranged: 4.4 },
  colossus:{ name: 'Bone Colossus', hp: 2300, speed: 1.0, dmg: 55, rate: 0.5, drain: 10, souls: 60, r: 1.2, burn: 0.3, boss: true, slam: 2.2, wreck: true },
  necro:   { name: 'The Pale Necromancer', hp: 2600, speed: 1.1, dmg: 26, rate: 0.7, drain: 10, souls: 80, r: 0.8, burn: 0.3, boss: true, ranged: 5.5, raise: 7 },
  frost:   { name: 'Frostfang Golem', hp: 3800, speed: 0.95, dmg: 60, rate: 0.5, drain: 12, souls: 100, r: 1.3, burn: 0.3, boss: true, slam: 2.6, chill: true, wreck: true },
  warlord: { name: 'Warlord', hp: 2700, speed: 1.15, dmg: 50, rate: 0.7, drain: 10, souls: 120, r: 0.9, burn: 0.3, boss: true, slam: 2.0, wreck: true },
  knight:  { name: 'Grave Knight', hp: 260, speed: 1.5, dmg: 20, rate: 0.8, drain: 2.5, souls: 5, r: 0.55, burn: 0.7, armor: 0.45 },
  hag:     { name: 'Bog Hag', hp: 140, speed: 1.8, dmg: 10, rate: 0.7, drain: 1.6, souls: 5, r: 0.45, burn: 1, ranged: 4.5, heal: 4 },
  abom:    { name: 'The Abomination', hp: 5200, speed: 1.0, dmg: 65, rate: 0.55, drain: 14, souls: 160, r: 1.3, burn: 0.3, boss: true, slam: 2.6, wreck: true, enrage: 0.5 },
  lich:    { name: 'The Lich King', hp: 4600, speed: 1.05, dmg: 30, rate: 0.7, drain: 12, souls: 180, r: 0.9, burn: 0.3, boss: true, ranged: 6, raise: 8, raiseType: 'knight' },
  goblin:  { name: 'Treasure Goblin', hp: 230, speed: 3.6, dmg: 0, rate: 0, drain: 0, souls: 10, r: 0.45, burn: 0.5, thief: true },
  // chapter 5 (v0.12): fire monsters. blast: explodes on death; splash: its fireballs hit everyone close by
  cinder:  { name: 'Cinder Imp', hp: 70, speed: 3.4, dmg: 8, rate: 1.3, drain: 1.4, souls: 2, r: 0.4, burn: 0.5, blast: 1.7 },
  pyro:    { name: 'Ember Witch', hp: 130, speed: 1.8, dmg: 14, rate: 0.6, drain: 1.8, souls: 5, r: 0.45, burn: 0.8, ranged: 5, splash: 1.3 },
  magma:   { name: 'Magma Brute', hp: 560, speed: 1.2, dmg: 30, rate: 0.75, drain: 4.5, souls: 9, r: 0.75, burn: 0.5, wreck: true, armor: 0.25 },
  titan:   { name: 'The Magma Titan', hp: 6000, speed: 0.95, dmg: 70, rate: 0.5, drain: 15, souls: 200, r: 1.4, burn: 0.25, boss: true, slam: 2.8, wreck: true, enrage: 0.4 },
  cking:   { name: 'The Cinder King', hp: 5400, speed: 1.1, dmg: 55, rate: 0.65, drain: 14, souls: 220, r: 1.0, burn: 0.25, boss: true, slam: 2.2, raise: 6, raiseType: 'cinder', enrage: 0.5 },
  brood:   { name: 'Brood Mother', hp: 4200, speed: 1.05, dmg: 45, rate: 0.6, drain: 14, souls: 150, r: 1.5, burn: 0.3, boss: true, spawn: 6 },
};
export const LIGHT_DPS = 3, LIGHT_SLOW = 0.68;
// elites: tougher glowing monsters that drop gems; the treasure goblin runs around the camp and escapes after a while
export const ELITE = { hp: 4, dmg: 1.5, r: 1.3, souls: 5, gems: 3 };
export const GOBLIN = { life: 24, gems: 15, gold: 200 };
export const eliteCount = (mode, night, diff) => mode === 'rush' ? 1 : mode === 'endless' ? Math.min(4, 1 + Math.floor(night / 5)) : night < 2 ? 0 : 1 + (night >= 4 ? 1 : 0) + (diff === 'hard' ? 1 : 0);

// ---------- dawn blessings: after each night (and at the start) pick 1 of 3 ----------
// k: effect id handled by the sim; v: amount; max: how many times it can be taken in a run
export const BLESSINGS = {
  kindling: { name: 'Kindling Cache', desc: '+40 wood now', icon: 'wood', max: 9 },
  souls:    { name: 'Soul Harvest', desc: '+15 souls now', icon: 'soul', max: 9 },
  roots:    { name: 'Deep Roots', desc: '+20 max fuel and +20 fuel', icon: 'fire', max: 3 },
  bright:   { name: 'Bright Flame', desc: 'The fire\'s light reaches further', icon: 'fire', max: 3 },
  slow:     { name: 'Slow Burn', desc: 'The fire burns 20% slower', icon: 'fire', max: 3 },
  bolts:    { name: 'Skull Bolts', desc: 'Shaman deals +30% damage', icon: 'shaman', max: 5 },
  haste:    { name: 'Swift Spirit', desc: 'Shaman attacks 25% faster', icon: 'shaman', max: 4 },
  ring:     { name: 'Wide Ring', desc: 'Spirit Ring: +40% damage, 20% shorter cooldown', icon: 'shaman', max: 3 },
  valor:    { name: 'Valor', desc: 'Heroes deal +20% damage', icon: 'hero', max: 5 },
  vigor:    { name: 'Vigor', desc: 'Heroes get +25% health and are healed', icon: 'hero', max: 4 },
  archers:  { name: 'Eagle Eyes', desc: 'Watchtowers: +35% damage, +1 range', icon: 'tower', max: 4 },
  storm:    { name: 'Storm Shrines', desc: 'Spirit Shrines: +1 jump, +25% damage', icon: 'totem', max: 4 },
  lanterns: { name: 'Bright Lanterns', desc: 'Lanterns light 25% wider, all light burns 30% more', icon: 'torch', max: 3 },
  masons:   { name: 'Master Masons', desc: 'Buildings: +30% health, cost 20% less', icon: 'hut', max: 2 },
  woodsmen: { name: 'Woodsmen', desc: '+30% chopping speed and 1 new villager', icon: 'lodge', max: 3 },
  bounty:   { name: 'Bounty', desc: '+25% gold from this battle', icon: 'gold', max: 4 },
};

// ---------- extra modes ----------
// Endless: night j plays like the last night of stage 1 + 2 (j - 1) (stage 30 from night 16, then +12% a night); bosses every 5 nights.
export const endlessStage = (j) => Math.min(30, 1 + (j - 1) * 2);   // endless stays on chapters 1-3 (then +12% a night)
export const endlessK = (j) => j > 15 ? Math.pow(1.12, j - 15) : 1;
export const RUSH_K = 1.6;
export const endlessBoss = (j) => j % 5 === 0 ? RUSH[(j / 5 - 1) % RUSH.length].bosses : null;
// Boss rush: 8 rounds, each a boss fight with a few minions, scaled like the given stage
export const RUSH = [
  { stage: 5, bosses: ['colossus'] }, { stage: 9, bosses: ['necro'] }, { stage: 13, bosses: ['brood'] }, { stage: 17, bosses: ['frost'] },
  { stage: 21, bosses: ['colossus', 'necro'] }, { stage: 24, bosses: ['brood', 'frost'] }, { stage: 27, bosses: ['necro', 'frost'] }, { stage: 30, bosses: ['colossus', 'brood', 'frost'] },
];
export const MODE_UNLOCK = { endless: 6, rush: 11, weekly: 11, daily: 6, tower: 10, arena: 12, conquest: 9 };   // campaign stage reached

// ---------- campaign: 3 chapters x 10 stages ----------
export const CHAPTERS = [
  { name: 'Hollow Wood', theme: 'wood', pool: ['spider', 'husk', 'shade', 'brute', 'fiend'], bosses: { 5: ['colossus'], 10: ['brood'] } },
  { name: 'Bone Marsh', theme: 'marsh', pool: ['spider', 'husk', 'rogue', 'caster', 'shade', 'wolf', 'brute'], bosses: { 5: ['necro'], 10: ['necro', 'colossus'] } },
  { name: 'Frostfang', theme: 'frost', pool: ['wolf', 'rogue', 'caster', 'husk', 'shade', 'brute', 'fiend'], bosses: { 5: ['frost'], 10: ['frost', 'necro'] } },
  { name: 'Gravemoor', theme: 'grave', pool: ['rogue', 'caster', 'shade', 'knight', 'hag', 'wolf', 'brute', 'fiend'], bosses: { 5: ['abom'], 10: ['lich', 'abom'] } },
  { name: 'Cinderpeak', theme: 'ember', pool: ['cinder', 'pyro', 'magma', 'knight', 'wolf', 'rogue', 'fiend', 'brute'], bosses: { 5: ['titan'], 10: ['cking', 'titan'] } },
];
export const STAGES = CHAPTERS.length * 10;
const STAGES_N = 50;
const NIGHTS_BY_K = [0, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7];
// hero balance (v0.13.1): bk scales a hero's base health, damage and skill numbers so heroes of one rarity are equal at the same level and stars;
// pk makes Power match real fight value. Both come from tools/sim_pk.mjs (see BRIEF).
// growth per stage; from chapter 4 (stage 31+) it slows so the endgame stays reachable, and slows again in chapter 5 (41+)
export const grow = (n, a, b, c = b) => n <= 30 ? Math.pow(a, n - 1) : n <= 40 ? Math.pow(a, 29) * Math.pow(b, n - 30) : Math.pow(a, 29) * Math.pow(b, 10) * Math.pow(c, n - 40);
export function stageInfo(n) {
  const c = Math.ceil(n / 10), k = (n - 1) % 10 + 1, C = CHAPTERS[c - 1];
  return { n, c, k, chapter: C, name: `${c}-${k}`, nights: NIGHTS_BY_K[k], boss: C.bosses[k] || null,
    hpK: grow(n, 1.075, 1.05, 1.065), dmgK: grow(n, 1.05, 1.035, 1.04), countK: Math.min(1.35, 1 + 0.012 * (n - 1)), theme: C.theme };
}
// night j of stage n: a threat budget shared between the chapter's monsters (cost = how dangerous one is)
export const THREAT = { spider: 1, husk: 2.5, rogue: 2, caster: 3, shade: 2.5, wolf: 4, brute: 10, fiend: 8, knight: 5, hag: 4, cinder: 2, pyro: 4.5, magma: 11 };
const UNLOCK = { spider: 0, husk: 0, rogue: 0, caster: 1.5, shade: 2, wolf: 2, brute: 3, fiend: 4, knight: 0, hag: 1.5, cinder: 0, pyro: 1.2, magma: 2.5 };
const SHARES = [
  { spider: 0.4, husk: 0.3, shade: 0.15, brute: 0.1, fiend: 0.05 },
  { spider: 0.2, husk: 0.2, rogue: 0.2, caster: 0.1, shade: 0.1, wolf: 0.1, brute: 0.1 },
  { wolf: 0.2, rogue: 0.2, caster: 0.15, husk: 0.15, shade: 0.1, brute: 0.1, fiend: 0.1 },
  { knight: 0.22, rogue: 0.14, shade: 0.12, hag: 0.1, caster: 0.1, wolf: 0.1, brute: 0.12, fiend: 0.1 },
  { cinder: 0.24, pyro: 0.14, magma: 0.14, knight: 0.14, wolf: 0.1, rogue: 0.08, fiend: 0.08, brute: 0.08 },
];
const WINDOW = { cinder: [0, 0.8], pyro: [0.15, 0.8], magma: [0.3, 0.8], knight: [0.05, 0.8], hag: [0.2, 0.8], spider: [0, 0.75], husk: [0.1, 0.8], rogue: [0.05, 0.75], caster: [0.2, 0.8], shade: [0.2, 0.85], wolf: [0.15, 0.8], brute: [0.35, 0.8], fiend: [0.25, 0.85] };
export function wavePlan(n, j) {
  const I = stageInfo(n), t = j + (I.k - 1) * 0.1 + (I.c - 1) * 0.2, B = (14 + 24 * t) * I.countK, g = [];
  const sh = Object.entries(SHARES[I.c - 1]).filter(([k]) => t >= UNLOCK[k]), tot = sh.reduce((a, [, v]) => a + v, 0);
  for (const [type, v] of sh) { const cnt = Math.round(B * v / tot / THREAT[type]); if (cnt >= 1) g.push({ type, n: cnt, t0: WINDOW[type][0], t1: WINDOW[type][1] }); }
  if (I.boss && j === I.nights) I.boss.forEach((b, i) => g.push({ type: b, n: 1, t0: 0.3 + i * 0.15, t1: 0.3 + i * 0.15 }));
  return g;
}

// ---------- heroes ----------
export const RARITY = { R: { name: 'R', color: '#5aa8ff' }, SR: { name: 'SR', color: '#c070ff' }, SSR: { name: 'SSR', color: '#ffc63a' } };
// role: melee | ranged | healer | mage | tank | summoner
export const HEROES = {
  bran:    { name: 'Bran', title: 'the Woodsman', rar: 'R', role: 'melee', bk: 0.87, pk: 1.02, hp: 420, dmg: 24, rate: 1.1, range: 1.5, speed: 3.4, cleave: 1.3,
             skill: { id: 'whirl', name: 'Timber Whirl', desc: 'Spins his axe, hitting everything close for 2.2x damage.', cd: 9, k: 2.2, r: 2.3 } },
  wren:    { name: 'Wren', title: 'the Ranger', rar: 'R', role: 'ranged', bk: 1.2, pk: 0.95, hp: 220, dmg: 19, rate: 1.3, range: 7, speed: 3.8,
             skill: { id: 'volley', name: 'Volley', desc: 'Looses 5 arrows at once.', cd: 8, n: 5 } },
  sly:     { name: 'Sly', title: 'the Cutpurse', rar: 'R', role: 'melee', bk: 0.92, pk: 1.06, hp: 260, dmg: 12, rate: 2.4, range: 1.3, speed: 4.2, crit: 0.25,
             skill: { id: 'step', name: 'Shadow Step', desc: 'Vanishes and strikes the weakest monster in reach for 5x damage.', cd: 7, k: 5 } },
  garrick: { name: 'Garrick', title: 'Shieldbearer', rar: 'R', role: 'tank', bk: 0.89, pk: 0.94, hp: 700, dmg: 18, rate: 1.0, range: 1.5, speed: 3.2, cleave: 1.0,
             skill: { id: 'wall', name: 'Shield Wall', desc: 'Bashes monsters nearby for 1.2x, slows and taunts them, and takes 40% less damage for 3 s.', cd: 11, r: 3.5, dur: 3, cut: 0.4, k: 1.2 } },
  grub:    { name: 'Grub', title: 'the Orc Raider', rar: 'R', role: 'melee', bk: 0.86, pk: 1.07, hp: 470, dmg: 20, rate: 1.15, range: 1.5, speed: 3.6, cleave: 1.0,
             skill: { id: 'rage', name: 'Blood Rage', desc: 'Roars and attacks 80% faster for 5 s.', cd: 10, k: 0.8, dur: 5 } },
  mira:    { name: 'Mira', title: 'the Cleric', rar: 'SR', role: 'healer', bk: 1.68, pk: 1.07, hp: 270, dmg: 13, rate: 1.0, range: 6, speed: 3.6, heal: 28,
             skill: { id: 'bless', name: 'Blessing', desc: 'Heals everyone nearby and feeds the fire 4 fuel.', cd: 14, heal: 60, fuel: 4, r: 4 } },
  sable:   { name: 'Sable', title: 'the Hexer', rar: 'SR', role: 'mage', bk: 1.97, pk: 0.9, hp: 220, dmg: 17, rate: 0.9, range: 6.5, speed: 3.5, splash: 1.3,
             skill: { id: 'hex', name: 'Withering Hex', desc: 'Curses an area: monsters are slowed 45% and take 30% more damage.', cd: 11, r: 3, dur: 4.5 } },
  corvin:  { name: 'Corvin', title: 'Deadeye', rar: 'SR', role: 'ranged', bk: 0.96, pk: 1.28, hp: 230, dmg: 42, rate: 0.6, range: 9, speed: 3.6, pierce: true,
             skill: { id: 'deadeye', name: 'Deadeye', desc: 'A charged bolt that hits the toughest monster for 6x damage.', cd: 9, k: 6 } },
  thorne:  { name: 'Thorne', title: 'the Bramble Knight', rar: 'SR', role: 'melee', bk: 1.03, pk: 1.07, hp: 520, dmg: 18, rate: 1.0, range: 1.5, speed: 3.3, cleave: 1.1, poison: 8,
             skill: { id: 'bramble', name: 'Bramble Field', desc: 'Thorns spring up: monsters in them are slowed and poisoned.', cd: 11, r: 2.8, dur: 5, dps: 22 } },
  elder:   { name: 'Elder Vael', title: 'the Lorekeeper', rar: 'SR', role: 'mage', bk: 1.77, pk: 0.94, hp: 240, dmg: 16, rate: 1.0, range: 6.5, speed: 3.4, splash: 0.9,
             skill: { id: 'lore', name: 'Old Lore', desc: 'All heroes and the shaman attack 40% faster for 5 s.', cd: 14, k: 0.4, dur: 5 } },
  tusk:    { name: 'Tusk', title: 'the Orc Brute', rar: 'SR', role: 'tank', bk: 1.0, pk: 0.85, hp: 780, dmg: 24, rate: 0.8, range: 1.8, speed: 3.1, cleave: 1.4,
             skill: { id: 'quake', name: 'Ground Slam', desc: 'Slams the ground: monsters nearby take 2.5x damage and are stunned for 1.5 s (bosses less).', cd: 11, k: 2.5, r: 3, dur: 1.5 } },
  hayate:  { name: 'Hayate', title: 'the Shadow Ninja', rar: 'SR', role: 'melee', bk: 0.73, pk: 1.33, hp: 300, dmg: 14, rate: 2.3, range: 1.4, speed: 4.6, crit: 0.3,
             skill: { id: 'shuriken', name: 'Shuriken Storm', desc: 'Throws 6 shuriken at different monsters for 2.2x damage each.', cd: 8, n: 6, k: 2.2, r: 7 } },
  talon:   { name: 'Talon', title: 'the Sky Blade', rar: 'SR', role: 'melee', bk: 1.1, pk: 0.87, hp: 430, dmg: 21, rate: 1.3, range: 1.5, speed: 4.2, cleave: 1.0,
             skill: { id: 'dive', name: 'Sky Dive', desc: 'Dashes through a line of monsters, cutting each one for 3x damage.', cd: 9, k: 3, len: 6, w: 1.0 } },
  kael:    { name: 'Kael', title: 'the Black Knight', rar: 'SSR', role: 'tank', bk: 0.99, pk: 0.8, hp: 980, dmg: 32, rate: 0.9, range: 1.7, speed: 3.2, cleave: 1.3,
             skill: { id: 'oath', name: 'Grave Oath', desc: 'Strikes monsters nearby for 2x, slows and taunts them, and takes half damage for 4 s.', cd: 10, r: 4.5, dur: 4, cut: 0.5, k: 2 } },
  ember:   { name: 'Ember', title: 'the Pyre Mage', rar: 'SSR', role: 'mage', bk: 1.47, pk: 1.14, hp: 240, dmg: 22, rate: 1.0, range: 7, speed: 3.6, splash: 1.0, burn: 6,
             skill: { id: 'meteor', name: 'Cinder Meteor', desc: 'Drops a meteor on the thickest crowd for 7x damage.', cd: 12, k: 7, r: 2.6 } },
  seraph:  { name: 'Seraph', title: 'the Dawn Paladin', rar: 'SSR', role: 'tank', bk: 1.05, pk: 0.86, hp: 820, dmg: 26, rate: 1.0, range: 1.6, speed: 3.3, cleave: 1.2, aura: 6,
             skill: { id: 'holy', name: 'Holy Light', desc: 'Heals every ally 30% and burns monsters nearby for 2x damage (undead 4x).', cd: 11, k: 4, r: 4.2, heal: 0.3 } },
  fenrir:  { name: 'Fenrir', title: 'the Moon Wolf', rar: 'SSR', role: 'melee', bk: 0.6, pk: 1.2, hp: 620, dmg: 30, rate: 1.6, range: 1.5, speed: 4.4, cleave: 0.9, steal: 0.2,
             skill: { id: 'leap', name: 'Savage Leap', desc: 'Leaps onto the monster closest to the fire and mauls everything around it for 3.5x.', cd: 8, k: 3.5, r: 2.4 } },
  mordra:  { name: 'Mordra', title: 'the Necromancer', rar: 'SSR', role: 'summoner', bk: 1.74, pk: 1.07, hp: 260, dmg: 18, rate: 1.0, range: 6.5, speed: 3.5,
             skill: { id: 'raise', name: 'Raise Dead', desc: 'Raises 3 skeletons that fight for you for 12 s.', cd: 16, n: 3, dur: 12, hp: 130, dmg: 13 } },
  vex:     { name: 'Vex', title: 'the Hellborn', rar: 'SSR', role: 'mage', bk: 1.61, pk: 1.15, hp: 250, dmg: 17, rate: 1.1, range: 7, speed: 3.7, bounce: 1,
             skill: { id: 'hellfire', name: 'Hellfire Rain', desc: 'Six fire strikes fall on monsters in the light for 2x damage each.', cd: 13, n: 6, k: 2 } },
  varn:    { name: 'Count Varn', title: 'the Vampire Lord', rar: 'SSR', role: 'melee', bk: 0.82, pk: 0.98, hp: 640, dmg: 29, rate: 1.4, range: 1.5, speed: 4.0, cleave: 0.9, steal: 0.25,
             skill: { id: 'drain', name: 'Blood Feast', desc: 'Drains every monster nearby for 2.5x damage and shares half of it as healing with heroes and the shaman.', cd: 11, k: 2.5, r: 4 } },
  ulric:   { name: 'Ulric', title: 'the Cursed Hunter', rar: 'SSR', role: 'melee', bk: 0.85, pk: 0.98, hp: 700, dmg: 28, rate: 1.3, range: 1.5, speed: 4.1, cleave: 1.1,
             skill: { id: 'moon', name: 'Moon Curse', desc: 'Turns into a beast for 8 s: grows, heals 25%, deals 60% more damage, attacks 30% faster and steals life.', cd: 16, dur: 8, k: 0.6, rate: 0.3, heal: 0.25, steal: 0.15 } },
};
// v0.14: the 50 new heroes, and a faction + element for every hero (src/heroes2.js)
Object.assign(HEROES, NEW_HEROES);
for (const [id, [faction, el]] of Object.entries(OLD_TAGS)) Object.assign(HEROES[id], { faction, el });
export const HERO_IDS = Object.keys(HEROES);
export { FACTIONS, ELEMENTS, FACTION_BONUS, MONSTER_EL, EL_WEAK, EL_RESIST };
// rarity bonus: SR/SSR heroes fight with this much more health and damage (v0.12: it was only counted in Power before)
export const RAR_BATTLE = { R: 1, SR: 1.12, SSR: 1.25 };
// role traits (v0.12): passive, not part of Power. Tanks draw monsters and take less damage; melee hits harder and heals a little
export const ROLE_TRAIT = {
  tank: { guard: 0.45, cut: 0.2, thorns: 0.5, name: 'Guard', desc: 'Monsters nearby prefer to attack this hero, who takes 20% less damage and hits back for half of every blow.' },
  melee: { dmg: 0.15, steal: 0.06, name: 'Fury', desc: '+15% damage and heals 6% of the damage dealt.' },
  ranged: {}, mage: {}, healer: {}, summoner: {},
};
export const HERO_RESPAWN = 10;
export const MAX_LV = 60, MAX_STARS = 6;
export const STAR_COST = [0, 10, 20, 40, 80, 120];          // shards to go from stars s to s+1 (index s)
export const DUPE_SHARDS = { R: 10, SR: 15, SSR: 25 };
export const heroMul = (lv = 1, stars = 1) => (1 + 0.075 * (lv - 1)) * (1 + 0.18 * (stars - 1));
export const lvCost = (lv) => Math.round(40 + 18 * Math.pow(lv, 1.45));   // gold from lv to lv+1
export const UNDEAD = new Set(['husk', 'rogue', 'caster', 'brute', 'colossus', 'necro', 'shade']);

// ---------- gear ----------
export const GEAR_RAR = ['C', 'R', 'E', 'L', 'M'];
export const GEAR_RNAME = { C: 'Common', R: 'Rare', E: 'Epic', L: 'Legendary', M: 'Mythic' };
export const GEAR_RCOL = { C: '#9aa6b8', R: '#4aa3ff', E: '#b46bff', L: '#ffb020', M: '#ff4a6a' };
export const GEAR_MAXLV = { C: 10, R: 15, E: 20, L: 30, M: 40 };
export const GEAR_SLOTS = {
  weapon: { name: 'Weapon', main: 'dmg', vals: { C: 8, R: 15, E: 25, L: 40, M: 60 }, names: ['Rusted Blade', 'Hunter Steel', 'Moonsilver Edge', 'Hollowfire Fang', 'Eclipse Reaver'] },
  armor:  { name: 'Armor', main: 'hp', vals: { C: 10, R: 18, E: 30, L: 48, M: 70 }, names: ['Patched Leather', 'Ringmail', 'Warden Plate', 'Spiritbark Mail', 'Starforged Aegis'] },
  helm:   { name: 'Shield', main: 'hp', vals: { C: 6, R: 11, E: 18, L: 28, M: 40 }, sub: 'dmg', subv: { C: 3, R: 6, E: 10, L: 15, M: 22 }, names: ['Plank Shield', 'Iron Buckler', 'Warden Kite', 'Spiritbark Ward', 'Aegis of Ash'] },
  charm:  { name: 'Charm', main: 'rate', vals: { C: 4, R: 7, E: 11, L: 16, M: 22 }, sub: 'cd', subv: { C: 3, R: 5, E: 8, L: 12, M: 16 }, names: ['Bone Charm', 'Ember Ring', 'Wisp Locket', 'Heart of the Hollow', 'Eye of Night'] },
};
export const gearLvCost = (lv) => ({ gold: Math.round(120 * Math.pow(lv, 1.35)), stones: 2 + Math.floor(lv * 1.2) });
export function gearStats(g) {
  const S = GEAR_SLOTS[g.slot], k = 1 + 0.08 * (g.lv - 1), o = { dmg: 0, hp: 0, rate: 0, cd: 0 };
  o[S.main] += S.vals[g.rar] * k; if (S.sub) o[S.sub] += S.subv[g.rar] * k; return o;
}

// ---------- summoning ----------
export const SUMMON = { gems: 300, gems10: 2700, rates: { R: 0.62, SR: 0.31, SSR: 0.07 }, pity: 30 };

// ---------- power ----------
// hero awakening (v0.12): past max stars; each level +8% health and damage; level 1 upgrades the skill (stronger, 20% shorter cooldown), level 3 again
export const AWAKEN = { max: 3, shards: [80, 120, 160], gold: [100000, 200000, 400000], stat: 0.08, skill: [1, 1.3, 1.3, 1.56], cd: [1, 0.8, 0.8, 0.8] };
export const awakenK = (aw = 0) => 1 + AWAKEN.stat * aw;
export function heroPower(id, lv, stars, gm = { dmg: 0, hp: 0, rate: 0 }, aw = 0) {
  const D = HEROES[id], m = heroMul(lv, stars) * (D.bk || 1) * awakenK(aw) * (aw ? 1 + 0.06 * (aw >= 3 ? 2 : 1) : 1);
  // D.pk (v0.13.1): per-hero factor from tools/sim_heroes.mjs so Power matches real fight value (splash, burn, bounce, skills, role traits)
  return Math.round((D.hp * m * (1 + gm.hp / 100) * 0.35 + D.dmg * m * (1 + gm.dmg / 100) * D.rate * (1 + gm.rate / 100) * 9) * RAR_BATTLE[D.rar] * (D.pk || 1));
}
export const recPower = (n) => { const k = (n - 1) % 10 + 1; return Math.round(600 * grow(n, 1.115, 1.07, 1.055) * (k === 10 ? 1.4 : k === 5 ? 1.1 : 1) / 10) * 10; };

// ---------- tribe upgrades (permanent, gold) ----------
export const UPGRADES = {
  roots:   { name: 'Deep Roots', desc: '+10 max fuel', max: 5, base: 600, grow: 1.7 },
  kindle:  { name: 'Kindling', desc: '+15 starting wood', max: 5, base: 400, grow: 1.6 },
  kin:     { name: 'Kinfolk', desc: '+1 starting villager', max: 3, base: 1200, grow: 2.2 },
  mastery: { name: 'Spirit Mastery', desc: '+10% shaman damage', max: 10, base: 500, grow: 1.45 },
  axes:    { name: 'Sharp Axes', desc: '+8% chopping speed', max: 5, base: 450, grow: 1.6 },
  wards:   { name: 'Hearth Wards', desc: '+12% building health', max: 5, base: 450, grow: 1.6 },
  slot3:   { name: 'Third Hero', desc: 'Bring a third hero', max: 1, base: 6000, grow: 1 },
};
export const upCost = (id, lv) => Math.round(UPGRADES[id].base * Math.pow(UPGRADES[id].grow, lv) / 10) * 10;

// ---------- stage rewards ----------
export const WIN_GEMS = { easy: 15, normal: 30, hard: 50 };
export function stageReward(n, diff, won, nightsDone, nights, firstClear, stars) {
  const k = DIFFS[diff].reward, part = won ? 1 : 0.35 * nightsDone / nights;
  const r = { gold: Math.round((150 + 40 * n) * k * part / 5) * 5, stones: Math.round((3 + n * 0.4) * k * part), passXp: won ? 20 + 2 * n : 5, gems: 0, scrolls: 0, gear: 0, souls: Math.round((won ? 4 + n / 2 : 1 + n / 5) * k), ...runResources(n, k, won ? 1 : 0.5 * nightsDone / nights) };
  if (won) r.gems = WIN_GEMS[diff] + (stars >= 3 ? 10 : 0);
  if (won && firstClear) { r.gems += stageInfo(n).boss ? 120 : 40; if (stageInfo(n).k === 10) r.scrolls = 2; }
  if (won && firstClear && diff === 'hard') r.gems += 60;
  if (won) r.gear = 1 + (stars >= 3 ? 1 : 0);
  return r;
}

// endless: per night survived; record bonus for nights past the best. rush: per boss round cleared, bonus the first time a round is cleared
export function endlessReward(nights, best) {
  return { souls: 3 * nights, ...runResources(Math.min(30, 1 + 2 * nights), 0.25 * nights, 1), gold: Math.round((100 * nights + 12 * nights * (nights + 1)) / 5) * 5, gems: 8 * nights + 20 * Math.max(0, nights - best), stones: 2 * nights, passXp: 5 * nights, scrolls: nights >= 20 && best < 20 ? 2 : 0, gear: Math.floor(nights / 6) };
}
export function rushReward(rounds, best) {
  return { souls: 8 * rounds, ...runResources(20, 0.6 * rounds, 1), gold: 500 * rounds + 60 * rounds * rounds, gems: 30 * rounds + 60 * Math.max(0, rounds - best), stones: 6 * rounds, passXp: 12 * rounds, scrolls: rounds >= 8 && best < 8 ? 3 : 0, gear: Math.floor(rounds / 2) };
}

// ---------- village (outside runs): buildings level up on real-time timers ----------
// c: cost to go from level L to L+1 is c * g^L (L = 0 builds it); t: seconds = t0 * tg^L (capped); unlock: Keep level needed to build;
// cap: 'keep' = can't pass the Keep's level, 'keep2' = up to twice the Keep's level; ups: Tribe upgrade keys this building sets for runs
export const VRES = ['wood', 'stone', 'food'];
export const VB = {
  keep:     { name: 'Keep', desc: 'The heart of your village. Its level limits every other building and unlocks new ones. Heroes +2% health and damage per level.', max: 10, c: { wood: 300, stone: 220, food: 150 }, g: 1.75, t0: 120, tg: 2.0, unlock: 0 },
  lumber:   { name: 'Lumber Camp', desc: 'Produces wood.', max: 15, c: { wood: 50, stone: 40, food: 20 }, g: 1.5, t0: 20, tg: 1.65, unlock: 1, cap: 'keep2', prod: 'wood' },
  quarry:   { name: 'Quarry', desc: 'Produces stone.', max: 15, c: { wood: 60, stone: 30, food: 20 }, g: 1.5, t0: 20, tg: 1.65, unlock: 1, cap: 'keep2', prod: 'stone' },
  farm:     { name: 'Farm', desc: 'Produces food.', max: 15, c: { wood: 60, stone: 40, food: 10 }, g: 1.5, t0: 20, tg: 1.65, unlock: 1, cap: 'keep2', prod: 'food' },
  store:    { name: 'Storehouse', desc: 'Holds wood, stone and food. Production stops when it is full.', max: 15, c: { wood: 90, stone: 80, food: 0 }, g: 1.55, t0: 30, tg: 1.6, unlock: 1, cap: 'keep2' },
  market:   { name: 'Market', desc: 'Earns gold while you are away. Pays more as you clear more of the campaign.', max: 10, c: { wood: 120, stone: 100, food: 60 }, g: 1.55, t0: 40, tg: 1.7, unlock: 1, cap: 'keep', prod: 'gold' },
  forge:    { name: 'Forge', desc: 'Makes forge stones while you are away. Tap Open for the Armory.', max: 10, c: { wood: 150, stone: 150, food: 0 }, g: 1.6, t0: 40, tg: 1.7, unlock: 1, cap: 'keep', prod: 'stones', open: 'armory' },
  altar:    { name: 'Spirit Altar', desc: 'Slowly grows summon scrolls. Tap Open to summon heroes.', max: 5, c: { wood: 200, stone: 300, food: 100 }, g: 2.0, t0: 90, tg: 2.2, unlock: 1, cap: 'keep', prod: 'scrolls', open: 'summon' },
  tavern:   { name: 'Tavern', desc: 'Your heroes rest here. Each level makes hero level-ups 3% cheaper. Tap Open for your heroes.', max: 10, c: { wood: 100, stone: 60, food: 80 }, g: 1.6, t0: 40, tg: 1.7, unlock: 1, cap: 'keep', open: 'heroes' },
  hearth:   { name: 'Hearth', desc: 'Battles start with +10 max fuel and +15 wood per level.', max: 5, c: { wood: 150, stone: 80, food: 50, gold: 400 }, g: 1.7, t0: 60, tg: 1.9, unlock: 2, cap: 'keep', ups: ['roots', 'kindle'] },
  workshop: { name: 'Workshop', desc: 'In battles villagers chop 8% faster and buildings get 12% more health per level.', max: 5, c: { wood: 200, stone: 150, food: 0, gold: 450 }, g: 1.6, t0: 60, tg: 1.9, unlock: 2, cap: 'keep', ups: ['axes', 'wards'] },
  longhouse:{ name: 'Longhouse', desc: 'Battles start with 1 more villager per level.', max: 3, c: { wood: 300, stone: 200, food: 200, gold: 1200 }, g: 2.2, t0: 300, tg: 2.4, unlock: 3, cap: 'keep', ups: ['kin'] },
  shrine:   { name: 'Shrine of Spirits', desc: 'The shaman deals 10% more damage per level.', max: 10, c: { wood: 200, stone: 250, food: 0, gold: 500 }, g: 1.45, t0: 90, tg: 1.7, unlock: 3, cap: 'keep', ups: ['mastery'] },
  wall:     { name: 'Walls', desc: 'A wall around the village. Each level adds 10% to your defense against raids.', max: 10, c: { wood: 120, stone: 220, food: 0 }, g: 1.6, t0: 90, tg: 1.75, unlock: 2, cap: 'keep' },
  barracks: { name: 'Barracks', desc: 'Trains troops with food. Troops join your marches and defend the village from raids. Each level holds 15 more troops and makes them 8% stronger. Tap Open to train.', max: 10, c: { wood: 200, stone: 140, food: 120, gold: 300 }, g: 1.55, t0: 120, tg: 1.75, unlock: 3, cap: 'keep', open: 'army' },
  tower:    { name: 'Watchtower', desc: 'Archers on the tower defend the village (+150 defense per level) and spot raids 15 min sooner per level.', max: 10, c: { wood: 220, stone: 260, food: 0, gold: 400 }, g: 1.6, t0: 150, tg: 1.75, unlock: 4, cap: 'keep' },
  warhall:  { name: 'War Hall', desc: 'Lets you bring a third hero into battle.', max: 1, c: { wood: 1500, stone: 1500, food: 1000, gold: 6000 }, g: 1, t0: 1800, tg: 1, unlock: 4, cap: 'keep', ups: ['slot3'] },
};
export const VB_ORDER = ['keep', 'lumber', 'quarry', 'farm', 'store', 'market', 'forge', 'altar', 'tavern', 'hearth', 'workshop', 'longhouse', 'shrine', 'wall', 'barracks', 'tower', 'warhall'];
// which camp plot each building stands on in the 3D village (0-5 inner ring, 6-15 outer ring; camera looks from +z)
export const VB_PLOT = { keep: 13, shrine: 14, tavern: 12, forge: 15, market: 6, store: 7, quarry: 10, lumber: 11, farm: 0, altar: 1, hearth: 2, workshop: 3, warhall: 4, longhouse: 5, barracks: 8, tower: 9 };
// the Walls ring the village (radius WALL_R) with the gate in front, facing the camera
export const WALL_R = 9.8, WALL_GATE = { x: 0, z: WALL_R };   // 8 and 9 (in front, under the Battle button) stay empty
export const KEEP_STAGE = [0, 0, 3, 6, 11, 14, 18, 21, 24, 27, 30];      // (chapter 4 does not raise the Keep cap)      // campaign stage reached needed to raise the Keep to level L
export const vCost = (id, lv) => { const B = VB[id], k = Math.pow(B.g, lv), o = {}; for (const r of [...VRES, 'gold']) if (B.c[r]) o[r] = Math.round(B.c[r] * k / 10) * 10; return o; };
export const vTime = (id, lv) => Math.round(Math.min(12 * 3600, VB[id].t0 * Math.pow(VB[id].tg, lv)));
export const vCapLv = (id, keep) => { const B = VB[id]; return Math.min(B.max, B.cap === 'keep2' ? keep * 2 : B.cap === 'keep' ? keep : B.max); };
export const storeCap = (lv) => Math.round(800 * Math.pow(1.45, Math.max(0, lv - 1)) / 10) * 10;
// production per hour at level lv (stage = campaign stage reached, for gold and stones)
export function vRate(id, lv, stage = 1) {
  if (!lv) return 0;
  if (id === 'lumber' || id === 'quarry' || id === 'farm') return Math.round(40 * lv * Math.pow(1.15, lv - 1) * ({ lumber: 1, quarry: 0.75, farm: 0.9 })[id]);
  if (id === 'market') return Math.round((240 + 45 * stage) * (0.5 + 0.1 * lv));
  if (id === 'forge') return +((1 + stage / 6) * (0.6 + 0.1 * lv)).toFixed(2);
  if (id === 'altar') return +(lv / 48).toFixed(4);                     // scrolls per hour: one every 48/lv hours
  return 0;
}
export const V_HOURS = 10;              // production piles up for at most this many hours before it must be collected
export const SPEEDUP_GEMS = (sec) => sec <= 60 ? 0 : Math.ceil(sec / 120);
export const BUILDER2_GEMS = 800;
// village resources won in battle (k = difficulty reward)
export const runResources = (n, k, part) => ({ wood: Math.round((80 + 15 * n) * k * part), stone: Math.round((50 + 10 * n) * k * part), food: Math.round((60 + 12 * n) * k * part) });

// ---------- world map (part 2): plots, enemy forts, lord capitals, monster lairs around your village ----------
// four AI lords each hold a sector; their capital is a playable siege, everything else auto-resolves
export const LORDS = [
  { id: 'red', name: 'Baron Ashfang', color: '#ff6a5a', tint: '#ff7a6a', angle: -0.9, lv: 4, r: 6.6 },
  { id: 'green', name: 'The Moss King', color: '#7ae06a', tint: '#8ae07a', angle: 0.75, lv: 6, r: 8.0 },
  { id: 'gold', name: 'Lady Gilt', color: '#ffcc4a', tint: '#ffd870', angle: 2.4, lv: 8, r: 9.0 },
  { id: 'violet', name: 'The Hollow Queen', color: '#c88aff', tint: '#d0a0ff', angle: 4.0, lv: 10, r: 10.0 },
  // the Ashen Isle (opens with chapter 4)
  { id: 'teal', name: 'The Drowned Duke', color: '#4ae0d0', tint: '#5ae8d8', angle: -0.6, lv: 12, r: 7.6, isl: 2 },
  { id: 'bone', name: 'The Bone Emperor', color: '#ece4d4', tint: '#f0e8d8', angle: 2.4, lv: 14, r: 9.6, isl: 2 },
];
export const PLOT_KIND = {
  forest: { name: 'Forest', prod: 'wood', rate: 50 }, quarry: { name: 'Quarry Hills', prod: 'stone', rate: 38 },
  farmland: { name: 'Farmland', prod: 'food', rate: 45 }, gems: { name: 'Gem Mine', prod: 'gems', rate: 0.4 },
  shrine: { name: 'Spirit Shrine', prod: 'souls', rate: 0.5 }, goldmine: { name: 'Gold Mine', prod: 'gold', rate: 70 },
};
export const ISLES = { 1: { name: 'Greenvale' }, 2: { name: 'Ashen Isle', stage: 31, sail: 600 } };   // sail: extra march seconds to the isle
export const WORLD_UNLOCK_KEEP = 2;
export const worldReach = (keep, tower = 0) => 3 + keep * 0.85 + tower * 0.35;   // the Watchtower sees further
export const marchSlots = (keep) => 1 + Math.floor(keep / 4);
export const marchTime = (x, y, isl) => Math.round(45 + Math.hypot(x, y) * 40 + (isl === 2 ? ISLES[2].sail : 0));
export const RUIN_RESPAWN = 24 * 3600e3;
export const LAIR_RESPAWN = 12 * 3600e3;
export function genWorld(seed = 1) {
  let s = seed >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nodes = [], lvAt = (r) => Math.max(1, Math.min(10, Math.round(1 + (r - 2) / 8 * 9)));
  const free = (x, y, d = 1.25) => Math.hypot(x, y) > 1.8 && nodes.every(n => Math.hypot(n.x - x, n.y - y) > d);
  const add = (o) => { o.id = `${o.t}${nodes.length}`; nodes.push(o); return o; };
  for (const L of LORDS.filter(L => !L.isl)) {
    add({ t: 'capital', lord: L.id, lv: L.lv, x: Math.cos(L.angle) * L.r, y: Math.sin(L.angle) * L.r });
    for (let k = 0; k < 3; k++) { for (let tries = 0; tries < 60; tries++) { const r = L.r - 1.5 - k * 1.3 + (rnd() - 0.5) * 0.6, a = L.angle + (rnd() - 0.5) * 1.0, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y, 1.4)) continue; add({ t: 'fort', lord: L.id, lv: Math.max(1, Math.min(L.lv, lvAt(r) + 1)), x, y }); break; } }
  }
  const kinds = ['forest', 'quarry', 'farmland', 'forest', 'quarry', 'farmland', 'gems'];
  for (let i = 0; i < 26; i++) for (let tries = 0; tries < 80; tries++) { const r = 2.2 + Math.pow(rnd(), 0.9) * 8.3, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; const kind = r < 4 && i % 7 === 6 ? 'forest' : kinds[i % kinds.length]; add({ t: 'plot', kind, lv: lvAt(r), x, y }); break; }
  for (let i = 0; i < 7; i++) for (let tries = 0; tries < 80; tries++) { const r = 2.8 + rnd() * 7.5, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'lair', lv: lvAt(r), x, y }); break; }
  // v0.11: the outer ring of Greenvale (levels 9-12, past the old reach: the Watchtower extends it)
  s = (seed * 31 + 7) >>> 0; const lvOut = (r) => Math.max(8, Math.min(12, Math.round(9 + (r - 10.5) / 3.5 * 3)));
  const outer = ['forest', 'quarry', 'farmland', 'goldmine', 'shrine', 'forest', 'quarry', 'farmland', 'gems'];
  for (let i = 0; i < 20; i++) for (let tries = 0; tries < 120; tries++) { const r = 10.6 + rnd() * 3.4, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'plot', kind: outer[i % outer.length], lv: lvOut(r), x, y }); break; }
  for (let i = 0; i < 5; i++) for (let tries = 0; tries < 120; tries++) { const r = 10.8 + rnd() * 3, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'lair', lv: lvOut(r), x, y }); break; }
  for (let i = 0; i < 6; i++) for (let tries = 0; tries < 120; tries++) { const r = 4 + rnd() * 9.5, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'ruin', lv: r > 10.5 ? lvOut(r) : lvAt(r), x, y }); break; }
  for (const n of nodes) n.isl = 1;
  return nodes;
}
// the Ashen Isle: 2 lords (capital + 3 forts each), plots, lairs and ruins, levels 9-14; coordinates around its own landing camp
export function genIsle(seed = 1) {
  let s = (seed * 7 + 977) >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const nodes = [], lvAt = (r) => Math.max(9, Math.min(14, Math.round(9 + (r - 2) / 9 * 5)));
  const free = (x, y, d = 1.25) => Math.hypot(x, y) > 1.8 && nodes.every(n => Math.hypot(n.x - x, n.y - y) > d);
  const add = (o) => { o.id = `B${o.t}${nodes.length}`; o.isl = 2; nodes.push(o); return o; };
  for (const L of LORDS.filter(L => L.isl === 2)) {
    add({ t: 'capital', lord: L.id, lv: L.lv, x: Math.cos(L.angle) * L.r, y: Math.sin(L.angle) * L.r });
    for (let k = 0; k < 3; k++) for (let tries = 0; tries < 80; tries++) { const r = L.r - 1.5 - k * 1.3 + (rnd() - 0.5) * 0.6, a = L.angle + (rnd() - 0.5) * 1.0, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y, 1.4)) continue; add({ t: 'fort', lord: L.id, lv: Math.max(9, Math.min(L.lv, lvAt(r) + 1)), x, y }); break; }
  }
  const kinds = ['forest', 'quarry', 'farmland', 'goldmine', 'shrine', 'gems', 'forest', 'quarry', 'farmland'];
  for (let i = 0; i < 22; i++) for (let tries = 0; tries < 100; tries++) { const r = 2.2 + Math.pow(rnd(), 0.9) * 9, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'plot', kind: kinds[i % kinds.length], lv: lvAt(r), x, y }); break; }
  for (let i = 0; i < 6; i++) for (let tries = 0; tries < 100; tries++) { const r = 2.8 + rnd() * 8, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'lair', lv: lvAt(r), x, y }); break; }
  for (let i = 0; i < 4; i++) for (let tries = 0; tries < 100; tries++) { const r = 3 + rnd() * 8, a = rnd() * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; if (!free(x, y)) continue; add({ t: 'ruin', lv: lvAt(r), x, y }); break; }
  return nodes;
}
// timed map events (v0.11): appear near your lands, gone after a few hours
export const EVENTS = {
  boss:     { name: 'Roaming Colossus', h: 6, pk: 1.35, desc: 'A giant roams your lands. Strong, but it carries treasure.' },
  caravan:  { name: 'Merchant Caravan', h: 3, pk: 0.8, desc: 'A rich caravan passing through. Raid it for gold and goods.' },
  treasure: { name: 'Buried Treasure', h: 2, pk: 0, desc: 'Someone buried a chest here. Send your army to dig it up, no fight.' },
};
export const EVENT_GAP = [3, 6], EVENT_MAX = 2;
export const eventLv = (stage, isl) => Math.max(isl === 2 ? 9 : 1, Math.min(isl === 2 ? 14 : 12, Math.round(stage / 3) + 1));
export function eventReward(kind, L) {
  if (kind === 'boss') return { gems: 120 + 10 * L, scrolls: 2, souls: 30 + 3 * L, gold: 600 * L, gear: 1 };
  if (kind === 'caravan') return { gold: 800 * L, wood: 300 * L, stone: 300 * L, food: 300 * L };
  return { gems: 30 + 3 * L, stones: 30 * L, gold: 300 * L };
}
// strength of a node, on the same scale as team power
export const nodeStage = (n) => Math.max(1, Math.min(40, n.t === 'capital' ? 3 * n.lv - 1 : 3 * n.lv - 2));
export const nodePower = (n) => Math.round(600 * grow(nodeStage(n), 1.115, 1.07) * (n.t === 'event' ? (n.power ? n.power / (600 * grow(nodeStage(n), 1.115, 1.07)) : EVENTS[n.kind].pk) : ({ plot: 0.75, lair: 0.85, ruin: 0.95, fort: 1.0, capital: 1.15 })[n.t]) / 10) * 10;
export const winChance = (power, enemy) => Math.max(0.03, Math.min(0.97, 0.5 + (power / enemy - 1) * 1.25));
export function nodeReward(n) {
  const L = n.lv;
  if (n.t === 'plot') { const k = PLOT_KIND[n.kind].prod; return k === 'gems' ? { gems: 20 + 6 * L } : { [k]: 200 * L, gold: 100 * L }; }
  if (n.t === 'event') return eventReward(n.kind, L);
  if (n.t === 'lair') return { gems: 8 + 2 * L, gold: 150 * L, souls: 5 + L, gear: L >= 4 ? 1 : 0 };
  if (n.t === 'ruin') return { gems: 25 + 5 * L, scrolls: L >= 8 ? 2 : 1, stones: 40 * L, gold: 400 * L, gear: 1 };
  if (n.t === 'fort') return { gems: 40 + 10 * L, gold: 300 * L, wood: 250 * L, stone: 250 * L, food: 250 * L, gear: 1 };
  return { gems: 300, scrolls: 3, souls: 25 + 3 * L, gold: 1500 * L, wood: 600 * L, stone: 600 * L, food: 600 * L, gear: 2 };
}
export const plotRate = (n) => PLOT_KIND[n.kind].rate * n.lv;           // per hour once it is yours
export const fortGold = (n) => 60 * n.lv;                              // gold per hour from a taken fort
export const EMBLEM_BONUS = 3;                                         // % hero health and damage per defeated lord

// ---------- shaman upgrades (v0.7): level, talents, second skill, masks and staffs ----------
export const SHAMAN_MAX_LV = 60;
export const shamanLvCost = (lv) => ({ gold: Math.round(60 * Math.pow(lv, 1.4) / 10) * 10, souls: Math.round(2 * Math.pow(lv, 1.1)) });
export const shamanMul = (lv) => 1 + 0.03 * (lv - 1);                     // health and damage
export const talentPoints = (lv) => Math.floor(lv / 2);
// three branches; tier t needs (t - 1) * 3 points spent in that branch; capstones have one rank
export const TALENTS = {
  bolt:  { br: 'flame', tier: 1, max: 3, name: 'Searing Bolts', desc: (r) => `Bolts deal +${8 * r}% damage` },
  quick: { br: 'flame', tier: 2, max: 3, name: 'Quick Hands', desc: (r) => `Attack ${6 * r}% faster` },
  burn:  { br: 'flame', tier: 3, max: 3, name: 'Kindle', desc: (r) => `Bolts set monsters on fire (${4 * r} damage a second for 3 s)` },
  twin:  { br: 'flame', tier: 4, max: 1, name: 'Twin Flames', desc: () => 'Every 4th bolt also hits two more monsters' },
  rdmg:  { br: 'ring', tier: 1, max: 3, name: 'Spirit Surge', desc: (r) => `Spirit Ring deals +${12 * r}% damage` },
  rcd:   { br: 'ring', tier: 2, max: 3, name: 'Restless Spirit', desc: (r) => `Spirit Ring cooldown -${8 * r}%` },
  wide:  { br: 'ring', tier: 3, max: 3, name: 'Wide Circle', desc: (r) => `Spirit Ring reaches ${(0.4 * r).toFixed(1)} further` },
  mend:  { br: 'ring', tier: 4, max: 1, name: 'Mending Ring', desc: () => 'Spirit Ring heals heroes and buildings by 15%' },
  ember: { br: 'keeper', tier: 1, max: 3, name: 'Patient Ember', desc: (r) => `The fire burns ${5 * r}% slower` },
  glow:  { br: 'keeper', tier: 2, max: 3, name: 'Wide Glow', desc: (r) => `The fire lights ${(0.4 * r).toFixed(1)} further` },
  hands: { br: 'keeper', tier: 3, max: 3, name: 'Busy Hands', desc: (r) => `Villagers chop ${8 * r}% faster` },
  relight: { br: 'keeper', tier: 4, max: 1, name: 'Undying Flame', desc: () => 'Once a battle, the fire relights to 30 fuel instead of going out' },
};
export const BRANCHES = { flame: 'Flame', ring: 'Spirit Ring', keeper: 'Keeper' };
// second active skill (HUD button next to Spirit Ring)
export const SKILL2 = {
  wall:   { name: 'Flame Wall', lv: 5, cd: 20, desc: 'Fire in front of the shaman burns and slows monsters: 45 damage a second for 6 s.' },
  wolves: { name: 'Spirit Wolves', lv: 15, cd: 30, desc: 'Two spirit wolves rush in and fight for 15 s.' },
  totem:  { name: 'Healing Totem', lv: 25, cd: 28, desc: 'A totem heals the shaman, heroes and wolves near it 6% a second for 8 s.' },
};
// looks: masks tint the shaman and his glow; staffs change his weapon. Bought with gems, each with a small bonus
export const MASKS = {
  spirit: { name: 'Spirit Mask', gems: 0, tint: null, orb: '#7fe3ff', bonus: 'No bonus' },
  ember:  { name: 'Ember Mask', gems: 400, tint: '#ffb27a', orb: '#ff9a3a', bonus: '+4% damage', dmg: 4 },
  frost:  { name: 'Frost Mask', gems: 400, tint: '#a8dcff', orb: '#d8f4ff', bonus: '+5% health', hp: 5 },
  night:  { name: 'Night Mask', gems: 600, tint: '#a890d8', orb: '#c08aff', bonus: '+8% Spirit Ring damage', ring: 8 },
  gold:   { name: 'Golden Mask', gems: 1200, tint: '#ffe08a', orb: '#ffd257', bonus: '+3% damage and health', dmg: 3, hp: 3 },
};
export const STAFFS = {
  oak:     { name: 'Oak Staff', gems: 0, w: 'druidstaff', bonus: 'No bonus' },
  mage:    { name: 'Sapphire Staff', gems: 300, w: 'staff', bonus: '+4% attack speed', rate: 4 },
  bone:    { name: 'Bone Staff', gems: 500, w: 'skstaff', bonus: '+6% bolt damage', bolt: 6 },
  crystal: { name: 'Jade Staff', gems: 500, w: 'staffB', bonus: '+0.6 bolt range', range: 0.6 },
  sun:     { name: 'Sun Staff', gems: 1000, w: 'staffD', bonus: '+5% bolt damage, +3% attack speed', bolt: 5, rate: 3 },
};
export const RESPEC_GEMS = 100;

// ---------- part 3: troops, walls, raids ----------
export const TROOPS = {
  spear:  { name: 'Spearman', atk: 6, def: 12, c: { food: 40, wood: 15 }, t: 30, lv: 1, desc: 'Cheap and sturdy. Best on the walls.' },
  archer: { name: 'Archer', atk: 10, def: 8, c: { food: 50, wood: 30 }, t: 45, lv: 3, desc: 'Good on marches, fine on the walls.' },
  knight: { name: 'Knight', atk: 24, def: 20, c: { food: 120, stone: 40, gold: 150 }, t: 120, lv: 6, desc: 'Costly, strong at everything.' },
};
export const TROOP_IDS = Object.keys(TROOPS);
export const troopCap = (blv) => 15 * blv;
export const troopK = (blv) => 1 + 0.08 * Math.max(0, blv - 1);
export const WALL_PCT = 10;                                   // % defense per wall level
export const towerDef = (lv) => 150 * lv;
export const HERO_DEF = 0.5;                                  // heroes at home add half their power to the defense
export const RAID_FIRST = 2 * 3600e3;                         // first raid 2 h after your first world win
export const RAID_GAP = [10, 16];                             // hours between raids
export const raidWarn = (towerLv) => (90 + 15 * towerLv) * 60e3;
export const raidLords = (stage, beaten) => LORDS.filter(L => !beaten[L.id] && 3 * L.lv - 2 <= stage);
export const raidPower = (L, strikes, plot) => Math.round(600 * grow(3 * L.lv - 2, 1.115, 1.07) * Math.min(1.2, 0.55 + 0.1 * strikes) * (plot ? 0.8 : 1) / 10) * 10;
export const RAID_LOSS = { res: 0.25, gold: 0.1, goldCap: (lv) => 600 * lv, troops: 0.5 };
export const raidReward = (L, battle) => { const k = battle ? 2 : 1; return { gold: 300 * L.lv * k, souls: (4 + L.lv) * k, food: 80 * L.lv * k }; };

// ---------- hero skins: colour variants of each hero, bought with gems; the worn skin adds a little health and damage ----------
// hue (deg), sat, val follow CSS hue-rotate/saturate/brightness so card previews (CSS filters) match the 3D model (skinMat)
export const SKINS = {
  shadow:  { name: 'Shadow', hue: 0, sat: 0.35, val: 0.68, gems: 300, bonus: 3 },
  ember:   { name: 'Dawn', hue: 25, sat: 1.35, val: 1.04, gems: 300, bonus: 3 },
  frost:   { name: 'Mirage', hue: 180, sat: 0.75, val: 1.1, gems: 300, bonus: 3 },
  verdant: { name: 'Wild', hue: 95, sat: 1.15, val: 1.0, gems: 300, bonus: 3 },
  royal:   { name: 'Mystic', hue: 255, sat: 1.2, val: 0.98, gems: 400, bonus: 4 },
  gilded:  { name: 'Gilded', hue: 40, sat: 1.6, val: 1.18, gems: 800, bonus: 6 },
};
export const skinCss = (k) => { const S = SKINS[k]; return S ? `hue-rotate(${S.hue}deg) saturate(${S.sat}) brightness(${S.val})` : ''; };
// the same transform as a 3x3 matrix (row-major), as CSS filters define it
export function skinMat(k) { const S = SKINS[k]; return S ? hsvMat(S.hue, S.sat, S.val) : null; }
// hue (degrees), saturation, brightness as one 3x3 colour matrix; v0.14 heroes use it for their base colours too
export function hsvMat(hue, s, v) {
  const a = hue * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
  const H = [0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928,
    0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.140, 0.072 - c * 0.072 - n * 0.283,
    0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072];
  const T = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
  const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let x = 0; for (let k2 = 0; k2 < 3; k2++) x += T[i * 3 + k2] * H[k2 * 3 + j]; o.push(x * v); }
  return o;
}
export const mat3mul = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let x = 0; for (let k = 0; k < 3; k++) x += A[i * 3 + k] * B[k * 3 + j]; o.push(x); } return o; };

// ---------- weekly boss (v0.11): one boss a week, a timed damage race; damage tiers pay once a week ----------
export const WEEKLY = {
  bosses: ['colossus', 'brood', 'necro', 'frost', 'abom', 'lich', 'warlord'], hp: 40, len: 150, tries: 3, unlock: 11,
  fk: { colossus: 2.5, brood: 1.1, necro: 1.95, frost: 1.5, abom: 1.0, lich: 0.45, warlord: 2.2 },   // how much damage each boss takes in the race (sim)
  tiers: [0.4, 0.9, 1.6, 2.6, 4.0],                 // x the boss's normal health at your stage
  names: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'],
  rewards: [{ gems: 60, gold: 3000 }, { gems: 100, stones: 120 }, { gems: 160, scrolls: 2 }, { gems: 250, scrolls: 2, souls: 40 }, { gems: 400, scrolls: 4, souls: 80 }],
};
export const weekNo = (now = Date.now()) => Math.floor((now / 86400000 + 3) / 7);           // weeks start on Monday (UTC)
export const weekEnds = (now = Date.now()) => (weekNo(now) + 1) * 7 * 86400000 - 3 * 86400000;
export const weeklyBoss = (now = Date.now()) => WEEKLY.bosses[weekNo(now) % WEEKLY.bosses.length];
export const weeklyStage = (stage) => Math.max(5, Math.min(40, stage));
export const weeklyBase = (boss, stage) => Math.round(ENEMIES[boss].hp * DIFFS.normal.hp * Math.pow(stageInfo(stage).hpK, 0.75));
export const weeklyTiers = (boss, stage) => WEEKLY.tiers.map(t => Math.round(t * WEEKLY.fk[boss] * weeklyBase(boss, stage) / 10) * 10);

// weekly boss replay value (v0.12): medals every try, a shop, rivals, Mythic tiers past Diamond
export const MYTHIC_STEP = 0.6;                                                  // each Mythic tier needs +60% of Diamond more
export const mythicNeed = (T, k) => Math.round(T[4] * (1 + MYTHIC_STEP * k) / 10) * 10;   // k = 1, 2, 3...
export const MYTHIC_REWARD = { gems: 80, medals: 15 };
export const medalsFor = (dmg, T) => Math.max(1, Math.min(60, Math.round(10 * dmg / T[2])));   // Gold tier damage = 10 medals
export const BOSS_SHOP = [
  { id: 'scroll', name: 'Summon Scroll', give: { scrolls: 1 }, cost: 40, limit: 5 },
  { id: 'stones', name: '100 Forge Stones', give: { stones: 100 }, cost: 25, limit: 6 },
  { id: 'souls', name: '30 Souls', give: { souls: 30 }, cost: 30, limit: 6 },
  { id: 'srshard', name: 'SR Shards x20', give: { shards: 'SR', n: 20 }, cost: 70, limit: 3 },
  { id: 'ssrshard', name: 'SSR Shards x20', give: { shards: 'SSR', n: 20 }, cost: 120, limit: 2 },
  { id: 'gearL', name: 'Legendary Gear', give: { gear: 'L' }, cost: 150, limit: 1 },
  { id: 'gearM', name: 'Mythic Gear', give: { gear: 'M' }, cost: 420, limit: 1 },
  { id: 'skin', name: 'Skin Coupon', give: { skinTokens: 1 }, cost: 300, limit: 1, desc: 'Your next hero skin is free.' },
];
const RIVAL_A = ['Ash', 'Bram', 'Cora', 'Dusk', 'Ember', 'Fen', 'Grim', 'Hale', 'Ivo', 'Jora', 'Kit', 'Lux', 'Mara', 'Nyl', 'Orin', 'Pell', 'Quill', 'Rook', 'Sela', 'Tarn', 'Ula', 'Vale', 'Wren', 'Yara', 'Zed'];
const RIVAL_B = ['wood', 'fire', 'fang', 'shade', 'stone', 'mire', 'frost', 'thorn', 'bone', 'light', 'claw', 'mark'];
// 50 AI rivals for a week: names and best damage from the week number, spread around your tier thresholds
export function weeklyRivals(week, T) {
  let s = (week * 2654435761) >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = []; for (let i = 0; i < 50; i++) { const g = (rnd() + rnd() + rnd() - 1.5) * 1.15 + (i < 3 ? 1.1 : 0); out.push({ name: RIVAL_A[Math.floor(rnd() * RIVAL_A.length)] + RIVAL_B[Math.floor(rnd() * RIVAL_B.length)] + (rnd() < 0.3 ? Math.floor(rnd() * 99) : ''), dmg: Math.round(T[2] * Math.exp(g) / 10) * 10 }); }
  return out.sort((a, b) => b.dmg - a.dmg);
}
export const RANK_REWARD = (rank) => rank === 1 ? { gems: 500, medals: 60 } : rank <= 3 ? { gems: 300, medals: 40 } : rank <= 10 ? { gems: 150, medals: 25 } : rank <= 25 ? { gems: 80, medals: 15 } : { gems: 30, medals: 8 };

// ---------- the Hollow Spire (v0.13): endless floors of 2 nights; every 3rd floor has a twist, every 10th brings chapter bosses ----------
export const TOWER = { nights: 2, twists: ['swarm', 'giants', 'dark', 'haste'] };
export function towerFloor(f) {
  const stage = Math.min(48, 3 + Math.floor((f - 1) * 0.75)), k = f > 61 ? Math.pow(1.05, f - 61) : 1;
  const twist = f % 10 === 0 ? 'bosses' : f % 3 === 0 ? TOWER.twists[Math.floor(f / 3) % 4] : null;
  return { f, stage, k: +k.toFixed(4), twist, nights: TOWER.nights, rec: Math.round(recPower(stage) * Math.pow(k, 1.6)) };
}
// first clear of a floor; boss floors pay a chest and scrolls
export function towerReward(f) {
  const boss = f % 10 === 0;
  return { gems: 10 + Math.floor(f / 2) + (boss ? 90 : 0), gold: Math.round(500 * Math.pow(f, 1.15)), souls: 5 + f, stones: f % 5 === 0 ? 5 + Math.floor(f / 5) : 0,
    scrolls: boss ? 1 + Math.floor(f / 30) : 0, chest: boss ? (f % 30 === 0 ? 'gold' : 'silver') : null };
}
// ---------- expeditions (v0.13): heroes outside the team go on timed missions ----------
export const EXPED = {
  board: 5, refreshH: 8, durs: [1, 2, 4, 8],
  slots: (keep) => 2 + (keep >= 6 ? 1 : 0) + (keep >= 9 ? 1 : 0),
  kinds: {
    gold: ['Escort the Salt Caravan', 'Collect the Toll Bridge Dues', 'Guard the Market Fair', 'Recover the Lost Purse'],
    stones: ['Clear the Old Quarry', 'Dig at the Fallen Tower', 'Mine the Glow Seam'],
    shards: ['Answer a Hero\'s Call', 'Search the Ruined Shrine', 'Follow the Spirit Trail'],
    gems: ['Raid the Goblin Hoard', 'Dive the Sunken Vault', 'Track the Crystal Stag'],
    souls: ['Calm the Restless Graves', 'Light the Barrow Lamps', 'Bind the Wandering Shade'],
    goods: ['Fell the Iron Pines', 'Hunt the Boar Woods', 'Haul Stone from the Cliffs'],
    scrolls: ['Copy the Elder\'s Tomes', 'Find the Hermit\'s Library'],
  },
  roles: ['tank', 'melee', 'ranged', 'mage', 'healer', 'summoner'],
};
const xSeed = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const xRng = (seed) => () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const xSeedOf = xSeed;
// one mission of the board: deterministic from the board number and slot
export function expMission(board, i, stage) {
  const r = xRng(xSeed(`exp${board}:${i}`)), keys = Object.keys(EXPED.kinds), kind = keys[Math.floor(r() * keys.length)], L = EXPED.kinds[kind];
  const dur = EXPED.durs[Math.floor(r() * (kind === 'scrolls' ? 2 : EXPED.durs.length)) + (kind === 'scrolls' ? 2 : 0)], n = 1 + Math.floor(r() * 3), role = EXPED.roles[Math.floor(r() * EXPED.roles.length)];
  const need = Math.round(recPower(Math.max(1, stage)) * 0.3 * n * (0.8 + r() * 0.5) * (0.85 + dur * 0.05)), k = 1 + stage / 8;
  const rew = { gold: Math.round(500 * dur * k) };
  if (kind === 'stones') rew.stones = Math.round(dur * 3 + stage / 4);
  if (kind === 'shards') { const ids = HERO_IDS.filter(id => HEROES[id].rar !== 'R'); rew.shards = dur * 3; rew.hero = ids[Math.floor(r() * ids.length)]; }
  if (kind === 'gems') rew.gems = dur * 10;
  if (kind === 'souls') rew.souls = Math.round(dur * 5 + stage / 3);
  if (kind === 'goods') { rew.wood = dur * 180; rew.stone = dur * 120; rew.food = dur * 180; }
  if (kind === 'scrolls') rew.scrolls = dur >= 8 ? 2 : 1;
  return { id: `${board}:${i}`, name: L[Math.floor(r() * L.length)], kind, dur, n, role, need, rew };
}
export const expChance = (pw, need, roleHits) => Math.max(0.05, Math.min(1, 0.25 + 0.75 * pw / Math.max(1, need) * 0.85 + 0.1 * roleHits));
// ---------- season events (v0.13): 14-day seasons; tokens from every battle fill a 20-step track and buy from the event shop ----------
export const SEASON = {
  days: 14, epoch: Date.UTC(2026, 11, 7),   // a Monday
  themes: [
    { id: 'frost', name: 'Frost Festival', token: 'Snowflakes', hue: 200, color: '#8ad0ff', hero: 'sable' },
    { id: 'ember', name: 'Ember Rite', token: 'Embers', hue: 25, color: '#ff8a4a', hero: 'ember' },
    { id: 'lantern', name: 'Night of Lanterns', token: 'Lanterns', hue: 50, color: '#ffe06a', hero: 'hayate' },
    { id: 'bloom', name: 'Wild Bloom', token: 'Petals', hue: 310, color: '#ff9ad8', hero: 'mira' },
    { id: 'harvest', name: 'Harvest Moon', token: 'Moon Coins', hue: 35, color: '#ffb050', hero: 'thorne' },
  ],
  // tokens for a battle by mode: [won, lost]
  gain: { conquest: [25, 8], stage: [10, 3], daily: [15, 5], tower: [12, 4], weekly: [15, 15], siege: [20, 6], raid: [15, 5], arena: [8, 3], endless: [0, 0], rush: [0, 0] },
  shop: [
    { id: 'shards', name: 'Featured hero x10', give: { shards: 10 }, cost: 120, max: 5 },
    { id: 'scroll', name: 'Summon Scroll', give: { scrolls: 1 }, cost: 100, max: 5 },
    { id: 'gems', name: '100 Gems', give: { gems: 100 }, cost: 150, max: 3 },
    { id: 'stones', name: '50 Forge Stones', give: { stones: 50 }, cost: 60, max: 5 },
    { id: 'souls', name: '40 Souls', give: { souls: 40 }, cost: 60, max: 5 },
    { id: 'gold', name: '20K Gold', give: { gold: 20000 }, cost: 40, max: 10 },
    { id: 'gearL', name: 'Legendary Gear', give: { gear: 'L' }, cost: 250, max: 1 },
  ],
  quests: [
    { id: 'wins', stat: 'wins', n: 20, text: 'Win 20 battles', tokens: 120 },
    { id: 'tower', stat: 'tower', n: 5, text: 'Clear 5 Spire floors', tokens: 100 },
    { id: 'arena', stat: 'arenaWins', n: 10, text: 'Win 10 Arena fights', tokens: 100 },
    { id: 'exped', stat: 'exped', n: 6, text: 'Send 6 expeditions', tokens: 80 },
    { id: 'daily', stat: 'daily', n: 4, text: 'Run the Daily Dungeon 4 times', tokens: 80 },
  ],
};
export const seasonNo = (now = Date.now()) => Math.floor((now - SEASON.epoch) / (SEASON.days * 864e5));
export const seasonTheme = (n) => SEASON.themes[((n % SEASON.themes.length) + SEASON.themes.length) % SEASON.themes.length];
export const seasonEnds = (n) => SEASON.epoch + (n + 1) * SEASON.days * 864e5;
export const seasonNeed = (i) => Math.round(40 * Math.pow(i + 1, 1.35) / 10) * 10;   // cumulative tokens for step i (0-19)
export function seasonStep(i, hero) {
  if (i === 19) return { skinTokens: 1, shards: 50, hero, gems: 200 };
  if (i === 9) return { gems: 300, shards: 30, hero };
  return [{ gems: 50 }, { gold: 8000 }, { shards: 10, hero }, { stones: 20 }, { scrolls: 1 }, { souls: 30 }, { gems: 80 }, { shards: 15, hero }, { gold: 15000 }][i % 9];
}
// ---------- arena (v0.13): AI teams; a rating ladder where higher ratings bring stronger teams ----------
export const ARENA = {
  tickets: 5, ticketGems: 30, start: 1000, K: 32,
  names: ['Ashcloak', 'Mirelord Vos', 'Kestrel', 'The Pale Duo', 'Brannoch', 'Ivy of the Fen', 'Old Hask', 'Sister Wren', 'Grimtusk', 'Lantern Guild', 'Morrow', 'Black Hart', 'Saffron', 'Tallow & Thorn', 'Duskwatch', 'Iron Pact', 'Hollow Choir', 'Rook', 'Emberkin', 'Vale Wardens', 'Cinder Twins', 'Gloamfang', 'Bracken', 'Owl Court', 'Moth Queen', 'Stonejaw', 'Riverkeep', 'Larkspur', 'Hexweaver', 'Barrow Kings'],
  leagues: [
    { id: 'bronze', name: 'Bronze', at: 0, color: '#d08a4a', gems: 30, scrolls: 0 },
    { id: 'silver', name: 'Silver', at: 1200, color: '#c8d0e0', gems: 60, scrolls: 0 },
    { id: 'gold', name: 'Gold', at: 1400, color: '#ffd257', gems: 100, scrolls: 0 },
    { id: 'plat', name: 'Platinum', at: 1600, color: '#7dffea', gems: 150, scrolls: 1 },
    { id: 'diamond', name: 'Diamond', at: 1800, color: '#8ab4ff', gems: 220, scrolls: 1 },
    { id: 'champ', name: 'Champion', at: 2000, color: '#ff8ad8', gems: 300, scrolls: 2 },
  ],
};
export const arenaLeague = (r) => { let L = ARENA.leagues[0]; for (const x of ARENA.leagues) if (r >= x.at) L = x; return L; };
export const arenaPower = (r) => Math.round(1500 * Math.pow(1.0035, r - 1000));
export const arenaDelta = (r, ro, win) => { const e = 1 / (1 + Math.pow(10, (ro - r) / 400)), d = Math.round(ARENA.K * ((win ? 1 : 0) - e)); return win ? Math.max(4, d) : Math.min(-4, d); };
// ---------- daily dungeon (v0.12): 2 short nights with the day's twist; a featured hero's shards ----------
export const DAILY = {
  unlock: 6, tries: 2, nights: 2,
  twists: [   // by weekday, Sunday first
    { id: 'treasure', name: 'Treasure Night', desc: 'Monsters drop triple gold and more gems.' },
    { id: 'swarm', name: 'Swarm', desc: 'Twice the monsters, but each has half the health.' },
    { id: 'giants', name: 'Giants', desc: 'Many monsters are elites: big, tough and full of gems.' },
    { id: 'dark', name: 'Darkness', desc: 'Your light reaches only 60% as far.' },
    { id: 'haste', name: 'Haste', desc: 'Monsters run 35% faster; your heroes attack 25% faster.' },
    { id: 'thieves', name: 'Thieves Guild', desc: 'Two Treasure Goblins every night.' },
    { id: 'bosses', name: 'Boss Night', desc: 'A chapter boss joins every night.' },
  ],
};
export const dailyTwist = (now = Date.now()) => DAILY.twists[new Date(now).getUTCDay()];
export const dailyStage = (stage) => Math.max(3, Math.min(48, stage - 2));
export const dailyHero = (day) => { const ids = HERO_IDS.filter(id => HEROES[id].rar !== 'R'); return ids[day % ids.length]; };
export const dailyReward = (stage, nights, won) => ({ shards: (won ? 12 : 4) + Math.floor(stage / 5), gold: Math.round(400 * nights * (1 + stage / 6)), gems: won ? 20 : 5, gear: won && stage >= 10 ? 1 : 0 });
