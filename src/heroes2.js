// v0.14: 50 new heroes, plus factions and elements for every hero. Pure data, shared by the game, the sims and tools/make_ui.mjs.
// Stats start from role templates; bk/pk (base scale, Power factor) come from tools/sim_pk.mjs like the first 21 heroes.
// look: c = model, right/left = weapons, mat = [hue, saturation, brightness] recolour (same transform as skins), h = height.

export const FACTIONS = {
  dawn:    { name: 'Order of Dawn', color: '#ffd257', desc: 'Knights, paladins and priests of the morning light.' },
  wild:    { name: 'Wildwood', color: '#7ae05a', desc: 'Rangers, elves and beasts of the deep forest.' },
  undying: { name: 'The Undying', color: '#b48cff', desc: 'Vampires, witches and bones that refuse to rest.' },
  horde:   { name: 'Ironhide Horde', color: '#ff8a4a', desc: 'Orcs, barbarians and goblins who live for the fight.' },
  guild:   { name: 'Veiled Guild', color: '#7dd8ff', desc: 'Thieves, tinkers and mages who sell their skills.' },
};
export const ELEMENTS = {
  fire:   { name: 'Fire', color: '#ff7a3a' },
  frost:  { name: 'Frost', color: '#7ad0ff' },
  nature: { name: 'Nature', color: '#7ae05a' },
  light:  { name: 'Light', color: '#ffe27a' },
  shadow: { name: 'Shadow', color: '#b48cff' },
};
// faction and element of the first 21 heroes
export const OLD_TAGS = {
  bran: ['horde', 'nature'], wren: ['wild', 'nature'], sly: ['guild', 'shadow'], garrick: ['dawn', 'light'], grub: ['horde', 'fire'], mira: ['dawn', 'light'], sable: ['undying', 'shadow'],
  corvin: ['guild', 'frost'], thorne: ['wild', 'nature'], elder: ['guild', 'frost'], tusk: ['horde', 'fire'], hayate: ['guild', 'shadow'], talon: ['guild', 'frost'],
  kael: ['dawn', 'shadow'], ember: ['guild', 'fire'], seraph: ['dawn', 'light'], fenrir: ['wild', 'frost'], mordra: ['undying', 'shadow'], vex: ['guild', 'fire'], varn: ['undying', 'shadow'], ulric: ['wild', 'nature'],
};
// team bonus for heroes of one faction (2 or 3 in the team), to health and damage
export const FACTION_BONUS = { 2: 8, 3: 18 };
// element against monster: weak takes more, resist takes less
export const EL_WEAK = 1.35, EL_RESIST = 0.7;
export const MONSTER_EL = {
  spider: ['fire', 'nature'], husk: ['fire', 'shadow'], rogue: ['light', 'shadow'], caster: ['light', 'frost'], shade: ['light', 'shadow'], wolf: ['fire', 'frost'],
  brute: ['light', 'nature'], fiend: ['frost', 'fire'], colossus: ['light', 'nature'], necro: ['light', 'shadow'], frost: ['fire', 'frost'], warlord: ['nature', 'shadow'],
  knight: ['light', 'frost'], hag: ['fire', 'nature'], abom: ['fire', 'shadow'], lich: ['light', 'frost'], goblin: [null, null], cinder: ['frost', 'fire'], pyro: ['frost', 'fire'],
  magma: ['frost', 'fire'], titan: ['frost', 'fire'], cking: ['frost', 'fire'], brood: ['fire', 'nature'],
};

const T = {
  tank:     { hp: 800, dmg: 24, rate: 0.9, range: 1.6, speed: 3.2, cleave: 1.2 },
  melee:    { hp: 500, dmg: 24, rate: 1.2, range: 1.5, speed: 3.8, cleave: 1.0 },
  ranged:   { hp: 230, dmg: 21, rate: 1.1, range: 7.5, speed: 3.7 },
  mage:     { hp: 240, dmg: 18, rate: 1.0, range: 6.5, speed: 3.6, splash: 1.0 },
  healer:   { hp: 270, dmg: 13, rate: 1.0, range: 6, speed: 3.6, heal: 28 },
  summoner: { hp: 260, dmg: 17, rate: 1.0, range: 6.5, speed: 3.5 },
};
// [id, name, title, rarity, role, faction, element, extra stats, skill, look]
const R = [
  // ---- Order of Dawn ----
  ['aldric', 'Aldric', 'the Squire', 'R', 'melee', 'dawn', 'light', { cleave: 1.2 }, { id: 'whirl', name: 'Shield Sweep', desc: 'Sweeps his sword round, hitting everything close for 2x damage.', cd: 9, k: 2, r: 2.2 }, { c: 'knight', right: 'sword', left: 'shield', mat: [0, 1, 1.05] }],
  ['lysa', 'Sister Lysa', 'of the Morning Bell', 'R', 'healer', 'dawn', 'light', {}, { id: 'bless', name: 'Morning Prayer', desc: 'Heals everyone nearby and feeds the fire 3 fuel.', cd: 13, heal: 50, fuel: 3, r: 4 }, { c: 'cleric', right: 'wand', left: 'book', mat: [200, 0.8, 1.05], orb: '#bfe4ff' }],
  ['bram', 'Brother Bram', 'the Gatekeeper', 'R', 'tank', 'dawn', 'light', {}, { id: 'wall', name: 'Hold the Gate', desc: 'Bashes monsters nearby for 1.2x, slows and taunts them, and takes 40% less damage for 3 s.', cd: 11, r: 3.5, dur: 3, cut: 0.4, k: 1.2 }, { c: 'paladin', right: 'hammer', left: 'shield' }],
  ['quill', 'Quill', 'the Sun Scribe', 'R', 'mage', 'dawn', 'fire', {}, { id: 'meteor', name: 'Sunflare', desc: 'Calls a burst of sunfire on the thickest crowd for 5x damage.', cd: 12, k: 5, r: 2.2 }, { c: 'lorekeeper', right: 'staffB', left: 'book', mat: [35, 1.2, 1.05], orb: '#ffd27a' }],
  ['odette', 'Dame Odette', 'the Rose Shield', 'SR', 'tank', 'dawn', 'light', {}, { id: 'aegis', name: 'Aegis of Dawn', desc: 'Raises a shield of light: every hero and the shaman take 40% less damage for 5 s.', cd: 14, dur: 5, cut: 0.4 }, { c: 'knight', right: 'sword', left: 'pshield', mat: [325, 1.3, 1.05], h: 1.7 }],
  ['cassian', 'Cassian', 'Sunblade', 'SR', 'melee', 'dawn', 'light', { cleave: 1.1 }, { id: 'dive', name: 'Sunrise Charge', desc: 'Charges through a line of monsters, cutting each one for 3x damage.', cd: 9, k: 3, len: 6, w: 1.0 }, { c: 'knight', right: 'sword2', mat: [40, 1.3, 1.08] }],
  ['ilse', 'Ilse', 'the Lightbinder', 'SR', 'mage', 'dawn', 'light', {}, { id: 'hellfire', name: 'Lightfall', desc: 'Five pillars of light strike monsters in the light for 2x damage each.', cd: 12, n: 5, k: 2 }, { c: 'mage', right: 'staffB', mat: [200, 0.45, 1.15], orb: '#fff2a8' }],
  ['gideon', 'Gideon', 'the Warden', 'SR', 'ranged', 'dawn', 'frost', { range: 8.5, pierce: true }, { id: 'deadeye', name: 'Judgement Bolt', desc: 'A blessed bolt that hits the toughest monster for 5x damage.', cd: 9, k: 5 }, { c: 'marksman', right: 'crossbow', mat: [40, 1.1, 1.05] }],
  ['aurelia', 'Aurelia', 'High Templar', 'SSR', 'tank', 'dawn', 'light', { aura: 5 }, { id: 'holy', name: 'Radiant Ward', desc: 'Heals every ally 25% and burns monsters nearby for 2x damage (undead 3.5x).', cd: 11, k: 3.5, r: 4.2, heal: 0.25 }, { c: 'paladin', right: 'sword2', left: 'pshield', mat: [0, 0.5, 1.35], h: 1.75 }],
  ['solenne', 'Solenne', 'the Dawnbringer', 'SSR', 'healer', 'dawn', 'light', { heal: 34 }, { id: 'bless', name: 'Dawnsong', desc: 'Heals everyone nearby a lot and feeds the fire 6 fuel.', cd: 13, heal: 80, fuel: 6, r: 5 }, { c: 'cleric', right: 'staff', left: 'book', mat: [30, 1.4, 1.08], orb: '#ffcf5a' }],
  // ---- Wildwood ----
  ['fern', 'Fern', 'the Sprout', 'R', 'healer', 'wild', 'nature', {}, { id: 'bless', name: 'Mossbloom', desc: 'Heals everyone nearby and feeds the fire 3 fuel.', cd: 13, heal: 50, fuel: 3, r: 4 }, { c: 'helper_a', right: 'druidstaff', orb: '#9aff7a' }],
  ['tobin', 'Tobin', 'the Trapper', 'R', 'ranged', 'wild', 'nature', {}, { id: 'volley', name: 'Snare Volley', desc: 'Looses 4 arrows at once.', cd: 8, n: 4 }, { c: 'survivalist', right: 'bow' }],
  ['briar', 'Briar', 'the Autumn Knight', 'R', 'melee', 'wild', 'nature', { poison: 5 }, { id: 'bramble', name: 'Thorn Lash', desc: 'Thorns spring up: monsters in them are slowed and poisoned.', cd: 11, r: 2.6, dur: 5, dps: 18 }, { c: 'plantwarrior', right: 'axe', mat: [-50, 1.2, 1.0] }],
  ['pip', 'Pip', 'the Elfling', 'R', 'ranged', 'wild', 'nature', { rate: 1.4, dmg: 17 }, { id: 'shuriken', name: 'Leaf Darts', desc: 'Throws 5 razor leaves at different monsters for 1.6x damage each.', cd: 8, n: 5, k: 1.6, r: 7 }, { c: 'helper_a', right: 'bow', mat: [290, 0.8, 1.05] }],
  ['rowan', 'Rowan', 'Greycloak', 'SR', 'ranged', 'wild', 'frost', { range: 8.5, pierce: true }, { id: 'deadeye', name: "Hunter's Mark", desc: 'A long shot that hits the toughest monster for 6x damage.', cd: 9, k: 6 }, { c: 'rogue_hooded', right: 'bow', mat: [110, 0.8, 1.0] }],
  ['oakheart', 'Oakheart', 'the Living Tree', 'SR', 'tank', 'wild', 'nature', {}, { id: 'quake', name: 'Rootquake', desc: 'Roots burst up: monsters nearby take 2.2x damage and are stunned for 1.5 s (bosses less).', cd: 11, k: 2.2, r: 3, dur: 1.5 }, { c: 'plantwarrior', right: 'hammer', mat: [-20, 0.8, 0.85], h: 2.0 }],
  ['skye', 'Skye', 'Windrider', 'SR', 'melee', 'wild', 'frost', { speed: 4.4 }, { id: 'dive', name: 'Gale Dive', desc: 'Dives through a line of monsters, cutting each one for 3x damage.', cd: 9, k: 3, len: 6.5, w: 1.0 }, { c: 'avianswordsman', right: 'swordF', mat: [170, 1.1, 1.05] }],
  ['moss', 'Mossling', 'the Little Dragon', 'SR', 'summoner', 'wild', 'nature', {}, { id: 'raise', name: 'Call the Pack', desc: 'Calls 3 wolves that fight for you for 10 s.', cd: 15, n: 3, dur: 10, hp: 120, dmg: 14, kind: 'wolf' }, { c: 'monster', h: 1.5 }],
  ['sylvara', 'Sylvara', 'Elf Queen', 'SSR', 'ranged', 'wild', 'nature', { rate: 1.25 }, { id: 'volley', name: 'Moonlit Volley', desc: 'Looses 8 silver arrows at once.', cd: 8, n: 8 }, { c: 'helper_a', right: 'bow', mat: [165, 1.2, 1.08], h: 1.7 }],
  ['gaia', 'Mother Gaia', 'of the Old Grove', 'SSR', 'mage', 'wild', 'nature', { splash: 1.2 }, { id: 'bramble', name: 'Wild Overgrowth', desc: 'A field of giant thorns: monsters in it are slowed and badly poisoned.', cd: 11, r: 3.4, dur: 6, dps: 34 }, { c: 'druid', right: 'druidstaff', mat: [80, 1.1, 1.0], orb: '#7aff7a' }],
  // ---- The Undying ----
  ['rattle', 'Rattlebones', 'the Cheerful Skeleton', 'R', 'melee', 'undying', 'shadow', {}, { id: 'whirl', name: 'Bone Spin', desc: 'Spins round, hitting everything close for 2.2x damage.', cd: 9, k: 2.2, r: 2.2 }, { c: 'skeleton_minion', right: 'skblade', eyes: '#7ad0ff' }],
  ['mortimer', 'Mortimer', 'the Gravedigger', 'R', 'tank', 'undying', 'shadow', {}, { id: 'wall', name: 'Grave Guard', desc: 'Bashes monsters nearby for 1.2x, slows and taunts them, and takes 40% less damage for 3 s.', cd: 11, r: 3.5, dur: 3, cut: 0.4, k: 1.2 }, { c: 'skeleton_warrior', right: 'skaxe', left: 'skshield', eyes: '#7ad0ff' }],
  ['wisp', 'Wisp', 'the Ghostlight', 'R', 'mage', 'undying', 'frost', {}, { id: 'hellfire', name: 'Ghostlights', desc: 'Four cold lights strike monsters in the light for 2x damage each.', cd: 12, n: 4, k: 2 }, { c: 'skeleton_mage', right: 'skstaff', eyes: '#7affea', orb: '#7affea' }],
  ['hollis', 'Hollis', 'the Bone Archer', 'R', 'ranged', 'undying', 'shadow', {}, { id: 'volley', name: 'Bone Darts', desc: 'Looses 4 bolts at once.', cd: 8, n: 4 }, { c: 'skeleton_rogue', right: 'crossbow', eyes: '#7ad0ff' }],
  ['morgana', 'Morgana', 'the Bog Witch', 'SR', 'mage', 'undying', 'shadow', { splash: 1.3 }, { id: 'hex', name: "Witch's Curse", desc: 'Curses an area: monsters are slowed 45% and take 30% more damage.', cd: 10, r: 3.3, dur: 5 }, { c: 'witch', right: 'staffD', mat: [120, 1.0, 1.0], orb: '#9aff5a' }],
  ['drusilla', 'Lady Drusilla', 'the Blue Countess', 'SR', 'melee', 'undying', 'shadow', { steal: 0.2 }, { id: 'drain', name: 'Crimson Waltz', desc: 'Drains every monster nearby for 2.2x damage and shares half of it as healing.', cd: 11, k: 2.2, r: 3.8 }, { c: 'vampire', right: 'swordF', mat: [200, 0.9, 1.05] }],
  ['osric', 'Osric', 'the Frost Necromancer', 'SR', 'summoner', 'undying', 'frost', {}, { id: 'raise', name: 'Frozen Legion', desc: 'Raises 3 frozen skeletons that fight for you for 12 s.', cd: 16, n: 3, dur: 12, hp: 120, dmg: 12 }, { c: 'necromancer', right: 'skstaff', mat: [200, 1.0, 1.05], orb: '#9ad8ff' }],
  ['grimm', 'Grimm', 'the Reaper', 'SR', 'melee', 'undying', 'shadow', { cleave: 1.4, rate: 0.95, dmg: 30 }, { id: 'whirl', name: 'Reap', desc: 'Swings his scythe in a wide circle for 2.6x damage.', cd: 10, k: 2.6, r: 2.8 }, { c: 'skeleton_rogue', right: 'scythe', eyes: '#ff4a8a', h: 1.75 }],
  ['bonecrusher', 'Bonecrusher', 'the Ossuary Golem', 'SR', 'tank', 'undying', 'shadow', {}, { id: 'quake', name: 'Ossuary Slam', desc: 'Slams the ground: monsters nearby take 2.4x damage and are stunned for 1.5 s (bosses less).', cd: 11, k: 2.4, r: 3, dur: 1.5 }, { c: 'skeleton_golem', right: 'golemaxe', eyes: '#7ad0ff', h: 2.2 }],
  ['nyx', 'Nyx', 'Queen of Night', 'SSR', 'mage', 'undying', 'shadow', { splash: 1.2 }, { id: 'meteor', name: 'Night Comet', desc: 'Drops a comet of shadow on the thickest crowd for 7x damage.', cd: 12, k: 7, r: 2.6 }, { c: 'witch', right: 'staffD', mat: [230, 1.3, 0.95], orb: '#b48cff', h: 1.65 }],
  ['valdis', 'Valdis', 'the Deathless', 'SSR', 'tank', 'undying', 'shadow', { cleave: 1.3 }, { id: 'oath', name: 'Deathless Vow', desc: 'Strikes monsters nearby for 2x, slows and taunts them, and takes half damage for 4 s.', cd: 10, r: 4.5, dur: 4, cut: 0.5, k: 2 }, { c: 'blackknight', right: 'sword2', mat: [60, 1.2, 1.0], h: 2.1 }],
  // ---- Ironhide Horde ----
  ['gnash', 'Gnash', 'the Goblin', 'R', 'melee', 'horde', 'fire', { rate: 1.8, dmg: 15, crit: 0.2, speed: 4.3 }, { id: 'step', name: 'Sneaky Stab', desc: 'Darts to the weakest monster in reach and stabs it for 4.5x damage.', cd: 7, k: 4.5 }, { c: 'puglin', right: 'dagger', mat: [90, 1.0, 1.05], h: 1.3 }],
  ['ugga', 'Ugga', 'the Cave Bruiser', 'R', 'tank', 'horde', 'nature', {}, { id: 'wall', name: 'Rock Wall', desc: 'Bashes monsters nearby for 1.2x, slows and taunts them, and takes 40% less damage for 3 s.', cd: 11, r: 3.5, dur: 3, cut: 0.4, k: 1.2 }, { c: 'caveman', right: 'orcclub' }],
  ['skarr', 'Skarr', 'the Orc Archer', 'R', 'ranged', 'horde', 'fire', {}, { id: 'volley', name: 'Fire Arrows', desc: 'Looses 4 burning arrows at once.', cd: 8, n: 4 }, { c: 'orcraider', right: 'bow', mat: [190, 0.9, 1.0] }],
  ['borka', 'Borka', 'the Berserker', 'R', 'melee', 'horde', 'fire', { cleave: 1.2 }, { id: 'rage', name: 'Battle Fury', desc: 'Roars and attacks 80% faster for 5 s.', cd: 10, k: 0.8, dur: 5 }, { c: 'barbarian', right: 'axe2', mat: [20, 1.2, 1.0] }],
  ['grizzle', 'Grizzle', 'the Spirit Caller', 'R', 'summoner', 'horde', 'nature', {}, { id: 'raise', name: 'Spirit Wolves', desc: 'Calls 2 spirit wolves that fight for you for 10 s.', cd: 15, n: 2, dur: 10, hp: 120, dmg: 14, kind: 'wolf' }, { c: 'caveman', right: 'staffB', mat: [280, 0.8, 1.0], orb: '#9ad8ff' }],
  ['thrak', 'Thrak', 'Ironjaw', 'SR', 'tank', 'horde', 'frost', { cleave: 1.4 }, { id: 'quake', name: 'Ironjaw Stomp', desc: 'Stomps the ground: monsters nearby take 2.4x damage and are stunned for 1.5 s (bosses less).', cd: 11, k: 2.4, r: 3, dur: 1.5 }, { c: 'orcbrute', right: 'orcclub', mat: [170, 0.9, 1.0], h: 2.05 }],
  ['zugga', 'Zugga', 'Firebrand', 'SR', 'mage', 'horde', 'fire', { splash: 1.1 }, { id: 'meteor', name: 'Firebomb', desc: 'Hurls a huge firebomb at the thickest crowd for 6x damage.', cd: 12, k: 6, r: 2.4 }, { c: 'orcraider', right: 'staff', mat: [40, 0.9, 1.05], orb: '#ff8a3a' }],
  ['hilda', 'Hilda', 'Frostaxe', 'SR', 'melee', 'horde', 'frost', { cleave: 1.1 }, { id: 'leap', name: 'Avalanche Leap', desc: 'Leaps onto the monster closest to the fire and smashes everything around it for 3.2x.', cd: 8, k: 3.2, r: 2.4 }, { c: 'barbarian', right: 'axe', mat: [190, 1.0, 1.08] }],
  ['mog', 'Mog', 'the Mountain', 'SR', 'tank', 'horde', 'nature', { cleave: 1.5, rate: 0.75, dmg: 30 }, { id: 'oath', name: 'Mountain Stance', desc: 'Strikes monsters nearby for 1.6x, slows and taunts them, and takes half damage for 4 s.', cd: 11, r: 4, dur: 4, cut: 0.5, k: 1.6 }, { c: 'barbarian_large', h: 2.3 }],
  ['kragg', 'Kragg', 'the Warchief', 'SSR', 'melee', 'horde', 'fire', { cleave: 1.3 }, { id: 'lore', name: "Warchief's Roar", desc: 'A battle roar: all heroes and the shaman attack 40% faster for 6 s.', cd: 14, k: 0.4, dur: 6 }, { c: 'orcraider', right: 'axe2', mat: [0, 1.4, 0.85], h: 1.9 }],
  ['ursa', 'Ursa', 'the Great Bear', 'SSR', 'melee', 'horde', 'nature', { steal: 0.12, cleave: 1.0 }, { id: 'leap', name: 'Ursine Maul', desc: 'Pounces on the monster closest to the fire and mauls everything around it for 4x.', cd: 8, k: 4, r: 2.5 }, { c: 'werewolf_wolf', mat: [25, 1.1, 0.9], h: 2.0 }],
  // ---- Veiled Guild ----
  ['nim', 'Nim', 'Quickfingers', 'R', 'melee', 'guild', 'shadow', { rate: 2.2, dmg: 13, crit: 0.25, speed: 4.3 }, { id: 'step', name: 'Pickpocket', desc: 'Vanishes and strikes the weakest monster in reach for 4.5x damage.', cd: 7, k: 4.5 }, { c: 'rogue', right: 'dagger', left: 'dagger', mat: [120, 0.9, 1.0] }],
  ['bramwick', 'Bramwick', 'the Tinker', 'R', 'ranged', 'guild', 'fire', { pierce: true, rate: 0.7, dmg: 34, range: 8 }, { id: 'deadeye', name: 'Spark Bolt', desc: 'A crackling bolt that hits the toughest monster for 5x damage.', cd: 9, k: 5 }, { c: 'engineer', right: 'crossbow' }],
  ['mirela', 'Mirela', 'Starlight', 'SR', 'mage', 'guild', 'light', {}, { id: 'hellfire', name: 'Starfall', desc: 'Seven falling stars strike monsters in the light for 1.7x damage each.', cd: 12, n: 7, k: 1.7 }, { c: 'magicalgirl', right: 'wand', orb: '#ffb0e0' }],
  ['kestra', 'Kestra', 'the Wanderer', 'SR', 'ranged', 'guild', 'frost', {}, { id: 'volley', name: "Scavenger's Volley", desc: 'Looses 6 arrows at once.', cd: 8, n: 6 }, { c: 'hoarder', right: 'bow' }],
  ['silk', 'Silk', 'the Veiled', 'SR', 'melee', 'guild', 'shadow', { rate: 2.2, dmg: 14, crit: 0.25, speed: 4.5 }, { id: 'shuriken', name: 'Silk Storm', desc: 'Throws 6 blades at different monsters for 2x damage each.', cd: 8, n: 6, k: 2, r: 7 }, { c: 'ninja', right: 'dagger', left: 'dagger', mat: [320, 1.0, 1.05] }],
  ['cogsworth', 'Cogsworth', 'the Artificer', 'SR', 'ranged', 'guild', 'fire', { rate: 0.8, dmg: 28 }, { id: 'hellfire', name: 'Mortar Barrage', desc: 'Four mortar shells hit monsters in the light for 2.4x damage each.', cd: 12, n: 4, k: 2.4 }, { c: 'engineer', right: 'hammer', mat: [200, 1.0, 1.0] }],
  ['zephyra', 'Zephyra', 'the Frost Archmage', 'SSR', 'mage', 'guild', 'frost', { splash: 1.1 }, { id: 'nova', name: 'Frost Nova', desc: 'A burst of frost on the enemy: monsters there take 2.6x damage and are frozen for 2 s (bosses less).', cd: 11, k: 2.6, r: 3.6, dur: 2 }, { c: 'mage', right: 'staffB', mat: [150, 1.1, 1.08], orb: '#9ae8ff' }],
  ['raven', 'Raven', 'Guildmistress', 'SSR', 'melee', 'guild', 'shadow', { rate: 2.0, dmg: 17, crit: 0.3, speed: 4.6 }, { id: 'shuriken', name: 'Night Blades', desc: 'Throws 8 blades at different monsters for 2.2x damage each.', cd: 8, n: 8, k: 2.2, r: 7.5 }, { c: 'rogue_hooded', right: 'dagger', left: 'dagger', mat: [250, 0.6, 0.85] }],
];
export const NEW_HEROES = {}, NEW_LOOKS = {};
for (const [id, name, title, rar, role, faction, el, extra, skill, look] of R) {
  NEW_HEROES[id] = { name, title, rar, role, faction, el, ...T[role], ...extra, skill };
  NEW_LOOKS[id] = { atk: { tank: 'heavy', melee: 'slash', ranged: 'bow', mage: 'cast', healer: 'cast', summoner: 'cast' }[role], skill: { tank: 'block', melee: 'spin', ranged: 'bow', mage: 'spell', healer: 'spell', summoner: 'summon' }[role], ...look };
  if (look.right === 'crossbow') NEW_LOOKS[id].atk = 'shoot';
  if (look.right === 'dagger' && look.left === 'dagger') NEW_LOOKS[id].atk = 'dual';
  if (!look.right && !look.left) NEW_LOOKS[id].atk = 'punch';
}
// balance (tools/sim_pk.mjs): bk = base scale, pk = Power factor; refined in passes like the first 21 heroes
export const BAL = {aldric: {bk: 0.89, pk: 0.89}, lysa: {bk: 1.51, pk: 1.07}, bram: {bk: 0.84, pk: 0.85}, quill: {bk: 1.25, pk: 1.11}, odette: {bk: 1.16, pk: 0.69}, cassian: {bk: 0.85, pk: 1.02}, ilse: {bk: 1.36, pk: 1.14}, gideon: {bk: 1.16, pk: 1.13}, aurelia: {bk: 1.27, pk: 0.78}, solenne: {bk: 2.14, pk: 1.04}, fern: {bk: 1.65, pk: 0.98}, tobin: {bk: 1.16, pk: 1.02}, briar: {bk: 0.7, pk: 1.12}, pip: {bk: 1.07, pk: 1.08}, rowan: {bk: 1.11, pk: 1.19}, oakheart: {bk: 0.96, pk: 0.83}, skye: {bk: 0.85, pk: 1.03}, moss: {bk: 1.13, pk: 1.37}, sylvara: {bk: 1.47, pk: 1.01}, gaia: {bk: 1.58, pk: 1.22}, rattle: {bk: 0.84, pk: 0.94}, mortimer: {bk: 0.79, pk: 0.92}, wisp: {bk: 1.25, pk: 1.11}, hollis: {bk: 1.23, pk: 0.95}, morgana: {bk: 1.6, pk: 0.97}, drusilla: {bk: 0.87, pk: 1}, osric: {bk: 1.25, pk: 1.25}, grimm: {bk: 0.88, pk: 1.01}, bonecrusher: {bk: 0.89, pk: 0.89}, nyx: {bk: 1.84, pk: 1.05}, valdis: {bk: 1.19, pk: 0.84}, gnash: {bk: 0.72, pk: 1.14}, ugga: {bk: 0.72, pk: 1}, skarr: {bk: 1.19, pk: 1}, borka: {bk: 0.74, pk: 1.06}, grizzle: {bk: 1.21, pk: 1.16}, thrak: {bk: 1.03, pk: 0.78}, zugga: {bk: 1.5, pk: 1.03}, hilda: {bk: 0.69, pk: 1.28}, mog: {bk: 0.87, pk: 0.9}, kragg: {bk: 1.03, pk: 1.05}, ursa: {bk: 0.98, pk: 1.11}, nim: {bk: 0.67, pk: 1.18}, bramwick: {bk: 0.98, pk: 1.18}, mirela: {bk: 1.34, pk: 1.15}, kestra: {bk: 1.33, pk: 0.99}, silk: {bk: 0.69, pk: 1.23}, cogsworth: {bk: 1.26, pk: 1.07}, zephyra: {bk: 1.85, pk: 1.04}, raven: {bk: 0.71, pk: 1.39}};
for (const [id, b] of Object.entries(BAL)) Object.assign(NEW_HEROES[id], b);
