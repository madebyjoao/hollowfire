// Hollowfire — tiny synth sounds and a night drone (no audio files).
let ctx = null, master = null, sOn = true, mOn = true, musicGain = null, drone = null;
export function setSound(v) { sOn = v; }
export function setMusic(v) { mOn = v; if (musicGain && ctx) musicGain.gain.setTargetAtTime(v ? curMusic : 0, ctx.currentTime, 0.3); }
export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination); startDrone(); } catch (e) { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
  if (!sOn || !ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 800, delay = 0) {
  if (!sOn || !ctx) return;
  const t = ctx.currentTime + delay, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
const last = {};
const th = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
export const sfx = {
  cast: () => th('c', 90) && tone(760, 0.09, 'triangle', 0.06, 1.6),
  arrow: () => th('a', 70) && noise(0.06, 0.06, 2400),
  hit: () => th('h', 50) && tone(220, 0.05, 'square', 0.04, 0.6),
  die: () => th('d', 60) && tone(150 + Math.random() * 60, 0.14, 'triangle', 0.09, 0.4),
  nova: () => { tone(220, 0.5, 'sawtooth', 0.12, 3); noise(0.4, 0.18, 1400); },
  chain: () => th('ch', 120) && noise(0.15, 0.14, 4000),
  boom: () => { noise(0.5, 0.35, 500); tone(70, 0.5, 'sine', 0.3, 0.5); },
  feed: () => { noise(0.25, 0.12, 900); tone(330, 0.2, 'sine', 0.1, 1.5); },
  build: () => { noise(0.08, 0.15, 600); noise(0.08, 0.15, 600, 0.12); tone(523, 0.15, 'triangle', 0.12, 0, 0.2); },
  ruin: () => { noise(0.45, 0.3, 400); },
  wood: () => th('w', 200) && tone(300, 0.05, 'square', 0.04, 1.2),
  night: () => { tone(110, 1.4, 'sawtooth', 0.12, 0.8); tone(82, 1.8, 'sine', 0.2, 0.9, 0.2); },
  dawn: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, 0, i * 0.1)),
  boss: () => { tone(60, 1.6, 'sawtooth', 0.22, 0.6); noise(1.2, 0.2, 300, 0.2); },
  hurt: () => th('hu', 250) && tone(140, 0.2, 'sawtooth', 0.12, 0.5),
  skill: () => [523, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, 0, i * 0.06)),
  tap: () => tone(700, 0.04, 'sine', 0.09),
  buy: () => { tone(880, 0.08, 'square', 0.07); tone(1320, 0.12, 'square', 0.07, 0, 0.06); },
  deny: () => tone(150, 0.14, 'square', 0.09, 0.8),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.45, 'triangle', 0.2, 0, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.2, 0, i * 0.18)),
  summon: () => [330, 440, 554, 659, 880].forEach((f, i) => tone(f, 0.35, 'sine', 0.14, 0, i * 0.08)),
  ssr: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, 0, i * 0.07)),
  horn: () => { tone(147, 1.1, 'sawtooth', 0.13, 1.03); tone(220, 0.8, 'sawtooth', 0.07, 1.02, 0.3); tone(110, 1.3, 'sine', 0.15, 1, 0.1); },
  warn: () => th('wa', 1500) && [880, 660].forEach((f, i) => tone(f, 0.15, 'square', 0.08, 0, i * 0.18)),
};
// ambient: a low drone that swells at night
let curMusic = 0.05;
function startDrone() {
  musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(musicGain);
  drone = [55, 82.4, 110.2, 164.8].map((f, i) => { const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = (i - 1.5) * 6; const g = ctx.createGain(); g.gain.value = 0.25 / (i + 1); o.connect(g); g.connect(lp); o.start(); return o; });
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 180; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  setMusic(mOn);
}
export function mood(night) { curMusic = night ? 0.16 : 0.05; if (musicGain && ctx) musicGain.gain.setTargetAtTime(mOn ? curMusic : 0, ctx.currentTime, 1.2); }
