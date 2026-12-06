// Home-screen icon: blue spirit flame inside a ring of fire on a dark forest night.
import sharp from 'sharp';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs><radialGradient id="bg" cx="50%" cy="55%" r="65%"><stop offset="0" stop-color="#16325a"/><stop offset="0.6" stop-color="#0a1426"/><stop offset="1" stop-color="#04060c"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="60%" r="40%"><stop offset="0" stop-color="#6fd4ff" stop-opacity=".9"/><stop offset="1" stop-color="#2f86ff" stop-opacity="0"/></radialGradient>
<linearGradient id="fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2f86ff"/><stop offset=".6" stop-color="#6fd4ff"/><stop offset="1" stop-color="#e8fbff"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#bg)"/>
${Array.from({ length: 9 }, (_, i) => { const x = 20 + i * 60, h = 120 + (i % 3) * 40; return `<path d="M${x} ${512} l40 -${h} l40 ${h}z" fill="#08101c"/>`; }).join('')}
<ellipse cx="256" cy="330" rx="200" ry="70" fill="url(#glow)"/>
<ellipse cx="256" cy="335" rx="190" ry="62" fill="none" stroke="#6fd4ff" stroke-width="10" opacity=".85"/>
${Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, x = 256 + Math.cos(a) * 190, y = 335 + Math.sin(a) * 62; return `<path d="M${x - 9} ${y} q9 -${34 + (i % 3) * 12} 18 0z" fill="#8fdcff"/>`; }).join('')}
<path d="M256 90 C300 160 345 205 345 265 a89 89 0 0 1 -178 0 c0 -45 30 -70 45 -100 c10 30 22 42 38 48 c-12 -45 -2 -85 6 -123z" fill="url(#fl)"/>
<path d="M256 200 c22 25 40 45 40 70 a40 40 0 0 1 -80 0 c0 -18 12 -28 18 -40 c6 12 12 16 18 18 c-4 -18 0 -32 4 -48z" fill="#f2feff"/>
<g fill="#ff3a2a"><circle cx="70" cy="200" r="6"/><circle cx="88" cy="200" r="6"/><circle cx="430" cy="170" r="6"/><circle cx="448" cy="170" r="6"/></g>
</svg>`;
for (const s of [180, 512]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`assets/icon-${s}.png`);
console.log('icons done');
