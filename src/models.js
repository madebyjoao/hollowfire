// Hollowfire — rigged CC0 models (KayKit Adventurers + Skeletons, Quaternius monsters), loaded from assets/models/*.glb
// or, where .glb can't be served (claude.ai artifact), from the packed base64 copy in assets/models.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const BASE = 'assets/models/';
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {}; let ready = null;
export const FILES = ['archer', 'falconer', 'sandmage', 'nomad', 'weapons', 'skwarrior', 'skminion', 'skelweapons', 'mon_ghost', 'mon_demon'];
const parse = (name) => new Promise((res) => {
  const b64 = window.__HF_MODELS && window.__HF_MODELS[name]; if (!b64) { res(false); return; }
  const bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  loader.parse(buf.buffer, '', (g) => { cache[name] = g; delete window.__HF_MODELS[name]; res(true); }, () => res(false));
});
export function loadModels() {
  if (ready) return ready;
  const one = (name) => new Promise((res) => loader.load(BASE + name + '.glb', (g) => { cache[name] = g; res(true); }, undefined, () => res(false)));
  const packed = () => new Promise((res) => { if (window.__HF_MODELS) { res(); return; } const sc = document.createElement('script'); sc.src = 'assets/models.js'; sc.onload = res; sc.onerror = res; document.head.appendChild(sc); });
  ready = (async () => {
    const r = await Promise.all(FILES.map(one)); if (r.every(Boolean)) return true;
    await packed(); const r2 = await Promise.all(FILES.map(n => cache[n] ? true : parse(n))); return r2.every(Boolean);
  })();
  return ready;
}
export const has = (n) => !!cache[n];

// patch hook: the renderer passes a function that adds the darkness shader to every material
let patchMat = (m) => m;
export function setPatch(f) { patchMat = f; }

function normalise(rig, height) {
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); inner.add(rig);
  const box = new THREE.Box3().setFromObject(rig); const h = box.max.y - box.min.y || 1;
  const s = height / h; rig.scale.setScalar(s); rig.position.y = -box.min.y * s; inner.rotation.y = Math.PI / 2;
  return { root, inner, s };
}
function animApi(rig, clips, map, onceKeys) {
  const mixer = new THREE.AnimationMixer(rig), actions = {};
  for (const [k, n] of Object.entries(map)) { const clip = clips.find(a => a.name === n); if (clip) actions[k] = mixer.clipAction(clip); }
  for (const k of onceKeys) if (actions[k]) { actions[k].setLoop(THREE.LoopOnce, 1); actions[k].clampWhenFinished = k === 'die'; }
  let cur = null, lock = 0;
  const play = (k, fade = 0.15) => { const a = actions[k]; if (!a || cur === a) return; a.reset().play(); if (cur) cur.crossFadeTo(a, fade, false); cur = a; };
  return {
    mixer, actions,
    state(k) { if (lock > 0 && k !== 'die') return; play(k); },
    once(k, dur) { const a = actions[k]; if (!a) return; if (cur === a) a.reset(); play(k, 0.06); lock = dur ?? a.getClip().duration * 0.8; },
    update(dt) { if (lock > 0) lock -= dt; mixer.update(dt); },
    reset() { lock = 0; cur = null; mixer.stopAllAction(); play('idle', 0); },
    speed(k, v) { if (actions[k]) actions[k].timeScale = v; },
  };
}
const glowMat = (c, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, toneMapped: false });
function collectMats(rig, tintFn) {
  const mats = [];
  rig.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.material = o.material.clone(); o.castShadow = false; o.frustumCulled = false; if (tintFn) tintFn(o); patchMat(o.material); mats.push(o.material); } });
  return mats;
}
function flashApi(mats) {
  let cur = -1; const e0 = mats.map(m => ({ c: m.emissive ? m.emissive.clone() : null, i: m.emissiveIntensity || 0 }));
  return (t) => { if (t === cur) return; cur = t; mats.forEach((m, i) => { if (!m.emissive) return; if (t === 1) { m.emissive.set('#ffffff'); m.emissiveIntensity = 0.8; } else if (t === 2) { m.emissive.set('#5ab8ff'); m.emissiveIntensity = 0.5; } else { m.emissive.copy(e0[i].c); m.emissiveIntensity = e0[i].i; } }); };
}

// ---------- weapons ----------
function bowModel(col = '#6b4424', str = '#e8dcc0') {
  const g = new THREE.Group(), k = 0.55, sc = 0.32;
  const limb = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 5, 16, Math.PI * 0.9), patchMat(new THREE.MeshLambertMaterial({ color: col })));
  limb.scale.set(sc * k, sc, sc); limb.position.set(0.02 - k * sc, 0, 0); limb.rotation.z = -Math.PI * 0.45; g.add(limb);
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.988 * sc * 2, 0.008), patchMat(new THREE.MeshLambertMaterial({ color: str }))); s.position.x = 0.02 - 0.844 * k * sc; g.add(s);
  return g;
}
function weapon(kind, tint) {
  if (kind === 'bow') return bowModel(tint || '#6b4424');
  const src = kind === 'staff' ? cache.weapons && cache.weapons.scene.getObjectByName('staff') : kind === 'axe' ? cache.skelweapons && cache.skelweapons.scene.getObjectByName('Skeleton_Axe') : kind === 'blade' ? cache.skelweapons && cache.skelweapons.scene.getObjectByName('Skeleton_Blade') : kind === 'shield' ? cache.skelweapons && cache.skelweapons.scene.getObjectByName('Skeleton_Shield_Small_A') : null;
  if (!src) return null;
  const o = src.clone(true); o.position.set(0, 0, 0); o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); if (tint) m.material.color.multiply(new THREE.Color(tint)); patchMat(m.material); } });
  return o;
}

// ---------- the shaman: KayKit Mage with a horned skull mask, feather collar and a glowing staff ----------
function skullMask() {
  const g = new THREE.Group();
  const bone = new THREE.MeshLambertMaterial({ color: '#efe8d6' }); patchMat(bone);
  const horn = new THREE.MeshLambertMaterial({ color: '#3fa9e8' }); patchMat(horn);
  const dark = new THREE.MeshLambertMaterial({ color: '#1a1420' }); patchMat(dark);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), bone); skull.scale.set(1.0, 0.92, 1.0); g.add(skull);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.5), bone); jaw.position.set(0, -0.38, 0.12); g.add(jaw);
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), dark); eye.position.set(sd * 0.19, 0.0, 0.42); eye.scale.z = 0.5; g.add(eye);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), glowMat('#7fe3ff')); glow.position.set(sd * 0.19, 0.0, 0.47); g.add(glow);
    // curled horn: a torus arc swept back and up
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 6, 12, Math.PI * 1.25), horn);
    h.position.set(sd * 0.5, 0.28, -0.05); h.rotation.set(0, sd > 0 ? -0.5 : Math.PI + 0.5, sd > 0 ? 0.2 : -0.2); g.add(h);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 6), horn); tip.position.set(sd * 0.82, 0.5, -0.1); tip.rotation.z = -sd * 0.6; g.add(tip);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 3), dark); nose.position.set(0, -0.16, 0.48); nose.rotation.x = Math.PI; g.add(nose);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), bone); t.position.set(-0.2 + i * 0.1, -0.28, 0.4); g.add(t); }
  return g;
}
function featherCollar() {
  const g = new THREE.Group(), cols = ['#3c7a3a', '#c9a24a', '#2f5f8f', '#3c7a3a'];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const m = new THREE.MeshLambertMaterial({ color: cols[i % cols.length] }); patchMat(m);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 4), m); f.position.set(Math.cos(a) * 0.36, -0.05, Math.sin(a) * 0.36); f.rotation.set(Math.sin(a) * 2.4, 0, -Math.cos(a) * 2.4); g.add(f); }
  return g;
}
const HERO_ANIM = { idle: 'Idle', run: 'Running_A', shoot: '1H_Ranged_Shooting', cast: 'Spellcast_Shoot', swing: 'Throw', hit: 'Hit_A', die: 'Death_A', cheer: 'Cheer' };
// kind: archer | falconer | sandmage | nomad ; o: { height, tint:{body,cape}, weapon:'bow'|'staff'|'axe', weaponTint, shaman }
export function makeHeroRig(kind, o = {}) {
  const g = cache[kind]; if (!g) return null;
  const rig = SkeletonUtils.clone(g.scene); const { root, s } = normalise(rig, o.height || 1.3);
  const mats = collectMats(rig, (m) => {
    if (o.shaman && /Hat/.test(m.name)) m.visible = false;
    if (o.shaman && /Head/.test(m.name)) m.visible = false;
    if (o.tint && /Body|Arm|Leg/.test(m.name) && o.tint.body) m.material.color.multiply(new THREE.Color(o.tint.body));
    if (o.tint && /Cape/.test(m.name) && o.tint.cape) m.material.color.multiply(new THREE.Color(o.tint.cape));
    if (o.tint && /Hat|Hood/.test(m.name) && o.tint.cape) m.material.color.multiply(new THREE.Color(o.tint.cape));
  });
  const attach = (n, obj, pos, rot, sc = 1) => { const b = rig.getObjectByName(n); if (!b || !obj) return; const h = new THREE.Group(); h.add(obj); if (pos) h.position.set(...pos); if (rot) h.rotation.set(...rot); h.scale.setScalar(sc / s); b.add(h); return h; };
  if (o.shaman) {
    attach('head', skullMask(), [0, 0.55, 0.05], null, 0.5);
    attach('chest', featherCollar(), [0, 0.42, 0], null, 0.7);
  }
  const w = o.weapon;
  if (w === 'bow') attach('handslotl', weapon('bow', o.weaponTint), [0, 0, 0], [0, 0, Math.PI / 2], 1.15);
  else if (w === 'staff') { // gnarled wooden staff with a glowing orb in a crook
    const st = new THREE.Group(), wm = patchMat(new THREE.MeshLambertMaterial({ color: o.weaponTint || '#5a3a22' }));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1.0, 6), wm); shaft.position.y = 0.05; st.add(shaft);
    const crook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 5, 10, Math.PI * 1.4), wm); crook.position.set(0.02, 0.6, 0); crook.rotation.z = -0.4; st.add(crook);
    if (o.orb) { const orb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat(o.orb)); orb.position.set(0, 0.6, 0); st.add(orb); const hal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), glowMat(o.orb, 0.25)); hal.position.copy(orb.position); st.add(hal); }
    attach('handslotr', st, [0, -0.25, 0], [0, 0, Math.PI / 2], 1.0); }
  else if (w === 'axe') attach('handslotr', weapon('axe', '#c8b090'), [0, 0, 0], null, 0.75);
  const A = animApi(rig, g.animations, HERO_ANIM, ['hit', 'die', 'cheer', 'shoot', 'cast', 'swing']);
  A.reset();
  return Object.assign(A, { root, rig, flash: flashApi(mats) });
}

// ---------- skeleton rigs (husks, brutes, the colossus, Kael) ----------
const SK_ANIM = { idle: 'Idle_Combat', walk: 'Walking_D_Skeletons', run: 'Running_C', attack: '1H_Melee_Attack_Chop', swing: '1H_Melee_Attack_Chop', hit: 'Hit_A', die: 'Death_C_Skeletons', spawn: 'Skeletons_Awaken_Floor', spin: '2H_Melee_Attack_Spin', cast: 'Spellcast_Shoot', shoot: '1H_Melee_Attack_Chop', cheer: 'Spellcast_Summon' };
// o: { file:'skwarrior'|'skminion', height, tint, eyes, right:'blade'|'axe', left:'shield', crown, hideHelmet }
export function makeSkelRig(o) {
  const g = cache[o.file], clips = cache.skwarrior; if (!g || !clips) return null;
  const rig = SkeletonUtils.clone(g.scene); const { root, s } = normalise(rig, o.height || 1.05);
  const mats = collectMats(rig, (m) => {
    if (o.hideHelmet && /Helmet/.test(m.name)) m.visible = false;
    if (/Eyes/.test(m.name)) { m.material = new THREE.MeshBasicMaterial({ color: o.eyes || '#ff3a2a', toneMapped: false }); return; }
    if (o.tint) m.material.color.multiply(new THREE.Color(o.tint));
  });
  const attach = (n, obj, sc = 0.62) => { const b = rig.getObjectByName(n); if (!b || !obj) return; const h = new THREE.Group(); h.add(obj); h.scale.setScalar(sc / s); b.add(h); };
  if (o.right) attach('handslotr', weapon(o.right, o.tint));
  if (o.left) attach('handslotl', weapon(o.left, o.tint));
  if (o.crown) { const gm = new THREE.MeshStandardMaterial({ color: '#f0c040', metalness: 0.7, roughness: 0.3, emissive: '#3a2a00' }); patchMat(gm); const cr = new THREE.Group();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.2, 4), gm); sp.position.set(Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2); cr.add(sp); }
    cr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.07, 16), gm)); cr.position.y = 0.58; const b = rig.getObjectByName('head'); if (b) b.add(cr); }
  const A = animApi(rig, clips.animations, SK_ANIM, ['attack', 'swing', 'hit', 'die', 'spawn', 'spin', 'cast', 'shoot', 'cheer']);
  A.reset();
  return Object.assign(A, { root, rig, flash: flashApi(mats) });
}

// ---------- Quaternius monsters (shades = ghost, fiends = demon) ----------
const MON_ANIM = {
  flying: { idle: 'Flying_Idle', walk: 'Flying_Idle', run: 'Fast_Flying', attack: 'Headbutt', hit: 'HitReact', die: 'Death' },
  big: { idle: 'Idle', walk: 'Walk', run: 'Run', attack: 'Weapon', hit: 'HitReact', die: 'Death', cast: 'Wave' },
};
export function makeMonRig(o) {
  const g = cache['mon_' + o.m]; if (!g) return null;
  const rig = SkeletonUtils.clone(g.scene); const { root } = normalise(rig, o.height || 1);
  const mats = collectMats(rig, (m) => { const mt = m.material; if (o.color) { mt.color.set(o.color); } if (o.mul) mt.color.multiply(new THREE.Color(o.mul)); mt.metalness = 0; mt.roughness = 0.85;
    if (o.glow) { mt.emissive = new THREE.Color(o.glow); mt.emissiveIntensity = o.glowI || 0.5; } if (o.opacity) { mt.transparent = true; mt.opacity = o.opacity; mt.depthWrite = false; } });
  const A = animApi(rig, g.animations, MON_ANIM[o.fam], ['attack', 'hit', 'die', 'cast']);
  A.reset(); A.mixer.update(Math.random() * 2);
  return Object.assign(A, { root, rig, flash: flashApi(mats) });
}
