// Hollowfire — the 3D world map: a hex island built from KayKit Medieval Hexagon tiles (grass, coasts, rivers, roads,
// mountains, forests, ocean), with your village in the middle and the world nodes (plots, forts, lord castles, lairs) on it.
// Coasts, rivers and roads are auto-joined: every tile is matched, with a rotation, to the edges its neighbours need.
import * as THREE from 'three';
import { piece, pieceParts, skinMap, loadSkin, repatch, makeChar } from './models.js';
import { LORDS } from './data.js';

export const WS = 2.2;                       // world units per world-map unit (genWorld coordinates)
const HS = 2 / Math.sqrt(3);                 // hex circumradius (KayKit hexes are 2 wide, pointy-top)
let LAND = 15, RAD = 21;            // set per island from how far its nodes reach (layout)
// edge k sits at angle 60k (0 = +x/east, +z = south): E, SE, SW, W, NW, NE
const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const RIVER = { A: [0, 3], B: [3, 5], C: [3, 4], D: [1, 3, 5], E: [0, 3, 5], F: [0, 1, 3], G: [2, 3, 4], H: [0, 2, 3, 4], I: [1, 2, 4, 5], J: [0, 1, 2, 3], K: [1, 2, 3, 4, 5], L: [0, 1, 2, 3, 4, 5] };
const ROAD = { ...RIVER, M: [3] };
const COAST = { B: [1, 2], C: [0, 1, 2], D: [0, 1, 2, 5] };
const key = (q, r) => q + ',' + r;
export const hexPos = (q, r) => ({ x: 2 * (q + r / 2), z: 1.5 * HS * r });
function toHex(x, z) {
  const r = z / (1.5 * HS), q = x / 2 - r / 2; let rq = Math.round(q), rr = Math.round(r), rs = Math.round(-q - r);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), ds = Math.abs(rs + q + r);
  if (dq > dr && dq > ds) rq = -rr - rs; else if (dr > ds) rr = -rq - rs; return [rq, rr];
}
const hexDist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
const maskOf = (list) => list.reduce((a, k) => a | (1 << k), 0);
const rotMask = (m, k) => { let o = 0; for (let e = 0; e < 6; e++) if (m & (1 << e)) o |= 1 << (((e - k) % 6 + 6) % 6); return o; };
// best tile (name, rotation) for a wanted edge mask; exact match first, else the smallest superset
function pick(table, want) {
  let best = null;
  for (const [n, edges] of Object.entries(table)) { const tm = maskOf(edges); for (let k = 0; k < 6; k++) { const m = rotMask(tm, k);
    if (m === want) return { n, k }; if ((m & want) === want) { const extra = bits(m ^ want); if (!best || extra < best.extra) best = { n, k, extra }; } } }
  return best;
}
const bits = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
function noise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - w) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * w; };
  return (x, y) => (v(x, y) * 0.55 + v(x * 2.1 + 17, y * 2.1 + 9) * 0.3 + v(x * 4.3 + 3, y * 4.3 + 41) * 0.15);
}

// ---------------------------------------------------------------- terrain layout (pure: same seed, same island)
export function layout(seed, nodes) {
  const maxR = Math.max(10.5, ...nodes.map(n => Math.hypot(n.x, n.y))); LAND = Math.ceil(maxR * WS / 1.8 + 3); RAD = LAND + 6;
  const n1 = noise(seed), n2 = noise(seed + 101), n3 = noise(seed + 202), cells = new Map();
  for (let q = -RAD; q <= RAD; q++) for (let r = -RAD; r <= RAD; r++) {
    if (hexDist(q, r) > RAD) continue; const p = hexPos(q, r), d = Math.hypot(p.x, p.z);
    const land = (LAND * 1.8 - d) + (n1(p.x * 0.07, p.z * 0.07) - 0.5) * 14 > 0;
    cells.set(key(q, r), { q, r, x: p.x, z: p.z, land, m: n2(p.x * 0.09 + 50, p.z * 0.09), f: n3(p.x * 0.13 + 99, p.z * 0.13) });
  }
  const at = (q, r) => cells.get(key(q, r)), nb = (c, k) => at(c.q + DIRS[k][0], c.r + DIRS[k][1]);
  // the village and every node sit on flat grass with room around them
  const spots = [{ id: 'home', t: 'home', x: 0, y: 0, camp: nodes.some(n => n.isl === 2) }, ...nodes].map(n => { const [q, r] = toHex(n.x * WS, n.y * WS); return { n, q, r }; });
  const used = new Set();
  for (const s of spots) { let q = s.q, r = s.r; for (let ring = 0; used.has(key(q, r)) && ring < 3; ring++) for (const [dq, dr] of DIRS) if (used.has(key(q, r))) { if (!used.has(key(s.q + dq, s.r + dr))) { q = s.q + dq; r = s.r + dr; } } s.q = q; s.r = r; used.add(key(q, r)); }
  for (const s of spots) for (const c of cells.values()) if (hexDist(c.q - s.q, c.r - s.r) <= (s.n.t === 'home' ? 2 : 1)) { c.land = true; c.keep = true; }
  for (const s of spots) { const c = at(s.q, s.r); c.node = s.n; }
  // ocean = water connected to the map edge; inland water becomes grass
  const ocean = new Set(), st = [...cells.values()].filter(c => !c.land && hexDist(c.q, c.r) === RAD);
  for (const c of st) ocean.add(key(c.q, c.r));
  while (st.length) { const c = st.pop(); for (let k = 0; k < 6; k++) { const o = nb(c, k); if (o && !o.land && !ocean.has(key(o.q, o.r))) { ocean.add(key(o.q, o.r)); st.push(o); } } }
  for (const c of cells.values()) if (!c.land && !ocean.has(key(c.q, c.r))) c.land = true;
  const coastal = (c) => DIRS.some((_, k) => { const o = nb(c, k); return !o || !o.land; });
  for (const c of cells.values()) if (c.land && !c.keep && !coastal(c)) { if (c.m > 0.64) c.mtn = true; else if (c.m > 0.57) c.hill = true; else if (c.f > 0.58) c.forest = true; }
  // roads: from the village to every fort and castle, preferring roads already laid
  const home = spots[0], passable = (c) => c && c.land && !c.mtn;
  const path = (from, to) => {
    const dist = new Map([[key(from.q, from.r), 0]]), prev = new Map(), open = [[0, from.q, from.r]];
    while (open.length) { open.sort((a, b) => a[0] - b[0]); const [d, q, r] = open.shift(); if (q === to.q && r === to.r) break;
      for (let k = 0; k < 6; k++) { const o = at(q + DIRS[k][0], r + DIRS[k][1]); if (!passable(o)) continue; const ko = key(o.q, o.r);
        if (o.node && !(o.q === to.q && o.r === to.r)) continue; const nd = d + (o.road ? 0.35 : o.hill || o.forest ? 2.2 : 1) + (coastal(o) ? 0.6 : 0);
        if (nd < (dist.get(ko) ?? 1e9)) { dist.set(ko, nd); prev.set(ko, key(q, r)); open.push([nd, o.q, o.r]); } } }
    const out = []; let k = key(to.q, to.r); if (!prev.has(k)) return out; while (k && k !== key(from.q, from.r)) { out.push(cells.get(k)); k = prev.get(k); } return out;
  };
  for (const s of spots.slice(1).filter(s => s.n.t === 'fort' || s.n.t === 'capital').sort((a, b) => hexDist(a.q, a.r) - hexDist(b.q, b.r))) for (const c of path(home, s)) if (!c.node) { c.road = true; c.forest = c.hill = false; }
  // rivers: from mountain feet down to the sea, around roads and nodes
  const mtns = [...cells.values()].filter(c => c.mtn).sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));
  let rivers = 0;
  for (const m of mtns) {
    if (rivers >= 3) break; if ([...cells.values()].some(c => c.river && hexDist(c.q - m.q, c.r - m.r) < 6)) continue;
    const startK = [0, 1, 2, 3, 4, 5].find(k => { const o = nb(m, k); return o && o.land && !o.mtn && !o.road && !o.node && !o.keep; }); if (startK === undefined) continue;
    const s0 = nb(m, startK), seen = new Map([[key(s0.q, s0.r), null]]), q = [s0]; let end = null;
    while (q.length && !end) { const c = q.shift(); for (let k = 0; k < 6; k++) { const o = nb(c, k); if (!o) continue; if (!o.land) { end = c; break; } const ko = key(o.q, o.r);
      if (seen.has(ko) || o.mtn || o.road || o.node || o.keep || o.river) continue; seen.set(ko, key(c.q, c.r)); q.push(o); } }
    if (!end) continue; const run = []; let k = key(end.q, end.r); while (k) { run.push(cells.get(k)); k = seen.get(k); }
    if (run.length < 3 || run.length > 16) continue;
    run.forEach(c => { c.river = true; c.forest = c.hill = false; }); run[run.length - 1].spring = m; rivers++;
  }
  // tiles
  for (const c of cells.values()) {
    if (!c.land) { c.tile = { n: 'hex_water', k: 0 }; continue; }
    if (c.river) { let w = 0; for (let k = 0; k < 6; k++) { const o = nb(c, k); if (!o || !o.land || o.river || o === c.spring) w |= 1 << k; } const p = pick(RIVER, w); c.tile = p ? { n: 'hex_river_' + p.n, k: p.k } : { n: 'hex_grass', k: 0 }; continue; }
    if (c.road) { let w = 0; for (let k = 0; k < 6; k++) { const o = nb(c, k); if (o && (o.road || (o.node && (o.node.t !== 'plot' && o.node.t !== 'lair')))) w |= 1 << k; } const p = pick(ROAD, w); c.tile = p ? { n: 'hex_road_' + p.n, k: p.k } : { n: 'hex_grass', k: 0 }; continue; }
    let w = 0; for (let k = 0; k < 6; k++) { const o = nb(c, k); if (!o || !o.land) w |= 1 << k; }
    if (w && !c.node) { const p = pick(COAST, w); if (p && p.extra === undefined) { c.tile = { n: 'hex_coast_' + p.n, k: p.k }; continue; } }
    c.tile = { n: 'hex_grass', k: 0 };
  }
  return { cells, spots };
}

// ---------------------------------------------------------------- 3D scene
const LORD_SKIN = { red: 'hex_red', green: 'hex_green', gold: 'hex_gold', violet: 'hex_violet', teal: 'hex_teal', bone: 'hex_bone' };
export function loadWorldSkins() { return Promise.all([...Object.values(LORD_SKIN), 'hex_lush', 'hex_ash'].map(loadSkin)); }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function buildWorld(seed, nodes, patchFn, opts = {}) {
  const groundSkin = opts.ground || 'hex_lush';
  const L = layout(seed, nodes), group = new THREE.Group(), inst = {}, rnd = mulberry(seed + 7);
  const put = (name, x, y, z, rot = 0, sc = 1) => { (inst[name] ||= []).push([x, y, z, rot, sc]); };
  for (const c of L.cells.values()) {
    put(c.tile.n, c.x, 0, c.z, c.tile.k * Math.PI / 3);
    if (!c.land) continue;
    if (c.mtn) put(['mountain_A', 'mountain_B', 'mountain_C', 'mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass'][Math.floor(rnd() * 6)], c.x, 0, c.z, Math.floor(rnd() * 6) * Math.PI / 3, 1.35 + rnd() * 0.3);
    else if (c.hill) put(['hills_A_trees', 'hills_B_trees', 'hills_C', 'hill_single_A'][Math.floor(rnd() * 4)], c.x, 0, c.z, Math.floor(rnd() * 6) * Math.PI / 3);
    else if (c.forest && !c.node) put(['trees_A_medium', 'trees_B_medium', 'trees_A_small', 'trees_B_small'][Math.floor(rnd() * 4)], c.x, 0, c.z, Math.floor(rnd() * 6) * Math.PI / 3);
    else if (!c.node && !c.road && !c.river && c.tile.n === 'hex_grass' && rnd() < 0.18) put(['tree_A', 'tree_B', 'rock_A', 'rock_B', 'rock_C'][Math.floor(rnd() * 5)], c.x + (rnd() - 0.5) * 0.9, 0, c.z + (rnd() - 0.5) * 0.9, rnd() * 6.28, 0.8 + rnd() * 0.4);
    if (!c.node && !c.mtn && (c.tile.n === 'hex_grass' || c.forest)) for (let t = 0; t < 2; t++) if (rnd() < 0.4) put(['Grass_Wide_Short', 'Flower_3_Group', 'Flower_2_Group', 'Grass_Wide_Short'][Math.floor(rnd() * 4)], c.x + (rnd() - 0.5) * 1.5, 0, c.z + (rnd() - 0.5) * 1.5, rnd() * 6.28, 0.4 + rnd() * 0.25);
    if (c.river && rnd() < 0.3) put(rnd() < 0.5 ? 'waterlily_A' : 'waterplant_A', c.x + (rnd() - 0.5) * 0.6, 0, c.z + (rnd() - 0.5) * 0.6, rnd() * 6.28);
  }
  const lushCache = new Map(), hsl = {}, lush = (mat) => { if (!mat.map) { if (groundSkin !== 'hex_ash' || !mat.color) return mat; if (!lushCache.has(mat)) { const c = mat.clone(); c.color.getHSL(hsl); if (hsl.h > 0.15 && hsl.h < 0.52) c.color.setHSL(0.08 + (hsl.h - 0.3) * 0.1, hsl.s * 0.55, hsl.l * 0.95); lushCache.set(mat, repatch(c)); } return lushCache.get(mat); } if (!lushCache.has(mat)) { const c = mat.clone(), t = skinMap(groundSkin, mat.map); if (t) c.map = t; lushCache.set(mat, repatch(c)); } return lushCache.get(mat); };
  const col = new THREE.Color();
  for (const [name, list] of Object.entries(inst)) {
    const parts = pieceParts(name); if (!parts) continue; const kay = /^(hex_|mountain|hill|trees|tree_|rock_|waterlily|waterplant)/.test(name);
    for (const pt of parts) {
      const im = new THREE.InstancedMesh(pt.geometry, kay ? lush(pt.material) : pt.material, list.length);
      if (/^hex_/.test(name)) { list.forEach((_, i) => { const k = 0.93 + rnd() * 0.12; im.setColorAt(i, col.setRGB(k, k, k)); }); } im.receiveShadow = true; im.castShadow = !/^hex_/.test(name);
      list.forEach(([x, y, z, rot, sc], i) => { _p.set(x, y, z); _q.setFromAxisAngle(_up, rot); _s.setScalar(sc); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); });
      im.frustumCulled = false; group.add(im);
    }
  }
  // the sea beyond the island
  const sea = new THREE.Mesh(new THREE.CircleGeometry(400, 64), patchFn(new THREE.MeshLambertMaterial({ color: opts.sea || '#2f86c4' }))); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.22; group.add(sea);
  // the village and the world nodes
  const objs = {};
  for (const s of L.spots) { const c = L.cells.get(key(s.q, s.r)), o = nodeModel(s.n, rnd); o.position.set(c.x, 0, c.z); group.add(o); objs[s.n.id] = { o, x: c.x, z: c.z, n: s.n }; }
  // clouds drifting over the sea
  const clouds = [];
  for (let i = 0; i < 9; i++) { const cl = piece(i % 3 ? 'cloud_small' : 'cloud_big'); if (!cl) continue; const a = (i / 9) * 6.28 + rnd(), r = 30 + rnd() * 18; cl.position.set(Math.cos(a) * r, 5 + rnd() * 3, Math.sin(a) * r); cl.scale.setScalar(2 + rnd() * 2); cl.traverse(m => { if (m.isMesh) m.castShadow = false; }); group.add(cl); clouds.push({ o: cl, a, r, sp: 0.004 + rnd() * 0.006 }); }
  return { group, objs, layout: L, clouds };
}
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// a model of a piece scaled to height h, optionally re-skinned in a lord's colours
export function model(name, h, skin) {
  const o = piece(name); if (!o) return new THREE.Group();
  const b = new THREE.Box3().setFromObject(o), k = h / Math.max(0.01, b.max.y - b.min.y); o.scale.setScalar(k); o.position.y = -b.min.y * k;
  if (skin) o.traverse(m => { if (m.isMesh && m.material.map) { m.material = m.material.clone(); const t = skinMap(skin, m.material.map); if (t) m.material.map = t; repatch(m.material); } });
  return o;
}
function at(g, o, x, z, rot = 0) { o.position.x += x; o.position.z += z; o.rotation.y = rot; g.add(o); return o; }
function nodeModel(n, rnd) {
  const g = new THREE.Group(), skin = n.lord ? LORD_SKIN[n.lord] : null;
  if (n.t === 'home' && n.camp) { at(g, model('tent', 1.6), 0, 0, 0.3); at(g, model('tent', 1.3), -1.4, 0.8, -0.5); at(g, model('wagon', 1.0), 1.4, 0.6, 1.2); at(g, model('barrel', 0.5), 0.9, -0.9); at(g, model('flag_blue', 1.4), -0.9, -1.1); }
  else if (n.t === 'home') { at(g, model('castle', 3.4), 0, -0.2); at(g, model('home_A', 1.5), -1.5, 1.0, 0.6); at(g, model('home_B', 1.7), 1.6, 0.9, -0.5); at(g, model('windmill', 2.2), 2.4, -1.1, 0.3); at(g, model('flag_blue', 1.4), -1.1, -1.2); }
  else if (n.t === 'capital') { at(g, model('castle', 3.2, skin), 0, 0); }
  else if (n.t === 'fort') { at(g, model('tower_B', 2.4, skin), 0, 0); }
  else if (n.t === 'lair') { at(g, model('crypt', 1.5), 0, 0, rnd() * 6); at(g, model('dead_M', 1.6), 0.8, 0.5); at(g, model('grave_A', 0.6), -0.7, 0.5); }
  else if (n.kind === 'forest') { at(g, model('trees_A', 1.8), 0, 0); at(g, model('lumber', 0.5), 0.7, 0.6); }
  else if (n.kind === 'quarry') { at(g, model('mine', 1.5), 0, 0, rnd() * 6); at(g, model('rock_B', 0.6), 0.7, 0.6); at(g, model('stone', 0.4), -0.6, 0.6); }
  else if (n.kind === 'farmland') { at(g, model('building_grain', 0.5), 0, 0); at(g, model('haybale', 0.5), 0.6, 0.5); at(g, model('windmill', 1.6), -0.5, -0.4); }
  else if (n.kind === 'gems') { at(g, model('mine', 1.4), 0, 0, rnd() * 6); at(g, model('gems_pile', 0.6), 0.6, 0.6); }
  else if (n.kind === 'goldmine') { at(g, model('mine', 1.4), 0, 0, rnd() * 6); at(g, model('barrel', 0.55), 0.7, 0.5); at(g, model('crate', 0.5), -0.6, 0.6); }
  else if (n.kind === 'shrine') { at(g, model('shrine_candles', 1.3), 0, 0, rnd() * 6); at(g, model('skull_candle', 0.4), 0.6, 0.5); at(g, model('skull_candle', 0.4), -0.6, 0.5); }
  else if (n.t === 'ruin') { at(g, model('arch', 1.7), 0, 0, rnd() * 6); at(g, model('rock_B', 0.6), 0.8, 0.5); at(g, model('grave_A', 0.5), -0.7, 0.4); }
  else if (n.t === 'event') return eventModel(n);
  // flag: blue once it is yours, the lord's colour for forts and castles (set later by setOwner)
  const fl = model('flag_blue', 1.3, skin); fl.position.set(0.85, 0, -0.65); fl.visible = !!n.lord; g.add(fl); g.userData.flag = fl;
  return g;
}
// map events: a roaming giant, a caravan, a treasure spot; each with a glowing ring so they stand out
export function eventModel(n) {
  const g = new THREE.Group();
  if (n.kind === 'boss') { const k = makeChar('skeleton_golem', { height: 2.2, eyes: '#ff3a1a', right: 'golemaxe' }); if (k) { g.add(k.root); g.userData.rig = k; } else at(g, model('crypt', 1.6), 0, 0); }
  else if (n.kind === 'caravan') { at(g, model('wagon', 1.1), 0, 0, 0.6); at(g, model('barrel', 0.45), 0.8, 0.4); at(g, model('crate', 0.45), -0.8, 0.5); at(g, model('tent', 1.0), -0.3, -0.8, 0.3); }
  else { at(g, model('crate', 0.6), 0, 0, 0.4); at(g, model('gems_pile', 0.5), 0.5, 0.4); at(g, model('skull_candle', 0.35), -0.5, 0.4); }
  const col = n.kind === 'boss' ? '#ff4a3a' : n.kind === 'caravan' ? '#ffd257' : '#7dffea';
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); g.userData.ring = ring;
  return g;
}
export function setOwner(obj, mine) {
  const g = obj.o, f = g.userData.flag; if (!f) return; if (g.userData.mine === mine) return; g.userData.mine = mine;
  g.remove(f); const nf = model('flag_blue', 1.3, mine ? null : (obj.n.lord ? LORD_SKIN[obj.n.lord] : null)); nf.position.copy(f.position); nf.visible = mine || !!obj.n.lord; g.add(nf); g.userData.flag = nf;
}
