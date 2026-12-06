// Hollowfire — all game data (pure, shared by the game and the balance sim).
export const VERSION = '0.1.0';

export const NIGHTS = 7;
export const MAP_R = 21;            // forest edge where monsters appear
export const FIRE_R0 = 4.2;         // light radius with an empty fire
export const FIRE_RK = 7.0;         // extra radius at full fuel
export const FUEL_MAX = 100;
export const WOOD_FUEL = 1.5;       // fuel per wood
export const FEED = 10;             // wood per tap on "Feed"

export const DIFFS = {
  easy:   { name: 'Easy',   hp: 0.65, dmg: 0.7,  count: 0.8,  drain: 0.7,  reward: 0.8 },
  normal: { name: 'Normal', hp: 1,    dmg: 1,    count: 1,    drain: 1,    reward: 1 },
  hard:   { name: 'Hard',   hp: 1.25, dmg: 1.2, count: 1.15, drain: 1.2,   reward: 1.5 },
};

// day / night lengths (seconds)
export const dayLen = (n) => (n === 1 ? 40 : 28);
export const nightLen = (n) => 46 + n * 4;

// ---------- the shaman (player) ----------
export const SHAMAN = { hp: 220, speed: 4.3, dmg: 18, rate: 1.6, range: 6.2, regen: 4, respawn: 6,
  nova: { cd: 13, dmg: 70, r: 3.8, push: 2.2, slow: 2.5 } };

// ---------- buildings (on plots around the fire) ----------
// cost per level: [wood, souls]; stats per level
export const BUILDINGS = {
  hut:   { name: 'Hut', desc: 'Room for more villagers. They hide inside at night.', cost: [[20, 0], [30, 10], [50, 25]], hp: [140, 220, 320], cap: [2, 3, 4] },
  torch: { name: 'Torch', desc: 'Spreads light around it. Light burns and slows monsters.', cost: [[12, 0], [20, 8], [32, 20]], hp: [70, 110, 160], light: [3.2, 3.8, 4.4] },
  tower: { name: 'Watchtower', desc: 'A villager archer shoots monsters in range.', cost: [[30, 0], [35, 15], [55, 35]], hp: [160, 240, 340], dmg: [15, 24, 36], rate: [1.0, 1.2, 1.45], range: [7, 7.6, 8.2] },
  totem: { name: 'Spirit Totem', desc: 'Chain lightning jumps between monsters.', cost: [[25, 12], [35, 25], [55, 45]], hp: [130, 200, 290], dmg: [30, 46, 66], jumps: [3, 4, 5], every: [2.6, 2.3, 2.0], range: [5.5, 6, 6.5] },
  lodge: { name: 'Woodcutter Lodge', desc: 'Villagers chop faster.', cost: [[25, 0], [30, 10], [45, 25]], hp: [110, 170, 240], chop: [0.3, 0.5, 0.75] },
  well:  { name: 'Ember Well', desc: 'Slowly feeds the fire by itself.', cost: [[40, 20], [45, 35], [60, 55]], hp: [120, 180, 260], fuel: [0.25, 0.45, 0.7] },
};
export const BUILD_ORDER = ['hut', 'torch', 'tower', 'totem', 'lodge', 'well'];
// plots: inner ring of 6 and outer ring of 10
export const PLOTS = (() => {
  const p = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; p.push({ x: Math.cos(a) * 3.7, z: Math.sin(a) * 3.7 }); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.push({ x: Math.cos(a) * 7.0, z: Math.sin(a) * 7.0 }); }
  return p;
})();

// ---------- villagers ----------
export const VILLAGER = { hp: 40, speed: 2.3, chop: 2.6, carry: 4 };
export const TREE_WOOD = 20, TREE_REGROW = 70;

// ---------- monsters ----------
// hp, speed, dmg (per hit), rate (hits/s), drain (fuel/s while at the fire), souls, r (radius), kind
export const ENEMIES = {
  spider:  { name: 'Gloom Spider', hp: 34, speed: 3.0, dmg: 5, rate: 1.2, drain: 0.7, souls: 1, r: 0.35, burn: 1 },
  husk:    { name: 'Husk', hp: 110, speed: 1.6, dmg: 12, rate: 0.9, drain: 1.4, souls: 2, r: 0.45, burn: 1 },
  shade:   { name: 'Shade', hp: 62, speed: 2.5, dmg: 0, rate: 0, drain: 2.6, souls: 3, r: 0.45, burn: 2, fly: true },
  brute:   { name: 'Bone Brute', hp: 480, speed: 1.25, dmg: 28, rate: 0.8, drain: 4, souls: 8, r: 0.7, burn: 0.6, wreck: true },
  fiend:   { name: 'Hollow Fiend', hp: 240, speed: 2.0, dmg: 16, rate: 0.7, drain: 3, souls: 5, r: 0.55, burn: 0.8, ranged: 4.2 },
  colossus:{ name: 'Bone Colossus', hp: 2600, speed: 1.0, dmg: 55, rate: 0.5, drain: 10, souls: 60, r: 1.2, burn: 0.3, boss: true, slam: 2.2, wreck: true },
  brood:   { name: 'Brood Mother', hp: 6200, speed: 1.05, dmg: 45, rate: 0.6, drain: 14, souls: 150, r: 1.5, burn: 0.3, boss: true, spawn: 6 },
};
export const LIGHT_DPS = 3, LIGHT_SLOW = 0.68;

// Night n wave plan: groups of { type, n, t0 (fraction of night), t1 }
export function wavePlan(n) {
  const g = [];
  g.push({ type: 'spider', n: 14 + 10 * n, t0: 0, t1: 0.75 });
  g.push({ type: 'husk', n: 2 + 3 * n, t0: 0.1, t1: 0.8 });
  if (n >= 2) g.push({ type: 'shade', n: 3 * n - 3, t0: 0.2, t1: 0.85 });
  if (n >= 3) g.push({ type: 'brute', n: n - 2, t0: 0.35, t1: 0.8 });
  if (n >= 5) g.push({ type: 'fiend', n: 2 * (n - 4), t0: 0.25, t1: 0.85 });
  if (n === 4) g.push({ type: 'colossus', n: 1, t0: 0.4, t1: 0.4 });
  if (n === 7) g.push({ type: 'brood', n: 1, t0: 0.35, t1: 0.35 });
  return g;
}

// ---------- heroes ----------
// role: melee | ranged | healer | mage | tank ; model: which rig ; tint
export const RARITY = { R: { name: 'R', color: '#5aa8ff' }, SR: { name: 'SR', color: '#c070ff' }, SSR: { name: 'SSR', color: '#ffc63a' } };
export const HEROES = {
  bran:  { name: 'Bran', title: 'the Woodsman', rar: 'R', role: 'melee', model: 'nomad', hp: 420, dmg: 24, rate: 1.1, range: 1.5, speed: 3.4, cleave: 1.3,
           skill: { name: 'Timber Whirl', desc: 'Spins his axe, hitting everything close for 2.2x damage.', cd: 9, k: 2.2, r: 2.3 } },
  wren:  { name: 'Wren', title: 'the Huntress', rar: 'R', role: 'ranged', model: 'archer', hp: 220, dmg: 19, rate: 1.3, range: 7, speed: 3.8,
           skill: { name: 'Volley', desc: 'Looses 5 arrows at once.', cd: 8, n: 5 } },
  moss:  { name: 'Moss', title: 'the Herbalist', rar: 'SR', role: 'healer', model: 'falconer', tint: { body: '#9fd27a', cape: '#5e9a3e' }, hp: 260, dmg: 12, rate: 1.0, range: 6, speed: 3.6, heal: 26,
           skill: { name: 'Grove Song', desc: 'Heals everyone nearby and feeds the fire 6 fuel.', cd: 12, heal: 60, fuel: 6, r: 4 } },
  sable: { name: 'Sable', title: 'the Hexer', rar: 'SR', role: 'mage', model: 'sandmage', tint: { body: '#9a7ae0', cape: '#55358f' }, hp: 220, dmg: 17, rate: 0.9, range: 6.5, speed: 3.5, splash: 1.3,
           skill: { name: 'Withering Hex', desc: 'Curses an area: monsters are slowed 45% and take 30% more damage.', cd: 11, r: 3, dur: 4.5 } },
  kael:  { name: 'Kael', title: 'the Bone Knight', rar: 'SSR', role: 'tank', model: 'skwarrior', tint: '#9ad0ff', eyes: '#5ad8ff', hp: 950, dmg: 30, rate: 0.9, range: 1.6, speed: 3.2, cleave: 1.2,
           skill: { name: 'Grave Oath', desc: 'Taunts monsters nearby and takes half damage for 4 s.', cd: 12, r: 4.5, dur: 4 } },
  lyra:  { name: 'Lyra', title: 'Moonbow', rar: 'SSR', role: 'ranged', model: 'archer', tint: { body: '#8fa2ff', cape: '#4b3fa8' }, hp: 260, dmg: 32, rate: 1.2, range: 8.5, speed: 3.9, pierce: true,
           skill: { name: 'Moonfall', desc: 'Six moonbeams strike monsters in the light for 2.4x damage each.', cd: 10, n: 6, k: 2.4 } },
  ember: { name: 'Ember', title: 'the Pyre Witch', rar: 'SSR', role: 'mage', model: 'sandmage', tint: { body: '#ffb070', cape: '#c4421a' }, hp: 240, dmg: 22, rate: 1.0, range: 7, speed: 3.6, splash: 1.0, burn: 6,
           skill: { name: 'Cinder Meteor', desc: 'Drops a meteor on the thickest crowd for 7x damage.', cd: 12, k: 7, r: 2.6 } },
};
export const HERO_IDS = Object.keys(HEROES);
export const HERO_RESPAWN = 10;
export const MAX_LV = 30, MAX_STARS = 5;
export const heroMul = (lv = 1, stars = 1) => (1 + 0.08 * (lv - 1)) * (1 + 0.15 * (stars - 1));
export const lvCost = (lv) => 20 + 15 * lv;            // embers to go from lv to lv+1
export const starNeed = (stars) => stars;               // duplicates to go from stars to stars+1

// ---------- summoning ----------
export const SUMMON = { cost: 100, cost10: 900, rates: { R: 0.62, SR: 0.30, SSR: 0.08 }, pity: 10 };

// ---------- tribe upgrades (permanent, embers) ----------
export const UPGRADES = {
  roots:   { name: 'Deep Roots', desc: '+10 max fuel', max: 5, base: 120, grow: 1.6 },
  kindle:  { name: 'Kindling', desc: '+15 starting wood', max: 5, base: 80, grow: 1.55 },
  kin:     { name: 'Kinfolk', desc: '+1 starting villager', max: 3, base: 200, grow: 2.0 },
  mastery: { name: 'Spirit Mastery', desc: '+10% shaman damage', max: 10, base: 100, grow: 1.4 },
  axes:    { name: 'Sharp Axes', desc: '+8% chopping speed', max: 5, base: 90, grow: 1.55 },
  wards:   { name: 'Hearth Wards', desc: '+12% building health', max: 5, base: 90, grow: 1.55 },
  slot3:   { name: 'Third Hero', desc: 'Bring a third hero', max: 1, base: 1500, grow: 1 },
};
export const upCost = (id, lv) => Math.round(UPGRADES[id].base * Math.pow(UPGRADES[id].grow, lv));

// ---------- run rewards ----------
export function runReward(nights, won, kills, diff) {
  const k = DIFFS[diff].reward;
  return {
    embers: Math.round((15 * nights + kills * 0.3 + (won ? 100 : 0)) * k),
    shards: Math.round((10 * nights + (won ? 50 : 0)) * k),
  };
}
