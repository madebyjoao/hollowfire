// Hollowfire — Three.js renderer. Reads the sim state every frame; never changes it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PLOTS, BUILDINGS, ENEMIES, HEROES, MAP_R } from './data.js';
import { lights, fireR } from './sim.js';
import { loadModels, makeHeroRig, makeSkelRig, makeMonRig, setPatch } from './models.js';

const TAU = Math.PI * 2;
let renderer, scene, camera, clock, W = 1, H = 1, quality = 'high';
const camT = new THREE.Vector3(), camOff = new THREE.Vector3(0, 14, 9.6);

// ---------------------------------------------------------------- darkness: every lit material darkens outside the light circles
const MAXL = 20;
const HFU = { hfL: { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0, 0, -10, 0)) }, hfN: { value: 1 }, hfT: { value: 0 }, hfDay: { value: 0 } };
const HF_HEAD = `uniform vec4 hfL[${MAXL}]; uniform int hfN; uniform float hfT; uniform float hfDay; varying vec3 hfW;
float hfLight(vec2 p, out float torch){ float lf=0., lt=0.; for(int i=0;i<${MAXL};i++){ if(i>=hfN) break; vec4 c=hfL[i]; float d=length(p-c.xy); float l=1.0-smoothstep(c.z-1.6, c.z+0.3, d); if(c.w>1.5) lt=max(lt,l); else lf=max(lf,l);} torch = lt/(lf+lt+1e-3); return max(max(lf,lt), hfDay); }`;
function patch(m, ground) {
  if (!m || m.userData.hf) return m; m.userData.hf = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, HFU);
    sh.vertexShader = 'varying vec3 hfW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hfWp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hfWp = instanceMatrix * hfWp;
      #endif
      hfW = (modelMatrix * hfWp).xyz;`);
    sh.fragmentShader = HF_HEAD + '\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float hfTorch; float hfL0 = hfLight(hfW.xz, hfTorch);
      vec3 hfTint = mix(vec3(0.82,0.96,1.18), vec3(1.18,0.95,0.72), hfTorch);
      vec3 hfLit = gl_FragColor.rgb * mix(vec3(1.0), hfTint, 1.0 - hfDay);
      vec3 hfDark = gl_FragColor.rgb * vec3(0.05,0.06,0.12) + vec3(0.004,0.006,0.016);
      gl_FragColor.rgb = mix(hfDark, hfLit, hfL0);
      ${ground ? `float hfD = length(hfW.xz - hfL[0].xy); float hfR = hfL[0].z;
      gl_FragColor.rgb += vec3(0.12,0.45,1.0) * ((1.0-smoothstep(0.0, 1.3, abs(hfD - hfR))) * 0.35 + (1.0-smoothstep(0.0, hfR, hfD)) * 0.06) * (1.0 - hfDay*0.7);` : ''}`);
  };
  m.customProgramCacheKey = () => ground ? 'hfg' : 'hf';
  return m;
}
setPatch(patch);
const lam = (c) => patch(new THREE.MeshLambertMaterial({ color: c }));
const basic = (c, op = 1, add) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1 || !!add, opacity: op, depthWrite: !add && op >= 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });

// ---------------------------------------------------------------- flames: instanced billboards with a procedural flame shader
const flameMat = (bright = 1) => new THREE.ShaderMaterial({
  uniforms: { uT: HFU.hfT, uB: { value: bright } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec2 vUv; varying float vSeed; varying vec3 vCol;
    void main(){ vUv = uv; vec4 c = instanceMatrix * vec4(0.,0.,0.,1.); vSeed = fract(sin(dot(c.xz, vec2(12.9898,78.233)))*43758.5453);
      vCol = vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
        vCol = instanceColor;
      #endif
      float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz);
      vec4 mv = modelViewMatrix * c; mv.xy += position.xy * vec2(sx, sy); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uT; uniform float uB; varying vec2 vUv; varying float vSeed; varying vec3 vCol;
    void main(){ float t = uT * (2.6 + vSeed) + vSeed * 40.; vec2 p = vUv; float y = p.y;
      float sway = (sin(y*5.0 - t*1.9) * 0.10 + sin(y*11.0 - t*3.1) * 0.05) * y;
      float x = (p.x - 0.5) * 2.0 + sway;
      float h = 0.78 + 0.22 * sin(t*1.3 + vSeed*6.);
      float w = sqrt(max(0., 1.0 - y/h)) * smoothstep(0.0, 0.18, y) * 0.95;
      float f = 1.0 - smoothstep(w*0.25, w + 0.001, abs(x));
      float core = (1.0 - smoothstep(0.0, w*0.55 + 0.001, abs(x))) * (1.0 - smoothstep(h*0.2, h, y));
      vec3 col = mix(vCol, vec3(1.0), core*0.75) * (f + core*0.6) * uB;
      gl_FragColor = vec4(col, f); }`,
});
let flameGeo;
function flames(n, bright) { const m = new THREE.InstancedMesh(flameGeo, flameMat(bright), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.renderOrder = 5; return m; }

// ---------------------------------------------------------------- tiny helpers
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
function setInst(im, i, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy ?? sx, sz ?? sx); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); }
// bake coloured primitives into one geometry (one draw call per building)
function bake(parts) {
  const geos = parts.map(([geo, col, pos, rot, sc]) => { const g = geo.clone().toNonIndexed(); _e.set(...(rot || [0, 0, 0])); _q.setFromEuler(_e); _p.set(...(pos || [0, 0, 0])); _s.set(...(Array.isArray(sc) ? sc : [sc ?? 1, sc ?? 1, sc ?? 1])); _m.compose(_p, _q, _s); g.applyMatrix4(_m);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); _c.set(col); for (let i = 0; i < n; i++) { c[i * 3] = _c.r; c[i * 3 + 1] = _c.g; c[i * 3 + 2] = _c.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; });
  return mergeGeometries(geos);
}
const VCM = () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }));
const G = {};

// ---------------------------------------------------------------- state
const R = { ready: false, rigs: false, S: null, mode: 'home' };
let world, ground, trees = {}, fireG, fireFlames, ringFlames, torchFlames, plotRings, bld = [], villInst = {}, spiderInst = {}, shotInst, arrowInst, particles, bars, eyes;
let shaman = null, heroRigs = [], enemyRigs = new Map(), pools = {}, fx = [], ringPool = [], boltPool = [], beamPool = [];
const P = { n: 0, max: 400, life: new Float32Array(400), x: new Float32Array(400), y: new Float32Array(400), z: new Float32Array(400), vx: new Float32Array(400), vy: new Float32Array(400), vz: new Float32Array(400), s: new Float32Array(400), col: [] };

export function init(canvas, q = 'high') {
  quality = q;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'high', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#05070d');
  camera = new THREE.PerspectiveCamera(36, 2, 0.5, 120);
  clock = new THREE.Clock();
  R.hemi = new THREE.HemisphereLight('#bcd6ff', '#2a2a3a', 1.6); scene.add(R.hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 1.5); sun.position.set(-6, 14, 8); scene.add(sun);
  flameGeo = new THREE.PlaneGeometry(1, 1); flameGeo.translate(0, 0.5, 0);
  G.box = new THREE.BoxGeometry(1, 1, 1); G.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8); G.cone = new THREE.ConeGeometry(0.5, 1, 7); G.sph = new THREE.SphereGeometry(0.5, 10, 8); G.ico = new THREE.IcosahedronGeometry(0.5, 0);
  G.ring = new THREE.RingGeometry(0.8, 1, 48); G.ring.rotateX(-Math.PI / 2); G.disc = new THREE.CircleGeometry(1, 40); G.disc.rotateX(-Math.PI / 2);
  world = new THREE.Group(); scene.add(world);
  buildGround(); buildFire(); buildEffects();
  ringFlames = flames(700, 1.0); torchFlames = flames(500, 1.0); world.add(ringFlames, torchFlames);
  R.ready = true;
  loadModels().then((ok) => { R.rigs = ok; R.modelsOk = ok; if (R.S) { rebuildActors(); } });
  return R;
}
export const modelsLoaded = () => R.rigs;

// ---------------------------------------------------------------- ground, forest, decor
function groundTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#3d4a2c'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const r = Math.random(); x.fillStyle = r < 0.4 ? '#34421f' : r < 0.7 ? '#4a5733' : r < 0.85 ? '#59502f' : '#2b3519'; x.globalAlpha = 0.5; const s = 2 + Math.random() * 7; x.fillRect(Math.random() * 256, Math.random() * 256, s, s * 0.6); }
  x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildGround() {
  const gm = patch(new THREE.MeshLambertMaterial({ map: groundTex() }), true);
  ground = new THREE.Mesh(new THREE.CircleGeometry(48, 64), gm); ground.rotation.x = -Math.PI / 2; world.add(ground);
  // trampled dirt clearing around the fire
  const dirt = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40), patch(new THREE.MeshLambertMaterial({ color: '#6b5638', transparent: true, opacity: 0.75 })));
  dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.01; world.add(dirt);
  // plot runes (empty build spots)
  plotRings = new THREE.InstancedMesh(G.ring, basic('#7fd0ff', 0.55, true), PLOTS.length); plotRings.frustumCulled = false;
  PLOTS.forEach((p, i) => setInst(plotRings, i, p.x, 0.03, p.z, 0.9)); world.add(plotRings);
  // red eyes in the dark
  const eg = new THREE.PlaneGeometry(0.11, 0.07); eyes = new THREE.InstancedMesh(eg, basic('#ff2a1a', 1, true), 80); eyes.frustumCulled = false; eyes.userData.list = [];
  for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = 13 + Math.random() * 14; eyes.userData.list.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.4 + Math.random() * 0.8, ph: Math.random() * 10 }); }
  world.add(eyes);
}
function buildForest(S) {
  for (const k of ['trunk', 'leafA', 'leafB', 'stump']) if (trees[k]) world.remove(trees[k]);
  const extra = [];
  for (let i = 0; i < 160; i++) { const a = Math.random() * TAU, r = MAP_R + 2.5 + Math.random() * 16; extra.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.9 + Math.random() * 0.7, deco: true, wood: 1 }); }
  const all = S.trees.concat(extra), n = all.length;
  trees.trunk = new THREE.InstancedMesh(G.cyl, lam('#5a3a22'), n);
  trees.leafA = new THREE.InstancedMesh(G.cone, lam('#2f5a35'), n);
  trees.leafB = new THREE.InstancedMesh(G.cone, lam('#3a6e3e'), n);
  trees.stump = new THREE.InstancedMesh(G.cyl, lam('#8a6a42'), S.trees.length);
  for (const k of ['trunk', 'leafA', 'leafB', 'stump']) { trees[k].frustumCulled = false; world.add(trees[k]); }
  trees.all = all; trees.n = S.trees.length; trees.state = new Int8Array(S.trees.length).fill(-1);
  all.forEach((t, i) => {
    const s = t.s || 1, ry = (i * 2.39) % TAU;
    setInst(trees.trunk, i, t.x, 0.35 * s, t.z, 0.22 * s, 0.7 * s, 0.22 * s, ry);
    setInst(trees.leafA, i, t.x, 1.25 * s, t.z, 1.25 * s, 1.5 * s, 1.25 * s, ry);
    setInst(trees.leafB, i, t.x, 2.0 * s, t.z, 0.9 * s, 1.2 * s, 0.9 * s, ry + 0.5);
  });
  // rocks and mushrooms
  if (!trees.rocks) {
    const rk = []; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = 4.8 + Math.random() * 20; rk.push([a, r, 0.2 + Math.random() * 0.45]); }
    const rm = new THREE.InstancedMesh(G.ico, lam('#6b6f78'), rk.length); rk.forEach(([a, r, s], i) => setInst(rm, i, Math.cos(a) * r, s * 0.3, Math.sin(a) * r, s * 1.4, s, s * 1.2, a)); rm.frustumCulled = false; world.add(rm); trees.rocks = rm;
    const mm = new THREE.InstancedMesh(G.sph, patch(new THREE.MeshLambertMaterial({ color: '#5fd6ff', emissive: '#1a7aa8', emissiveIntensity: 0.9 })), 30);
    for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, r = 6 + Math.random() * 18; setInst(mm, i, Math.cos(a) * r, 0.08, Math.sin(a) * r, 0.18, 0.12, 0.18); } mm.frustumCulled = false; world.add(mm);
  }
}
function updateTrees(S) {
  if (!trees.trunk || trees.n !== S.trees.length) return;
  let dirty = false;
  for (let i = 0; i < trees.n; i++) {
    const t = S.trees[i], st = t.wood > 0 ? 1 : 0; if (trees.state[i] === st) continue; trees.state[i] = st; dirty = true; const s = t.s || 1;
    if (st) { setInst(trees.leafA, i, t.x, 1.25 * s, t.z, 1.25 * s, 1.5 * s, 1.25 * s); setInst(trees.leafB, i, t.x, 2.0 * s, t.z, 0.9 * s, 1.2 * s, 0.9 * s); setInst(trees.trunk, i, t.x, 0.35 * s, t.z, 0.22 * s, 0.7 * s, 0.22 * s); setInst(trees.stump, i, 0, -5, 0, 0.001); }
    else { setInst(trees.leafA, i, 0, -5, 0, 0.001); setInst(trees.leafB, i, 0, -5, 0, 0.001); setInst(trees.trunk, i, 0, -5, 0, 0.001); setInst(trees.stump, i, t.x, 0.1, t.z, 0.32 * s, 0.2, 0.32 * s); }
  }
  if (dirty) for (const k of ['trunk', 'leafA', 'leafB', 'stump']) trees[k].instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- the Hollowfire
function buildFire() {
  fireG = new THREE.Group(); world.add(fireG);
  const parts = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; parts.push([G.ico, i % 2 ? '#7d8088' : '#5d6068', [Math.cos(a) * 1.05, 0.12, Math.sin(a) * 1.05], [a, a, 0], [0.42, 0.3, 0.38]]); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; parts.push([G.cyl, '#4a2e1a', [Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [0, -a, 1.15], [0.16, 1.2, 0.16]]); }
  // carved bone totems around the pit
  for (const a of [0.9, 2.5, 4.1, 5.6]) { parts.push([G.cyl, '#d9cfb6', [Math.cos(a) * 1.6, 0.5, Math.sin(a) * 1.6], [0, 0, 0], [0.12, 1.0, 0.12]]); parts.push([G.sph, '#efe8d6', [Math.cos(a) * 1.6, 1.08, Math.sin(a) * 1.6], [0, 0, 0], [0.26, 0.24, 0.26]]); }
  fireG.add(new THREE.Mesh(bake(parts), VCM()));
  for (const a of [0.9, 2.5, 4.1, 5.6]) for (const sd of [-1, 1]) { const e = new THREE.Mesh(G.sph, basic('#7fe3ff')); e.scale.setScalar(0.05); const ca = a + sd * 0.09; e.position.set(Math.cos(ca) * 1.6 + Math.cos(a) * 0.1, 1.1, Math.sin(ca) * 1.6 + Math.sin(a) * 0.1); fireG.add(e); }
  fireFlames = flames(14, 1.25); fireG.add(fireFlames);
  const glow = new THREE.Mesh(G.disc, basic('#3aa8ff', 0.35, true)); glow.position.y = 0.04; glow.scale.setScalar(2.4); fireG.add(glow); fireG.userData.glow = glow;
}
function updateFire(S, t) {
  const k = Math.max(0.35, Math.min(1.2, S.fuel / 70));
  const pts = [[0, 0, 1.6, 2.2], [0.25, 0.1, 1.0, 1.5], [-0.22, 0.12, 1.0, 1.4], [0.05, -0.25, 0.9, 1.3], [-0.1, 0.3, 0.9, 1.2], [0.3, -0.2, 0.7, 1.0], [-0.3, -0.15, 0.7, 1.0]];
  pts.forEach(([x, z, w, h], i) => { setInst(fireFlames, i, x, 0.15, z, w * k, h * k * (0.92 + 0.08 * Math.sin(t * 7 + i)), 1); fireFlames.setColorAt(i, _c.set(i < 2 ? '#4fb6ff' : '#2f86ff')); });
  fireFlames.count = pts.length; fireFlames.instanceMatrix.needsUpdate = true; if (fireFlames.instanceColor) fireFlames.instanceColor.needsUpdate = true;
  fireG.userData.glow.scale.setScalar(2 + k * 1.2 + Math.sin(t * 5) * 0.08);
  if (Math.random() < 0.5 * k) spark(0, 0.8, 0, '#8fd8ff', 1.4);
}
// rings of flame at the edge of each light circle
function updateRings(S, t, day) {
  const L = lights(S); let n = 0, m = 0;
  const fire = L[0], step = 0.42, cnt = Math.min(650, Math.floor(TAU * fire.r / step));
  const hk = day ? 0.35 : 1;
  for (let i = 0; i < cnt; i++) { const a = (i / cnt) * TAU + t * 0.05; const j = (i * 7.31) % 1; setInst(ringFlames, n, Math.cos(a) * fire.r, 0, Math.sin(a) * fire.r, (0.55 + j * 0.3) * (day ? 0.7 : 1), (0.7 + j * 0.65) * hk, 1); ringFlames.setColorAt(n, _c.setRGB(0.25 + j * 0.1, 0.6 + j * 0.2, 1.0)); n++; }
  for (let k = 1; k < L.length; k++) { const c = L[k], ct = Math.min(80, Math.floor(TAU * c.r / 0.5));
    for (let i = 0; i < ct && m < 500; i++) { const a = (i / ct) * TAU - t * 0.08; const j = (i * 5.17 + k) % 1; setInst(torchFlames, m, c.x + Math.cos(a) * c.r, 0, c.z + Math.sin(a) * c.r, 0.4 + j * 0.2, (0.45 + j * 0.4) * hk, 1); torchFlames.setColorAt(m, _c.setRGB(1.0, 0.55 + j * 0.2, 0.18)); m++; } }
  ringFlames.count = n; torchFlames.count = m;
  ringFlames.instanceMatrix.needsUpdate = true; torchFlames.instanceMatrix.needsUpdate = true;
  if (ringFlames.instanceColor) ringFlames.instanceColor.needsUpdate = true; if (torchFlames.instanceColor) torchFlames.instanceColor.needsUpdate = true;
  // uniforms for the darkness
  HFU.hfN.value = Math.min(MAXL, L.length);
  L.forEach((c, i) => { if (i < MAXL) HFU.hfL.value[i].set(c.x, c.z, c.r, c.k > 1 ? 2 : 1); });
}

// ---------------------------------------------------------------- buildings (baked, one mesh each)
const BGEO = {};
function buildingGeo(type, lv) {
  const key = type + lv; if (BGEO[key]) return BGEO[key];
  const p = [], wood = '#7a5232', woodD = '#553621', thatch = '#b8954e', stone = '#80838c', bone = '#e3dac4';
  const s = 0.85 + (lv - 1) * 0.1;
  if (type === 'hut') {
    p.push([G.cyl, '#8a6440', [0, 0.45 * s, 0], 0, [1.3 * s, 0.9 * s, 1.3 * s]], [G.cone, thatch, [0, 1.25 * s, 0], 0, [1.7 * s, 0.9 * s, 1.7 * s]], [G.box, '#2a1a10', [0.62 * s, 0.35, 0], 0, [0.1, 0.6, 0.38]]);
    if (lv >= 2) p.push([G.cone, '#9a7a3e', [0, 1.75 * s, 0], 0, [0.6, 0.35, 0.6]]);
    if (lv >= 3) for (const a of [0.5, 2.6, 4.4]) p.push([G.sph, bone, [Math.cos(a) * 0.7 * s, 1.0 * s, Math.sin(a) * 0.7 * s], 0, 0.16]);
  } else if (type === 'torch') {
    p.push([G.cyl, woodD, [0, 0.7, 0], 0, [0.14, 1.4 + lv * 0.15, 0.14]], [G.cyl, stone, [0, 0.08, 0], 0, [0.5, 0.16, 0.5]], [G.cyl, '#3a3a40', [0, 1.45 + lv * 0.08, 0], 0, [0.34, 0.16, 0.34]]);
  } else if (type === 'tower') {
    const h = 2.0 + lv * 0.25;
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) p.push([G.cyl, wood, [x, h / 2, z], [x * 0.15, 0, -z * 0.15 * 0], [0.13, h, 0.13]]);
    p.push([G.box, woodD, [0, h, 0], 0, [1.2, 0.14, 1.2]]);
    for (const [x, z, sx, sz] of [[0, -0.6, 1.2, 0.08], [0, 0.6, 1.2, 0.08], [-0.6, 0, 0.08, 1.2], [0.6, 0, 0.08, 1.2]]) p.push([G.box, wood, [x, h + 0.25, z], 0, [sx, 0.36, sz]]);
    p.push([G.cone, lv >= 3 ? '#4a6aa8' : thatch, [0, h + 1.0, 0], 0, [1.5, 0.7, 1.5]]);
    for (const a of [0.8, 2.4, 3.9, 5.5]) p.push([G.cyl, woodD, [Math.cos(a) * 0.55, h + 0.55, Math.sin(a) * 0.55], 0, [0.06, 0.6, 0.06]]);
  } else if (type === 'totem') {
    const cols = ['#4a6a8a', '#6a4a8a', '#3a7a7a'];
    for (let i = 0; i < 2 + lv; i++) p.push([G.box, i % 2 ? '#7a5a3a' : cols[(i / 2 | 0) % 3], [0, 0.32 + i * 0.5, 0], [0, i * 0.4, 0], [0.62 - i * 0.04, 0.48, 0.62 - i * 0.04]]);
    for (const sd of [-1, 1]) p.push([G.box, '#7a5a3a', [sd * 0.5, 0.25 + (2 + lv) * 0.42, 0], [0, 0, sd * 0.4], [0.5, 0.12, 0.2]]);
    p.push([G.sph, bone, [0, 0.4 + (2 + lv) * 0.5, 0], 0, [0.45, 0.4, 0.45]]);
  } else if (type === 'lodge') {
    p.push([G.box, '#7a5232', [0, 0.45, 0], 0, [1.5, 0.9, 1.1]], [G.box, '#9a5a3a', [0, 1.05, 0], [0, 0, Math.PI / 4], [0.9, 0.9, 1.2]]);
    for (let i = 0; i < 2 + lv; i++) p.push([G.cyl, '#8a6440', [0.95, 0.12 + i * 0.2, -0.4 + (i % 2) * 0.2], [Math.PI / 2, 0, 0], [0.18, 0.7, 0.18]]);
    p.push([G.box, '#bfc6cf', [-0.9, 0.35, 0.3], [0, 0, 0.3], [0.05, 0.4, 0.22]], [G.cyl, woodD, [-0.9, 0.2, 0.3], 0, [0.25, 0.4, 0.25]]);
  } else if (type === 'well') {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.push([G.ico, i % 2 ? '#6d717a' : '#868a92', [Math.cos(a) * 0.62, 0.25, Math.sin(a) * 0.62], [a, a, 0], [0.42, 0.5, 0.38]]); }
    for (const sd of [-1, 1]) p.push([G.cyl, woodD, [sd * 0.7, 0.8, 0], 0, [0.1, 1.4, 0.1]]);
    p.push([G.cone, lv >= 2 ? '#4a6aa8' : thatch, [0, 1.7, 0], 0, [1.7, 0.6, 1.0]]);
  }
  return (BGEO[key] = bake(p));
}
let BMAT;
function syncBuildings(S, t) {
  if (!BMAT) BMAT = VCM();
  S.plots.forEach((p, i) => {
    const b = p.b, cur = bld[i], key = b ? b.type + b.lv : '';
    if ((cur && cur.key) !== key) {
      if (cur) { world.remove(cur.g); }
      bld[i] = null;
      if (b) {
        const g = new THREE.Group(); g.position.set(PLOTS[i].x, 0, PLOTS[i].z); g.rotation.y = -Math.atan2(PLOTS[i].z, PLOTS[i].x) - Math.PI / 2;
        const m = new THREE.Mesh(buildingGeo(b.type, b.lv), BMAT); g.add(m);
        const o = { g, m, key, type: b.type, pop: cur ? 0.4 : 0.6 };
        if (b.type === 'torch') { const f = flames(3, 1.3); g.add(f); o.f = f; }
        if (b.type === 'totem') { const e = new THREE.Mesh(G.sph, basic('#7fe3ff')); e.scale.setScalar(0.1); e.position.set(0, 0.4 + (2 + b.lv) * 0.5, 0.2); g.add(e); const e2 = e.clone(); e2.position.x = 0.12; e.position.x = -0.12; g.add(e2); }
        if (b.type === 'well') { const w = new THREE.Mesh(G.disc, basic('#4fc0ff', 0.85, true)); w.scale.setScalar(0.5); w.position.y = 0.42; g.add(w); o.w = w; }
        if (b.type === 'tower') { const a = new THREE.Group(); const body = new THREE.Mesh(G.cyl, lam('#7a5a38')); body.scale.set(0.26, 0.42, 0.26); body.position.y = 0.21; const head = new THREE.Mesh(G.sph, lam('#e0b088')); head.scale.setScalar(0.24); head.position.y = 0.55; const hood = new THREE.Mesh(G.cone, lam('#3f6a3a')); hood.scale.set(0.3, 0.3, 0.3); hood.position.y = 0.72; a.add(body, head, hood); a.position.y = 2.07 + b.lv * 0.25; g.add(a); o.archer = a; }
        world.add(g); bld[i] = o; spark(PLOTS[i].x, 0.5, PLOTS[i].z, '#ffd27a', 1.5, 14);
      }
    }
    const o = bld[i]; if (!o) return;
    if (o.pop > 0) { o.pop -= 1 / 60; const k = 1 + Math.sin(Math.max(0, o.pop) * 12) * o.pop * 0.6; o.g.scale.set(1, Math.max(0.2, 1 - o.pop * 1.4) * k, 1); } else o.g.scale.set(1, 1, 1);
    if (b.hitT > 0) o.g.position.x = PLOTS[i].x + Math.sin(t * 80) * 0.04; else o.g.position.x = PLOTS[i].x;
    if (o.f) { const hh = 1.55 + b.lv * 0.08; setInst(o.f, 0, 0, hh, 0, 0.55, 0.9 + Math.sin(t * 9) * 0.06, 1); setInst(o.f, 1, 0.08, hh, 0.05, 0.35, 0.6, 1); o.f.count = 2; o.f.setColorAt(0, _c.set('#ff9a3a')); o.f.setColorAt(1, _c.set('#ffd27a')); o.f.instanceMatrix.needsUpdate = true; if (o.f.instanceColor) o.f.instanceColor.needsUpdate = true; }
    if (o.archer && b.face !== undefined) o.archer.rotation.y = -b.face - o.g.rotation.y;
    if (o.w) o.w.material.opacity = 0.6 + Math.sin(t * 3) * 0.25;
  });
  // plot runes: bright by day, faint at night
  PLOTS.forEach((pp, i) => setInst(plotRings, i, pp.x, 0.03, pp.z, S.plots[i].b ? 0.0001 : 0.8 + Math.sin(t * 2 + i) * 0.03));
  plotRings.instanceMatrix.needsUpdate = true; plotRings.material.opacity = S.phase === 'day' ? 0.4 : 0.1;
  if (R.sel >= 0) { setInst(plotRings, R.sel, PLOTS[R.sel].x, 0.04, PLOTS[R.sel].z, 1.15); plotRings.instanceMatrix.needsUpdate = true; }
}

// ---------------------------------------------------------------- villagers (instanced little folk)
function buildVillagers() {
  const mk = (geo, col, n) => { const m = new THREE.InstancedMesh(geo, lam(col), n); m.frustumCulled = false; m.count = 0; world.add(m); return m; };
  villInst.body = mk(G.cyl, '#ffffff', 40); villInst.head = mk(G.sph, '#e0b088', 40); villInst.hair = mk(G.sph, '#3a2a1a', 40); villInst.log = mk(G.cyl, '#8a6440', 40);
  villInst.body.setColorAt(0, _c.set('#ffffff'));
}
const VCOL = ['#a86a3a', '#6a8a4a', '#8a5a8a', '#4a6a9a', '#b08a4a'];
function updateVillagers(S, t) {
  if (!villInst.body) buildVillagers();
  let n = 0, l = 0;
  for (const v of S.vill) {
    if (v.st === 'home' || n >= 40) continue;
    const bob = v.moving ? Math.abs(Math.sin(t * 12 + v.id)) * 0.08 : 0, chop = v.st === 'chop' ? Math.sin(t * 10 + v.id) * 0.25 : 0;
    setInst(villInst.body, n, v.x, 0.28 + bob, v.z, 0.3, 0.55, 0.3, -v.face, 0, chop);
    villInst.body.setColorAt(n, _c.set(VCOL[v.id % VCOL.length]));
    setInst(villInst.head, n, v.x, 0.7 + bob, v.z, 0.3);
    setInst(villInst.hair, n, v.x - Math.cos(v.face) * 0.04, 0.79 + bob, v.z - Math.sin(v.face) * 0.04, 0.31, 0.17, 0.31);
    if (v.carry > 0) { setInst(villInst.log, l, v.x, 0.95 + bob, v.z, 0.14, 0.6, 0.14, -v.face + Math.PI / 2, 0, Math.PI / 2); l++; }
    n++;
  }
  villInst.body.count = villInst.head.count = villInst.hair.count = n; villInst.log.count = l;
  for (const k in villInst) villInst[k].instanceMatrix.needsUpdate = true;
  if (villInst.body.instanceColor) villInst.body.instanceColor.needsUpdate = true;
}

// ---------------------------------------------------------------- spiders (instanced: lots of them)
function buildSpiders() {
  const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; world.add(m); return m; };
  const N = 160; const dark = lam('#2a2430'), legM = lam('#1c1820');
  spiderInst.abd = mk(G.sph, dark, N + 4); spiderInst.head = mk(G.sph, dark, N + 4); spiderInst.legs = mk(G.box, legM, (N + 4) * 8); spiderInst.eyes = mk(G.sph, basic('#ff3a2a'), (N + 4) * 2);
  spiderInst.mark = mk(G.sph, lam('#cfc6d8'), N + 4);
}
function drawSpider(i, e, t, sc, alive) {
  const s = sc, y = 0.25 * s, f = -e.face, ca = Math.cos(e.face), sa = Math.sin(e.face);
  const hop = e.moving ? Math.abs(Math.sin(t * 16 + e.id)) * 0.04 * s : 0;
  setInst(spiderInst.abd, i, e.x - ca * 0.22 * s, y + 0.06 * s + hop, e.z - sa * 0.22 * s, 0.5 * s, 0.38 * s, 0.42 * s, f);
  setInst(spiderInst.mark, i, e.x - ca * 0.26 * s, y + 0.2 * s + hop, e.z - sa * 0.26 * s, 0.16 * s, 0.06 * s, 0.14 * s, f);
  setInst(spiderInst.head, i, e.x + ca * 0.12 * s, y + hop, e.z + sa * 0.12 * s, 0.26 * s, 0.22 * s, 0.24 * s, f);
  for (const sd of [-1, 1]) setInst(spiderInst.eyes, i * 2 + (sd > 0 ? 1 : 0), e.x + ca * 0.24 * s - sa * sd * 0.06 * s, y + 0.05 * s + hop, e.z + sa * 0.24 * s + ca * sd * 0.06 * s, 0.06 * s);
  for (let k = 0; k < 8; k++) {
    const sd = k < 4 ? -1 : 1, j = k % 4, ph = t * 18 + e.id + j * 1.7 + (sd > 0 ? Math.PI : 0), sw = e.moving ? Math.sin(ph) * 0.35 : 0;
    const la = e.face + sd * (0.7 + j * 0.45) + sw * 0.4, r = 0.32 * s;
    setInst(spiderInst.legs, i * 8 + k, e.x + Math.cos(la) * r, y * 0.6 + (e.moving ? Math.max(0, Math.sin(ph)) * 0.05 : 0), e.z + Math.sin(la) * r, 0.42 * s, 0.05 * s, 0.05 * s, -la, 0, sd * 0.25);
  }
}

// ---------------------------------------------------------------- rigged actors
const ENEMY_RIG = {
  husk: () => makeSkelRig({ file: 'skminion', height: 1.2, tint: '#a9b49a', eyes: '#ff4a2a' }),
  brute: () => makeSkelRig({ file: 'skwarrior', height: 1.8, tint: '#8a8098', eyes: '#ff3a2a', right: 'axe', left: 'shield' }),
  colossus: () => makeSkelRig({ file: 'skwarrior', height: 3.2, tint: '#d9c9a0', eyes: '#ff4a2a', right: 'axe', crown: true, hideHelmet: true }),
  shade: () => makeMonRig({ m: 'ghost', fam: 'flying', height: 1.15, color: '#3a3f6a', glow: '#2a3a8a', glowI: 0.6, opacity: 0.82 }),
  fiend: () => makeMonRig({ m: 'demon', fam: 'big', height: 1.55, mul: '#7a5aa0', glow: '#3a0a40', glowI: 0.5 }),
};
const HERO_LOOK = {
  bran: { kind: 'nomad', weapon: 'axe', tint: { body: '#c89a6a', cape: '#7a4a2a' } },
  wren: { kind: 'archer', weapon: 'bow', tint: { body: '#d0c090', cape: '#6a8a4a' } },
  moss: { kind: 'falconer', weapon: 'staff', orb: '#7dff9a', tint: { body: '#9fd27a', cape: '#5e9a3e' } },
  sable: { kind: 'sandmage', weapon: 'staff', orb: '#c08cff', tint: { body: '#9a7ae0', cape: '#55358f' } },
  lyra: { kind: 'archer', weapon: 'bow', weaponTint: '#c8d4ff', tint: { body: '#c4ccff', cape: '#7a6ae0' } },
  ember: { kind: 'sandmage', weapon: 'staff', orb: '#ff8a3a', tint: { body: '#ffb070', cape: '#c4421a' } },
};
export function heroRig(id) {
  if (id === 'kael') return makeSkelRig({ file: 'skwarrior', height: 1.75, tint: '#9ad0ff', eyes: '#5ad8ff', right: 'blade', left: 'shield' });
  const L = HERO_LOOK[id]; return L ? makeHeroRig(L.kind, { height: 1.6, weapon: L.weapon, tint: L.tint, orb: L.orb, weaponTint: L.weaponTint }) : null;
}
export function shamanRig(h = 1.7) { return makeHeroRig('sandmage', { height: h, weapon: 'staff', orb: '#7fe3ff', shaman: true, tint: { body: '#7a6a50', cape: '#3f5a3a' } }); }
function fallbackActor(col, h = 1) { const g = new THREE.Group(); const b = new THREE.Mesh(G.cyl, lam(col)); b.scale.set(0.5 * h, 0.8 * h, 0.5 * h); b.position.y = 0.4 * h; const hd = new THREE.Mesh(G.sph, lam('#efe8d6')); hd.scale.setScalar(0.45 * h); hd.position.y = 1.0 * h; g.add(b, hd); return { root: g, state() {}, once() {}, update() {}, flash() {}, reset() {} }; }

function rebuildActors() {
  if (shaman) world.remove(shaman.root); heroRigs.forEach(h => h && world.remove(h.root)); heroRigs = [];
  for (const [, r] of enemyRigs) { world.remove(r.root); } enemyRigs.clear(); for (const k in pools) pools[k] = [];
  shaman = (R.rigs && shamanRig()) || fallbackActor('#3f5a3a'); world.add(shaman.root);
  const halo = new THREE.Mesh(G.ring, basic('#7fe3ff', 0.7, true)); halo.scale.setScalar(0.55); halo.position.y = 0.03; shaman.root.add(halo);
  if (R.S) R.S.heroes.forEach((h, i) => { const r = (R.rigs && heroRig(h.id)) || fallbackActor('#8a6a4a'); world.add(r.root); heroRigs[i] = r; });
}
function takeRig(type) {
  const pool = pools[type] || (pools[type] = []);
  let r = pool.pop(); if (r) { r.root.visible = true; r.reset(); r.dying = 0; return r; }
  r = R.rigs && ENEMY_RIG[type] ? ENEMY_RIG[type]() : null; if (!r) r = fallbackActor('#3a3040', ENEMIES[type].r * 2);
  r._type = type; world.add(r.root); return r;
}

// ---------------------------------------------------------------- bars (instanced; yellow on black for monsters, green for friends)
function buildBars() {
  const g = new THREE.PlaneGeometry(1, 1);
  const mk = (n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: false, transparent: true, depthTest: false, toneMapped: false }), n); m.frustumCulled = false; m.count = 0; m.renderOrder = 30; m.setColorAt(0, _c.set('#fff')); world.add(m); return m; };
  bars = { back: mk(260), fill: mk(260) }; bars.back.renderOrder = 29; bars.back.material.opacity = 0.85;
}
function bar(x, y, z, w, p, col) {
  const i = bars.n++; if (i >= 260) return;
  _q.copy(camera.quaternion); const h = 0.11;
  _p.set(x, y, z); _s.set(w + 0.06, h + 0.06, 1); _m.compose(_p, _q, _s); bars.back.setMatrixAt(i, _m); bars.back.setColorAt(i, _c.set('#0a0a0a'));
  const fw = Math.max(0.001, w * p); const off = new THREE.Vector3(-(w - fw) / 2, 0, 0).applyQuaternion(_q);
  _p.set(x + off.x, y + off.y, z + off.z); _s.set(fw, h, 1); _m.compose(_p, _q, _s); bars.fill.setMatrixAt(i, _m); bars.fill.setColorAt(i, _c.set(col));
}

// ---------------------------------------------------------------- effects
function buildEffects() {
  // projectiles
  shotInst = new THREE.InstancedMesh(G.sph, basic('#ffffff', 1, true), 200); shotInst.frustumCulled = false; shotInst.count = 0; shotInst.setColorAt(0, _c.set('#fff')); world.add(shotInst);
  arrowInst = new THREE.InstancedMesh(G.box, basic('#fff2c8'), 120); arrowInst.frustumCulled = false; arrowInst.count = 0; arrowInst.setColorAt(0, _c.set('#fff')); world.add(arrowInst);
  // particles
  particles = new THREE.InstancedMesh(G.sph, basic('#ffffff', 1, true), P.max); particles.frustumCulled = false; particles.count = 0; particles.setColorAt(0, _c.set('#fff')); world.add(particles);
  for (let i = 0; i < P.max; i++) P.col.push(new THREE.Color());
  buildBars();
}
function spark(x, y, z, col, sp = 1, n = 1) {
  for (let k = 0; k < n; k++) {
    let i = -1; for (let j = 0; j < P.max; j++) { const q = (P.n + j) % P.max; if (P.life[q] <= 0) { i = q; break; } } if (i < 0) return; P.n = i + 1;
    P.life[i] = 0.5 + Math.random() * 0.5; P.x[i] = x; P.y[i] = y; P.z[i] = z;
    const a = Math.random() * TAU, v = (0.5 + Math.random()) * sp; P.vx[i] = Math.cos(a) * v * 0.6; P.vz[i] = Math.sin(a) * v * 0.6; P.vy[i] = (0.6 + Math.random()) * sp;
    P.s[i] = 0.06 + Math.random() * 0.06; P.col[i].set(col);
  }
}
function stepParticles(dt) {
  let n = 0;
  for (let i = 0; i < P.max; i++) { if (P.life[i] <= 0) continue; P.life[i] -= dt; P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; P.vy[i] -= 0.6 * dt;
    const s = P.s[i] * Math.min(1, P.life[i] * 2.5); setInst(particles, n, P.x[i], P.y[i], P.z[i], s); particles.setColorAt(n, P.col[i]); n++; }
  particles.count = n; particles.instanceMatrix.needsUpdate = true; if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
}
function ring(x, z, r, col, dur = 0.5, y = 0.06, grow = true) {
  let o = ringPool.find(o => o.t <= 0); if (!o) { o = { m: new THREE.Mesh(G.ring, basic(col, 1, true)), t: 0 }; world.add(o.m); ringPool.push(o); }
  o.m.material.color.set(col); o.m.position.set(x, y, z); o.t = dur; o.dur = dur; o.r = r; o.grow = grow; o.m.visible = true; o.m.scale.setScalar(grow ? r * 0.2 : r);
}
function zoneDisc(x, z, r, col, dur) {
  let o = ringPool.find(o => o.t <= 0 && o.disc); if (!o) { o = { m: new THREE.Mesh(G.disc, basic(col, 0.3, true)), t: 0, disc: true }; world.add(o.m); ringPool.push(o); }
  o.m.material.color.set(col); o.m.position.set(x, 0.05, z); o.t = dur; o.dur = dur; o.r = r; o.grow = false; o.m.visible = true; o.m.scale.setScalar(r);
}
function stepRings(dt) { for (const o of ringPool) { if (o.t <= 0) continue; o.t -= dt; const k = 1 - o.t / o.dur; if (o.grow) o.m.scale.setScalar(o.r * (0.2 + 0.8 * Math.sqrt(k))); o.m.material.opacity = (o.disc ? 0.35 : 1) * Math.min(1, (1 - k) * 2); if (o.t <= 0) o.m.visible = false; } }
function bolt(pts, col = '#9fe8ff') {
  let o = boltPool.find(o => o.t <= 0); if (!o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 64), 3)); o = { l: new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, toneMapped: false })), t: 0 }; world.add(o.l); boltPool.push(o); }
  const a = o.l.geometry.attributes.position.array; let n = 0;
  for (let i = 0; i < pts.length - 1 && n < 60; i++) { const A = pts[i], B = pts[i + 1]; for (let k = 0; k <= 5 && n < 63; k++) { const f = k / 5; const j = k === 0 || k === 5 ? 0 : 0.25; a[n * 3] = A.x + (B.x - A.x) * f + (Math.random() - 0.5) * j; a[n * 3 + 1] = (i === 0 ? 2.6 - 1.8 * f : 0.8) + (Math.random() - 0.5) * j; a[n * 3 + 2] = A.z + (B.z - A.z) * f + (Math.random() - 0.5) * j; n++; } }
  o.l.geometry.setDrawRange(0, n); o.l.geometry.attributes.position.needsUpdate = true; o.l.material.color.set(col); o.t = 0.22; o.l.visible = true;
}
function stepBolts(dt) { for (const o of boltPool) { if (o.t <= 0) continue; o.t -= dt; o.l.material.opacity = Math.max(0, o.t / 0.22); if (o.t <= 0) o.l.visible = false; } }
function beam(x, z, col, delay = 0, h = 9, w = 0.5) {
  let o = beamPool.find(o => o.t <= 0); if (!o) { const m = new THREE.Mesh(G.cyl, basic(col, 0.7, true)); o = { m, t: 0 }; world.add(m); beamPool.push(o); }
  o.m.material.color.set(col); o.m.position.set(x, h / 2, z); o.m.scale.set(w, h, w); o.t = 0.45 + delay; o.d = delay; o.m.visible = false; o.x = x; o.z = z; o.col = col;
}
function stepBeams(dt) { for (const o of beamPool) { if (o.t <= 0) continue; o.t -= dt; if (o.t > 0.45) continue; if (!o.m.visible) { o.m.visible = true; ring(o.x, o.z, 1.1, o.col, 0.4); spark(o.x, 0.3, o.z, o.col, 2, 6); } o.m.material.opacity = Math.max(0, o.t / 0.45) * 0.8; o.m.scale.x = o.m.scale.z = 0.5 * (o.t / 0.45 + 0.2); if (o.t <= 0) o.m.visible = false; } }
const SHOT_COL = { skull: '#7fe3ff', fire: '#ff8a3a', hex: '#c08cff', dart: '#7dff9a', moon: '#c8d4ff', efire: '#ff5a2a' };

// ---------------------------------------------------------------- events from the sim
export function events(S, evs) {
  for (const e of evs) {
    switch (e.t) {
      case 'nova': ring(e.x, e.z, e.r, '#6fd4ff', 0.55); ring(e.x, e.z, e.r * 0.7, '#bff0ff', 0.4); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; spark(e.x + Math.cos(a) * e.r * 0.8, 0.3, e.z + Math.sin(a) * e.r * 0.8, '#7fe3ff', 1.2); } R.shake = 0.25; break;
      case 'die': { const sp = e.boss ? 40 : e.type === 'spider' ? 5 : 9; spark(e.x, 0.4, e.z, '#9fe8ff', 1.2, sp); spark(e.x, 0.4, e.z, e.type === 'spider' ? '#5a3a6a' : '#c8c0d8', 1, 4); dying(e); if (e.boss) R.shake = 0.6; break; }
      case 'burnup': spark(e.x, 0.4, e.z, '#ffd27a', 1.2, 6); dying(e); break;
      case 'chain': bolt(e.pts); break;
      case 'whirl': ring(e.x, e.z, e.r, '#ffd27a', 0.4); break;
      case 'grove': ring(e.x, e.z, e.r, '#7dff9a', 0.6); spark(e.x, 0.3, e.z, '#7dff9a', 1, 16); break;
      case 'oath': ring(e.x, e.z, e.r, '#5ad8ff', 0.6); ring(e.x, e.z, 1.2, '#ffffff', 0.4); break;
      case 'hexzone': zoneDisc(e.x, e.z, e.r, '#9a5aff', e.dur); break;
      case 'meteor': R.meteors.push({ x: e.x, z: e.z, t: 0.7, r: e.r }); zoneDisc(e.x, e.z, e.r, '#ff6a2a', 0.7); break;
      case 'boom': ring(e.x, e.z, e.r, '#ffb03a', 0.5); spark(e.x, 0.4, e.z, '#ff8a3a', 2.5, 30); R.shake = 0.35; break;
      case 'moonbeam': beam(e.x, e.z, '#c8d4ff', e.d); break;
      case 'slam': ring(e.x, e.z, e.r, '#ff6a4a', 0.45); spark(e.x, 0.2, e.z, '#b0a090', 1.5, 14); R.shake = 0.3; break;
      case 'heal': spark(e.x, 0.8, e.z, '#7dff9a', 0.8, 5); break;
      case 'hit': if (e.k !== 'tarrow' && e.k !== 'arrow') spark(e.x, 0.6, e.z, SHOT_COL[e.k] || '#ffffff', 0.8, 2); break;
      case 'ehit': spark(e.x, 0.6, e.z, '#ff5a2a', 1, 4); break;
      case 'ruin': spark(PLOTS[e.i].x, 0.6, PLOTS[e.i].z, '#8a6440', 2, 22); R.shake = 0.2; break;
      case 'feed': for (let k = 0; k < 10; k++) spark((Math.random() - 0.5) * 0.6, 0.6, (Math.random() - 0.5) * 0.6, '#7fd0ff', 2.2); break;
      case 'brood': ring(e.x, e.z, 1.8, '#a07ad0', 0.4); break;
      case 'cast': if (shaman) shaman.once('cast', 0.35); break;
      case 'hattack': { const r = heroRigs[e.i], h = S.heroes[e.i], D = h && HEROES[h.id]; if (r && D) r.once(D.role === 'melee' || D.role === 'tank' ? 'swing' : D.role === 'ranged' ? 'shoot' : 'cast', 0.45); break; }
      case 'eattack': { const r = enemyRigs.get(e.id); if (r) r.once('attack', 0.5); break; }
      case 'down': if (e.k === 's' && shaman) shaman.once('die', 99); else if (e.k === 'h' && heroRigs[e.i]) heroRigs[e.i].once('die', 99); break;
      case 'respawn': if (e.k === 's' && shaman) { shaman.reset(); ring(0, 0, 2, '#7fe3ff', 0.6); } else if (e.k === 'h' && heroRigs[e.i]) { heroRigs[e.i].reset(); } break;
      case 'win': if (shaman) shaman.once('cheer', 99); heroRigs.forEach(r => r && r.once('cheer', 99)); break;
    }
  }
}
function dying(e) { const r = enemyRigs.get(e.id); if (r) { r.once('die', 9); r.dying = 1.3; enemyRigs.delete(e.id); R.corpses.push({ r, type: e.type }); } }
R.meteors = []; R.corpses = []; R.sel = -1;

// ---------------------------------------------------------------- per-frame
let lastT = 0;
export function setState(S, mode) {
  const fresh = R.S !== S; R.S = S; R.mode = mode || 'run';
  if (fresh) { buildForest(S); bld.forEach(o => o && world.remove(o.g)); bld = []; for (const c of R.corpses) { c.r.root.visible = false; (pools[c.type] ||= []).push(c.r); } R.corpses = []; if (R.ready) rebuildActors(); R.camInit = false; }
}
export function select(i) { R.sel = i; }
export function render(dtReal) {
  if (!R.ready || !R.S) return;
  const S = R.S, dt = Math.min(0.05, dtReal), t = (lastT += dt);
  HFU.hfT.value = t;
  const dayK = S.phase === 'day' ? Math.min(1, S.pt / 2.5, (S.plen - S.pt) / 6) : 0;
  HFU.hfDay.value = Math.max(0, dayK) * 0.55;
  if (R.hemi) R.hemi.intensity = 1.05 + dayK * 0.6;
  scene.background.setRGB(0.02 + dayK * 0.06, 0.027 + dayK * 0.07, 0.05 + dayK * 0.1);
  resize();
  updateRings(S, t, dayK > 0.5); updateFire(S, t); updateTrees(S); syncBuildings(S, t); updateVillagers(S, t);
  // shaman
  const sh = S.sh;
  if (shaman) {
    shaman.root.position.set(sh.x, 0, sh.z); shaman.root.rotation.y = -sh.face;
    if (sh.dead <= 0) shaman.state(sh.moving ? 'run' : 'idle');
    shaman.update(dt); shaman.root.visible = !(sh.dead > 0 && sh.dead < SHAMAN_HIDE);
  }
  S.heroes.forEach((h, i) => { const r = heroRigs[i]; if (!r) return; r.root.position.set(h.x, 0, h.z); r.root.rotation.y = -h.face; if (h.dead <= 0) r.state(h.st === 'run' ? (h.id === 'kael' ? 'run' : 'run') : 'idle'); r.update(dt); r.root.visible = !(h.dead > 0 && h.dead < 8.5); });
  // enemies
  if (!spiderInst.abd) buildSpiders();
  let si = 0; const seen = new Set();
  for (const e of S.en) {
    if (e.hp <= 0) continue;
    if (e.type === 'spider' || e.type === 'brood') { if (si < 164) drawSpider(si++, e, t, e.type === 'brood' ? 3.8 : 1.3, true); continue; }
    let r = enemyRigs.get(e.id);
    if (!r) { r = takeRig(e.type); enemyRigs.set(e.id, r); if (r.once && (e.type === 'husk' || e.type === 'brute')) r.once('spawn', 1.0); }
    seen.add(e.id);
    const E = ENEMIES[e.type];
    r.root.position.set(e.x, E.fly ? 0.35 + Math.sin(t * 3 + e.id) * 0.12 : 0, e.z); r.root.rotation.y = -e.face;
    r.state(e.moving ? (e.type === 'shade' ? 'run' : 'walk') : 'idle'); r.update(dt); r.flash(e.flash > 0 ? 1 : 0);
  }
  for (const [id, r] of enemyRigs) if (!seen.has(id)) { r.root.visible = false; (pools[r._type] ||= []).push(r); enemyRigs.delete(id); }
  for (const k of ['abd', 'head', 'mark']) spiderInst[k].count = si; spiderInst.legs.count = si * 8; spiderInst.eyes.count = si * 2;
  for (const k in spiderInst) spiderInst[k].instanceMatrix.needsUpdate = true;
  // corpses
  R.corpses = R.corpses.filter(c => { c.r.dying -= dt; c.r.update(dt); if (c.r.dying < 0.4) c.r.root.position.y -= dt * 1.2; if (c.r.dying <= 0) { c.r.root.visible = false; c.r.root.position.y = 0; (pools[c.type] ||= []).push(c.r); return false; } return true; });
  // shots
  let ns = 0, na = 0;
  for (const s of S.shots) {
    if (s.k === 'arrow' || s.k === 'tarrow') { if (na >= 120) continue; const a = Math.atan2(s.tz - s.z, s.tx - s.x); setInst(arrowInst, na, s.x, s.y ? 1.0 : 0.8, s.z, 0.5, 0.04, 0.04, -a); arrowInst.setColorAt(na, _c.set('#fff2c8')); na++; }
    else { if (ns >= 200) continue; const big = s.k === 'fire' || s.k === 'efire' ? 0.28 : s.k === 'skull' ? 0.26 : 0.22; setInst(shotInst, ns, s.x, 0.85, s.z, big); shotInst.setColorAt(ns, _c.set(SHOT_COL[s.k] || '#fff')); ns++; if (Math.random() < 0.5) spark(s.x, 0.85, s.z, SHOT_COL[s.k] || '#fff', 0.2); }
  }
  shotInst.count = ns; arrowInst.count = na; shotInst.instanceMatrix.needsUpdate = arrowInst.instanceMatrix.needsUpdate = true;
  if (shotInst.instanceColor) shotInst.instanceColor.needsUpdate = true; if (arrowInst.instanceColor) arrowInst.instanceColor.needsUpdate = true;
  // meteors falling
  R.meteors = R.meteors.filter(m => { m.t -= dt; const k = Math.max(0, m.t / 0.7); spark(m.x + k * 3, 0.3 + k * 9, m.z - k * 2, '#ff8a3a', 0.3, 3); return m.t > 0; });
  // eyes blink in the dark (only beyond the light)
  const FR = fireR(S); let ne = 0;
  for (const o of eyes.userData.list) { const r = Math.hypot(o.x, o.z); const open = Math.sin(t * 0.7 + o.ph) > -0.2 && (t + o.ph) % 4 > 0.15 && r > FR + 1.5; if (!open || S.phase === 'day') continue;
    for (const sd of [-1, 1]) { const ang = Math.atan2(o.z, o.x) + Math.PI / 2; setInst(eyes, ne++, o.x + Math.cos(ang) * sd * 0.08, o.y, o.z + Math.sin(ang) * sd * 0.08, 1, 1, 1); _m.identity(); } }
  for (let i = 0; i < ne; i++) { eyes.getMatrixAt(i, _m); _m.decompose(_p, _q, _s); _m.compose(_p, camera.quaternion, _s); eyes.setMatrixAt(i, _m); }
  eyes.count = ne; eyes.instanceMatrix.needsUpdate = true;
  // bars
  bars.n = 0;
  for (const e of S.en) { if (e.hp <= 0 || e.hp >= e.max) continue; const E = ENEMIES[e.type]; const bw = E.boss ? 2.2 : E.r * 1.6 + 0.3; bar(e.x, (E.boss ? (e.type === 'brood' ? 1.9 : 3.6) : E.fly ? 1.6 : E.r * 2 + 0.9), e.z, bw, e.hp / e.max, '#ffd60a'); }
  if (sh.dead <= 0 && sh.hp < sh.max) bar(sh.x, 2.3, sh.z, 0.9, sh.hp / sh.max, '#4cd964');
  S.heroes.forEach(h => { if (h.dead <= 0 && h.hp < h.max) bar(h.x, 2.1, h.z, 0.8, h.hp / h.max, '#4cd964'); });
  S.plots.forEach((p, i) => { const b = p.b; if (b && b.hp < b.max) bar(PLOTS[i].x, 2.6, PLOTS[i].z, 1.0, b.hp / b.max, '#4cd964'); });
  bars.back.count = bars.fill.count = Math.min(260, bars.n);
  bars.back.instanceMatrix.needsUpdate = bars.fill.instanceMatrix.needsUpdate = true;
  if (bars.back.instanceColor) bars.back.instanceColor.needsUpdate = true; if (bars.fill.instanceColor) bars.fill.instanceColor.needsUpdate = true;
  stepParticles(dt); stepRings(dt); stepBolts(dt); stepBeams(dt);
  // camera: follows the shaman, leaning toward the fire
  const tx = R.mode === 'home' ? Math.sin(t * 0.1) * 1.5 : sh.x * 0.6, tz = R.mode === 'home' ? 0 : sh.z * 0.6;
  if (!R.camInit) { camT.set(tx, 0, tz); R.camInit = true; }
  camT.x += (tx - camT.x) * Math.min(1, dt * 3); camT.z += (tz - camT.z) * Math.min(1, dt * 3);
  const shake = R.shake > 0 ? (R.shake -= dt, R.shake * 0.3) : 0;
  const zoom = R.mode === 'home' ? 0.8 : R.zoom || 1;
  camera.position.set(camT.x + camOff.x * zoom + (Math.random() - 0.5) * shake, camOff.y * zoom, camT.z + camOff.z * zoom + (Math.random() - 0.5) * shake);
  camera.lookAt(camT.x, 0, camT.z + (R.mode === 'home' ? -1.5 : 0));
  renderer.render(scene, camera);
  R.calls = renderer.info.render.calls;
}
const SHAMAN_HIDE = 4.5;
let lastW = 0, lastH = 0;
function resize() {
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight; if (w === lastW && h === lastH) return; lastW = w; lastH = h;
  renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h);
  // keep roughly the same width of world visible; a taller screen shows more
  camera.fov = camera.aspect > 1.6 ? 36 : 46; camera.updateProjectionMatrix(); W = w; H = h;
}
export function setQuality(q) { quality = q; if (renderer) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : 1.25)); lastW = 0; }
// screen tap -> world ground point
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export function pick(cx, cy) {
  const c = renderer.domElement.getBoundingClientRect(); const v = new THREE.Vector2(((cx - c.left) / c.width) * 2 - 1, -((cy - c.top) / c.height) * 2 + 1);
  ray.setFromCamera(v, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return { x: p.x, z: p.z };
}
export function toScreen(x, y, z) { _p.set(x, y, z).project(camera); return { x: (_p.x * 0.5 + 0.5) * W, y: (-_p.y * 0.5 + 0.5) * H }; }

// ---------------------------------------------------------------- hero portraits (rendered once, used in menus)
let pr = null; const portraits = {};
export async function portrait(id) {
  if (portraits[id]) return portraits[id];
  await loadModels();
  if (!pr) { const cv = document.createElement('canvas'); cv.width = cv.height = 192; pr = { r: new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(30, 1, 0.1, 20) };
    pr.r.outputColorSpace = THREE.SRGBColorSpace; pr.r.toneMapping = THREE.ACESFilmicToneMapping; pr.s.add(new THREE.HemisphereLight('#ffffff', '#445', 2.2)); const d = new THREE.DirectionalLight('#fff', 1.6); d.position.set(2, 3, 4); pr.s.add(d); }
  HFU.hfDay.value = 1;
  const r = id === 'shaman' ? shamanRig(1.3) : heroRig(id); if (!r) return null;
  r.root.rotation.y = -Math.PI / 2 + 0.45; r.update(0.6); pr.s.add(r.root);
  const big = id === 'kael';
  pr.c.position.set(0, big ? 1.15 : 1.05, big ? 3.4 : 3.1); pr.c.lookAt(0, big ? 0.85 : 0.72, 0);
  pr.r.render(pr.s, pr.c); const url = pr.r.domElement.toDataURL('image/png'); pr.s.remove(r.root);
  return (portraits[id] = url);
}
