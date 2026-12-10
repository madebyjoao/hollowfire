// Renders hero portraits / full-body art and item icons into assets/ui/*.png.
// Needs /home/claude/uigen (copies of the models + three, see BRIEF.md) served on :8126: node tools/make_ui.mjs
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import { execSync } from 'child_process';
const OUT = 'assets/ui'; fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync('tools/ui/index.html', '/home/claude/uigen/index.html');
try { execSync('curl -s -o /dev/null http://localhost:8126/index.html'); } catch (e) { execSync('cd /home/claude/uigen && (setsid nohup python3 -m http.server 8126 >/dev/null 2>&1 &) ; sleep 1'); }
const HERO = { bran: ['barbarian', [['handslotr', 'axe']]], wren: ['ranger', [['handslotl', 'bow']]], sly: ['rogue', [['handslotr', 'dagger'], ['handslotl', 'dagger']]], garrick: ['knight', [['handslotr', 'sword'], ['handslotl', 'shield']]],
  mira: ['cleric', [['handslotr', 'wand'], ['handslotl', 'book']]], sable: ['witch', [['handslotr', 'staffD']]], corvin: ['marksman', [['handslotr', 'crossbow']]], thorne: ['plantwarrior', [['handslotr', 'swordF']]], elder: ['lorekeeper', [['handslotr', 'staffB'], ['handslotl', 'book']]],
  kael: ['blackknight', [['handslotr', 'sword2']]], ember: ['mage', [['handslotr', 'staff']]], seraph: ['paladin_with_helmet', [['handslotr', 'hammer'], ['handslotl', 'pshield']]], fenrir: ['werewolf_wolf', []], mordra: ['necromancer', [['handslotr', 'skstaff']]], vex: ['tiefling', [['handslotr', 'wand']]],
  grub: ['orcraider', [['handslotr', 'orcaxe']]], tusk: ['orcbrute', [['handslotr', 'orcclub']]], hayate: ['ninja', [['handslotr', 'dagger'], ['handslotl', 'dagger']]], talon: ['avianswordsman', [['handslotr', 'sword']]],
  varn: ['vampire', [['handslotr', 'swordF']]], ulric: ['werewolf_man', []],
  shaman: ['druid', [['handslotr', 'druidstaff']]] };
const LARGE = new Set(['blackknight', 'orcbrute', 'monstrosity', 'barbarian_large', 'skeleton_golem']);
// v0.14 heroes from src/heroes2.js (base recolour as a colour matrix, like the game)
import { NEW_LOOKS } from '../src/heroes2.js';
import { hsvMat } from '../src/data.js';
const UALC = new Set(['puglin', 'imp']);
for (const [id, L] of Object.entries(NEW_LOOKS)) HERO[id] = [L.c, [L.right && ['handslotr', L.right], L.left && ['handslotl', L.left]].filter(Boolean), L.mat ? hsvMat(...L.mat) : null, L.eyes];
const jobs = [];
const FRAME = { gnash: { p: { dist: 2.0, focus: 0.35 }, b: { dist: 2.4 } }, mog: { p: { dist: 1.6 }, b: { dist: 2.6 } }, bonecrusher: { p: { dist: 1.5 } }, tusk: { b: { dist: 2.7, up: 0.1 }, p: { dist: 1.6, focus: 0.25 } }, varn: { b: { dist: 1.55 }, p: { dist: 1.0 } } };
for (const [id, [c, weapons, mat, eyes]] of Object.entries(HERO)) {
  const anim = UALC.has(c) ? '/m/anim_ual.glb' : LARGE.has(c) ? '/m/anim_large.glb' : '/m/anim_medium.glb';
  jobs.push({ out: `p_${id}.png`, file: `/m/c_${c}.glb`, anim, weapons, mat, eyes, clip: UALC.has(c) ? 'Idle_Loop' : undefined, w: 192, h: 192, portrait: true, yaw: 0.35, focus: 0.3, dist: 1.2, ...(FRAME[id] || {}).p });
  jobs.push({ out: `b_${id}.png`, file: `/m/c_${c}.glb`, anim, weapons, mat, eyes, w: 300, h: 380, yaw: 0.45, dist: 2.0, up: 0.18, clip: UALC.has(c) ? 'Idle_Loop' : 'Idle_B', t: 0.8, ...(FRAME[id] || {}).b });
}
const ITEM = { tr_spear: ['spear_A.gltf'], tr_archer: ['bow_A_withString.gltf'], tr_knight: ['shield_C.gltf'], gold: ['Money_Coins_Stack_Large.gltf'], gems: ['Gems_Pile_Small.gltf'], gem: ['Gem_Large.gltf'], scrolls: ['Scroll.glb', '#ffe8b0'], stones: ['Iron_Nuggets.gltf'], shards: ['Crystal2.glb', '#d8a8ff'],
  xp: ['Star.glb'], power: ['Crown.glb'], chest_wood: ['Chest_Closed.glb', '#c89060'], chest_silver: ['Chest_Closed.glb', '#d8e4f0'], chest_gold: ['Chest_Closed.glb', '#ffd870'], chest_open: ['Chest_Open.glb'],
  stone: ['Stone_Bricks_Stack_Medium.gltf'], food: ['Food_Crate_Large_Apples.gltf'],
  skull: ['Skull.glb'], heart: ['Heart.glb'], key: ['Key1.glb'], book: ['Book1_Closed.glb'], wood: ['Wood_Log_Stack.gltf'],
  w_C: ['sword_A.gltf'], w_R: ['axe_B.gltf'], w_E: ['sword_D.gltf'], w_L: ['sword_F.gltf'], w_M: ['sword_G.gltf'],
  a_C: ['Armor_Leather.glb'], a_R: ['Armor_Metal.glb'], a_E: ['Armor_Metal2.glb'], a_L: ['Armor_Golden.glb'], a_M: ['Armor_Black.glb'],
  h_C: ['shield_A.gltf'], h_R: ['shield_B.gltf'], h_E: ['shield_C.gltf'], h_L: ['shield_D.gltf'], h_M: ['shield_D.gltf', '#ff9ab0'],
  c_C: ['Ring1.glb'], c_R: ['Ring3.glb'], c_E: ['Necklace1.glb'], c_L: ['Necklace2.glb'], c_M: ['Necklace3.glb'] };
// shaman looks (v0.7): body renders per mask tint, icons per staff
const MASK_TINT = { spirit: null, ember: '#ffb27a', frost: '#a8dcff', night: '#a890d8', gold: '#ffe08a' };
for (const [k, tint] of Object.entries(MASK_TINT)) jobs.push({ out: `b_shaman_${k}.png`, file: '/m/c_druid.glb', anim: '/m/anim_medium.glb', weapons: [['handslotr', 'druidstaff']], w: 300, h: 380, yaw: 0.45, dist: 2.0, up: 0.18, clip: 'Idle_B', t: 0.8, tint });
const STAFF_F = { oak: 'druid_staff.gltf', mage: 'staff.gltf', bone: 'Skeleton_Staff.gltf', crystal: 'staff_B.gltf', sun: 'staff_D.gltf' };
for (const [k, f] of Object.entries(STAFF_F)) jobs.push({ out: `i_st_${k}.png`, file: `/m/${f}`, w: 128, h: 128, yaw: 0.9, pitch: 0.2, dist: 2.3, up: 0, rim: '#ffd7a0' });
// village buildings (KayKit Medieval Hexagon blue set, Halloween shrines): v_<id>.png
const VBI = { keep: 'building_castle_blue.gltf', lumber: 'building_lumbermill_blue.gltf', quarry: 'building_mine_blue.gltf', farm: 'building_windmill_blue.gltf', store: 'building_home_A_blue.gltf', market: 'building_market_blue.gltf',
  forge: 'building_blacksmith_blue.gltf', altar: 'shrine.gltf', tavern: 'building_tavern_blue.gltf', hearth: 'shrine_candles.gltf', workshop: 'building_watermill_blue.gltf', longhouse: 'building_home_B_blue.gltf', shrine: 'building_church_blue.gltf', warhall: 'building_barracks_blue.gltf', barracks: 'building_archeryrange_blue.gltf', tower: 'building_tower_A_blue.gltf', wall: 'wall_straight_gate.gltf' };
for (const [k, f] of Object.entries(VBI)) jobs.push({ out: `v_${k}.png`, file: `/m/${f}`, w: 128, h: 128, yaw: 0.6, pitch: 0, dist: 2.2, up: 0.5, rim: '#ffd7a0' });
// world map icons: lord castles / forts recoloured per lord (hexagons_medieval_<colour>.png made by hue-shifting the blue swatches), plots, lairs
const WI = { forest: 'trees_A_large.gltf', quarry: 'mountain_C.gltf', farmland: 'building_grain.gltf', gems: 'Gems_Chest.gltf', lair: 'crypt.gltf',
  ruin: 'arch.gltf', shrine: 'shrine_candles.gltf', goldmine: 'building_mine_blue.gltf', ev_caravan: 'wagon.gltf', ev_treasure: 'Chest_Closed.glb', ev_boss: 'c_skeleton_golem.glb' };
for (const c of ['red', 'green', 'gold', 'violet', 'teal', 'bone']) { WI['castle_' + c] = `w_castle_${c}.gltf`; WI['fort_' + c] = `w_tower_B_${c}.gltf`; }
for (const [k, f] of Object.entries(WI)) jobs.push({ out: `w_${k}.png`, file: `/m/${f}`, w: 128, h: 128, yaw: 0.6, pitch: 0, dist: 2.2, up: 0.5, rim: '#ffd7a0' });
for (const [k, [f, tint]] of Object.entries(ITEM)) jobs.push({ out: `i_${k}.png`, file: `/m/${f}`, tint, w: 128, h: 128, yaw: /^(w_|tr_)/.test(k) ? 0.8 : 0.5, pitch: 0, dist: /^(w_|tr_)/.test(k) ? 1.9 : 2.2, up: 0.5, rim: '#ffd7a0' });
for (const j of jobs) if (j.out === 'i_tr_archer.png') Object.assign(j, { yaw: 1.57, dist: 1.5 });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('console', m => { if (/ERR/.test(m.text())) console.log(m.text()); });
await p.goto('http://localhost:8126/index.html'); await p.waitForFunction(() => document.title === 'ready');
const only = process.argv[2], onlyRe = only && new RegExp(only);
for (const j of jobs) { if (onlyRe && !onlyRe.test(j.out)) continue; const url = await p.evaluate((j) => window.render(j), j); if (!url) { console.log('fail', j.out); continue; } fs.writeFileSync(`${OUT}/${j.out}`, Buffer.from(url.split(',')[1], 'base64')); }
await b.close();
// shrink: 8-bit palette PNGs
const sharp = (await import('sharp')).default;
for (const f of jobs.filter(j => !onlyRe || onlyRe.test(j.out)).map(j => j.out)) { const p2 = `${OUT}/${f}`; if (!fs.existsSync(p2)) continue; const buf = await sharp(p2).png({ palette: true, quality: 90, effort: 8 }).toBuffer(); fs.writeFileSync(p2, buf); }
console.log('ui images', fs.readdirSync(OUT).length, (fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(`${OUT}/${f}`).size, 0) / 1024 | 0) + ' KB');
