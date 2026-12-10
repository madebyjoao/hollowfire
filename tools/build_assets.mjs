// Hollowfire asset pipeline: picks CC0 KayKit / Quaternius models from /home/claude/kits, compresses them and writes assets/models/*.glb
//   c_<name>.glb   one rigged character (no clips, 512 px texture)
//   anim_medium.glb / anim_large.glb   only the clips the game uses (they play on any KayKit rig of that size by bone name)
//   weapons.glb / env.glb   many small models in one file, each under a root node named after it
// Sources (all CC0): github.com/GeorgeQLe/assets-kaykit-3d-characters, GeorgeQLe/assets-kaykit-3d-props,
// KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0, trebeljahr/quaternius-showcase (Quaternius spider, bonfire).
// Run: node tools/build_assets.mjs   (needs the kits cloned, see BRIEF.md)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, prune, dedup, textureCompress, meshopt, unpartition, resample } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const KC = '/home/claude/kits/assets-kaykit-3d-characters/assets/kaykit', KP = '/home/claude/kits/assets-kaykit-3d-props/assets/kaykit';
const HEX = '/home/claude/kits/KayKit-Medieval-Hexagon-Pack-1.0/addons/kaykit_medieval_hexagon_pack/Assets/gltf', Q = '/home/claude/kits/quaternius-showcase/public/glb';
const NM = '/home/claude/kits/tilakverse-assets/quaternius/stylized-nature-megakit/glTF';
const OUT = 'assets/models'; fs.mkdirSync(OUT, { recursive: true });
const find = (root, name) => { const hits = []; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/fbx|obj|unity/i.test(f.name)) walk(p); } else if (f.name === name) hits.push(p); } }; walk(root); return hits.sort((a, b) => a.length - b.length)[0]; };

const CHARS = ['Barbarian', 'Ranger', 'Rogue', 'Knight', 'Druid', 'Mage', 'Rogue_Hooded', 'Witch', 'Cleric', 'Marksman', 'PlantWarrior', 'BlackKnight', 'Paladin_with_Helmet', 'Werewolf_Wolf', 'Necromancer', 'Tiefling',
  'Farmer_A', 'Farmer_B', 'Caveman', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'Skeleton_Mage', 'Skeleton_Golem', 'Monstrosity', 'FrostGolem', 'Lorekeeper',
  'Vampire', 'Werewolf_Man', 'AvianSwordsman', 'Ninja', 'OrcBrute', 'OrcRaider',
  // v0.14 heroes
  'Paladin', 'Survivalist', 'MagicalGirl', 'Engineer', 'Hoarder', 'Barbarian_Large', 'Helper_A', 'Monster'];
const ANIMS = {
  medium: { files: ['General', 'MovementBasic', 'CombatMelee', 'CombatRanged', 'Tools', 'Simulation', 'Special'], clips: ['Idle_A', 'Idle_B', 'Hit_A', 'Death_A', 'Death_B', 'Spawn_Ground', 'Throw', 'Walking_A', 'Walking_B', 'Running_A', 'Running_B',
    'Melee_1H_Attack_Chop', 'Melee_1H_Attack_Slice_Diagonal', 'Melee_2H_Attack_Chop', 'Melee_2H_Attack_Spin', 'Melee_Dualwield_Attack_Slice', 'Melee_Unarmed_Attack_Punch_A', 'Melee_Block_Attack',
    'Ranged_Bow_Release', 'Ranged_Bow_Draw', 'Ranged_1H_Shoot', 'Ranged_2H_Shoot', 'Ranged_Magic_Shoot', 'Ranged_Magic_Spellcasting', 'Ranged_Magic_Summon', 'Ranged_Magic_Raise',
    'Chopping', 'Chop', 'Cheering', 'Waving', 'Sit_Floor_Idle', 'Skeletons_Awaken_Floor', 'Skeletons_Walking', 'Skeletons_Idle', 'Skeletons_Death', 'Skeletons_Taunt'] },
  large: { files: ['General', 'MovementBasic', 'CombatMelee', 'Special', 'Simulation'], clips: null },
};
const WEAPONS = { axe: 'axe_1handed.gltf', axe2: 'axe_2handed.gltf', sword: 'sword_1handed.gltf', sword2: 'sword_2handed.gltf', bow: 'bow_withString.gltf', crossbow: 'crossbow_1handed.gltf', staff: 'staff.gltf', druidstaff: 'druid_staff.gltf',
  wand: 'wand.gltf', shield: 'shield_round.gltf', shieldsq: 'shield_square_color.gltf', shieldsp: 'shield_spikes_color.gltf', dagger: 'dagger.gltf', book: 'spellbook_open.gltf', quiver: 'quiver.gltf',
  skblade: 'Skeleton_Blade.gltf', skaxe: 'Skeleton_Axe.gltf', skstaff: 'Skeleton_Staff.gltf', skshield: 'Skeleton_Shield_Small_A.gltf', golemaxe: 'Skeleton_Golem_Axe.gltf',
  hammer: 'hammer_B.gltf', pshield: 'shield_B.gltf', scythe: 'scythe.gltf', halberd: 'halberd.gltf', staffB: 'staff_B.gltf', staffD: 'staff_D.gltf', swordF: 'sword_F.gltf', orcaxe: 'Orc_Axe.gltf.glb', orcclub: 'Orc_Club.gltf.glb' };
const ENV = {
  // KayKit Medieval Hexagon (camp buildings and nature)
  tent: 'tent', home_A: 'building_home_A_blue', home_B: 'building_home_B_blue', tower_base: 'building_tower_base_blue', tower_A: 'building_tower_A_blue', tower_B: 'building_tower_B_blue',
  lumbermill: 'building_lumbermill_blue', well: 'building_well_blue', church: 'building_church_blue', windmill: 'building_windmill_blue', blacksmith: 'building_blacksmith_blue', market: 'building_market_blue',
  castle: 'building_castle_blue', mine: 'building_mine_blue', tavern: 'building_tavern_blue', barracks: 'building_barracks_blue', archery: 'building_archeryrange_blue', watermill: 'building_watermill_blue', catapult: 'building_tower_catapult_blue', wall: 'wall_straight', wall_gate: 'wall_straight_gate',
  scaffolding: 'building_scaffolding', stage_A: 'building_stage_A', stage_B: 'building_stage_B', stage_C: 'building_stage_C', ruin: 'building_destroyed',
  tree_A: 'tree_single_A', tree_B: 'tree_single_B', tree_A_cut: 'tree_single_A_cut', tree_B_cut: 'tree_single_B_cut', trees_A: 'trees_A_large', trees_B: 'trees_B_large', trees_Am: 'trees_A_medium',
  rock_A: 'rock_single_A', rock_B: 'rock_single_B', rock_C: 'rock_single_C', rock_D: 'rock_single_D', rock_E: 'rock_single_E',
  barrel: 'barrel', crate: 'crate_A_big', crate2: 'crate_B_small', lumber: 'resource_lumber', stone: 'resource_stone', sack: 'sack', wheelbarrow: 'wheelbarrow', weaponrack: 'weaponrack', target: 'target', bucket_arrows: 'bucket_arrows', fence_wood: 'fence_wood_straight',
  // KayKit Medieval Hexagon: world map tiles (auto-joined by their water/road edges) and nature
  hex_grass: 'hex_grass', hex_water: 'hex_water', hex_coast_B: 'hex_coast_B', hex_coast_C: 'hex_coast_C', hex_coast_D: 'hex_coast_D', hex_river_A: 'hex_river_A', hex_river_B: 'hex_river_B', hex_river_C: 'hex_river_C', hex_river_D: 'hex_river_D', hex_river_E: 'hex_river_E', hex_river_F: 'hex_river_F', hex_river_G: 'hex_river_G', hex_river_H: 'hex_river_H', hex_river_I: 'hex_river_I', hex_river_J: 'hex_river_J', hex_river_K: 'hex_river_K', hex_river_L: 'hex_river_L', hex_river_crossing_A: 'hex_river_crossing_A', hex_road_A: 'hex_road_A', hex_road_B: 'hex_road_B', hex_road_C: 'hex_road_C', hex_road_D: 'hex_road_D', hex_road_E: 'hex_road_E', hex_road_F: 'hex_road_F', hex_road_G: 'hex_road_G', hex_road_H: 'hex_road_H', hex_road_I: 'hex_road_I', hex_road_J: 'hex_road_J', hex_road_K: 'hex_road_K', hex_road_L: 'hex_road_L', hex_road_M: 'hex_road_M', mountain_A: 'mountain_A', mountain_B: 'mountain_B', mountain_C: 'mountain_C', mountain_A_grass_trees: 'mountain_A_grass_trees', mountain_B_grass_trees: 'mountain_B_grass_trees', mountain_C_grass: 'mountain_C_grass', hills_A_trees: 'hills_A_trees', hills_B_trees: 'hills_B_trees', hills_C: 'hills_C', hill_single_A: 'hill_single_A', trees_A_medium: 'trees_A_medium', trees_B_medium: 'trees_B_medium', trees_A_small: 'trees_A_small', trees_B_small: 'trees_B_small', cloud_big: 'cloud_big', cloud_small: 'cloud_small', flag_blue: 'flag_blue', flag_red: 'flag_red', flag_green: 'flag_green', flag_yellow: 'flag_yellow', building_grain: 'building_grain', waterlily_A: 'waterlily_A', waterplant_A: 'waterplant_A',
  // KayKit Halloween Bits (dark forest dressing)
  lantern: 'lantern_standing', post_lantern: 'post_lantern', post_skull: 'post_skull', shrine: 'shrine', shrine_candles: 'shrine_candles', skull_candle: 'skull_candle', candles: 'candle_triple',
  grave_A: 'grave_A', grave_B: 'grave_B', gravestone: 'gravestone', gravemarker: 'gravemarker_A', fence_iron: 'fence', fence_broken: 'fence_broken', arch: 'arch', crypt: 'crypt', coffin: 'coffin',
  dead_L: 'tree_dead_large', dead_M: 'tree_dead_medium', dead_S: 'tree_dead_small', dead_D: 'tree_dead_large_decorated', pine_O: 'tree_pine_orange_medium', pine_Y: 'tree_pine_yellow_medium',
  pumpkin: 'pumpkin_orange_jackolantern', haybale: 'haybale', wagon: 'wagon', ribcage: 'ribcage', bone: 'bone_A', skull: 'skull', scarecrow: 'scarecrow', plaque_candles: 'plaque_candles',
  // KayKit Resource Bits (wood piles by the fire)
  logstack: 'Wood_Log_Stack', planks: 'Wood_Planks_Stack_Medium', gems_pile: 'Gems_Pile_Small',
  // Quaternius (CC0)
  bonfire: 'Q:survival_pack/Bonfire', spider: 'Q:easy_enemies_pack/Spider',
};
const envPath = (v) => {
  if (v.startsWith('Q:')) return `${Q}/${v.slice(2)}.glb`;
  return find(HEX, v + '.gltf') || find(`${KP}/halloween-bits-1.0`, v + '.gltf') || find(`${KP}/resource-bits-1.0`, v + '.gltf');
};

async function finish(doc, file, tex = 512, level = 'medium') {
  // samplers of disposed animations/channels stay in the graph and keep their accessors alive: drop them
  const live = new Set(); for (const a of doc.getRoot().listAnimations()) for (const ch of a.listChannels()) live.add(ch.getSampler());
  for (const a of doc.getRoot().listAccessors()) { const ps = a.listParents().filter(p => p.propertyType !== 'Root'); if (!ps.length || (ps.every(p => p.propertyType === 'AnimationSampler') && !ps.some(p => live.has(p)))) a.dispose(); }
  await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, resize: [tex, tex], targetFormat: 'webp', quality: 82 }), unpartition(), meshopt({ encoder: MeshoptEncoder, level }));
  await io.write(`${OUT}/${file}`, doc); return fs.statSync(`${OUT}/${file}`).size;
}
// group a document's scene under one named root node, then merge it into the target
async function mergeNamed(target, file, name) {
  const src = await io.read(file); const scene = src.getRoot().getDefaultScene() || src.getRoot().listScenes()[0];
  const root = src.createNode(name); for (const c of scene.listChildren()) { scene.removeChild(c); root.addChild(c); } scene.addChild(root);
  for (const a of src.getRoot().listAnimations()) a.setName(a.getName().replace(/^.*\|/, ''));
  mergeDocuments(target, src);
}
function collapseScenes(doc) { const sc = doc.getRoot().listScenes(); const main = sc[0]; for (const s of sc.slice(1)) { for (const c of s.listChildren()) { s.removeChild(c); main.addChild(c); } s.dispose(); } doc.getRoot().setDefaultScene(main); }

const only = process.argv[2];
let total = 0;
if (!only || only === 'chars') for (const n of CHARS) {
  if (process.env.CHARS && !process.env.CHARS.split(',').includes(n)) continue;
  const f = find(KC, n + '.glb'); if (!f) { console.log('missing', n); continue; }
  const doc = await io.read(f); for (const a of doc.getRoot().listAnimations()) a.dispose();
  // a few characters keep their texture as a separate png: attach it when the glb has none
  if (!doc.getRoot().listTextures().length) {
    // e.g. OrcRaider: texture shipped beside the model as textures/*_A.png
    const dir = path.dirname(path.dirname(f)), td = ['textures', 'texture'].map(x => path.join(dir, x)).find(x => fs.existsSync(x));
    const png = td && fs.readdirSync(td).filter(x => /_A\.png$|texture\.png$/i.test(x))[0];
    if (png) { const tex = doc.createTexture(png).setImage(fs.readFileSync(path.join(td, png))).setMimeType('image/png'); for (const mt of doc.getRoot().listMaterials()) mt.setBaseColorTexture(tex).setBaseColorFactor([1, 1, 1, 1]); console.log('attached', png, 'to', n); }
    else console.log('no texture in', n);
  }
  const s = await finish(doc, `c_${n.toLowerCase()}.glb`); total += s; console.log('char', n, (s / 1024 | 0) + ' KB');
}
if (!only || only === 'anims') for (const [rig, A] of Object.entries(ANIMS)) {
  const R = rig === 'medium' ? 'Rig_Medium' : 'Rig_Large', dir = `${KC}/character-animations-1.1/Animations/gltf/${R}`;
  const doc = await io.read(`${dir}/${R}_${A.files[0]}.glb`);
  for (const f of A.files.slice(1)) { const src = await io.read(`${dir}/${R}_${f}.glb`); mergeDocuments(doc, src); }
  collapseScenes(doc);
  const seen = new Set();
  for (const a of doc.getRoot().listAnimations()) { const n = a.getName(); if ((A.clips && !A.clips.includes(n)) || seen.has(n) || n === 'T-Pose') a.dispose(); else seen.add(n); }
  for (const m of doc.getRoot().listMeshes()) m.dispose(); for (const s of doc.getRoot().listSkins()) s.dispose();
  // keep rotations for every bone, translation only for the hips/root (scale and limb translations never change in these clips)
  for (const a of doc.getRoot().listAnimations()) for (const ch of a.listChannels()) {
    const p = ch.getTargetPath(), n = (ch.getTargetNode() && ch.getTargetNode().getName()) || '';
    if (p === 'scale' || (p === 'translation' && !/^(hips|root)$/i.test(n))) { const sm = ch.getSampler(); ch.dispose(); if (sm) sm.dispose(); }
  }
  await doc.transform(resample({ tolerance: 2e-4 }));
  const s = await finish(doc, `anim_${rig}.glb`, 512, 'high'); total += s; console.log('anims', rig, [...seen].length, 'clips', (s / 1024 | 0) + ' KB');
}
if (!only || only === 'weapons') {
  const doc = new (await import('@gltf-transform/core')).Document(); doc.createBuffer(); doc.createScene('weapons');
  for (const [k, file] of Object.entries(WEAPONS)) { const f = find(KC, file) || find(`${KP}/fantasy-weapons-bits-1.0`, file); if (!f) { console.log('missing weapon', file); continue; } await mergeNamed(doc, f, k); }
  collapseScenes(doc);
  const s = await finish(doc, 'weapons.glb', 256); total += s; console.log('weapons', (s / 1024 | 0) + ' KB');
}
if (!only || only === 'env') {
  const doc = new (await import('@gltf-transform/core')).Document(); doc.createBuffer(); doc.createScene('env');
  for (const [k, v] of Object.entries(ENV)) { const f = envPath(v); if (!f) { console.log('missing env', v); continue; } await mergeNamed(doc, f, k); }
  collapseScenes(doc);
  const s = await finish(doc, 'env.glb', 512); total += s; console.log('env', (s / 1024 | 0) + ' KB');
}
// Quaternius Stylized Nature MegaKit (github.com/tilakpatell/tilakverse-assets, CC0): trees, rocks, grass, flowers
const NATURE = ['Pine_1', 'Pine_3', 'Pine_5', 'GiantPine_1', 'GiantPine_4', 'TallThick_1', 'TallThick_3', 'DeadTree_1', 'DeadTree_3', 'DeadTree_5', 'TwistedTree_1', 'TwistedTree_3',
  'Rock_Big_1', 'Rock_Big_2', 'Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3', 'Bush_Common', 'Bush_Large', 'Bush_Common_Flowers', 'Fern_1', 'Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Tall', 'Grass_Wide_Short',
  'Mushroom_Common', 'Mushroom_RedCap', 'Mushroom_Oyster', 'Plant_2', 'Plant_7', 'Flower_2_Group', 'Flower_3_Group', 'Clover_1'];
if (!only || only === 'nature') {
  const doc = new (await import('@gltf-transform/core')).Document(); doc.createBuffer(); doc.createScene('nature');
  for (const n of NATURE) { const f = `${NM}/${n}.gltf`; if (!fs.existsSync(f)) { console.log('missing nature', n); continue; } await mergeNamed(doc, f, n); }
  collapseScenes(doc);
  for (const m of doc.getRoot().listMaterials()) { const t = m.getNormalTexture(); if (t) m.setNormalTexture(null); m.setMetallicFactor(0); }
  const s = await finish(doc, 'nature.glb', 512); total += s; console.log('nature', (s / 1024 | 0) + ' KB', 'tris', doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().reduce((b, p) => b + (p.getIndices() ? p.getIndices().getCount() / 3 : 0), 0), 0));
}
// Quaternius Bestiary (Imp, Puglin; Quaternius Asset License: use in games OK, no redistribution as assets) animated with the
// CC0 Universal Animation Library (same UE-style skeleton). Variant colour textures go to assets/ui/tx_<name>_<n>.webp.
const BEST = '/home/claude/packs/bestiary/Bestiary - Dungeon Monsters Kit[Standard]', UALF = '/home/claude/kits/ual/UAL1_Standard.glb';
const UAL_CLIPS = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sword_Attack', 'Punch_Cross', 'Spell_Simple_Shoot', 'Hit_Chest', 'Death01'];
if (!only || only === 'bestiary') {
  for (const n of ['Imp', 'Puglin']) {
    const doc = await io.read(`${BEST}/Exports/GLB (Godot-Unreal)/${n}.glb`);
    for (const m of doc.getRoot().listMaterials()) { m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); m.setOcclusionTexture(null); m.setMetallicFactor(0); m.setRoughnessFactor(0.85); }
    const s = await finish(doc, `c_${n.toLowerCase()}.glb`); total += s; console.log('char', n, (s / 1024 | 0) + ' KB');
    for (const v of [2, 3]) { await sharp(`${BEST}/Textures/T_${n}_BaseColor_${v}.png`).resize(512, 512).webp({ quality: 82 }).toFile(`assets/ui/tx_${n.toLowerCase()}_${v}.webp`); }
  }
  const doc = await io.read(UALF);
  for (const a of doc.getRoot().listAnimations()) if (!UAL_CLIPS.includes(a.getName())) a.dispose();
  for (const m of doc.getRoot().listMeshes()) m.dispose(); for (const s of doc.getRoot().listSkins()) s.dispose();
  for (const a of doc.getRoot().listAnimations()) for (const ch of a.listChannels()) {
    const p = ch.getTargetPath(), n = (ch.getTargetNode() && ch.getTargetNode().getName()) || '';
    if (p === 'scale' || /^(index|middle|ring|pinky|thumb)_/.test(n) || (p === 'translation' && !/^(pelvis)$/i.test(n))) { const sm = ch.getSampler(); ch.dispose(); if (sm) sm.dispose(); }
  }
  await doc.transform(resample({ tolerance: 2e-4 }));
  const s = await finish(doc, 'anim_ual.glb', 512, 'high'); total += s; console.log('anims ual', doc.getRoot().listAnimations().length, 'clips', (s / 1024 | 0) + ' KB');
}
console.log('total', (total / 1024 | 0) + ' KB');
