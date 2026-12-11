// Hollowfire — Three.js renderer. Reads the sim state every frame; never changes it.
// Look: KayKit characters/buildings, Quaternius Stylized Nature, a darkness shader outside the light circles,
// real moon shadows, a flickering fire light, bloom, vignette, fireflies and embers.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { PLOTS, ENEMIES, MAP_R, BUILDINGS, MASKS, STAFFS, WALL_R, skinMat, hsvMat, mat3mul, LORDS } from './data.js';
import { NEW_LOOKS } from './heroes2.js';
import { lights, fireR } from './sim.js';
import { FX, FX_W, FX_H } from './fxdata.js';
import { buildWorld as buildWorldMap, loadWorldSkins, setOwner, eventModel, WS, model } from './worldmap.js';
import { loadCore, loadChar, charReady, makeChar, makeQuat, piece, pieceParts, setPatch, loadSkin, repatch } from './models.js';
import { CQ } from './cq_sim.js';

const TAU = Math.PI * 2;
let renderPass = null;
let renderer, scene, camera, composer, bloom, W = 1, H = 1, quality = 'high', moon, fireLight, torchLights = [];
const camT = new THREE.Vector3(), camOff = new THREE.Vector3(0, 13.2, 9.4);

// ---------------------------------------------------------------- darkness: every lit material darkens outside the light circles
const MAXL = 20;
const HFU = { hfL: { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0, 0, -10, 0)) }, hfN: { value: 1 }, hfT: { value: 0 }, hfDay: { value: 0 }, hfCam: { value: new THREE.Vector2() }, hfFog: { value: 0 }, hfVis: { value: null }, hfVisOn: { value: 0 } };
const HF_HEAD = `uniform vec4 hfL[${MAXL}]; uniform int hfN; uniform float hfT; uniform float hfDay; uniform vec2 hfCam; uniform float hfFog; uniform sampler2D hfVis; uniform float hfVisOn; varying vec3 hfW;
float hfLight(vec2 p, out float torch){ float lf=0., lt=0.; for(int i=0;i<${MAXL};i++){ if(i>=hfN) break; vec4 c=hfL[i]; float d=length(p-c.xy); float l=1.0-smoothstep(c.z-1.8, c.z+0.4, d); if(c.w>1.5) lt=max(lt,l); else lf=max(lf,l);} torch = lt/(lf+lt+1e-3); return max(max(lf,lt), hfDay); }`;
function patch(m, ground) {
  if (!m || m.userData.hf) return m; m.userData.hf = true; const fade = !!m.userData.fade;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, HFU);
    sh.vertexShader = 'varying vec3 hfW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hfWp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hfWp = instanceMatrix * hfWp;
      #endif
      hfW = (modelMatrix * hfWp).xyz;`);
    const SM = m.userData.hfMat; if (SM) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c0 = diffuseColor.rgb, c1 = clamp(mat3(${[SM[0], SM[3], SM[6], SM[1], SM[4], SM[7], SM[2], SM[5], SM[8]].map(x => x.toFixed(4)).join(',')}) * c0, 0.0, 1.0);
        ${m.userData.hfMatSkin ? 'float mx = max(c0.r, max(c0.g, c0.b)), sat = (mx - min(c0.r, min(c0.g, c0.b))) / max(mx, 0.001); float sk = step(c0.b, c0.g) * step(c0.g, c0.r) * smoothstep(0.02, 0.06, c0.r) * (1.0 - smoothstep(0.72, 0.85, sat)) * smoothstep(0.1, 0.2, sat) * smoothstep(0.1, 0.2, (c0.g - c0.b) / max(c0.r - c0.b, 0.001)) * (1.0 - smoothstep(0.75, 0.85, (c0.g - c0.b) / max(c0.r - c0.b, 0.001))); c1 = mix(c1, c0, sk);' : ''}
        diffuseColor.rgb = c1; }`);
    sh.fragmentShader = HF_HEAD + '\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      ${fade ? `{ float hk = clamp((hfW.z - hfCam.y - 1.0) / 4.5, 0.0, 1.0) * (1.0 - smoothstep(4.5, 7.0, abs(hfW.x - hfCam.x))) * smoothstep(0.7, 1.8, hfW.y);
        if (hk > 0.0 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898,78.233))) * 43758.5453) < smoothstep(0.25, 0.6, hk)) discard; }` : ''}
      float hfTorch; float hfL0 = hfLight(hfW.xz, hfTorch);${m.userData.hfLit ? ' hfL0 = max(hfL0, 0.8);' : ''}
      vec3 hfTint = mix(vec3(0.86,0.97,1.12), vec3(1.15,0.96,0.78), hfTorch);
      vec3 hfLit = gl_FragColor.rgb * mix(vec3(1.0), hfTint, 1.0 - hfDay);
      vec3 hfDark = mix(gl_FragColor.rgb * vec3(0.07,0.085,0.16) + vec3(0.003,0.005,0.014), mix(vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.5, 0.2))), gl_FragColor.rgb, 0.35) * vec3(0.5, 0.56, 0.72), hfFog);
      gl_FragColor.rgb = mix(hfDark, hfLit, hfL0);
      if (hfVisOn > 0.5) { float hv = texture2D(hfVis, hfW.xz / 72.0 + 0.5).r; vec3 g0 = gl_FragColor.rgb, gr = mix(vec3(dot(g0, vec3(0.3, 0.5, 0.2))), g0, 0.45) * 0.5;
        gl_FragColor.rgb = mix(mix(g0 * 0.09, gr, smoothstep(0.12, 0.42, hv)), g0, smoothstep(0.58, 0.92, hv)); }
      ${m.userData.hfGlow ? 'gl_FragColor.rgb += totalEmissiveRadiance * (1.0 - hfL0) * 0.85;' : ''}
      ${ground ? `float hfD = length(hfW.xz - hfL[0].xy); float hfR = hfL[0].z;
      gl_FragColor.rgb += vec3(0.10,0.42,1.0) * ((1.0-smoothstep(0.0, 1.2, abs(hfD - hfR))) * 0.32 + (1.0-smoothstep(0.0, hfR, hfD)) * 0.05) * (1.0 - hfDay*0.7);` : ''}`);
  };
  m.customProgramCacheKey = () => (ground ? 'hfg' : 'hf') + (fade ? 'f' : '') + (m.alphaTest > 0 ? 'a' : '') + (m.userData.hfGlow ? 'e' : '') + (m.userData.hfLit ? 'l' : '') + (m.userData.hfMat ? 'k' + m.userData.hfMatKey + (m.userData.hfMatSkin ? 's' : '') : '');
  return m;
}
setPatch((m) => patch(m));
// fog of war texture for Conquest (72 x 72 cells: 0 unexplored, 128 explored, 255 in sight)
const fogTex = new THREE.DataTexture(new Uint8Array(72 * 72).fill(255), 72, 72, THREE.RedFormat, THREE.UnsignedByteType); fogTex.magFilter = fogTex.minFilter = THREE.LinearFilter; fogTex.needsUpdate = true; HFU.hfVis.value = fogTex;
let fogGrid = null;
export function cqFog(grid) { fogGrid = grid; if (grid) { fogTex.image.data.set(grid); fogTex.needsUpdate = true; } }
const fogAt = (x, z) => { if (!fogGrid) return 255; const c = Math.max(0, Math.min(71, Math.floor(x + 36))), d = Math.max(0, Math.min(71, Math.floor(z + 36))); return fogGrid[d * 72 + c]; };
const lam = (c) => patch(new THREE.MeshLambertMaterial({ color: c }));
const basic = (c, op = 1, add) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1 || !!add, opacity: op, depthWrite: !add && op >= 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false });

// ---------------------------------------------------------------- flames: instanced billboards with a procedural flame shader
const flameMat = (bright = 1) => new THREE.ShaderMaterial({
  uniforms: { uT: HFU.hfT, uB: { value: bright } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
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
      vec3 col = mix(vCol, vec3(1.0), core*0.7) * (f + core*0.8) * uB;
      gl_FragColor = vec4(col, f); }`,
});
let flameGeo;
function flames(n, bright) { const m = new THREE.InstancedMesh(flameGeo, flameMat(bright), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.renderOrder = 5; return m; }

// ---------------------------------------------------------------- helpers
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
function setInst(im, i, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy ?? sx, sz ?? sx); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); }
const G = {};
// instanced copies of a model piece
function instGroup(name, n, opts = {}) {
  const parts = pieceParts(name); if (!parts || !parts.length || n <= 0) return null;
  const meshes = parts.map(p => { let mat = p.material; if (opts.tint || opts.fade) { mat = mat.clone(); mat.userData = { fade: !!opts.fade }; if (opts.tint) mat.color.multiply(new THREE.Color(opts.tint)); patch(mat); } const m = new THREE.InstancedMesh(p.geometry, mat, n); m.frustumCulled = false; m.castShadow = opts.shadow !== false; m.receiveShadow = !!opts.receive; m.count = n; world.add(m); return m; });
  const base = opts.height ? opts.height / parts.h : 1;
  return {
    meshes, h: parts.h, base,
    set(i, x, y, z, s = 1, ry = 0, rx = 0) { for (const m of meshes) setInst(m, i, x, y - parts.minY * base * s, z, base * s, base * s, base * s, ry, rx); },
    hide(i) { for (const m of meshes) setInst(m, i, 0, -50, 0, 0.0001); },
    done() { for (const m of meshes) m.instanceMatrix.needsUpdate = true; },
    dispose() { for (const m of meshes) world.remove(m); },
  };
}

// ---------------------------------------------------------------- state
const R = { ready: false, S: null, mode: 'home', meteors: [], corpses: [], sel: -1, zoom: 1, shake: 0 };
let eliteRings, rangeRing, gobPin;
let world, ground, fireG, fireFlames, ringFlames, torchFlames, plotRings, bld = [], eyes, flies, decorTufts = [];
let forest = null, decor = null, shaman = null, heroRigs = [], enemyRigs = new Map(), villRigs = new Map(), allyRigs = new Map(), pools = {}, ringPool = [], boltPool = [], beamPool = [];
let shotInst, arrowInst, particles, bars;
const P = { n: 0, max: 500, life: new Float32Array(500), x: new Float32Array(500), y: new Float32Array(500), z: new Float32Array(500), vx: new Float32Array(500), vy: new Float32Array(500), vz: new Float32Array(500), s: new Float32Array(500), g: new Float32Array(500), col: [] };

export function init(canvas, q = 'high') {
  quality = q;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = q === 'high'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#05070d'); scene.fog = new THREE.Fog('#05070d', 26, 46);
  camera = new THREE.PerspectiveCamera(36, 2, 0.5, 120);
  R.hemi = new THREE.HemisphereLight('#9fc0ff', '#1a1c2a', 1.2); scene.add(R.hemi);
  moon = new THREE.DirectionalLight('#cfe0ff', 1.6); moon.position.set(-8, 16, 6); moon.castShadow = q === 'high';
  moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  fireLight = new THREE.PointLight('#5ab8ff', 40, 16, 1.5); fireLight.position.set(0, 1.6, 0); scene.add(fireLight);
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffa040', 0, 7, 1.6); scene.add(l); torchLights.push(l); }
  flameGeo = new THREE.PlaneGeometry(1, 1); flameGeo.translate(0, 0.5, 0);
  G.box = new THREE.BoxGeometry(1, 1, 1); G.cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10); G.sph = new THREE.SphereGeometry(0.5, 12, 10);
  G.ring = new THREE.RingGeometry(0.82, 1, 56); G.ring.rotateX(-Math.PI / 2); G.thin = new THREE.RingGeometry(0.965, 1, 120); G.thin.rotateX(-Math.PI / 2); G.disc = new THREE.CircleGeometry(1, 40); G.disc.rotateX(-Math.PI / 2);
  world = new THREE.Group(); scene.add(world);
  buildGround(); buildEffects();
  ringFlames = flames(700, 0.8); torchFlames = flames(500, 0.85); world.add(ringFlames, torchFlames);
  setupComposer();
  R.ready = true;
  loadCore().then(() => { R.core = true; });
  return R;
}
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25);
const VignetteShader = {
  uniforms: { tDiffuse: { value: null }, uV: { value: 0.95 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uV; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; d.x *= 1.25; float v = 1.0 - smoothstep(0.25, 0.85, length(d) * uV);
      c.rgb *= mix(0.45, 1.0, v); c.rgb = mix(c.rgb, c.rgb * vec3(0.93, 0.98, 1.07), 0.5); gl_FragColor = c; }`,
};
function setupComposer() {
  if (quality !== 'high') { composer = null; return; }
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  renderPass = new RenderPass(scene, camera); composer.addPass(renderPass);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.35, 1.05); composer.addPass(bloom);
  composer.addPass(new ShaderPass(VignetteShader));
  composer.addPass(new OutputPass());
}

// ---------------------------------------------------------------- ground
function groundTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#3e522d'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const r = Math.random(); x.strokeStyle = r < 0.35 ? '#4f6a36' : r < 0.6 ? '#33462a' : r < 0.8 ? '#5c7a3e' : '#2c3b22'; x.globalAlpha = 0.55; x.lineWidth = 1 + Math.random() * 1.5; const px = Math.random() * 512, py = Math.random() * 512, l = 3 + Math.random() * 7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 3, py - l); x.stroke(); }
  for (let i = 0; i < 140; i++) { x.globalAlpha = 0.18; x.fillStyle = Math.random() < 0.5 ? '#6b5a3a' : '#2a3a20'; x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 30, 4 + Math.random() * 16, Math.random() * 3, 0, TAU); x.fill(); }
  x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function dirtTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(110,88,58,1)'); g.addColorStop(0.62, 'rgba(98,78,52,0.95)'); g.addColorStop(1, 'rgba(90,72,48,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) { const a = Math.random() * TAU, r = Math.random() * 100; x.globalAlpha = 0.25; x.fillStyle = Math.random() < 0.5 ? '#7d6a4a' : '#4e3e28'; x.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + Math.random() * 3, 2 + Math.random() * 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const THEME = {
  wood: { ground: '#ffffff', trees: ['Pine_1', 'Pine_3', 'GiantPine_1', 'Pine_5', 'TallThick_1', 'DeadTree_1'], tint: null, grass: null },
  marsh: { ground: '#9aa088', trees: ['DeadTree_1', 'DeadTree_3', 'TwistedTree_1', 'TallThick_3', 'Pine_3', 'DeadTree_5'], tint: null, grass: '#a8b088' },
  grave: { ground: '#8a7e9c', trees: ['TwistedTree_1', 'DeadTree_1', 'DeadTree_3', 'TwistedTree_1', 'DeadTree_5', 'DeadTree_3'], tint: '#b8a8d0', grass: '#8a7ea8', sky: [0.05, 0.02, 0.08] },
  ember: { ground: '#9a7a6a', trees: ['DeadTree_1', 'DeadTree_3', 'TwistedTree_1', 'DeadTree_5', 'DeadTree_3', 'TwistedTree_1'], tint: '#ffb89a', grass: '#a8806a', sky: [0.09, 0.03, 0.02] },
  frost: { ground: '#d8e4f0', trees: ['Pine_1', 'Pine_3', 'GiantPine_4', 'Pine_5', 'DeadTree_5', 'Pine_1'], tint: '#d8e8ff', grass: '#c8d8e8' },
};
function buildGround() {
  const gm = patch(new THREE.MeshLambertMaterial({ map: groundTex() }), true);
  ground = new THREE.Mesh(new THREE.CircleGeometry(60, 72), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
  const dirt = new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), patch(new THREE.MeshLambertMaterial({ map: dirtTex(), transparent: true, depthWrite: false })));
  dirt.rotation.x = -Math.PI / 2; dirt.position.y = 0.012; dirt.receiveShadow = true; world.add(dirt);
  eliteRings = new THREE.InstancedMesh(G.ring, basic('#ffb020', 0.85, true), 24); eliteRings.frustumCulled = false; eliteRings.count = 0; eliteRings.material.depthTest = false; eliteRings.renderOrder = 4; world.add(eliteRings);
  gobPin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 4).rotateX(Math.PI), basic('#ffd24a')); gobPin.material.depthTest = false; gobPin.renderOrder = 30; gobPin.visible = false; world.add(gobPin);
  rangeRing = new THREE.Mesh(G.thin, basic('#ffffff', 0.55, true)); rangeRing.visible = false; rangeRing.renderOrder = 4; rangeRing.material.depthTest = false; world.add(rangeRing);
  plotRings = new THREE.InstancedMesh(G.ring, basic('#7fd0ff', 0.5, true), PLOTS.length); plotRings.frustumCulled = false;
  PLOTS.forEach((p, i) => setInst(plotRings, i, p.x, 0.03, p.z, 0.95)); world.add(plotRings);
  const eg = new THREE.PlaneGeometry(0.12, 0.08); eyes = new THREE.InstancedMesh(eg, basic(new THREE.Color('#ff3a1a').multiplyScalar(3), 1, true), 80); eyes.frustumCulled = false; eyes.userData.list = [];
  for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = 14 + Math.random() * 14; eyes.userData.list.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.5 + Math.random() * 0.9, ph: Math.random() * 10 }); }
  world.add(eyes);
  flies = new THREE.InstancedMesh(G.sph, basic(new THREE.Color('#9fe8ff').multiplyScalar(2.5), 1, true), 70); flies.frustumCulled = false; flies.userData.list = [];
  for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, r = 6 + Math.random() * 18; flies.userData.list.push({ a, r, y: 0.4 + Math.random() * 2, ph: Math.random() * 10, sp: 0.1 + Math.random() * 0.2 }); }
  world.add(flies);
}

// ---------------------------------------------------------------- world: forest, decor, campfire (needs env/nature models)
let worldFor = null;
function mulberry(a) { return () => { let t = (a = (a + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function buildWorld(S) {
  if (!R.core || worldFor === S) return; worldFor = S;
  if (forest) { forest.groups.forEach(g => g && g.dispose()); forest.stump && forest.stump.dispose(); }
  decorTufts.forEach(g => g.dispose()); decorTufts = [];
  if (decor) world.remove(decor);
  const th = THEME[S.theme] || THEME.wood;
  ground.material.color.set(th.ground);
  const rnd = mulberry((S.stage || 1) * 7919 + 13);
  const byV = [[], [], [], [], [], []]; S.trees.forEach((t, i) => byV[t.v % 6].push(i));
  const outer = [];
  for (let i = 0; i < 190; i++) { const a = rnd() * TAU, r = MAP_R + 2 + rnd() * 17; outer.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: 1 + rnd() * 0.6, v: Math.floor(rnd() * 6), ry: rnd() * TAU }); }
  const groups = th.trees.map((name, v) => { const mine = byV[v], out = outer.filter(o => o.v === v); const g = instGroup(name, mine.length + out.length, { height: name.startsWith('Giant') ? 5.6 : name.startsWith('Dead') ? 4.2 : 4.0, tint: th.tint, fade: true }); if (!g) return null;
    mine.forEach((ti, k) => { const t = S.trees[ti]; g.set(k, t.x, 0, t.z, t.s, ti * 2.39); }); out.forEach((o, k) => g.set(mine.length + k, o.x, 0, o.z, o.s, o.ry)); g.done(); g.idx = mine; return g; });
  const stump = instGroup('tree_A_cut', S.trees.length, { height: 0.5, tint: '#c8a888' }); if (stump) { S.trees.forEach((t, i) => stump.hide(i)); stump.done(); }
  forest = { groups, stump, state: new Int8Array(S.trees.length).fill(1), sway: new Float32Array(S.trees.length) };
  decor = new THREE.Group(); world.add(decor);
  const put = (name, x, z, s = 1, ry = 0, h) => { const o = piece(name); if (!o) return null; if (h) { const b = new THREE.Box3().setFromObject(o); s *= h / Math.max(0.01, b.max.y - b.min.y); } o.scale.setScalar(s); o.position.set(x, 0, z); o.rotation.y = ry; decor.add(o); return o; };
  const scatter = (names, n, r0, r1, h, avoidPlots = true) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = r0 + rnd() * (r1 - r0), x = Math.cos(a) * r, z = Math.sin(a) * r; if (avoidPlots && PLOTS.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 2.6)) continue; if (S.trees.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 0.9)) continue; put(names[Math.floor(rnd() * names.length)], x, z, 0.8 + rnd() * 0.5, rnd() * TAU, h); } };
  put('logstack', 2.1, -1.3, 1, 0.6, 0.55); put('barrel', -1.9, -1.6, 1, 0, 0.6); put('crate', -2.3, 1.4, 1, 0.4, 0.55); put('sack', 1.6, 2.0, 1, 0.2, 0.35); put('wheelbarrow', 2.7, 0.8, 1, 1.2, 0.5);
  put('weaponrack', -2.7, -0.2, 1, Math.PI / 2, 0.8); put('bucket_arrows', -2.2, 0.5, 1, 0, 0.45);
  scatter(['grave_A', 'grave_B', 'gravestone', 'gravemarker'], 22, 12, 20, 0.9);
  scatter(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'], 26, 5.5, 21, 0.8);
  scatter(['Rock_Big_1', 'Rock_Big_2'], 10, 16, 26, 2.2, false);
  scatter(['Bush_Common', 'Bush_Large', 'Fern_1', 'Bush_Common_Flowers'], 50, 6, 24, 0.9);
  scatter(['Mushroom_Common', 'Mushroom_RedCap', 'Mushroom_Oyster'], 26, 6, 20, 0.35);
  scatter(['dead_S', 'ribcage', 'skull_candle', 'pumpkin', 'post_skull', 'fence_broken', 'haybale'], 16, 9, 21, 0.8);
  if (S.theme === 'grave') { scatter(['grave_A', 'grave_B', 'gravestone', 'gravemarker'], 40, 7, 20, 0.95); scatter(['pumpkin', 'skull_candle', 'post_skull', 'ribcage'], 26, 7, 20, 0.7); put('crypt', 16, 12, 1, 2.6, 3.4); put('crypt', -18, 4, 1, 1.4, 3); put('arch', -8, -18, 1, 0.2, 2.6); }
  if (S.theme === 'ember') { scatter(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'], 40, 6, 21, 1.0); scatter(['Rock_Big_1', 'Rock_Big_2'], 12, 12, 24, 2.6, false); scatter(['skull_candle', 'post_skull', 'ribcage', 'dead_S'], 22, 7, 20, 0.8); }
  put('crypt', -17, -12, 1, 0.8, 3.2); put('arch', 15, -14, 1, -0.6, 2.6); put('wagon', 13, 11, 1, 2.2, 1.2); put('scarecrow', -14, 12, 1, 0.7, 1.9); put('shrine_candles', 18, 3, 1, -1.6, 1.3);
  const tuft = (name, n, h, r0, r1, tint) => { const g = instGroup(name, n, { height: h, shadow: false, tint }); if (!g) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = r0 + Math.pow(rnd(), 0.7) * (r1 - r0); g.set(i, Math.cos(a) * r, 0, Math.sin(a) * r, 0.7 + rnd() * 0.6, rnd() * TAU); } g.done(); decorTufts.push(g); };
  tuft('Grass_Common_Short', 420, 0.45, 5, 26, th.grass); tuft('Grass_Wide_Short', 260, 0.4, 5.5, 26, th.grass); tuft('Grass_Wispy_Tall', 150, 0.7, 7, 26, th.grass);
  tuft('Flower_2_Group', 50, 0.4, 6, 22); tuft('Flower_3_Group', 40, 0.4, 6, 22); tuft('Clover_1', 80, 0.25, 5, 22); tuft('Plant_2', 30, 0.7, 8, 22);
  buildFire();
}
function updateTrees(S, dt) {
  if (!forest || forest.state.length !== S.trees.length) return;
  const dirty = new Set();
  for (let i = 0; i < S.trees.length; i++) {
    const t = S.trees[i], st = t.wood > 0 ? 1 : 0, g = forest.groups[t.v % 6];
    if (forest.sway[i] > 0) { forest.sway[i] = Math.max(0, forest.sway[i] - dt * 3); if (g && st) { const k = g.idx.indexOf(i); g.set(k, t.x, 0, t.z, t.s, i * 2.39, Math.sin(forest.sway[i] * 18) * 0.05 * forest.sway[i]); dirty.add(g); } }
    if (forest.state[i] === st) continue; forest.state[i] = st;
    const k = g ? g.idx.indexOf(i) : -1;
    if (st) { if (g) g.set(k, t.x, 0, t.z, t.s, i * 2.39); if (forest.stump) forest.stump.hide(i); }
    else { if (g) g.hide(k); if (forest.stump) forest.stump.set(i, t.x, 0, t.z, t.s, i * 1.7); }
    if (g) dirty.add(g); if (forest.stump) dirty.add(forest.stump);
  }
  for (const g of dirty) g.done();
}

// ---------------------------------------------------------------- the Hollowfire
function buildFire() {
  if (fireG) world.remove(fireG);
  fireG = new THREE.Group(); world.add(fireG);
  const logs = piece('bonfire'); if (logs) { const b = new THREE.Box3().setFromObject(logs); logs.scale.setScalar(1.8 / Math.max(0.01, b.max.x - b.min.x)); fireG.add(logs); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; const r = piece(['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'][i % 3]); if (!r) continue; const b = new THREE.Box3().setFromObject(r); r.scale.setScalar(0.38 / Math.max(0.01, b.max.y - b.min.y)); r.position.set(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2); r.rotation.y = a * 3; fireG.add(r); }
  for (const a of [0.9, 2.5, 4.1, 5.6]) { const sc = piece('skull_candle'); if (!sc) continue; const b = new THREE.Box3().setFromObject(sc); sc.scale.setScalar(0.42 / Math.max(0.01, b.max.y - b.min.y)); sc.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); sc.rotation.y = -a + Math.PI / 2; fireG.add(sc);
    const f = new THREE.Mesh(G.sph, basic(new THREE.Color('#ffd27a').multiplyScalar(3))); f.scale.setScalar(0.05); f.position.set(Math.cos(a) * 1.75, 0.5, Math.sin(a) * 1.75); fireG.add(f); }
  fireFlames = flames(14, 1.05); fireG.add(fireFlames);
  const glow = new THREE.Mesh(G.disc, basic('#3aa8ff', 0.22, true)); glow.position.y = 0.04; glow.scale.setScalar(2.4); fireG.add(glow); fireG.userData.glow = glow;
}
function updateFire(S, t) {
  const k = Math.max(0.35, Math.min(1.2, S.fuel / 70));
  fireLight.intensity = (9 + 13 * k) * (0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 7.3)); fireLight.distance = fireR(S) * 1.7 + 3;
  if (!fireG) return;
  const pts = [[0, 0, 1.7, 2.6], [0.25, 0.1, 1.1, 1.8], [-0.22, 0.12, 1.1, 1.7], [0.05, -0.25, 1, 1.5], [-0.1, 0.3, 1, 1.4], [0.3, -0.2, 0.8, 1.2], [-0.3, -0.15, 0.8, 1.2]];
  pts.forEach(([x, z, w, h], i) => { setInst(fireFlames, i, x, 0.2, z, w * k, h * k * (0.92 + 0.08 * Math.sin(t * 7 + i)), 1); fireFlames.setColorAt(i, _c.set(i < 2 ? '#62c4ff' : '#2f86ff')); });
  fireFlames.count = pts.length; fireFlames.instanceMatrix.needsUpdate = true; if (fireFlames.instanceColor) fireFlames.instanceColor.needsUpdate = true;
  fireG.userData.glow.scale.setScalar(2 + k * 1.2 + Math.sin(t * 5) * 0.08);
  if (Math.random() < 0.6 * k) spark((Math.random() - 0.5) * 0.6, 0.9, (Math.random() - 0.5) * 0.6, '#8fd8ff', 1.2, 1, -0.3);
}
function updateRings(S, t, day) {
  const L = lights(S); let n = 0, m = 0;
  const fire = L[0], step = 0.42, cnt = Math.min(650, Math.floor(TAU * fire.r / step));
  const hk = day ? 0.35 : 1;
  for (let i = 0; i < cnt; i++) { const a = (i / cnt) * TAU + t * 0.05; const j = (i * 7.31) % 1; setInst(ringFlames, n, Math.cos(a) * fire.r, 0, Math.sin(a) * fire.r, (0.5 + j * 0.3) * (day ? 0.7 : 1), (0.6 + j * 0.6) * hk, 1); ringFlames.setColorAt(n, _c.setRGB(0.22 + j * 0.1, 0.55 + j * 0.2, 1.0)); n++; }
  for (let k = 1; k < L.length; k++) { const c = L[k], ct = Math.min(80, Math.floor(TAU * c.r / 0.5));
    for (let i = 0; i < ct && m < 500; i++) { const a = (i / ct) * TAU - t * 0.08; const j = (i * 5.17 + k) % 1; setInst(torchFlames, m, c.x + Math.cos(a) * c.r, 0, c.z + Math.sin(a) * c.r, 0.36 + j * 0.2, (0.4 + j * 0.35) * hk, 1); torchFlames.setColorAt(m, _c.setRGB(1.0, 0.5 + j * 0.2, 0.15)); m++; } }
  ringFlames.count = n; torchFlames.count = m;
  ringFlames.instanceMatrix.needsUpdate = true; torchFlames.instanceMatrix.needsUpdate = true;
  if (ringFlames.instanceColor) ringFlames.instanceColor.needsUpdate = true; if (torchFlames.instanceColor) torchFlames.instanceColor.needsUpdate = true;
  HFU.hfN.value = Math.min(MAXL, L.length);
  L.forEach((c, i) => { if (i < MAXL) HFU.hfL.value[i].set(c.x, c.z, c.r, c.k > 1 ? 2 : 1); });
  const lit = L.slice(1).sort((a, b) => ((a.x - camT.x) ** 2 + (a.z - camT.z) ** 2) - ((b.x - camT.x) ** 2 + (b.z - camT.z) ** 2));
  torchLights.forEach((l, i) => { const c = lit[i]; if (!c) { l.intensity = 0; return; } l.position.set(c.x, 1.6, c.z); l.intensity = 9 * (0.9 + 0.1 * Math.sin(t * 9 + i)); l.distance = c.r * 1.8; });
}

// ---------------------------------------------------------------- buildings: KayKit models per level
const BMODEL = {
  hut: [['tent', 1.25], ['home_A', 1.9], ['home_B', 2.5]],
  torch: [['lantern', 1.1], ['post_lantern', 2.2], ['post_lantern', 2.6]],
  tower: [['tower_base', 2.3], ['tower_A', 3.4], ['tower_B', 3.9]],
  totem: [['shrine', 1.3], ['shrine_candles', 1.6], ['church', 3.2]],
  lodge: [['lumbermill', 2.0], ['lumbermill', 2.3], ['lumbermill', 2.6]],
  well: [['well', 1.6], ['well', 1.9], ['well', 2.2]],
};
// village buildings (home screen): [piece, height at level 1]; they grow a little with each level
const VMODEL = { keep: ['castle', 3.4], lumber: ['lumbermill', 2.1], quarry: ['mine', 1.9], farm: ['windmill', 3.0], store: ['home_A', 2.0], market: ['market', 1.7], forge: ['blacksmith', 2.1],
  altar: ['shrine', 1.6], tavern: ['tavern', 2.3], hearth: ['shrine_candles', 1.5], workshop: ['watermill', 2.1], longhouse: ['home_B', 2.4], shrine: ['church', 2.9], warhall: ['barracks', 2.3], barracks: ['archery', 1.9], tower: ['tower_A', 3.6] };
// the village Walls: a ring of wall pieces with the gate in front; a bit taller each level, scaffold-brown while upgrading
let wallG = null, wallKey = '';
export function setWalls(lv, up) { R.walls = lv; R.wallsUp = up; }
function syncWalls() {
  const show = (R.mode === 'home' || R.mode === 'village') && R.walls > 0 && R.core, key = show ? R.walls + (R.wallsUp ? 'u' : '') : '';
  if (key === wallKey) return; wallKey = key;
  if (wallG) { world.remove(wallG); wallG = null; } if (!show) return;
  wallG = new THREE.Group(); const N = 28, chord = 2 * WALL_R * Math.sin(Math.PI / N) * 1.04, h = 0.9 + 0.07 * R.walls;
  for (let k = 0; k < N; k++) {
    const p = piece(k === 0 ? 'wall_gate' : 'wall'); if (!p) continue; const bb = new THREE.Box3().setFromObject(p), w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, alongZ = d > w;
    const g = new THREE.Group(); p.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); if (alongZ) { p.rotation.y = Math.PI / 2; p.position.set((bb.min.z + bb.max.z) / 2, -bb.min.y, -(bb.min.x + bb.max.x) / 2); }
    g.add(p); g.scale.set(chord / Math.max(w, d), h / Math.max(0.01, bb.max.y - bb.min.y), chord / Math.max(w, d) * 0.8);
    const a = Math.PI / 2 + (k / N) * Math.PI * 2; g.position.set(Math.cos(a) * WALL_R, 0, Math.sin(a) * WALL_R); g.rotation.y = -a + Math.PI / 2; wallG.add(g);
    if (R.wallsUp && k % 7 === 3) { const sc = new THREE.Mesh(G.box || new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#8a6a3a' })); sc.scale.set(0.15, h * 1.6, 0.15); sc.position.set(Math.cos(a) * (WALL_R + 0.6), h * 0.8, Math.sin(a) * (WALL_R + 0.6)); wallG.add(sc); }
  }
  wallG.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); world.add(wallG);
}
function syncBuildings(S, t, dt) {
  S.plots.forEach((p, i) => {
    const b = p.b, cur = bld[i], key = b ? b.type + b.lv + (b.up ? 'u' : '') : '';
    if ((cur && cur.key) !== key) {
      if (cur) world.remove(cur.g);
      bld[i] = null;
      if (b && R.core) {
        const vm = VMODEL[b.type], [name, h] = vm ? [vm[0], vm[1] * (1 + 0.035 * (b.lv - 1))] : BMODEL[b.type][b.lv - 1];
        const g = new THREE.Group(); g.position.set(PLOTS[i].x, 0, PLOTS[i].z); g.rotation.y = -Math.atan2(PLOTS[i].z, PLOTS[i].x) + Math.PI / 2;
        const body = new THREE.Group(); g.add(body);
        const m = piece(name); if (m) { const bb = new THREE.Box3().setFromObject(m); m.scale.setScalar(h / Math.max(0.01, bb.max.y - bb.min.y)); m.position.y = -bb.min.y * m.scale.y; body.add(m); }
        const o = { g, body, key, type: b.type, pop: vm && cur ? 0 : 0.7, h, up: !!b.up };
        if (b.type === 'lodge') for (let k = 0; k < b.lv; k++) { const l = piece('lumber'); if (l) { l.scale.setScalar(0.9); l.position.set(-1.0 + k * 0.3, k * 0.2, 1.0); body.add(l); } }
        if (b.type === 'torch') { const f = flames(2, 1.6); body.add(f); o.f = f; o.fh = [1.0, 1.85, 2.2][b.lv - 1]; }
        if (b.type === 'totem') { const e = new THREE.Mesh(G.sph, basic(new THREE.Color('#7fe3ff').multiplyScalar(2.5))); e.scale.setScalar(0.22); e.position.y = h + 0.35; body.add(e); o.orb = e; }
        if (b.type === 'well') { const w = new THREE.Mesh(G.disc, basic(new THREE.Color('#4fc0ff').multiplyScalar(2), 0.85, true)); w.scale.setScalar(0.42 * h / 1.6); w.position.y = 0.38 * h / 1.6; body.add(w); o.w = w; }
        const sc = piece('scaffolding'); if (sc) { const bb = new THREE.Box3().setFromObject(sc); sc.scale.setScalar(Math.min(1.6, h) / Math.max(0.01, bb.max.y - bb.min.y)); g.add(sc); o.scaff = sc; }
        world.add(g); bld[i] = o; spark(PLOTS[i].x, 0.5, PLOTS[i].z, '#ffd27a', 1.5, 16);
      }
    }
    const o = bld[i]; if (!o) return;
    if (o.pop > 0) { o.pop -= dt; const k = Math.max(0, o.pop); o.body.scale.y = Math.max(0.05, 1 - k * 1.3); if (o.scaff) o.scaff.visible = k > 0.1; if (k > 0.1 && Math.random() < 0.3) spark(PLOTS[i].x + (Math.random() - 0.5), 0.3, PLOTS[i].z + (Math.random() - 0.5), '#c8a070', 0.8); }
    else { o.body.scale.y = 1; if (o.scaff) { o.scaff.visible = o.up; if (o.up) { o.scaff.position.set(1.0, 0, 0.6); if (Math.random() < dt * 3) spark(PLOTS[i].x, 0.8 + Math.random(), PLOTS[i].z, '#ffd27a', 0.6, 1); } } }
    o.g.position.x = PLOTS[i].x + (b.hitT > 0 ? Math.sin(t * 80) * 0.05 : 0);
    if (o.f) { setInst(o.f, 0, 0, o.fh, 0, 0.42, 0.7 + Math.sin(t * 9) * 0.05, 1); setInst(o.f, 1, 0.04, o.fh, 0.03, 0.26, 0.45, 1); o.f.count = 2; o.f.setColorAt(0, _c.set('#ff9a3a').multiplyScalar(1.5)); o.f.setColorAt(1, _c.set('#ffd27a').multiplyScalar(1.5)); o.f.instanceMatrix.needsUpdate = true; if (o.f.instanceColor) o.f.instanceColor.needsUpdate = true; }
    if (o.orb) o.orb.position.y = o.h + 0.35 + Math.sin(t * 2) * 0.08;
    if (o.w) o.w.material.opacity = 0.6 + Math.sin(t * 3) * 0.25;
  });
  PLOTS.forEach((pp, i) => setInst(plotRings, i, pp.x, 0.03, pp.z, S.plots[i].b || (R.mode === 'home' || R.mode === 'village') ? 0.0001 : 0.85 + Math.sin(t * 2 + i) * 0.03));
  if (R.sel >= 0) setInst(plotRings, R.sel, PLOTS[R.sel].x, 0.04, PLOTS[R.sel].z, 1.2);
  // range of the selected building: what it covers
  const sb = R.sel >= 0 && S.plots[R.sel] && S.plots[R.sel].b, RC = { tower: '#ffd27a', totem: '#c8a0ff', torch: '#ffe9a0' };
  if (sb && RC[sb.type]) { const B = BUILDINGS[sb.type], lv = sb.lv - 1, rr = sb.type === 'tower' ? B.range[lv] + S.mods.trange : sb.type === 'totem' ? B.range[lv] : B.light[lv] * S.mods.lightR;
    rangeRing.visible = true; rangeRing.material.color.set(RC[sb.type]); rangeRing.material.opacity = 0.45 + Math.sin(t * 4) * 0.15; rangeRing.position.set(PLOTS[R.sel].x, 0.06, PLOTS[R.sel].z); rangeRing.scale.set(rr, 1, rr); }
  else rangeRing.visible = false;
  const gob = S.en.find(e => e.hp > 0 && ENEMIES[e.type].thief); gobPin.visible = !!gob; if (gob) { gobPin.position.set(gob.x, 2.3 + Math.sin(t * 6) * 0.15, gob.z); gobPin.rotation.y = t * 3; }
  let ne2 = 0; for (const e of S.en) if (e.elite && e.hp > 0 && ne2 < 24) setInst(eliteRings, ne2++, e.x, 0.05, e.z, e.r * 1.5 + Math.sin(t * 5 + e.id) * 0.06); eliteRings.count = ne2; eliteRings.instanceMatrix.needsUpdate = true;
  plotRings.instanceMatrix.needsUpdate = true; plotRings.material.opacity = S.phase === 'day' ? 0.45 : 0.12;
}

// ---------------------------------------------------------------- characters
export const HERO_LOOK = {
  bran:    { c: 'barbarian', right: 'axe', atk: 'heavy', skill: 'spin' },
  wren:    { c: 'ranger', left: 'bow', atk: 'bow', skill: 'bow' },
  sly:     { c: 'rogue', right: 'dagger', left: 'dagger', atk: 'dual', skill: 'dual' },
  garrick: { c: 'knight', right: 'sword', left: 'shield', atk: 'slash', skill: 'block' },
  mira:    { c: 'cleric', right: 'wand', left: 'book', atk: 'cast', skill: 'spell', orb: '#fff2a8' },
  sable:   { c: 'witch', right: 'staffD', atk: 'cast', skill: 'spell', orb: '#c08cff' },
  corvin:  { c: 'marksman', right: 'crossbow', atk: 'shoot', skill: 'shoot' },
  thorne:  { c: 'plantwarrior', right: 'swordF', atk: 'slash', skill: 'heavy' },
  elder:   { c: 'lorekeeper', right: 'staffB', left: 'book', atk: 'cast', skill: 'summon', orb: '#9ad8ff' },
  kael:    { c: 'blackknight', right: 'sword2', atk: 'heavy', skill: 'spin', h: 2.1 },
  ember:   { c: 'mage', right: 'staff', atk: 'cast', skill: 'spell', orb: '#ff8a3a' },
  seraph:  { c: 'paladin_with_helmet', right: 'hammer', left: 'pshield', atk: 'heavy', skill: 'block' },
  fenrir:  { c: 'werewolf_wolf', atk: 'punch', skill: 'heavy', h: 1.75 },
  mordra:  { c: 'necromancer', right: 'skstaff', atk: 'cast', skill: 'summon', orb: '#7dff9a' },
  grub:    { c: 'orcraider', right: 'orcaxe', atk: 'slash', skill: 'heavy' },
  tusk:    { c: 'orcbrute', right: 'orcclub', atk: 'heavy', skill: 'heavy', h: 2.05 },
  hayate:  { c: 'ninja', right: 'dagger', left: 'dagger', atk: 'dual', skill: 'throw' },
  talon:   { c: 'avianswordsman', right: 'sword', atk: 'slash', skill: 'spin' },
  varn:    { c: 'vampire', right: 'swordF', atk: 'slash', skill: 'spell', orb: '#ff3a5a' },
  ulric:   { c: 'werewolf_man', atk: 'punch', skill: 'heavy', h: 1.7, form: 'werewolf_wolf', formH: 2.15, formTint: '#a89ec0' },
  vex:     { c: 'tiefling', right: 'wand', atk: 'cast', skill: 'spell', orb: '#ff4a3a' },
};
Object.assign(HERO_LOOK, NEW_LOOKS);
const ENEMY_LOOK = {
  husk:     { c: 'puglin', h: 1.3, skins: { marsh: 'puglin_2', frost: 'puglin_3' } },
  rogue:    { c: 'skeleton_rogue', h: 1.45, eyes: '#ff4a2a', right: 'skblade' },
  caster:   { c: 'skeleton_mage', h: 1.5, eyes: '#7dff9a', right: 'skstaff', atk: 'cast' },
  wolf:     { c: 'werewolf_wolf', h: 1.4, tint: '#7a7488', eyes: '#ff3a2a', atk: 'punch' },
  brute:    { c: 'skeleton_warrior', h: 1.95, eyes: '#ff3a2a', right: 'skaxe', left: 'skshield', atk: 'heavy' },
  goblin:   { c: 'puglin', h: 1.05, tint: '#ffd24a', lit: true },
  warlord:  { c: 'blackknight', h: 2.7, right: 'sword2', atk: 'heavy' },
  fiend:    { c: 'imp', h: 2.05, atk: 'throw', skins: { marsh: 'imp_2', frost: 'imp_3' } },
  colossus: { c: 'skeleton_golem', h: 3.4, eyes: '#ff3a1a', right: 'golemaxe', atk: 'heavy' },
  necro:    { c: 'necromancer', h: 2.3, tint: '#d8c8ff', eyes: '#7dff9a', right: 'skstaff', orb: '#7dff9a', atk: 'cast' },
  frost:    { c: 'frostgolem', h: 3.5, atk: 'heavy' },
  knight:   { c: 'skeleton_warrior', h: 1.7, tint: '#8a7aaa', eyes: '#c05aff', right: 'skblade', left: 'skshield', atk: 'slash' },
  hag:      { c: 'witch', h: 1.5, tint: '#9ab88a', eyes: '#ff3a2a', right: 'skstaff', orb: '#7dff6a', atk: 'cast' },
  abom:     { c: 'monstrosity', h: 3.6, eyes: '#7dff6a', atk: 'heavy' },
  cinder:   { c: 'imp', h: 1.25, tint: '#ff9a5a', eyes: '#ffe14a', lit: true, atk: 'punch' },
  pyro:     { c: 'witch', h: 1.55, tint: '#ff8a6a', eyes: '#ffd24a', right: 'skstaff', orb: '#ff7a2a', atk: 'cast' },
  magma:    { c: 'orcbrute', h: 2.1, tint: '#c86a4a', eyes: '#ffb03a', right: 'orcclub', atk: 'heavy' },
  titan:    { c: 'skeleton_golem', h: 3.8, tint: '#ff7a4a', eyes: '#ffd03a', right: 'golemaxe', atk: 'heavy', lit: true },
  cking:    { c: 'blackknight', h: 3.0, tint: '#ff8a5a', eyes: '#ffd03a', right: 'sword2', atk: 'heavy' },
  lich:     { c: 'necromancer', h: 2.6, tint: '#8a6ab0', eyes: '#ff5aff', right: 'skstaff', orb: '#c08aff', atk: 'cast' },
};
const VILL_CHARS = ['farmer_a', 'farmer_b', 'caveman'];
// village troops (raid battles, world marches): blue-tinted soldiers
const TROOP_LOOK = { spear: { c: 'knight', right: 'sword', left: 'shield', h: 1.15 }, archer: { c: 'ranger', left: 'bow', h: 1.1 }, knight: { c: 'paladin_with_helmet', right: 'sword2', h: 1.3 } };
function troopRig(sub, scale = 1) { const L = TROOP_LOOK[sub] || TROOP_LOOK.spear; return charReady(L.c) ? makeChar(L.c, { height: L.h * scale, right: L.right, left: L.left, tint: '#b8ccff' }) : null; }
export function charsFor(S) {
  const set = new Set(['druid', ...VILL_CHARS, 'skeleton_minion']);
  if (S.siege && S.siege.raid) for (const L of Object.values(TROOP_LOOK)) set.add(L.c);
  for (const h of S.heroes) { set.add(HERO_LOOK[h.id].c); if (HERO_LOOK[h.id].form) set.add(HERO_LOOK[h.id].form); }
  for (const t of Object.keys(ENEMY_LOOK)) set.add(ENEMY_LOOK[t].c);
  return [...set];
}
const skinsFor = (S) => Object.values(ENEMY_LOOK).map(L => L.skins && L.skins[S.theme]).filter(Boolean);
export function prepare(S) { return loadCore().then(() => Promise.all([...charsFor(S).map(loadChar), ...skinsFor(S).map(loadSkin)])); }
export const heroChar = (id) => HERO_LOOK[id].c;
export function heroRig(id, h, skin) { const L = HERO_LOOK[id], base = L.mat ? hsvMat(...L.mat) : null, sk = skinMat(skin), M = base && sk ? mat3mul(sk, base) : base || sk;
  return makeChar(L.c, { height: h || L.h || 1.6, right: L.right, left: L.left, orb: L.orb, eyes: L.eyes, skinMat: M, skinKey: M ? id + (skin || '') : undefined, keepSkin: !!base }); }
export function shamanRig(h = 1.75, look) { const mk = MASKS[(look && look.mask) || 'spirit'] || MASKS.spirit, sf = STAFFS[(look && look.staff) || 'oak'] || STAFFS.oak;
  return makeChar('druid', { height: h, right: sf.w, tint: mk.tint, orb: mk.orb, orbY: 1.15 }); }
function enemyRig(type) {
  if (type === 'spider' || type === 'brood') return makeQuat('spider', { size: type === 'brood' ? 4.2 : 1.15, byWidth: true, mul: type === 'brood' ? '#5a3048' : '#4a4058', glow: type === 'brood' ? '#3a0010' : null, map: { idle: 'Spider_Idle', walk: 'Spider_Walk', attack: 'Spider_Attack', die: 'Spider_Death' } });
  if (type === 'shade') return makeQuat('mon_ghost', { size: 1.2, color: '#3a3f6a', glow: '#2a3a8a', glowI: 0.7, opacity: 0.85, map: { idle: 'Flying_Idle', walk: 'Fast_Flying', run: 'Fast_Flying', attack: 'Headbutt', die: 'Death' } });
  const L = ENEMY_LOOK[type]; return L ? makeChar(L.c, { height: L.h, tint: type === 'warlord' && R.S && R.S.siege ? R.S.siege.tint : L.tint, eyes: L.eyes, right: L.right, left: L.left, orb: L.orb, lit: L.lit, skin: L.skins && R.S && L.skins[R.S.theme] }) : null;
}
function fallback(col, h = 1) { const g = new THREE.Group(); const b = new THREE.Mesh(G.cyl, lam(col)); b.scale.set(0.5 * h, 0.8 * h, 0.5 * h); b.position.y = 0.4 * h; g.add(b); return { root: g, state() {}, once() {}, update() {}, flash() {}, reset() {}, carry() {}, has: () => false }; }
function rebuildActors() {
  if (!R.core || !R.S) return;
  if (shaman) world.remove(shaman.root); heroRigs.forEach(h => { if (!h) return; world.remove(h.root); if (h.alt) world.remove(h.alt.root); }); heroRigs = [];
  for (const [, r] of enemyRigs) world.remove(r.root); enemyRigs.clear();
  for (const [, r] of villRigs) world.remove(r.root); villRigs.clear();
  for (const [, r] of allyRigs) world.remove(r.root); allyRigs.clear();
  for (const k in pools) { pools[k].forEach(r => world.remove(r.root)); pools[k] = []; }
  for (const c of R.corpses) world.remove(c.r.root); R.corpses = [];
  shaman = (charReady('druid') && shamanRig(1.75, R.S.look)) || fallback('#3f5a3a', 1.6); world.add(shaman.root);
  const halo = new THREE.Mesh(G.ring, basic(new THREE.Color((MASKS[(R.S.look || {}).mask] || MASKS.spirit).orb).multiplyScalar(1.6), 0.8, true)); halo.scale.setScalar(0.6); halo.position.y = 0.03; shaman.root.add(halo);
  R.S.heroes.forEach((h, i) => { const r = (charReady(HERO_LOOK[h.id].c) && heroRig(h.id, 0, h.skin)) || fallback('#8a6a4a', 1.5); world.add(r.root); heroRigs[i] = r; const L = HERO_LOOK[h.id]; if (L.form && charReady(L.form)) { r.alt = makeChar(L.form, { height: L.formH, tint: L.formTint, eyes: '#ffd23a', skinMat: skinMat(h.skin), skinKey: h.skin }); r.alt.root.visible = false; world.add(r.alt.root); } });
  R.actorsFor = R.S; R.actorsChars = charsFor(R.S).filter(charReady).length;
}
function takeRig(type) {
  const pool = pools[type] || (pools[type] = []);
  let r = pool.pop(); if (r) { r.reset(); r.dying = 0; return r; }
  r = enemyRig(type) || fallback('#3a3040', ENEMIES[type].r * 2);
  r._type = type; world.add(r.root); return r;
}
function release(r) { r.root.visible = false; r.root.position.y = 0; (pools[r._type] ||= []).push(r); }

// ---------------------------------------------------------------- bars (instanced; yellow on black for monsters, green for friends)
function buildBars() {
  const g = new THREE.PlaneGeometry(1, 1);
  const mk = (n) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, toneMapped: false }), n); m.frustumCulled = false; m.count = 0; m.renderOrder = 30; m.setColorAt(0, _c.set('#fff')); world.add(m); return m; };
  bars = { back: mk(260), fill: mk(260), n: 0 }; bars.back.renderOrder = 29; bars.back.material.opacity = 0.85;
}
const _off = new THREE.Vector3();
function bar(x, y, z, w, p, col) {
  const i = bars.n++; if (i >= 260) return;
  _q.copy(camera.quaternion); const h = 0.11;
  _p.set(x, y, z); _s.set(w + 0.06, h + 0.06, 1); _m.compose(_p, _q, _s); bars.back.setMatrixAt(i, _m); bars.back.setColorAt(i, _c.set('#0a0a0a'));
  const fw = Math.max(0.001, w * p); _off.set(-(w - fw) / 2, 0, 0).applyQuaternion(_q);
  _p.set(x + _off.x, y + _off.y, z + _off.z); _s.set(fw, h, 1); _m.compose(_p, _q, _s); bars.fill.setMatrixAt(i, _m); bars.fill.setColorAt(i, _c.set(col));
}

// ---------------------------------------------------------------- effects
function buildEffects() {
  shotInst = new THREE.InstancedMesh(G.sph, basic('#ffffff', 1, true), 220); shotInst.frustumCulled = false; shotInst.count = 0; shotInst.setColorAt(0, _c.set('#fff')); world.add(shotInst);
  arrowInst = new THREE.InstancedMesh(G.box, basic('#fff2c8'), 140); arrowInst.frustumCulled = false; arrowInst.count = 0; arrowInst.setColorAt(0, _c.set('#fff')); world.add(arrowInst);
  particles = new THREE.InstancedMesh(G.sph, basic('#ffffff', 1, true), P.max); particles.frustumCulled = false; particles.count = 0; particles.setColorAt(0, _c.set('#fff')); world.add(particles);
  for (let i = 0; i < P.max; i++) P.col.push(new THREE.Color());
  buildBars(); buildFx();
}
// pixel flipbooks (Super Pixel Effects Gigapack - Will Tice / unTied Games), camera-facing, one instanced mesh
const FXN = 120; let fxMesh = null; const fxL = [];
function buildFx() {
  const tex = new THREE.TextureLoader().load('assets/ui/fx.png'); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); g.instanceCount = 0;
  g.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(FXN * 4), 4)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(FXN * 4), 4));
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uAt: { value: new THREE.Vector2(FX_W, FX_H) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aRect; attribute vec4 aA; uniform vec2 uAt; varying vec2 vUv;
      void main() { vec4 c = modelViewMatrix * vec4(aA.xyz, 1.0); float asp = abs(aRect.z) * uAt.x / (aRect.w * uAt.y);
        c.xy += position.xy * vec2(asp, 1.0) * aA.w; c.z += 0.45 * aA.w; gl_Position = projectionMatrix * c;
        vUv = vec2(aRect.x + uv.x * aRect.z, aRect.y + uv.y * aRect.w); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() { vec4 t = texture2D(map, vUv); if (t.a < 0.05) discard; gl_FragColor = vec4(t.rgb * 1.15, t.a); }` });
  fxMesh = new THREE.Mesh(g, m); fxMesh.frustumCulled = false; fxMesh.renderOrder = 25; world.add(fxMesh);
}
function fx(key, x, y, z, size = 1, o = {}) {
  const F = FX[key]; if (!F || !fxMesh) return; if (fxL.length >= FXN) fxL.shift();
  fxL.push({ F, x, y, z, s: size, t: -(o.delay || 0), flip: o.flip ?? Math.random() < 0.5, rot: o.rot || 0, speed: o.speed || 1 });
}
function stepFx(dt) {
  if (!fxMesh) return; const g = fxMesh.geometry, R4 = g.attributes.aRect.array, A4 = g.attributes.aA.array; let n = 0;
  for (let i = fxL.length - 1; i >= 0; i--) { const e = fxL[i]; e.t += dt * e.speed; const F = e.F, fr = Math.floor(e.t * F.f); if (fr >= F.n) { fxL.splice(i, 1); continue; } }
  for (const e of fxL) { if (e.t < 0) continue; const F = e.F, fr = Math.min(F.n - 1, Math.floor(e.t * F.f)), cx = fr % F.c, cy = Math.floor(fr / F.c);
    const u0 = (F.x + cx * F.w) / FX_W, du = F.w / FX_W, dv = F.h / FX_H, v0 = 1 - (F.y + (cy + 1) * F.h) / FX_H;
    R4[n * 4] = e.flip ? u0 + du : u0; R4[n * 4 + 1] = v0; R4[n * 4 + 2] = e.flip ? -du : du; R4[n * 4 + 3] = dv;
    A4[n * 4] = e.x; A4[n * 4 + 1] = e.y; A4[n * 4 + 2] = e.z; A4[n * 4 + 3] = e.s; n++; }
  g.instanceCount = n; g.attributes.aRect.needsUpdate = true; g.attributes.aA.needsUpdate = true;
}
function spark(x, y, z, col, sp = 1, n = 1, grav = 0.6) {
  for (let k = 0; k < n; k++) {
    let i = -1; for (let j = 0; j < P.max; j++) { const q = (P.n + j) % P.max; if (P.life[q] <= 0) { i = q; break; } } if (i < 0) return; P.n = i + 1;
    P.life[i] = 0.5 + Math.random() * 0.6; P.x[i] = x; P.y[i] = y; P.z[i] = z; P.g[i] = grav;
    const a = Math.random() * TAU, v = (0.5 + Math.random()) * sp; P.vx[i] = Math.cos(a) * v * 0.6; P.vz[i] = Math.sin(a) * v * 0.6; P.vy[i] = (0.6 + Math.random()) * sp;
    P.s[i] = 0.06 + Math.random() * 0.06; P.col[i].set(col).multiplyScalar(2);
  }
}
function stepParticles(dt) {
  let n = 0;
  for (let i = 0; i < P.max; i++) { if (P.life[i] <= 0) continue; P.life[i] -= dt; P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt; P.vy[i] -= P.g[i] * dt;
    const s = P.s[i] * Math.min(1, P.life[i] * 2.5); setInst(particles, n, P.x[i], P.y[i], P.z[i], s); particles.setColorAt(n, P.col[i]); n++; }
  particles.count = n; particles.instanceMatrix.needsUpdate = true; if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
}
function ring(x, z, r, col, dur = 0.5, y = 0.06, grow = true) {
  let o = ringPool.find(o => o.t <= 0 && !o.disc); if (!o) { o = { m: new THREE.Mesh(G.ring, basic(col, 1, true)), t: 0 }; fxRoot().add(o.m); ringPool.push(o); }
  o.m.material.color.set(col).multiplyScalar(1.8); o.m.position.set(x, y, z); o.t = dur; o.dur = dur; o.r = r; o.grow = grow; o.m.visible = true; o.m.scale.setScalar(grow ? r * 0.2 : r);
}
function zoneDisc(x, z, r, col, dur) {
  let o = ringPool.find(o => o.t <= 0 && o.disc); if (!o) { o = { m: new THREE.Mesh(G.disc, basic(col, 0.3, true)), t: 0, disc: true }; fxRoot().add(o.m); ringPool.push(o); }
  o.m.material.color.set(col); o.m.position.set(x, 0.05, z); o.t = dur; o.dur = dur; o.r = r; o.grow = false; o.m.visible = true; o.m.scale.setScalar(r);
}
function stepRings(dt) { for (const o of ringPool) { if (o.t <= 0) continue; o.t -= dt; const k = 1 - o.t / o.dur; if (o.grow) o.m.scale.setScalar(o.r * (0.2 + 0.8 * Math.sqrt(k))); o.m.material.opacity = (o.disc ? 0.35 : 1) * Math.min(1, (1 - k) * 2); if (o.t <= 0) o.m.visible = false; } }
function bolt(pts, col = '#9fe8ff') {
  let o = boltPool.find(o => o.t <= 0); if (!o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 64), 3)); o = { l: new THREE.Line(g, new THREE.LineBasicMaterial({ color: col, transparent: true, toneMapped: false })), t: 0 }; world.add(o.l); boltPool.push(o); }
  const a = o.l.geometry.attributes.position.array; let n = 0;
  for (let i = 0; i < pts.length - 1 && n < 60; i++) { const A = pts[i], B = pts[i + 1]; for (let k = 0; k <= 5 && n < 63; k++) { const f = k / 5; const j = k === 0 || k === 5 ? 0 : 0.25; a[n * 3] = A.x + (B.x - A.x) * f + (Math.random() - 0.5) * j; a[n * 3 + 1] = (i === 0 ? 2.8 - 1.9 * f : 0.9) + (Math.random() - 0.5) * j; a[n * 3 + 2] = A.z + (B.z - A.z) * f + (Math.random() - 0.5) * j; n++; } }
  o.l.geometry.setDrawRange(0, n); o.l.geometry.attributes.position.needsUpdate = true; o.l.material.color.set(col).multiplyScalar(3); o.t = 0.22; o.l.visible = true;
}
function stepBolts(dt) { for (const o of boltPool) { if (o.t <= 0) continue; o.t -= dt; o.l.material.opacity = Math.max(0, o.t / 0.22); if (o.t <= 0) o.l.visible = false; } }
function beam(x, z, col, delay = 0, h = 9, w = 0.5) {
  let o = beamPool.find(o => o.t <= 0); if (!o) { const m = new THREE.Mesh(G.cyl, basic(col, 0.7, true)); o = { m, t: 0 }; world.add(m); beamPool.push(o); }
  o.m.material.color.set(col).multiplyScalar(1.5); o.m.position.set(x, h / 2, z); o.m.scale.set(w, h, w); o.t = 0.45 + delay; o.m.visible = false; o.x = x; o.z = z; o.col = col;
}
function stepBeams(dt) { for (const o of beamPool) { if (o.t <= 0) continue; o.t -= dt; if (o.t > 0.45) continue; if (!o.m.visible) { o.m.visible = true; ring(o.x, o.z, 1.1, o.col, 0.4); spark(o.x, 0.3, o.z, o.col, 2, 6); } o.m.material.opacity = Math.max(0, o.t / 0.45) * 0.8; o.m.scale.x = o.m.scale.z = 0.5 * (o.t / 0.45 + 0.2); if (o.t <= 0) o.m.visible = false; } }
const SHOT_COL = { shuriken: '#d8e4f0', skull: '#7fe3ff', fire: '#ff8a3a', hex: '#c08cff', holy: '#fff2a8', arcane: '#9ad8ff', soul: '#7dff9a', deadeye: '#ffe08a', efire: '#ff5a2a', esoul: '#7dff6a' };

// ---------------------------------------------------------------- events from the sim
export function events(S, evs) {
  for (const e of evs) {
    switch (e.t) {
      case 'nova': fx('spark_b', e.x, 0.9, e.z, 2.6); ring(e.x, e.z, e.r, '#6fd4ff', 0.55); ring(e.x, e.z, e.r * 0.7, '#bff0ff', 0.4); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; spark(e.x + Math.cos(a) * e.r * 0.8, 0.3, e.z + Math.sin(a) * e.r * 0.8, '#7fe3ff', 1.2); } R.shake = 0.25; if (shaman) shaman.once('spell', 0.6, 1.4); break;
      case 'die': { const sp = e.boss ? 40 : e.type === 'spider' ? 5 : 9; spark(e.x, 0.5, e.z, '#9fe8ff', 1.2, sp); if (e.boss) { fx('boom', e.x, 1.6, e.z, 4); fx('skull', e.x, 2, e.z, 3, { delay: 0.25 }); } else if (e.type === 'spider') fx('goo', e.x, 0.5, e.z, 1.1); else fx('skull', e.x, 0.9, e.z, e.type === 'brute' || e.type === 'fiend' ? 1.7 : 1.15); dying(e); if (e.boss) R.shake = 0.6; break; }
      case 'burnup': spark(e.x, 0.5, e.z, '#ffd27a', 1.2, 6); fx('skull', e.x, 0.9, e.z, 1.1); dying(e); break;
      case 'chain': bolt(e.pts); e.pts.forEach((p, k) => k > 0 && fx('zap', p[0] ?? p.x, 0.9, p[1] ?? p.z, 1.3, { delay: k * 0.03 })); break;
      case 'whirl': ring(e.x, e.z, e.r, '#ffd27a', 0.4); skillAnim(S, e.i); break;
      case 'grove': fx('heal', e.x, 1, e.z, 3); ring(e.x, e.z, e.r, '#fff2a8', 0.6); spark(e.x, 0.3, e.z, '#fff2a8', 1, 16); skillAnim(S, e.i); break;
      case 'oath': ring(e.x, e.z, e.r, '#5ad8ff', 0.6); ring(e.x, e.z, 1.2, '#ffffff', 0.4); skillAnim(S, e.i); break;
      case 'hexzone': zoneDisc(e.x, e.z, e.r, '#9a5aff', e.dur); skillAnim(S, e.i); break;
      case 'bramble': zoneDisc(e.x, e.z, e.r, '#5ad04a', e.dur); skillAnim(S, e.i); break;
      case 'lore': ring(e.x, e.z, 6, '#9ad8ff', 0.8); skillAnim(S, e.i); break;
      case 'holy': fx('holy', e.x, 1.2, e.z, e.r * 1.1); ring(e.x, e.z, e.r, '#fff2a8', 0.6); beam(e.x, e.z, '#fff2a8', 0, 7, 1.2); skillAnim(S, e.i); break;
      case 'leap': fx('dust', e.x, 0.6, e.z, e.r * 1.2); ring(e.x, e.z, e.r, '#c8d4ff', 0.45); spark(e.x, 0.3, e.z, '#c8d4ff', 1.8, 14); R.shake = 0.2; skillAnim(S, e.i); break;
      case 'blink': spark(e.x, 0.8, e.z, '#9a7aff', 1.2, 10); skillAnim(S, e.i); break;
      case 'raise': fx('raise', e.x, 1.3, e.z, 2.4); ring(e.x, e.z, 2.2, '#7dff9a', 0.6); skillAnim(S, e.i); break;
      case 'raiseE': fx('raise', e.x, 1.3, e.z, 2.4); ring(e.x, e.z, 2, '#7dff6a', 0.6); { const r = enemyRigs.get(e.id); if (r) r.once('summon', 0.8); } break;
      case 'hellfire': case 'charge': case 'shuriken': skillAnim(S, e.i); break;
      case 'rage': ring(e.x, e.z, 1.6, '#ff5a3a', 0.5); spark(e.x, 1, e.z, '#ff5a3a', 1.2, 12); skillAnim(S, e.i); break;
      case 'quake': fx('dust', e.x, 0.5, e.z, e.r * 1.4); ring(e.x, e.z, e.r, '#ffcf7a', 0.5); ring(e.x, e.z, e.r * 0.6, '#ffffff', 0.35); spark(e.x, 0.2, e.z, '#c8a070', 2, 18); R.shake = 0.3; skillAnim(S, e.i); break;
      case 'dive': { const n = 10; for (let k = 0; k <= n; k++) { const x = e.x0 + (e.x - e.x0) * k / n, z = e.z0 + (e.z - e.z0) * k / n; spark(x, 0.9, z, '#bfe8ff', 0.6, 2); } fx('spark_b', e.x, 0.9, e.z, 1.6); skillAnim(S, e.i); break; }
      case 'drain': ring(e.x, e.z, e.r, '#ff3a5a', 0.6); fx('raise', e.x, 1.2, e.z, 2.2); spark(e.x, 1, e.z, '#ff3a5a', 2, 20); skillAnim(S, e.i); break;
      case 'moon': fx('boom_s', e.x, 1, e.z, 2); ring(e.x, e.z, 2.2, '#c8d4ff', 0.6); beam(e.x, e.z, '#c8d4ff', 0, 6, 0.9); skillAnim(S, e.i); break;
      case 'meteor': R.meteors.push({ x: e.x, z: e.z, t: 0.7, r: e.r }); zoneDisc(e.x, e.z, e.r, '#ff6a2a', 0.7); skillAnim(S, e.i); break;
      case 'boom': fx(e.small ? 'boom_s' : 'boom', e.x, e.small ? 0.8 : 1.4, e.z, e.small ? 1.5 : Math.max(2.6, e.r * 1.5)); ring(e.x, e.z, e.r, '#ffb03a', e.small ? 0.3 : 0.5); spark(e.x, 0.4, e.z, '#ff8a3a', e.small ? 1.5 : 2.5, e.small ? 8 : 30); if (!e.small) R.shake = 0.35; if (e.small) beam(e.x, e.z, '#ff6a2a', 0, 6, 0.4); break;
      case 'slam': fx(e.chill ? 'spark_b' : 'dust', e.x, 0.7, e.z, e.r * 1.3); ring(e.x, e.z, e.r, e.chill ? '#9fe8ff' : '#ff6a4a', 0.45); spark(e.x, 0.2, e.z, e.chill ? '#dff4ff' : '#b0a090', 1.5, 14); R.shake = 0.3; break;
      case 'heal': spark(e.x, 0.8, e.z, '#7dff9a', 0.8, 5); if (Math.random() < 0.5) fx('heal', e.x, 1, e.z, 1.2); break;
      case 'hit': if (e.k !== 'tarrow' && e.k !== 'arrow') spark(e.x, 0.8, e.z, SHOT_COL[e.k] || '#ffffff', 0.8, 3); fx(e.k === 'skull' || e.k === 'arcane' ? 'imp_b' : 'imp_y', e.x, 0.9, e.z, e.k === 'tarrow' || e.k === 'arrow' ? 0.7 : 0.95); break;
      case 'ehit': spark(e.x, 0.8, e.z, SHOT_COL[e.k] || '#ff5a2a', 1, 4); fx('imp_o', e.x, 0.9, e.z, 0.9); break;
      case 'ruin': fx('dust', PLOTS[e.i].x, 1, PLOTS[e.i].z, 3); spark(PLOTS[e.i].x, 0.6, PLOTS[e.i].z, '#8a6440', 2, 26); R.shake = 0.2; break;
      case 'feed': for (let k = 0; k < 14; k++) spark((Math.random() - 0.5) * 0.6, 0.6, (Math.random() - 0.5) * 0.6, '#7fd0ff', 2.4); break;
      case 'brood': ring(e.x, e.z, 1.8, '#a07ad0', 0.4); break;
      case 'healE': ring(e.x, e.z, 3.5, '#7dff6a', 0.45); spark(e.x, 1, e.z, '#7dff6a', 1.6, 8); break;
      case 'blast': fx('boom_s', e.x, 0.8, e.z, e.r * 1.4); ring(e.x, e.z, e.r, '#ff8a3a', 0.45); spark(e.x, 0.4, e.z, '#ffb03a', 1.6, 14); break;
      case 'enrage': fx('boom_s', e.x, 1.8, e.z, 2.6); ring(e.x, e.z, 2.6, '#ff3a3a', 0.6); spark(e.x, 2, e.z, '#ff3a3a', 2, 20); R.shake = 0.35; { const r = enemyRigs.get(e.id); if (r) r.root.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); repatch(o.material); o.material.color.multiply(new THREE.Color('#ff9a9a')); } }); } break;
      case 'chop': if (forest && forest.sway[e.j] !== undefined) forest.sway[e.j] = 1; if (S.trees[e.j]) spark(S.trees[e.j].x, 0.8, S.trees[e.j].z, '#c8a070', 0.8, 2); break;
      case 's2': if (e.id === 'wall') { fx('boom_s', e.x, 0.8, e.z, 2.2); spark(e.x, 0.3, e.z, '#ff8a3a', 2, 18); } else if (e.id === 'wolves') { ring(e.x, e.z, 2, '#9ad8ff', 0.5); fx('spark_b', e.x, 0.9, e.z, 2); } else { ring(e.x, e.z, 3.2, '#7dff9a', 0.6); fx('heal', e.x, 1.2, e.z, 2.4); } if (shaman) shaman.once('spell', 0.6, 1.4); break;
      case 'relight': fx('boom', 0, 1.4, 0, 3.2); ring(0, 0, 4, '#ffd27a', 0.8); spark(0, 0.6, 0, '#ffd27a', 2.5, 40); R.shake = 0.3; break;
      case 'cast': if (shaman) shaman.once('cast', 0.35, 1.6); break;
      case 'hattack': { const r = heroRigs[e.i], h = S.heroes[e.i]; if (r && h) (r.alt && h.fury > 0 ? r.alt : r).once(HERO_LOOK[h.id].atk, 0.45, 1.4); break; }
      case 'aattack': { const r = allyRigs.get(e.id); if (r) { const a = S.allies.find(o => o.id === e.id); if (a && a.kind === 'troop') r.once(a.sub === 'archer' ? 'bow' : 'slash', 0.45, 1.4); else r.once(r.has('chop1') ? 'chop1' : 'punch', 0.5, 1.4); } break; }
      case 'eattack': { const r = enemyRigs.get(e.id); if (r) { const en = S.en.find(o => o.id === e.id); const a = en && ENEMY_LOOK[en.type] && ENEMY_LOOK[en.type].atk; r.once(a && r.has(a) ? a : r.has('attack') ? 'attack' : 'slash', 0.5, 1.3); } break; }
      case 'down': if (e.k === 's' && shaman) shaman.once('die', 99); else if (e.k === 'h' && heroRigs[e.i]) heroRigs[e.i].once('die', 99); break;
      case 'respawn': if (e.k === 's' && shaman) { shaman.reset(); ring(0, 0, 2, '#7fe3ff', 0.6); fx('spark_b', 0, 1, 0, 2.2); } else if (e.k === 'h' && heroRigs[e.i]) heroRigs[e.i].reset(); break;
      case 'win': if (shaman) shaman.once('cheer', 99); heroRigs.forEach(r => r && r.once('cheer', 99)); break;
    }
  }
}
function skillAnim(S, i) { const r = heroRigs[i], h = S.heroes[i]; if (r && h) r.once(HERO_LOOK[h.id].skill, 0.7, 1.2); }
function dying(e) { const r = enemyRigs.get(e.id); if (r) { r.once('die', 9); r.dying = 1.6; enemyRigs.delete(e.id); R.corpses.push({ r, type: e.type }); } }

// ---------------------------------------------------------------- per-frame
const zSeen = new WeakSet();
let lastT = 0;
export function setState(S, mode) {
  const fresh = R.S !== S; R.S = S; R.mode = mode || 'run';
  if (fresh) { bld.forEach(o => o && world.remove(o.g)); bld = []; worldFor = null; R.actorsFor = null; R.camInit = false; }
}
export function select(i) { R.sel = i; }
export function setZoom(z) { R.zoom = Math.max(0.65, Math.min(1.35, z)); }
export const getZoom = () => R.zoom;
function syncChar(map, list, make, upd) {
  const seen = new Set();
  for (const o of list) { let r = map.get(o.id); if (!r) { r = make(o); if (!r) continue; map.set(o.id, r); world.add(r.root); } seen.add(o.id); upd(r, o); }
  for (const [id, r] of map) if (!seen.has(id)) { world.remove(r.root); map.delete(id); }
}
// ---------------------------------------------------------------- free cameras (village view, world map): drag to pan, pinch to zoom
R.cams = { village: { x: 0, z: -0.8, zoom: 1.05, min: 0.6, max: 1.6, lim: 9 }, world: { x: 0, z: 1.5, zoom: 0.62, min: 0.35, max: 1.5, lim: 30 } };
export const cams = R.cams;
const camFree = () => R.cams[R.mode];
const _ray = new THREE.Raycaster(), _pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _v2 = new THREE.Vector2(), _hit = new THREE.Vector3();
function groundAt(x, y) { _v2.set((x / W) * 2 - 1, -(y / H) * 2 + 1); _ray.setFromCamera(_v2, camera); return _ray.ray.intersectPlane(_pl, _hit) ? { x: _hit.x, z: _hit.z } : null; }
export function pan(x0, y0, x1, y1) { const c = camFree(); if (!c) return; const a = groundAt(x0, y0), b = groundAt(x1, y1); if (!a || !b) return; c.x += a.x - b.x; c.z += a.z - b.z; clampCam(c); }
export function panVel(vx, vz) { const c = camFree(); if (!c) return; c.x += vx; c.z += vz; clampCam(c); }
function clampCam(c) { const r = Math.hypot(c.x, c.z); if (r > c.lim) { c.x *= c.lim / r; c.z *= c.lim / r; } }
export function zoomBy(f) { const c = camFree(); if (!c) return; c.zoom = Math.max(c.min, Math.min(c.max, c.zoom * f)); }
export const getFreeZoom = () => (camFree() || {}).zoom || 1;
export function worldPick(x, y) { return groundAt(x, y); }
// ---------------------------------------------------------------- world map scene
// one scene per island (1 Greenvale, 2 the Ashen Isle); built the first time you open it
const dropSquad = (k) => { for (const r of [k, ...(k.men || [])]) if (r.root.parent) r.root.parent.remove(r.root); };
let raiders = [], raidKey = '';
let wscene = null, wmap = null, wsun = null, marchers = new Map(), wT = 0, isles = {}, evObjs = new Map();
const ISLE_LOOK = { 1: { sky: '#8fc8f0', hemi: ['#e8f4ff', '#4a5a3a'], sun: '#fff2d8', ground: 'hex_lush', sea: '#2f86c4' }, 2: { sky: '#c8a890', hemi: ['#ffe8d0', '#5a4030'], sun: '#ffd8a8', ground: 'hex_ash', sea: '#3a6a8a' } };
export async function enterWorld(meta, nodes, isl = 1) {
  await loadCore(); await loadWorldSkins(); await loadChar('knight'); await loadChar('skeleton_golem'); await Promise.all(['ranger', 'paladin_with_helmet', 'orcraider'].map(loadChar));
  let I = isles[isl];
  if (!I || I.seed !== meta.world.seed) {
    const L = ISLE_LOOK[isl] || ISLE_LOOK[1], sc = new THREE.Scene(); sc.background = new THREE.Color(L.sky); sc.fog = new THREE.Fog(L.sky, 55, 120);
    sc.add(new THREE.HemisphereLight(L.hemi[0], L.hemi[1], 1.6));
    const sun = new THREE.DirectionalLight(L.sun, 2.4); sun.castShadow = quality === 'high'; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sc.add(sun, sun.target);
    const map = buildWorldMap(meta.world.seed + (isl === 2 ? 777 : 0), nodes, (m) => patch(m), { ground: L.ground, sea: L.sea }); map.seed = meta.world.seed; sc.add(map.group);
    I = isles[isl] = { scene: sc, map, sun, seed: meta.world.seed };
  }
  if (R.isle !== isl) { marchers.forEach(dropSquad); marchers.clear(); raiders.forEach(r => r.root.parent && r.root.parent.remove(r.root)); raiders = []; raidKey = ''; evObjs.forEach(o => o.o.parent && o.o.parent.remove(o.o)); evObjs.clear(); }
  wscene = I.scene; wmap = I.map; wsun = I.sun; R.isle = isl; R.cams.world.lim = isl === 2 ? 28 : 34;
  R.mode = 'world';
}
export const worldObj = (id) => (wmap && wmap.objs[id]) || evObjs.get(id);
export const worldObjs = () => { if (!wmap) return {}; if (!evObjs.size) return wmap.objs; const o = { ...wmap.objs }; for (const [id, v] of evObjs) o[id] = v; return o; };
// flags and marching knights follow the save
export const debugWorld = () => ({ marchers: [...marchers.values()].map(k => [1 + (k.men || []).length, +k.root.position.x.toFixed(1), +k.root.position.z.toFixed(1)]), raiders: raiders.map(r => [+r.root.position.x.toFixed(1), +r.root.position.z.toFixed(1)]) });
export function worldSync(meta) {
  if (!wmap) return; const w = meta.world, now = Date.now();
  for (const [id, o] of Object.entries(wmap.objs)) { if (id === 'home') continue; setOwner(o, w.own[id] === 'you' || (o.n.t === 'capital' && !!w.lords[o.n.lord])); o.o.visible = true; o.empty = (o.n.t === 'lair' || o.n.t === 'ruin') && (w.lairAt[id] || 0) > now; }
  // map events on this island
  const evs = (w.events || []).filter(e => (e.isl || 1) === R.isle), evSeen = new Set();
  for (const e of evs) { evSeen.add(e.id); if (evObjs.has(e.id)) continue; const g = eventModel(e), x = e.x * WS, z = e.y * WS; g.position.set(x, 0, z); wscene.add(g); evObjs.set(e.id, { o: g, x, z, n: e }); }
  for (const [id, o] of evObjs) if (!evSeen.has(id)) { wscene.remove(o.o); evObjs.delete(id); }
  const seen = new Set();
  for (const x of w.marches) { const tgt = wmap.objs[x.node] || evObjs.get(x.node); if (!tgt) continue; seen.add(x.node); let k = marchers.get(x.node);
    if (!k) { k = makeChar('knight', { height: 1.3, right: 'sword', left: 'shield' }); if (!k) continue; wscene.add(k.root); marchers.set(x.node, k);
      // troops sent with the march walk behind the leader (one figure per kind)
      k.men = []; if (x.troops) for (const t of ['spear', 'archer', 'knight']) if (x.troops[t]) { const r = troopRig(t, 0.8); if (r) { wscene.add(r.root); k.men.push(r); } } }
    const p = Math.min(1, Math.max(0, 1 - (x.until - now) / 1000 / x.total)), h = wmap.objs.home, ang = Math.atan2(tgt.z - h.z, tgt.x - h.x), dx = Math.cos(ang), dz = Math.sin(ang);
    const px = h.x + (tgt.x - h.x) * p, pz = h.z + (tgt.z - h.z) * p; k.root.position.set(px, 0.02, pz); k.root.rotation.y = -ang + Math.PI / 2; k.state('walk');
    k.men.forEach((r, j) => { const back = 0.9 + Math.floor(j / 2) * 0.7, side = (j % 2 ? 1 : -1) * (k.men.length === 1 ? 0 : 0.45); r.root.position.set(px - dx * back - dz * side, 0.02, pz - dz * back + dx * side); r.root.rotation.y = k.root.rotation.y; r.state('walk'); }); }
  for (const [id, k] of marchers) if (!seen.has(id)) { dropSquad(k); marchers.delete(id); }
  // an incoming raid: the lord's war band walks from its castle to your camp (or the plot it attacks)
  const rc = w.raid && w.raid.cur, cap = rc && Object.values(wmap.objs).find(o => o.n && o.n.t === 'capital' && o.n.lord === rc.lord), rt = rc && (rc.target === 'village' ? wmap.objs.home : wmap.objs[rc.target]);
  const key = rc && cap && rt ? `${rc.lord}:${rc.at}` : '';
  if (key !== raidKey) { raiders.forEach(r => wscene.remove(r.root)); raiders = []; raidKey = key;
    if (key) { const L = LORDS.find(q => q.id === rc.lord); for (let j = 0; j < 3; j++) { const r = charReady('orcraider') ? makeChar('orcraider', { height: j ? 1.1 : 1.45, right: 'orcaxe', tint: L ? L.tint : '#ff6a5a', eyes: '#ffe14a' }) : null; if (r) { wscene.add(r.root); raiders.push(r); } } } }
  if (key) { const p = Math.min(1, Math.max(0, (now - rc.at) / Math.max(1, rc.arrive - rc.at))), ang = Math.atan2(rt.z - cap.z, rt.x - cap.x), dx = Math.cos(ang), dz = Math.sin(ang), stop = 1.6 / Math.max(1, Math.hypot(rt.x - cap.x, rt.z - cap.z));
    const q = Math.min(p, 1 - stop), px = cap.x + (rt.x - cap.x) * q, pz = cap.z + (rt.z - cap.z) * q;
    raiders.forEach((r, j) => { const back = j ? 0.8 : 0, side = j ? (j === 1 ? -0.5 : 0.5) : 0; r.root.position.set(px - dx * back - dz * side, 0.02, pz - dz * back + dx * side); r.root.rotation.y = -ang + Math.PI / 2; r.state('walk'); }); }
}
function renderWorld(dt, meta) {
  wT += dt; const c = R.cams.world;
  HFU.hfN.value = 1; HFU.hfL.value[0].set(0, 0, meta ? meta.reach * WS : 99, 1); HFU.hfDay.value = 1; HFU.hfFog.value = 1; HFU.hfT.value = wT; HFU.hfCam.value.set(1e4, 1e4);
  if (meta && meta.meta && wT - (R.wsT || 0) > 0.1) { R.wsT = wT; worldSync(meta.meta); }
  for (const k of marchers.values()) { k.update(dt); if (k.men) k.men.forEach(r => r.update(dt)); } for (const r of raiders) r.update(dt);
  for (const e of evObjs.values()) { const u = e.o.userData; if (u.rig) { u.rig.state('idle'); u.rig.update(dt); } if (u.ring) { const k = 1 + Math.sin(wT * 3) * 0.08; u.ring.scale.set(k, k, k); } }
  if (wmap) for (const cl of wmap.clouds) { cl.a += cl.sp * dt; cl.o.position.x = Math.cos(cl.a) * cl.r; cl.o.position.z = Math.sin(cl.a) * cl.r; }
  const zoom = c.zoom; camera.position.set(c.x, 26 * zoom, c.z + 17 * zoom); camera.lookAt(c.x, 0, c.z);
  wsun.position.set(c.x - 14, 30, c.z + 10); wsun.target.position.set(c.x, 0, c.z);
  resize(); if (composer) { renderPass.scene = wscene; composer.render(); renderPass.scene = scene; } else renderer.render(wscene, camera);
}
export function render(dtReal, extra) {
  if (R.mode === 'world' && wscene) { renderWorld(Math.min(0.05, dtReal), extra); return; }
  if (R.mode === 'conquest' && cq) { renderConquest(Math.min(0.05, dtReal)); return; }
  HFU.hfFog.value = 0;
  if (!R.ready || !R.S) return;
  const S = R.S, dt = Math.min(0.05, dtReal), t = (lastT += dt);
  HFU.hfT.value = t;
  const dayK = S.phase === 'day' ? Math.max(0, Math.min(1, S.pt / 2.5, (S.plen - S.pt) / 6)) : 0;
  HFU.hfDay.value = dayK * (R.mode === 'home' || R.mode === 'village' ? 0.8 : 0.55);
  R.hemi.intensity = 0.8 + dayK * 0.9; moon.intensity = 1.3 + dayK * 0.9;
  { const sk = (THEME[S.theme] || {}).sky; if (sk) scene.background.setRGB(sk[0] + dayK * 0.06, sk[1] + dayK * 0.05, sk[2] + dayK * 0.09); else scene.background.setRGB(0.02 + dayK * 0.05, 0.027 + dayK * 0.06, 0.05 + dayK * 0.09); } scene.fog.color.copy(scene.background);
  resize();
  if (R.core && worldFor !== S) buildWorld(S);
  if (R.core && (R.actorsFor !== S || R.actorsChars !== charsFor(S).filter(charReady).length)) rebuildActors();
  updateRings(S, t, dayK > 0.5); updateFire(S, t); updateTrees(S, dt); syncBuildings(S, t, dt); syncWalls();
  if (R.core) syncChar(villRigs, S.vill.filter(v => v.st !== 'home'), (v) => { const c = VILL_CHARS[v.look % 3]; return charReady(c) ? makeChar(c, { height: 1.35, right: 'axe', carry: true }) : null; },
    (r, v) => { r.root.position.set(v.x, 0, v.z); r.root.rotation.y = -v.face; r.carry(v.carry > 0); r.state(v.st === 'chop' ? 'chop' : v.moving ? (v.st === 'flee' ? 'run' : 'walk') : 'idle'); r.update(dt); });
  if (R.core) syncChar(allyRigs, S.allies, (a) => a.kind === 'troop' ? troopRig(a.sub) : a.kind === 'wolf' ? (charReady('werewolf_wolf') ? makeChar('werewolf_wolf', { height: 1.25, tint: '#c8ecff', eyes: '#ffffff', lit: true, emissive: '#3a7aff', emissiveI: 0.55 }) : null) : charReady('skeleton_minion') ? makeChar('skeleton_minion', { height: 1.2, tint: '#9ad0ff', eyes: '#5ad8ff' }) : null,
    (r, a) => { r.root.position.set(a.x, 0, a.z); r.root.rotation.y = -a.face; r.state(a.moving ? (a.kind === 'troop' ? 'walk' : 'run') : 'idle'); r.update(dt); });
  // shaman zones: flames along the wall, a green glow under the totem
  R.zt = (R.zt || 0) + dt; if (R.zt > 0.18) { R.zt = 0; for (const z of S.zones) { if (z.k === 'flame') { fx('imp_o', z.x + (Math.random() - 0.5) * z.r, 0.5, z.z + (Math.random() - 0.5) * z.r, 1.2); spark(z.x, 0.3, z.z, '#ff8a3a', 1.4, 2); if (!zSeen.has(z)) { zSeen.add(z); zoneDisc(z.x, z.z, z.r, '#ff6a2a', z.t); } } else if (z.k === 'totem') { spark(z.x + (Math.random() - 0.5) * z.r, 0.3, z.z + (Math.random() - 0.5) * z.r, '#7dff9a', 1, 2); if (!zSeen.has(z)) { zSeen.add(z); zoneDisc(z.x, z.z, z.r, '#5ad04a', z.t); beam(z.x, z.z, '#7dff9a', 0, 2.2, 0.35); } } } }
  const sh = S.sh;
  if (shaman) { shaman.root.position.set(sh.x, 0, sh.z); shaman.root.rotation.y = -sh.face; if (sh.dead <= 0) shaman.state(sh.moving ? 'run' : 'idle'); shaman.update(dt); shaman.root.visible = !(sh.dead > 0 && sh.dead < 4.5); }
  S.heroes.forEach((h, i) => { const r = heroRigs[i]; if (!r) return; r.root.position.set(h.x, 0, h.z); r.root.rotation.y = -h.face; if (h.dead <= 0) r.state(h.st === 'run' ? 'run' : 'idle'); if (!r.alt) { if (r.bs === undefined) r.bs = r.root.scale.x; r.fk = (r.fk || 1) + ((h.fury > 0 ? 1.3 : 1) - (r.fk || 1)) * Math.min(1, dt * 6); r.root.scale.setScalar(r.bs * r.fk); } if ((h.fury > 0 || h.rage > 0) && Math.random() < dt * 10) spark(h.x, 1.2, h.z, h.fury > 0 ? '#c8d4ff' : '#ff5a3a', 0.4, 1); r.update(dt); r.root.visible = !(h.dead > 0 && h.dead < 8.5);
    if (r.alt) { const wolf = h.fury > 0 && h.dead <= 0, A = r.alt; if (wolf !== !!r.wolfOn) { r.wolfOn = wolf; fx('boom_s', h.x, 1, h.z, 1.8); spark(h.x, 1, h.z, '#c8d4ff', 1.4, 14); } A.root.visible = wolf; if (wolf) { r.root.visible = false; A.root.position.set(h.x, 0, h.z); A.root.rotation.y = -h.face; A.state(h.st === 'run' ? 'run' : 'idle'); A.update(dt); } } });
  const seen = new Set();
  if (R.core) for (const e of S.en) {
    if (e.hp <= 0) continue;
    let r = enemyRigs.get(e.id);
    if (!r) { r = takeRig(e.type); enemyRigs.set(e.id, r); if (/husk|rogue|brute|caster/.test(e.type)) r.once('spawn', 0.9); }
    seen.add(e.id);
    const E = ENEMIES[e.type];
    r.root.visible = true;
    r.root.position.set(e.x, E.fly ? 0.35 + Math.sin(t * 3 + e.id) * 0.12 : 0, e.z); r.root.rotation.y = -e.face;
    r.state(e.moving ? (E.speed > 2.4 ? 'run' : 'walk') : 'idle'); r.update(dt); r.flash(e.flash > 0 ? 1 : 0);
    r.root.scale.setScalar(e.elite ? 1.3 : 1);
    if ((e.elite || E.thief) && Math.random() < dt * 14) spark(e.x + (Math.random() - 0.5) * e.r * 2, 0.2 + Math.random() * 1.4, e.z + (Math.random() - 0.5) * e.r * 2, E.thief ? '#ffe27a' : '#ffb020', 0.35, 1, -0.8);
  }
  for (const [id, r] of enemyRigs) if (!seen.has(id)) { release(r); enemyRigs.delete(id); }
  R.corpses = R.corpses.filter(c => { c.r.dying -= dt; c.r.update(dt); if (c.r.dying < 0.5) c.r.root.position.y -= dt * 1.2; if (c.r.dying <= 0) { release(c.r); return false; } return true; });
  let ns = 0, na = 0;
  for (const s of S.shots) {
    if (s.k === 'arrow' || s.k === 'tarrow' || s.k === 'bolt') { if (na >= 140) continue; const a = Math.atan2(s.tz - s.z, s.tx - s.x); setInst(arrowInst, na, s.x, s.y ? 1.4 : 1.0, s.z, 0.55, 0.045, 0.045, -a); arrowInst.setColorAt(na, _c.set(s.k === 'bolt' ? '#ffe08a' : '#fff2c8')); na++; }
    else { if (ns >= 220) continue; const big = s.k === 'fire' || s.k === 'efire' || s.k === 'deadeye' ? 0.3 : s.k === 'skull' ? 0.28 : 0.22; setInst(shotInst, ns, s.x, 1.0, s.z, big); shotInst.setColorAt(ns, _c.set(SHOT_COL[s.k] || '#fff').multiplyScalar(2.2)); ns++; if (Math.random() < 0.5) spark(s.x, 1.0, s.z, SHOT_COL[s.k] || '#fff', 0.2, 1, 0); }
  }
  shotInst.count = ns; arrowInst.count = na; shotInst.instanceMatrix.needsUpdate = arrowInst.instanceMatrix.needsUpdate = true;
  if (shotInst.instanceColor) shotInst.instanceColor.needsUpdate = true; if (arrowInst.instanceColor) arrowInst.instanceColor.needsUpdate = true;
  R.meteors = R.meteors.filter(m => { m.t -= dt; const k = Math.max(0, m.t / 0.7); spark(m.x + k * 3, 0.3 + k * 9, m.z - k * 2, '#ff8a3a', 0.3, 3, 0); return m.t > 0; });
  const FR = fireR(S); let ne = 0;
  for (const o of eyes.userData.list) { const r = Math.hypot(o.x, o.z); const open = Math.sin(t * 0.7 + o.ph) > -0.2 && (t + o.ph) % 4 > 0.15 && r > FR + 1.5; if (!open || S.phase === 'day') continue;
    for (const sd of [-1, 1]) { const ang = Math.atan2(o.z, o.x) + Math.PI / 2; _p.set(o.x + Math.cos(ang) * sd * 0.09, o.y, o.z + Math.sin(ang) * sd * 0.09); _s.set(1, 1, 1); _m.compose(_p, camera.quaternion, _s); eyes.setMatrixAt(ne++, _m); } }
  eyes.count = ne; eyes.instanceMatrix.needsUpdate = true;
  flies.userData.list.forEach((f, i) => { const a = f.a + t * f.sp, r = f.r + Math.sin(t * 0.5 + f.ph) * 0.8; const on = 0.5 + 0.5 * Math.sin(t * 2.3 + f.ph * 3); setInst(flies, i, Math.cos(a) * r, f.y + Math.sin(t * 1.3 + f.ph) * 0.3, Math.sin(a) * r, 0.05 * on + 0.01); });
  flies.instanceMatrix.needsUpdate = true;
  bars.n = 0;
  for (const e of S.en) { if (e.hp <= 0 || e.hp >= e.max) continue; const E = ENEMIES[e.type], L = ENEMY_LOOK[e.type]; const bw = E.boss ? 2.4 : E.r * 1.6 + 0.35; const y = E.fly ? 1.8 : e.type === 'spider' ? 0.9 : e.type === 'brood' ? 2.6 : (L ? L.h + 0.35 : 1.6); bar(e.x, y, e.z, bw, e.hp / e.max, '#ffd60a'); }
  if (sh.dead <= 0 && sh.hp < sh.max) bar(sh.x, 2.15, sh.z, 0.9, sh.hp / sh.max, '#4cd964');
  S.heroes.forEach(h => { if (h.dead <= 0 && h.hp < h.max) bar(h.x, (HERO_LOOK[h.id].h || 1.6) + 0.4, h.z, 0.8, h.hp / h.max, '#4cd964'); });
  S.plots.forEach((p, i) => { const b = p.b; if (b && b.hp < b.max) bar(PLOTS[i].x, (bld[i] ? bld[i].h : 2) + 0.5, PLOTS[i].z, 1.0, b.hp / b.max, '#4cd964'); });
  bars.back.count = bars.fill.count = Math.min(260, bars.n);
  bars.back.instanceMatrix.needsUpdate = bars.fill.instanceMatrix.needsUpdate = true;
  if (bars.back.instanceColor) bars.back.instanceColor.needsUpdate = true; if (bars.fill.instanceColor) bars.fill.instanceColor.needsUpdate = true;
  stepParticles(dt); stepFx(dt); stepRings(dt); stepBolts(dt); stepBeams(dt);
  const home = R.mode === 'home', vil = R.mode === 'village', vc = R.cams.village;
  const tx = vil ? vc.x : home ? Math.sin(t * 0.06) * 0.5 : sh.x * 0.6, tz = vil ? vc.z : home ? -2.2 : sh.z * 0.6;
  if (!R.camInit) { camT.set(tx, 0, tz); R.camInit = true; }
  if (vil) camT.set(tx, 0, tz); else { camT.x += (tx - camT.x) * Math.min(1, dt * 3); camT.z += (tz - camT.z) * Math.min(1, dt * 3); }
  const shake = R.shake > 0 ? (R.shake -= dt, R.shake * 0.3) : 0;
  const zoom = vil ? vc.zoom : home ? 1.5 : R.zoom;
  camera.position.set(camT.x + camOff.x * zoom + (Math.random() - 0.5) * shake, camOff.y * zoom * (home ? 1.05 : vil ? 0.95 : 1), camT.z + camOff.z * zoom + (Math.random() - 0.5) * shake);
  camera.lookAt(camT.x, home ? 0.6 : vil ? 0.4 : 0, camT.z);
  moon.position.set(camT.x - 8, 16, camT.z + 6); moon.target.position.set(camT.x, 0, camT.z); HFU.hfCam.value.set(camT.x, camT.z);
  if (composer) composer.render(); else renderer.render(scene, camera);
  R.calls = renderer.info.render.calls;
}
// ---------------------------------------------------------------- Conquest (v0.15): its own scene; shared effects (bars, particles, flipbooks, rings) move in while it is open
let cq = null; const _up = new THREE.Vector3(0, 1, 0);
const fxRoot = () => (cq ? cq.scene : world);
const CQ_LOOK = { tc: ['castle', 4.4], house: ['home_A', 2.3], lumber: ['lumbermill', 2.7], mine: ['mine', 2.5], barracks: ['barracks', 3.0], range: ['archery', 2.7], tower: ['tower_A', 4.6], smith: ['blacksmith', 2.4], workshop: ['catapult', 3.6] };
const CQ_UNIT = { villager: { h: 1.15 }, spear: { c: 'knight', h: 1.25, right: 'sword', left: 'shield' }, archer: { c: 'ranger', h: 1.2, left: 'bow' }, knight: { c: 'paladin_with_helmet', h: 1.45, right: 'sword2' } };
const CQ_SIEGE = { ram: 1, catapult: 1 };
export const CQ_TEAM = { a: '#5aa8ff', b: '#ffcf3a', c: '#ffcf3a' };   // blue for you, gold for the enemy (colour-blind safe)
export async function enterConquest(S, champs) {
  await loadCore(); await loadWorldSkins();
  await Promise.all(['farmer_a', 'farmer_b', 'knight', 'ranger', 'paladin_with_helmet', ...champs.filter(Boolean).map(id => HERO_LOOK[id].c)].map(loadChar));
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#8fc8f0'); sc.fog = new THREE.Fog('#8fc8f0', 60, 130);
  sc.add(new THREE.HemisphereLight('#e8f2ff', '#3a4a2a', 1.05));
  const sun = new THREE.DirectionalLight('#fff2d8', 1.9); sun.castShadow = quality === 'high'; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sc.add(sun, sun.target);
  const N = 72, gg = new THREE.PlaneGeometry(N + 40, N + 40, 56, 56); gg.rotateX(-Math.PI / 2);
  { const col = [], pos = gg.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), edge = Math.max(Math.abs(x), Math.abs(z)) > N / 2 ? 0.75 : 1, k = (0.9 + 0.1 * Math.sin(x * 0.31) * Math.cos(z * 0.27) + (Math.random() - 0.5) * 0.06) * edge; col.push(0.12 * k, 0.26 * k, 0.06 * k); } gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const gm = new THREE.Mesh(gg, patch(new THREE.MeshLambertMaterial({ vertexColors: true }), true)); gm.receiveShadow = true; sc.add(gm);
  // trees (instanced, the battle forest's pines), stone and gold piles, berry bushes, grass
  // the nature pack's vertex colours are a near-black wind mask: in daylight they turn leaves and grass black, so drop them here
  const noVC = (mat) => { if (!mat.vertexColors) return mat; const c = mat.clone(); c.vertexColors = false; c.userData = { ...c.userData, hf: false }; return patch(c); };
  const ig = (name, n, o) => { const g = instGroup(name, n, o); if (g) for (const m of g.meshes) { world.remove(m); m.material = noVC(m.material); sc.add(m); } return g; };
  const TN = ['Pine_1', 'Pine_3', 'Pine_5', 'Pine_2', 'Pine_4'], trees = S.nodes.filter(n => n.k === 'tree'), byV = TN.map(() => []);
  trees.forEach(n => byV[(n.id * 7) % TN.length].push(n));
  const treeIdx = new Map(), treeMesh = TN.map((name, v) => { const L = byV[v], g = ig(name, L.length, { height: name.startsWith('Giant') ? 4.4 : 3.3, receive: true }); if (!g) return null;
    L.forEach((n, i) => { g.set(i, n.x + ((n.id * 13) % 7 - 3) * 0.04, 0, n.z + ((n.id * 17) % 7 - 3) * 0.04, 0.85 + (n.id % 5) * 0.08, n.id * 2.39); treeIdx.set(n.id, [v, i]); }); g.done(); return g; });
  const nodeObjs = new Map(), rocks = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'];
  for (const n of S.nodes) { if (n.k === 'tree') continue; const o = new THREE.Group();
    if (n.k === 'berry') { const lm = patch(new THREE.MeshLambertMaterial({ color: '#3d8a36' })), lm2 = patch(new THREE.MeshLambertMaterial({ color: '#2f7230' })), bm = patch(new THREE.MeshLambertMaterial({ color: '#ff3b5c', emissive: '#5a0c1c' }));
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + n.id, r = i ? 0.32 : 0, d = new THREE.Mesh(G.sph, i % 2 ? lm : lm2); d.scale.set(0.62, 0.5, 0.62).multiplyScalar(i ? 0.9 : 1.15); d.position.set(Math.cos(a) * r, 0.28 + (i ? 0 : 0.12), Math.sin(a) * r); o.add(d); }
      for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(G.sph, bm); d.scale.setScalar(0.12); const a = i * 0.8 + n.id; d.position.set(Math.cos(a) * 0.42, 0.3 + (i % 3) * 0.12, Math.sin(a) * 0.42); o.add(d); } }
    else { const rm = patch(new THREE.MeshLambertMaterial({ color: n.k === 'gold' ? '#ffc93a' : '#b4b2bc', emissive: n.k === 'gold' ? '#4a3000' : '#000000', flatShading: true }));
      for (let i = 0; i < 4; i++) { const r = model(rocks[(i + n.id) % 3], 0.55 + (i === 0 ? 0.45 : 0.1 * i)); r.position.set(i ? Math.cos(i * 2.1) * 0.55 : 0, 0, i ? Math.sin(i * 2.1) * 0.55 : 0); r.rotation.y = i * 1.3; r.traverse(m => { if (m.isMesh) m.material = rm; }); o.add(r); }
      if (n.k === 'gold') for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(G.sph, patch(new THREE.MeshLambertMaterial({ color: '#fff3a0', emissive: '#806a20' }))); sp.scale.setScalar(0.1); sp.position.set(Math.cos(i * 2 + 1) * 0.35, 0.75 + i * 0.1, Math.sin(i * 2 + 1) * 0.35); o.add(sp); } }
    o.position.set(n.x, 0, n.z); o.rotation.y = (n.id * 1.7) % TAU; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); sc.add(o); nodeObjs.set(n.id, o); }
  { const rr = mulberry(S.seed || 7), pts = (k) => { const out = []; for (let i = 0; i < k; i++) out.push([(rr() - 0.5) * (N + 30), (rr() - 0.5) * (N + 30)]); return out; };
    for (const [name, k, h] of [['Flower_3_Group', 60, 0.35], ['Flower_2_Group', 50, 0.35]]) { const g = ig(name, k, { height: h, shadow: false }); if (!g) continue; pts(k).forEach(([x, z], i) => g.set(i, x, 0, z, 0.8 + rr() * 0.5, rr() * TAU)); g.done(); }
    // a ring of forest beyond the edge of the map
    const edge = []; for (let i = 0; i < 260; i++) { const a = rr() * TAU, r = N / 2 + 1 + rr() * 14, x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 1.15; if (Math.max(Math.abs(x), Math.abs(z)) > N / 2 + 0.5) edge.push([x, z]); }
    const ge = ig('Pine_3', edge.length, { height: 3.6 }); if (ge) { edge.forEach(([x, z], i) => ge.set(i, x, 0, z, 0.9 + rr() * 0.5, rr() * TAU)); ge.done(); } }
  cq = { scene: sc, sun, S, trees: treeMesh, treeIdx, nodeObjs, units: new Map(), blds: new Map(), sel: [], selB: null, arrows: [], ghost: null, rings: [] };
  for (const o of [particles, fxMesh, bars && bars.back, bars && bars.fill]) if (o) sc.add(o);
  for (const o of ringPool) sc.add(o.m);
  R.cams.conquest = R.cams.conquest || { x: 0, z: 0, zoom: 0.62, min: 0.32, max: 1.25, lim: 44 };
  R.mode = 'conquest';
}
export function exitConquest() {
  if (!cq) return; for (const o of [particles, fxMesh, bars && bars.back, bars && bars.fill]) if (o) world.add(o); for (const o of ringPool) world.add(o.m); HFU.hfVisOn.value = 0; fogGrid = null;
  cq = null;
}
export function cqMark(x, z, atk) { if (cq) ring(x, z, 0.9, atk ? '#ff6a4a' : '#ffffff', 0.45); }
// ground points under the 4 screen corners (for the minimap's view box)
export function cqView() { const c = renderer.domElement.getBoundingClientRect(); return [[c.left, c.top], [c.right, c.top], [c.right, c.bottom], [c.left, c.bottom]].map(([x, y]) => pick(x, y)).filter(Boolean); }
export function cqCenter() { const c = R.cams.conquest; return { x: c.x, z: c.z - 1.5 }; }
export function cqFocus(x, z) { const c = R.cams.conquest; if (c) { c.x = x; c.z = z + 2; } }
// your units and the enemies in sight, where they are on screen (for tap and box selection)
export function cqScreen() { const out = []; if (!cq) return out; for (const u of cq.S.units) { const r = cq.units.get(u.id); if (!r || !r.root.visible) continue; const p = toScreen(r.px, u.k === 'champion' ? 0.9 : 0.6, r.pz); out.push({ id: u.id, side: u.side, k: u.k, x: p.x, y: p.y }); } return out; }
export function cqGhostScreen() { if (!cq || !cq.ghost || !cq.ghost.o) return null; const p = cq.ghost.o.position; return toScreen(p.x, 0.5, p.z); }
export function cqSelect(ids, bid) { if (cq) { cq.sel = ids || []; cq.selB = bid || null; } }
export function cqGhost(g) { if (!cq) return; if (cq.ghost) { cq.scene.remove(cq.ghost.o); cq.ghost = null; } if (!g) return;
  if (g.cells) { const o = new THREE.Group(); for (const c of g.cells) { const m = new THREE.Mesh(G.box, basic(c.ok ? '#d8ecff' : '#3a3a3a', c.ok ? 0.6 : 0.4, true)); m.scale.set(0.95, c.ok ? 1.1 : 0.4, 0.95); m.position.set(c.x, c.ok ? 0.55 : 0.2, c.z); o.add(m); } cq.scene.add(o); cq.ghost = { o }; return; }
  const L = CQ_LOOK[g.k], o = g.k === 'farm' ? farmModel(g.size) : model(L[0], L[1]); o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = g.ok ? 0.75 : 0.5; m.material.color.set(g.ok ? '#d8ecff' : '#3a3a3a'); m.material.depthWrite = false; } });
  if (!g.ok) { const x = new THREE.Mesh(G.ring, basic('#ff5a4a', 0.9, true)); x.scale.setScalar(g.size * 0.6); x.position.y = 0.06; o.add(x); }
  o.position.set(g.x, 0, g.z); cq.scene.add(o); cq.ghost = { o }; }
function farmModel(size) { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.BoxGeometry(size * 0.95, 0.06, size * 0.95), patch(new THREE.MeshLambertMaterial({ color: '#7a5a34' }))); p.position.y = 0.03; p.receiveShadow = true; g.add(p);
  for (let i = 0; i < 5; i++) { const row = new THREE.Mesh(new THREE.BoxGeometry(size * 0.85, 0.12, 0.18), patch(new THREE.MeshLambertMaterial({ color: '#d8c050' }))); row.position.set(0, 0.1, (i - 2) * size * 0.18); g.add(row); }
  const sc = model('scarecrow', 1.2); sc.position.set(size * 0.3, 0.05, -size * 0.3); g.add(sc); return g; }
const cqMat = {}; const cqM = (c) => cqMat[c] || (cqMat[c] = patch(new THREE.MeshLambertMaterial({ color: c, flatShading: true })));
function wallModel(side, site) { const g = new THREE.Group(), st = new THREE.Mesh(G.box || (G.box = new THREE.BoxGeometry(1, 1, 1)), site ? basic('#c8c8d0', 0.4, true) : cqM('#a9a7b3'));
  st.scale.set(1.02, site ? 0.5 : 1.25, 1.02); st.position.y = site ? 0.25 : 0.62; st.castShadow = st.receiveShadow = !site; g.add(st);
  if (!site) { const cap = new THREE.Mesh(G.box, cqM(CQ_TEAM[side])); cap.scale.set(1.04, 0.14, 1.04); cap.position.y = 1.3; g.add(cap); for (const [dx, dz] of [[-0.3, -0.3], [0.3, 0.3]]) { const m = new THREE.Mesh(G.box, cqM('#8f8d99')); m.scale.set(0.34, 0.3, 0.34); m.position.set(dx, 1.5, dz); g.add(m); } }
  return g; }
function siegeModel(k, side) {
  const g = new THREE.Group(), box = G.box || (G.box = new THREE.BoxGeometry(1, 1, 1)), wood = cqM('#7a5230'), dark = cqM('#4e3420'), team = cqM(CQ_TEAM[side]);
  const add = (geo, m, sx, sy, sz, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  for (const [x, z] of [[-0.45, -0.42], [0.45, -0.42], [-0.45, 0.42], [0.45, 0.42]]) add(G.cyl, dark, 0.32, 0.12, 0.32, x, 0.18, z, Math.PI / 2);
  if (k === 'ram') { add(box, wood, 1.5, 0.5, 0.9, 0, 0.55, 0); add(box, dark, 1.6, 0.12, 1.05, 0, 0.98, 0, 0, 0); add(box, team, 1.4, 0.1, 0.4, 0, 1.08, 0);
    add(G.cyl, dark, 0.22, 2.0, 0.22, 0.35, 0.6, 0, 0, Math.PI / 2); add(G.sph, cqM('#6a6a72'), 0.32, 0.32, 0.32, 1.38, 0.6, 0); }
  else { add(box, wood, 1.3, 0.22, 0.85, 0, 0.42, 0); add(box, dark, 0.15, 0.7, 0.15, -0.1, 0.85, 0.3); add(box, dark, 0.15, 0.7, 0.15, -0.1, 0.85, -0.3);
    const arm = add(G.cyl, wood, 0.12, 1.5, 0.12, -0.2, 1.0, 0, 0, -0.9); arm.userData.arm = true; add(G.sph, dark, 0.34, 0.2, 0.34, -0.8, 1.42, 0); add(box, team, 1.3, 0.08, 0.3, 0, 0.56, 0); }
  return g; }
function siegeRig(u) { const root = new THREE.Group(), m = siegeModel(u.k, u.side); m.scale.setScalar(u.k === 'ram' ? 0.95 : 0.9); root.add(m); let roll = 0;
  return { root, state() {}, update(dt) { }, once() { if (u.k === 'catapult') { roll = 0.5; } m.position.y = 0; }, carry() {}, siege: true }; }
function cqBldModel(b) {
  if (b.k === 'wall') return wallModel(b.side, false);
  const D = cq.S && b, k = b.k;
  if (k === 'farm') return farmModel(3);
  const L = CQ_LOOK[k]; return model(L[0], L[1], b.side !== 'a' ? 'hex_gold' : null);
}
function cqUnitRig(u) {
  if (CQ_SIEGE[u.k]) return siegeRig(u);
  if (u.k === 'champion') { const L = HERO_LOOK[u.hero]; if (!L || !charReady(L.c)) return null; return heroRig(u.hero, 1.55); }
  const L = CQ_UNIT[u.k], c = u.k === 'villager' ? (u.id % 2 ? 'farmer_a' : 'farmer_b') : L.c; if (!charReady(c)) return null;
  return makeChar(c, { height: L.h, right: u.k === 'villager' ? 'axe' : L.right, left: L.left, carry: u.k === 'villager', tint: u.side === 'a' ? '#c0d4ff' : '#ffe0a0' });
}
export function cqEvents(evs) {
  if (!cq) return; const S = cq.S;
  for (const e of evs) switch (e.t) {
    case 'gone': { const ti = cq.treeIdx.get(e.id); if (ti && cq.trees[ti[0]]) { cq.trees[ti[0]].hide(ti[1]); cq.trees[ti[0]].done(); if (fogAt(e.x || 0, e.z || 0) > 200) fx('dust', e.x || 0, 0.5, e.z || 0, 1.5); } const o = cq.nodeObjs.get(e.id); if (o) { cq.scene.remove(o); cq.nodeObjs.delete(e.id); } break; }
    case 'shot': { if (fogAt(e.x, e.z) < 200 && fogAt(e.tx, e.tz) < 200) break; const rock = e.k === 'rock', a = new THREE.Mesh(rock ? G.sph : G.cyl, rock ? cqM('#77757f') : basic('#fff2c0', 1, true)); if (rock) a.scale.setScalar(0.32); else a.scale.set(0.04, 0.5, 0.04); a.userData.rock = rock; cq.scene.add(a); cq.arrows.push({ o: a, x0: e.x, z0: e.z, y0: e.y || 1.1, x1: e.tx, z1: e.tz, t: 0, d: Math.max(0.15, Math.hypot(e.tx - e.x, e.tz - e.z) / 18) }); break; }
    case 'swing': { const r = cq.units.get(e.id); if (r) r.once('slash', 0.45, 1.4); break; }
    case 'hit': if (e.tk === 'u') { const u = S.units.find(o => o.id === e.id); if (u && fogAt(u.x, u.z) > 200) spark(u.x, 0.9, u.z, '#ffffff', 0.8, 3); } break;
    case 'boom': if (fogAt(e.x, e.z) < 200) break; fx('dust', e.x, 0.5, e.z, 2.2); spark(e.x, 0.5, e.z, '#c8b090', 1.4, 10); break;
    case 'age': { const tc = S.blds.find(b => b.side === e.side && b.k === 'tc'); if (tc && fogAt(tc.x, tc.z) > 200) { ring(tc.x, tc.z, 6, CQ_TEAM[e.side], 1.2); fx('heal', tc.x, 2, tc.z, 4); } break; }
    case 'die': if (fogAt(e.x, e.z) < 200) break; fx('skull', e.x, 0.8, e.z, 1.2); spark(e.x, 0.6, e.z, CQ_TEAM[e.side] || CQ_TEAM.b, 1.2, 8); break;
    case 'fall': if (fogAt(e.x, e.z) < 200) break; fx('boom_s', e.x, 1.2, e.z, 3); fx('dust', e.x, 0.6, e.z, 3.5); R.shake = 0.25; break;
    case 'built': { const b = S.blds.find(o => o.id === e.id); if (b && fogAt(b.x, b.z) > 200) { fx('dust', b.x, 0.5, b.z, 2.5); ring(b.x, b.z, 2.5, '#ffffff', 0.5); } break; }
    case 'spawn': { const u = S.units.find(o => o.id === e.id); if (u && fogAt(u.x, u.z) > 200) ring(u.x, u.z, 0.8, CQ_TEAM[u.side], 0.5); break; }
  }
}
function renderConquest(dt) {
  const S = cq.S, c = R.cams.conquest, t = (lastT += dt);
  HFU.hfN.value = 0; HFU.hfDay.value = 1; HFU.hfFog.value = 0; HFU.hfT.value = t; HFU.hfCam.value.set(1e4, 1e4); HFU.hfVisOn.value = fogGrid ? 1 : 0;
  // units
  const seen = new Set();
  for (const u of S.units) { let r = cq.units.get(u.id); if (!r) { r = cqUnitRig(u); if (!r) continue; cq.units.set(u.id, r); cq.scene.add(r.root);
      const ring0 = new THREE.Mesh(G.disc, basic(CQ_TEAM[u.side], 0.55, true)); ring0.rotation.x = 0; ring0.position.y = 0.04; ring0.scale.setScalar(u.k === 'champion' ? 0.7 : 0.42); r.root.add(ring0); r.team = ring0; }
    seen.add(u.id); if (r.px === undefined || Math.hypot(u.x - r.px, u.z - r.pz) > 3) { r.px = u.x; r.pz = u.z; r.pf = -u.face; }
    { const k = 1 - Math.exp(-dt * 16); r.px += (u.x - r.px) * k; r.pz += (u.z - r.pz) * k; let df = -u.face - r.pf; df = Math.atan2(Math.sin(df), Math.cos(df)); r.pf += df * (1 - Math.exp(-dt * 12)); }
    r.root.position.set(r.px, 0, r.pz); r.root.rotation.y = r.pf; r.root.visible = u.side === 'a' || fogAt(u.x, u.z) > 200;
    if (u.k === 'villager') r.carry(!!(u.carry && u.carry.n > 3));
    r.state(u.moving ? 'walk' : u.work ? 'chop' : 'idle'); r.update(dt * (u.moving ? 1.2 : 1));
    const isSel = cq.sel.includes(u.id); if (r.team) r.team.material.opacity = isSel ? 0.9 : 0.45;
    if (isSel && !r.selR) { r.selR = new THREE.Mesh(G.ring, basic('#ffffff', 0.95, true)); r.selR.position.y = 0.06; r.root.add(r.selR); }
    if (r.selR) { r.selR.visible = isSel; if (isSel) r.selR.scale.setScalar((u.k === 'champion' ? 0.85 : CQ_SIEGE[u.k] ? 1.0 : 0.56) * (1 + 0.06 * Math.sin(t * 6))); } }
  for (const [id, r] of cq.units) if (!seen.has(id)) { cq.scene.remove(r.root); cq.units.delete(id); }
  // buildings: scaffolding until done
  const bseen = new Set();
  for (const b of S.blds) { let o = cq.blds.get(b.id); const want = b.done ? 'done' : 'site';
    if (!o || o.state !== want) { if (o) cq.scene.remove(o.g); const g = new THREE.Group(); const D = CQ_SIZE[b.k];
      if (b.k === 'wall') g.add(wallModel(b.side, want !== 'done')); else if (want === 'done') g.add(cqBldModel(b)); else { const sf = model('scaffolding', 1.2 + D * 0.3); sf.scale.multiplyScalar(D / 2.2); g.add(sf); }
      const pad = new THREE.Mesh(G.disc, basic(CQ_TEAM[b.side], 0.35, true)); pad.scale.setScalar(D * 0.72); pad.position.y = 0.03; g.add(pad); g.userData.pad = pad;
      g.position.set(b.x, 0, b.z); cq.scene.add(g); o = { g, state: want }; cq.blds.set(b.id, o); }
    bseen.add(b.id); o.g.visible = b.side === 'a' || fogAt(b.x, b.z) >= 100; o.g.userData.pad.material.opacity = cq.selB === b.id ? 0.9 : 0.3;
    if (cq.selB === b.id && !o.selR) { o.selR = new THREE.Mesh(G.ring, basic('#ffffff', 0.9, true)); o.selR.position.y = 0.07; o.selR.scale.setScalar(CQ_SIZE[b.k] * 0.78); o.g.add(o.selR); }
    if (o.selR) o.selR.visible = cq.selB === b.id; }
  // selected building: its arrow range and where new units go
  { const b = cq.selB && S.blds.find(x => x.id === cq.selB), D = b && CQ.B[b.k];
    if (!cq.rangeR) { cq.rangeR = new THREE.Mesh(G.thin, basic('#ffffff', 0.3, true)); cq.rangeR.position.y = 0.08; cq.scene.add(cq.rangeR);
      cq.flag = new THREE.Group(); const pole = new THREE.Mesh(G.cyl, basic('#5a3a20')); pole.scale.set(0.05, 1.6, 0.05); pole.position.y = 0.8; const cloth = new THREE.Mesh(G.box, basic(CQ_TEAM.a)); cloth.scale.set(0.55, 0.34, 0.04); cloth.position.set(0.3, 1.38, 0); const base = new THREE.Mesh(G.ring, basic('#ffffff', 0.8, true)); base.scale.setScalar(0.45); base.position.y = 0.05; cq.flag.add(pole, cloth, base); cq.scene.add(cq.flag); }
    cq.rangeR.visible = !!(b && b.done && D.arrows); if (cq.rangeR.visible) { cq.rangeR.position.x = b.x; cq.rangeR.position.z = b.z; cq.rangeR.scale.setScalar(D.arrows.range); }
    cq.flag.visible = !!(b && b.side === 'a' && b.rally && D.trains); if (cq.flag.visible) { cq.flag.position.set(b.rally.x, 0, b.rally.z); cq.flag.children[1].rotation.y = Math.sin(t * 3) * 0.25; } }
  for (const [id, o] of cq.blds) if (!bseen.has(id)) { cq.scene.remove(o.g); cq.blds.delete(id); }
  // arrows in flight
  for (let i = cq.arrows.length - 1; i >= 0; i--) { const a = cq.arrows[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.o.position.set(a.x0 + (a.x1 - a.x0) * k, a.y0 + (1 - a.y0) * k + Math.sin(k * Math.PI) * (a.o.userData.rock ? 3.2 : 0.8), a.z0 + (a.z1 - a.z0) * k); a.o.rotation.set(Math.PI / 2, 0, -Math.atan2(a.z1 - a.z0, a.x1 - a.x0) + Math.PI / 2); if (k >= 1) { cq.scene.remove(a.o); cq.arrows.splice(i, 1); } }
  // bars: green for yours, yellow on black for the enemy
  bars.n = 0;
  for (const u of S.units) if ((u.hp < u.max || cq.sel.includes(u.id)) && (u.side === 'a' || fogAt(u.x, u.z) > 200)) { const r = cq.units.get(u.id); bar(r ? r.px : u.x, u.k === 'champion' ? 2.1 : 1.6, r ? r.pz : u.z, u.k === 'champion' ? 1 : 0.7, u.hp / u.max, u.side === 'a' ? '#4cd964' : '#ffd23a'); }
  for (const b of S.blds) if ((b.hp < b.max || cq.selB === b.id) && (b.side === 'a' || fogAt(b.x, b.z) > 200)) bar(b.x, CQ_SIZE[b.k] * 0.9 + 1.4, b.z, CQ_SIZE[b.k] * 0.6, b.hp / b.max, b.side === 'a' ? '#4cd964' : '#ffd23a');
  bars.back.count = bars.fill.count = Math.min(260, bars.n); bars.back.instanceMatrix.needsUpdate = bars.fill.instanceMatrix.needsUpdate = true;
  if (bars.back.instanceColor) bars.back.instanceColor.needsUpdate = true; if (bars.fill.instanceColor) bars.fill.instanceColor.needsUpdate = true;
  stepParticles(dt); stepFx(dt); stepRings(dt);
  const shake = R.shake > 0 ? (R.shake -= dt, R.shake * 0.25) : 0;
  camera.position.set(c.x + (Math.random() - 0.5) * shake, 26 * c.zoom, c.z + 17 * c.zoom); camera.lookAt(c.x, 0, c.z);
  cq.sun.position.set(c.x - 14, 30, c.z + 10); cq.sun.target.position.set(c.x, 0, c.z);
  resize(); if (composer) { renderPass.scene = cq.scene; composer.render(); renderPass.scene = scene; } else renderer.render(cq.scene, camera);
}
const CQ_SIZE = { tc: 4, house: 2, farm: 3, lumber: 2, mine: 2, barracks: 3, range: 3, tower: 2, smith: 2, wall: 1, workshop: 3 };
let lastW = 0, lastH = 0, lastPR = 0;
function resize() {
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight, pr = renderer.getPixelRatio(); if (w === lastW && h === lastH && pr === lastPR) return; lastW = w; lastH = h; lastPR = pr;
  renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h);
  camera.fov = camera.aspect > 1.6 ? 36 : 46; camera.updateProjectionMatrix(); W = w; H = h;
  if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
}
export function setQuality(q) {
  if (q === quality) return; quality = q; if (!renderer) return;
  renderer.setPixelRatio(pixelRatio()); renderer.shadowMap.enabled = q === 'high'; moon.castShadow = q === 'high';
  scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.needsUpdate = true; }); } });
  setupComposer(); lastW = 0;
}
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export function pick(cx, cy) {
  const c = renderer.domElement.getBoundingClientRect(); const v = new THREE.Vector2(((cx - c.left) / c.width) * 2 - 1, -((cy - c.top) / c.height) * 2 + 1);
  ray.setFromCamera(v, camera); const p = new THREE.Vector3(); if (!ray.ray.intersectPlane(plane, p)) return null; return { x: p.x, z: p.z };
}
export function toScreen(x, y, z) { _p.set(x, y, z).project(camera); return { x: (_p.x * 0.5 + 0.5) * W, y: (-_p.y * 0.5 + 0.5) * H }; }
export const info = () => ({ calls: R.calls, core: !!R.core });
export const _debug = () => ({ scene, camera, renderer });
export const _cq = () => cq && cq.scene;
