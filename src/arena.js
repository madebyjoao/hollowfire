// Arena (v0.13): a 3 v 3 hero fight, deterministic from a seed. The meta resolves the fight at once; the UI replays it.
import { HEROES, heroMul, RAR_BATTLE, awakenK, ROLE_TRAIT } from './data.js';

export const ARENA_HP = 2, ARENA_T = 75;
const FRONT = { tank: 1, melee: 1 };
// arena-only role tuning so no role dominates 3 v 3 (tools/sim_arena.mjs HEROES=1)
// per-hero fight factor so each hero wins about half its fights at equal Power (tools/sim_arena.mjs TUNE=1)
export const ARENA_K = {"talon":0.928,"sly":1.166,"corvin":1.287,"bran":1.11,"wren":0.969,"mira":1.157,"thorne":1.151,"ember":1.15,"kael":0.726,"sable":0.929,"vex":1.185,"ulric":1.1,"fenrir":1.354,"tusk":0.806,"grub":1.089,"seraph":0.813,"garrick":0.841,"hayate":1.395,"elder":0.954,"varn":1.077,"mordra":1.088,"oakheart":0.784,"gaia":1.268,"morgana":0.987,"skye":1.13,"lysa":1.021,"aurelia":0.732,"cogsworth":1.022,"silk":1.223,"osric":1.2,"zephyra":1.079,"grimm":1.058,"rowan":1.184,"bramwick":1.174,"nyx":1.033,"hollis":0.976,"solenne":1.329,"tobin":0.99,"pip":1.082,"briar":1.232,"bonecrusher":0.805,"odette":0.641,"ilse":1.214,"quill":1.115,"sylvara":0.952,"bram":0.775,"borka":1.11,"rattle":1.034,"raven":1.304,"cassian":1.092,"ugga":0.88,"mortimer":0.864,"kestra":0.99,"fern":0.95,"aldric":0.954,"moss":1.27,"skarr":0.993,"ursa":1.169,"mirela":1.201,"mog":0.918,"nim":1.19,"kragg":1.12,"thrak":0.728,"wisp":1.11,"drusilla":1.024,"gnash":1.148,"zugga":1.045,"hilda":1.3,"gideon":1.119,"valdis":0.79,"grizzle":1.012};
const RHP = { tank: 0.74, healer: 0.62, melee: 0.92, ranged: 1, mage: 1, summoner: 1 }, RDMG = { tank: 0.9, healer: 0.9, melee: 0.96, ranged: 1.14, mage: 1.12, summoner: 1.05 };
const rngOf = (seed) => () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function unit(h, side, i) {
  const D = HEROES[h.id], T = ROLE_TRAIT[D.role] || {}, m = heroMul(h.lv, h.stars) * (D.bk || 1) * RAR_BATTLE[D.rar] * awakenK(h.aw || 0), gm = h.gm || { dmg: 0, hp: 0, rate: 0 };
  const ak = ARENA_K[h.id] || 1, hp = D.hp * m * (1 + gm.hp / 100) * ARENA_HP * RHP[D.role] * ak;
  return { k: `${side}${i}`, id: h.id, side, i, role: D.role, front: !!FRONT[D.role], hp, max: hp, dmg: D.dmg * m * (1 + gm.dmg / 100) * (1 + (T.dmg || 0)) * RDMG[D.role] * ak, rate: D.rate * (1 + (gm.rate || 0) / 100),
    cut: (T.cut || 0) * 0.5, thorns: (T.thorns || 0) * 0.3, steal: (T.steal || 0) + (D.lifesteal || 0) * 0.5, crit: D.crit || 0, en: 0, at: 0.3 + i * 0.25, shield: 0, sh: 0, taunt: 0, curse: 0, skin: h.skin, aw: h.aw || 0 };
}
export function newFight(A, B, seed = 1) {
  const F = { t: 0, r: rngOf(seed | 0), u: [...A.map((h, i) => unit(h, 'a', i)), ...B.map((h, i) => unit(h, 'b', i))], ev: [], over: false, win: null };
  for (const u of F.u) u.en = Math.floor(F.r() * 30);
  return F;
}
const alive = (F, side) => F.u.filter(u => u.side === side && u.hp > 0);
function pick(F, u) {
  const foes = alive(F, u.side === 'a' ? 'b' : 'a'); if (!foes.length) return null;
  const tt = foes.filter(f => f.taunt > 0); if (tt.length) return tt[0];
  if (u.front || u.role === 'healer') { const fr = foes.filter(f => f.front), pool = fr.length ? fr : foes, tk = pool.filter(f => f.role === 'tank'), P = tk.length && F.r() < 0.7 ? tk : pool; return P[Math.floor(F.r() * P.length)]; }
  if (F.r() < 0.35) return foes[Math.floor(F.r() * foes.length)];
  return foes.reduce((a, b) => (b.hp < a.hp ? b : a));
}
function hit(F, src, tgt, dmg, kind) {
  if (!tgt || tgt.hp <= 0) return 0;
  if (kind === 'atk' && F.r() < 0.1) { F.ev.push({ t: 'miss', to: tgt.k }); return 0; }
  let d = dmg * (0.7 + F.r() * 0.6) * (1 - tgt.cut) * (src.curse > 0 ? 0.85 : 1); let crit = false;
  if (src.crit && F.r() < src.crit) { d *= 2; crit = true; }
  if (tgt.shield > 0) { const a = Math.min(tgt.shield, d); tgt.shield -= a; d -= a; }
  d = Math.min(tgt.hp, d); tgt.hp -= d; tgt.en = Math.min(100, tgt.en + d / tgt.max * 60);
  F.ev.push({ t: 'hit', from: src.k, to: tgt.k, n: Math.round(d), crit, kind });
  if (src.steal && d > 0) heal(F, src, d * src.steal, true);
  if (tgt.thorns && kind === 'atk' && src.front && src.hp > 0) { const th = Math.min(src.hp, dmg * tgt.thorns * 0.5); src.hp -= th; F.ev.push({ t: 'hit', from: tgt.k, to: src.k, n: Math.round(th), kind: 'thorns' }); if (src.hp <= 0) F.ev.push({ t: 'die', k: src.k }); }
  if (tgt.hp <= 0) F.ev.push({ t: 'die', k: tgt.k });
  return d;
}
function heal(F, u, n, quiet) { if (u.hp <= 0) return; const h = Math.min(u.max - u.hp, n); if (h <= 0) return; u.hp += h; if (!quiet || h > u.max * 0.03) F.ev.push({ t: 'heal', k: u.k, n: Math.round(h) }); }
function skill(F, u) {
  const D = HEROES[u.id], foes = alive(F, u.side === 'a' ? 'b' : 'a'), pals = alive(F, u.side), K = u.aw ? 1.3 : 1;
  F.ev.push({ t: 'skill', k: u.k, name: D.skill.name });
  switch (u.role) {
    case 'tank': u.shield = u.max * 0.12 * K; u.sh = 5; u.taunt = 3; hit(F, u, pick(F, u), u.dmg * 1.5 * K, 'skill'); break;
    case 'melee': hit(F, u, pick(F, u), u.dmg * 3.2 * K, 'skill'); break;
    case 'ranged': for (let j = 0; j < 4; j++) { const f = alive(F, u.side === 'a' ? 'b' : 'a'); if (!f.length) break; hit(F, u, f[Math.floor(F.r() * f.length)], u.dmg * 1.1 * K, 'skill'); } break;
    case 'mage': for (const f of foes) hit(F, u, f, u.dmg * 1.6 * K, 'skill'); break;
    case 'healer': for (const p of pals) heal(F, p, p.max * 0.08 * K); hit(F, u, pick(F, u), u.dmg * 0.8, 'skill'); break;
    case 'summoner': for (const f of foes) { hit(F, u, f, u.dmg * 1.2 * K, 'skill'); f.curse = 5; } break;
  }
}
export function stepFight(F, dt) {
  if (F.over) return;
  F.t += dt;
  for (const u of F.u) {
    if (u.hp <= 0) continue;
    if (u.sh > 0 && (u.sh -= dt) <= 0) u.shield = 0;
    if (u.taunt > 0) u.taunt -= dt; if (u.curse > 0) u.curse -= dt;
    if (u.en >= 100) { u.en = 0; skill(F, u); continue; }
    u.at -= dt * u.rate;
    if (u.at <= 0) { u.at += 1; const t = pick(F, u); if (!t) break; hit(F, u, t, u.dmg * (u.role === 'healer' ? 0.7 : 1), 'atk'); u.en = Math.min(100, u.en + 22);
      if (u.role === 'healer') { const p = alive(F, u.side).reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a)); heal(F, p, u.dmg * 0.25); } }
  }
  const a = alive(F, 'a').length, b = alive(F, 'b').length;
  if (!a || !b || F.t >= ARENA_T) { F.over = true; F.win = !b && a ? 'a' : !a ? 'b' : (hpPct(F, 'a') >= hpPct(F, 'b') ? 'a' : 'b'); F.ev.push({ t: 'end', win: F.win }); }
}
const hpPct = (F, side) => F.u.filter(u => u.side === side).reduce((s, u) => s + Math.max(0, u.hp) / u.max, 0);
export function runFight(A, B, seed) { const F = newFight(A, B, seed); while (!F.over) { stepFight(F, 0.1); F.ev.length = 0; } return F.win; }
