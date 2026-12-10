// Hollowfire — CC0 models: KayKit characters (one shared animation library per rig size), KayKit buildings and props,
// Quaternius Stylized Nature MegaKit, Quaternius spider/bonfire/ghost. Loaded from assets/models/*.glb or, where .glb can't be
// served (claude.ai artifact), from packed base64 copies (assets/models.js for core files, assets/m/c_<name>.js per character).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const BASE = 'assets/models/';
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {}; let glbOk = true;
export const CORE = ['anim_medium', 'anim_large', 'anim_ual', 'weapons', 'env', 'nature', 'mon_ghost'];
export const UAL = new Set(['imp', 'puglin']); // Quaternius Bestiary, animated with the Universal Animation Library
export const LARGE = new Set(['blackknight', 'frostgolem', 'monstrosity', 'skeleton_golem', 'orcbrute', 'barbarian_large']);
const parse = (name) => new Promise((res) => {
  const b64 = window.__HF_MODELS && window.__HF_MODELS[name]; if (!b64) { res(false); return; }
  const bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  loader.parse(buf.buffer, '', (g) => { cache[name] = g; delete window.__HF_MODELS[name]; res(true); }, () => res(false));
});
const script = (src) => new Promise((res) => { const sc = document.createElement('script'); sc.src = src; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
const wait = {};
function loadOne(name, packedFile) {
  if (cache[name]) return Promise.resolve(true);
  if (wait[name]) return wait[name];
  const viaScript = async () => { window.__HF_MODELS = window.__HF_MODELS || {}; if (!window.__HF_MODELS[name]) await script(packedFile); return parse(name); };
  return (wait[name] = glbOk ? new Promise((res) => loader.load(BASE + name + '.glb', (g) => { cache[name] = g; res(true); }, undefined, () => { glbOk = false; viaScript().then(res); })) : viaScript());
}
let coreP = null;
export function loadCore() {
  if (!coreP) coreP = Promise.all(CORE.map(n => loadOne(n, 'assets/models.js'))).then(r => {
    // the animation libraries were merged from several files, so the loader made bone names unique (hips_4): undo that in the tracks
    for (const n of ['anim_medium', 'anim_large']) if (cache[n]) for (const c of cache[n].animations) for (const t of c.tracks) t.name = t.name.replace(/_\d+(?=\.)/, '');
    return r.every(Boolean);
  });
  return coreP;
}
export const loadChar = (n) => loadOne('c_' + n, `assets/m/c_${n}.js`);
export const charReady = (n) => !!cache['c_' + n];
export const coreReady = () => CORE.every(n => cache[n]);

let patchMat = (m) => m;
export function setPatch(f) { patchMat = f; }
const fixMat = (m) => { if (m.map) m.map.anisotropy = 4; if (m.alphaTest === 0 && m.transparent && m.map) { m.alphaTest = 0.45; m.transparent = false; } m.metalness = 0; return patchMat(m); };

// ---------- environment pieces (named roots inside env.glb / nature.glb) ----------
const srcOf = (name) => (cache.env && cache.env.scene.getObjectByName(name)) || (cache.nature && cache.nature.scene.getObjectByName(name)) || null;
export function piece(name) {
  const src = srcOf(name); if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
  o.traverse(m => { if (m.isMesh) { fixMat(m.material); m.castShadow = true; m.receiveShadow = true; } });
  return o;
}
// meshes of a piece with their transforms baked, for instancing: [{ geometry, material }] plus its height
const partCache = {};
export function pieceParts(name) {
  if (partCache[name] !== undefined) return partCache[name];
  const src = srcOf(name); if (!src) return (partCache[name] = null);
  src.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(src.matrixWorld).invert(), out = [];
  const box = new THREE.Box3();
  // geometry is quantized (normalized int16 + a node scale): turn positions/normals back into floats before baking the transform
  const deq = (geo) => { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) { if (k === 'position' || k === 'normal') { const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } else g.setAttribute(k, a); } if (geo.index) g.setIndex(geo.index); return g; };
  src.traverse(o => { if (o.isMesh) { const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); const g = deq(o.geometry).applyMatrix4(m); g.computeBoundingBox(); box.union(g.boundingBox); out.push({ geometry: g, material: fixMat(o.material) }); } });
  out.h = box.max.y - box.min.y; out.w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z); out.minY = box.min.y;
  return (partCache[name] = out);
}

// ---------- characters ----------
const CLIP = { idle: ['Idle_A', 'Idle_Loop'], idle2: ['Idle_B'], walk: ['Walking_A', 'Walk_Loop'], run: ['Running_A', 'Jog_Fwd_Loop'], hit: ['Hit_A', 'Hit_Chest'], die: ['Death_A', 'Death01'], spawn: ['Spawn_Ground', 'Skeletons_Awaken_Floor'], cheer: ['Cheering', 'Idle_B'],
  chop: ['Chopping', 'Melee_1H_Attack_Chop'], slash: ['Melee_1H_Attack_Slice_Diagonal', 'Melee_1H_Attack_Chop', 'Sword_Attack'], chop1: ['Melee_1H_Attack_Chop'], heavy: ['Melee_2H_Attack_Chop', 'Melee_1H_Attack_Chop', 'Sword_Attack'],
  spin: ['Melee_2H_Attack_Spin', 'Melee_1H_Attack_Chop'], dual: ['Melee_Dualwield_Attack_Slice', 'Melee_1H_Attack_Chop'], punch: ['Melee_Unarmed_Attack_Punch_A', 'Melee_1H_Attack_Chop', 'Punch_Cross'], block: ['Melee_Block_Attack', 'Melee_1H_Attack_Chop'],
  bow: ['Ranged_Bow_Release', 'Ranged_1H_Shoot', 'Throw'], shoot: ['Ranged_1H_Shoot', 'Throw'], shoot2: ['Ranged_2H_Shoot', 'Ranged_1H_Shoot'], cast: ['Ranged_Magic_Shoot', 'Throw', 'Spell_Simple_Shoot'], spell: ['Ranged_Magic_Spellcasting', 'Ranged_Magic_Shoot'],
  summon: ['Ranged_Magic_Summon', 'Ranged_Magic_Raise', 'Ranged_Magic_Shoot'], throw: ['Throw', 'Spell_Simple_Shoot'], wave: ['Waving', 'Idle_B'], sit: ['Sit_Floor_Idle', 'Idle_A'], taunt: ['Skeletons_Taunt', 'Idle_B'] };
const ONCE = new Set(['hit', 'die', 'spawn', 'cheer', 'slash', 'chop1', 'heavy', 'spin', 'dual', 'punch', 'block', 'bow', 'shoot', 'shoot2', 'cast', 'spell', 'summon', 'throw', 'taunt', 'wave']);
const glow = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, toneMapped: false, depthWrite: op >= 1 });
function weapon(name, tint) {
  const src = cache.weapons && cache.weapons.scene.getObjectByName(name); if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0);
  o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (tint) m.material.color.multiply(new THREE.Color(tint)); fixMat(m.material); m.castShadow = true; } });
  return o;
}
// alternative colour textures (assets/ui/tx_<name>.webp), sharing the original texture's settings
const skins = {}, texLoader = new THREE.TextureLoader();
export function loadSkin(n) { if (skins[n]) return skins[n].p; const e = skins[n] = { t: null }; e.p = new Promise(res => texLoader.load(`assets/ui/tx_${n}.webp`, (t) => { e.t = t; res(true); }, undefined, () => res(false))); return e.p; }
export const skinMap = (n, like) => skinTex(n, like);
export function repatch(m) { m.userData.hf = false; return patchMat ? patchMat(m) : m; }
function skinTex(n, like) { const e = skins[n]; if (!e || !e.t) return null; if (!e.ready) { const t = e.t; t.colorSpace = like.colorSpace; t.flipY = like.flipY; t.wrapS = like.wrapS; t.wrapT = like.wrapT; t.anisotropy = 4; t.needsUpdate = true; e.ready = true; } return e.t; }
// name: character file (lower case); o: { height, tint, right, left, rightTint, eyes, orb, emissive, hide, carry, shadows }
export function makeChar(name, o = {}) {
  const g = cache['c_' + name], lib = cache[UAL.has(name) ? 'anim_ual' : LARGE.has(name) ? 'anim_large' : 'anim_medium']; if (!g || !lib) return null;
  const rig = SkeletonUtils.clone(g.scene);
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); inner.add(rig);
  const box = new THREE.Box3().setFromObject(rig); const h = box.max.y - box.min.y || 1;
  const s = (o.height || 1.6) / h; rig.scale.setScalar(s); rig.position.y = -box.min.y * s; inner.rotation.y = Math.PI / 2;
  const mats = [];
  rig.traverse(m => { if (m.isMesh || m.isSkinnedMesh) {
    m.material = m.material.clone(); m.frustumCulled = false; m.castShadow = o.shadows !== false; m.receiveShadow = false;
    if (o.hide && o.hide.test(m.name)) m.visible = false;
    if (/Eyes/i.test(m.name) && o.eyes) { m.material = glow(o.eyes); return; }
    if (o.tint) m.material.color.multiply(new THREE.Color(o.tint));
    if (o.skin && m.material.map) { const t = skinTex(o.skin, m.material.map); if (t) m.material.map = t; }
    if (o.skinMat) { m.material.userData.hfMat = o.skinMat; m.material.userData.hfMatKey = o.skinKey || 's'; if (o.keepSkin) m.material.userData.hfMatSkin = true; }
    if (o.lit) m.material.userData.hfLit = true;
    if (UAL.has(name) && m.material.emissiveMap) { m.material.userData.hfGlow = true; m.material.emissive = new THREE.Color(1.6, 1.3, 1.0); m.material.emissiveIntensity = 1; }
    if (o.emissive) { m.material.emissive = new THREE.Color(o.emissive); m.material.emissiveIntensity = o.emissiveI || 0.4; }
    fixMat(m.material); mats.push(m.material);
  } });
  const attach = (bone, obj, sc = 1) => { const b = rig.getObjectByName(bone); if (!b || !obj) return null; const hold = new THREE.Group(); hold.add(obj); hold.scale.setScalar(sc); b.add(hold); return hold; };
  if (o.right) attach('handslotr', weapon(o.right, o.rightTint));
  if (o.left) attach('handslotl', weapon(o.left, o.leftTint));
  if (o.orb) { const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), glow(new THREE.Color(o.orb).multiplyScalar(2.2))); const hal = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), glow(o.orb, 0.28)); const grp = new THREE.Group(); grp.add(orb, hal); grp.position.y = o.orbY ?? 1.05; attach('handslotr', grp); }
  let carry = null; if (o.carry) { carry = piece('lumber'); if (carry) { carry.scale.setScalar(0.75); carry.rotation.set(0, Math.PI / 2, 0.2); carry.position.set(0, 0.35, -0.25); attach('chest', carry); carry.visible = false; } }
  const mixer = new THREE.AnimationMixer(rig), actions = {};
  const clips = lib.animations;
  for (const [k, list] of Object.entries(CLIP)) { const c = list.map(n => clips.find(x => x.name === n)).find(Boolean); if (c) { const a = mixer.clipAction(c); if (ONCE.has(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = k === 'die'; } actions[k] = a; } }
  let cur = null, lock = 0, flashT = -1;
  const play = (k, fade = 0.18) => { const a = actions[k]; if (!a || cur === a) return; a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  const e0 = mats.map(m => ({ c: m.emissive ? m.emissive.clone() : new THREE.Color(0), i: m.emissiveIntensity || 0, col: m.color ? m.color.clone() : null }));
  const api = {
    root, rig, mixer, name,
    state(k) { if (lock > 0 && k !== 'die') return; play(k); },
    once(k, dur, speed = 1) { const a = actions[k]; if (!a) return; a.timeScale = speed; if (cur === a) a.reset(); play(k, 0.08); lock = dur ?? a.getClip().duration / speed * 0.85; },
    update(dt) { if (lock > 0) lock -= dt; mixer.update(dt); },
    reset() { lock = 0; cur = null; mixer.stopAllAction(); play('idle', 0); api.flash(0); root.visible = true; },
    speed(k, v) { if (actions[k]) actions[k].timeScale = v; },
    carry(v) { if (carry) carry.visible = v; },
    flash(t) { if (t === flashT) return; flashT = t; mats.forEach((m, i) => { if (!m.emissive) return;
      if (m.emissiveMap) { if (t === 1) m.color.setRGB(2.6, 2.4, 2.3); else if (t === 2) m.color.setRGB(0.8, 1.3, 2.2); else m.color.copy(e0[i].col); return; }
      if (t === 1) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0.8; } else if (t === 2) { m.emissive.set('#5ab8ff'); m.emissiveIntensity = 0.5; } else { m.emissive.copy(e0[i].c); m.emissiveIntensity = e0[i].i; } }); },
    has: (k) => !!actions[k],
  };
  play('idle', 0); mixer.update(Math.random() * 1.5);
  return api;
}

// ---------- Quaternius rigs (spider in env.glb, ghost) ----------
export function makeQuat(file, o = {}) {
  let src, clips;
  if (file === 'spider') { if (!cache.env) return null; src = cache.env.scene.getObjectByName('spider'); clips = cache.env.animations.filter(a => /Spider/.test(a.name)); }
  else { const g = cache[file]; if (!g) return null; src = g.scene; clips = g.animations; }
  if (!src) return null;
  const rig = SkeletonUtils.clone(src); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); rig.scale.set(1, 1, 1);
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); inner.add(rig);
  rig.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig); const h = (o.byWidth ? Math.max(box.max.x - box.min.x, box.max.z - box.min.z) : box.max.y - box.min.y) || 1;
  const s = (o.size || 1) / h; rig.scale.setScalar(s); rig.position.y = -box.min.y * s; inner.rotation.y = o.yaw ?? Math.PI / 2;
  const mats = [];
  rig.traverse(m => { if (m.isMesh || m.isSkinnedMesh) { m.material = m.material.clone(); m.frustumCulled = false; m.castShadow = true; if (o.color) m.material.color.set(o.color); if (o.mul) m.material.color.multiply(new THREE.Color(o.mul));
    m.material.metalness = 0; m.material.roughness = 0.8; if (o.glow) { m.material.emissive = new THREE.Color(o.glow); m.material.emissiveIntensity = o.glowI || 0.5; } if (o.opacity) { m.material.transparent = true; m.material.opacity = o.opacity; m.material.depthWrite = false; }
    patchMat(m.material); mats.push(m.material); } });
  const mixer = new THREE.AnimationMixer(rig), actions = {};
  for (const [k, n] of Object.entries(o.map || {})) { const c = clips.find(x => x.name.replace(/^.*\|/, '') === n); if (c) { const a = mixer.clipAction(c); if (['attack', 'hit', 'die', 'spawn'].includes(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = k === 'die'; } actions[k] = a; } }
  let cur = null, lock = 0, flashT = -1;
  const play = (k, fade = 0.15) => { const a = actions[k] || (k === 'run' ? actions.walk : null); if (!a || cur === a) return; a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  const e0 = mats.map(m => ({ c: m.emissive ? m.emissive.clone() : new THREE.Color(0), i: m.emissiveIntensity || 0 }));
  const api = {
    root, rig, mixer,
    state(k) { if (lock > 0 && k !== 'die') return; play(k); },
    once(k, dur, speed = 1) { const a = actions[k]; if (!a) return; a.timeScale = speed; if (cur === a) a.reset(); play(k, 0.06); lock = dur ?? a.getClip().duration * 0.85; },
    update(dt) { if (lock > 0) lock -= dt; mixer.update(dt); },
    reset() { lock = 0; cur = null; mixer.stopAllAction(); play('idle', 0); api.flash(0); root.visible = true; },
    speed(k, v) { const a = actions[k]; if (a) a.timeScale = v; },
    carry() {}, has: (k) => !!actions[k],
    flash(t) { if (t === flashT) return; flashT = t; mats.forEach((m, i) => { if (t === 1) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0.8; } else { m.emissive.copy(e0[i].c); m.emissiveIntensity = e0[i].i; } }); },
  };
  play('idle', 0); mixer.update(Math.random() * 2);
  return api;
}
