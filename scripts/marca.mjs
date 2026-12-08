// Builds logo.svg, icon.svg, icon-mask.svg from the island outline; injects path into index.html (ISLA_D)
import fs from 'fs';
const [, , contorno, root] = process.argv;
const { W, H, d } = JSON.parse(fs.readFileSync(contorno, 'utf8'));
const TQ = '#3fd8cb';
const FONT = "Syne,'Arial Black',Arial,sans-serif";

// Logo: outline + wordmark, transparent background (for dark backgrounds)
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 ${W + 80} ${H + 80}">
<path d="${d}" fill="${TQ}" fill-opacity=".08" stroke="${TQ}" stroke-width="10" stroke-linejoin="round"/>
<text x="${W / 2}" y="${H * .41}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="118" letter-spacing="-3" fill="#fff">Menorca</text>
<text x="${W / 2}" y="${H * .41 + 100}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="100" letter-spacing="-2" fill="${TQ}">live</text>
<circle cx="${W / 2 + 140}" cy="${H * .41 + 38}" r="13" fill="${TQ}"/>
</svg>
`;
fs.writeFileSync(root + '/logo.svg', logo);

// App icon: deep sea square, island outline, small live dot
const S = 512, pad = 70, sc = (S - 2 * pad) / W, oy = (S - H * sc) / 2;
const icon = (r) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f4652"/><stop offset="1" stop-color="#08262e"/></linearGradient></defs>
<rect width="${S}" height="${S}" rx="${r}" fill="url(#g)"/>
<g transform="translate(${pad} ${oy}) scale(${sc})"><path d="${d}" fill="${TQ}" fill-opacity=".16" stroke="${TQ}" stroke-width="${(8 / sc).toFixed(1)}" stroke-linejoin="round"/></g>
<text x="${S / 2}" y="${oy + H * sc * .56}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="80" letter-spacing="-3" fill="#fff">live</text>
</svg>
`;
fs.writeFileSync(root + '/icon.svg', icon(112));
fs.writeFileSync(root + '/icon-mask.svg', icon(0));

// Inject outline into index.html
const ix = root + '/index.html';
let h = fs.readFileSync(ix, 'utf8');
if (h.includes('ISLA_D')) { h = h.replace(/ISLA_D/g, d).replace(/ISLA_VB/g, `0 0 ${W} ${H}`); fs.writeFileSync(ix, h); console.log('index.html: path injected'); }
console.log('ok', W, H, d.length);
