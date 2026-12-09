// KML (user's public My Maps) -> lugares.js: playas, monumentos, faros (with nearest parking) and Camí de Cavalls stages
import fs from 'fs';
const [, , kmlPath, outPath] = process.argv;
const x = fs.readFileSync(kmlPath, 'utf8');
const clean = s => (s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const km = (a, b) => { const dx = (b[1] - a[1]) * Math.cos((a[0] + b[0]) / 2 * Math.PI / 180), dy = b[0] - a[0]; return Math.hypot(dx, dy) * 111.2; };
const r5 = n => Math.round(n * 1e5) / 1e5;
function dp(p, eps) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1]; let im = 0, dm = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const dx = b[1] - a[1], dy = b[0] - a[0], L = Math.hypot(dx, dy) || 1e-12;
    const d = Math.abs(dy * (p[i][1] - a[1]) - dx * (p[i][0] - a[0])) / L;
    if (d > dm) { dm = d; im = i; }
  }
  return dm < eps ? [a, b] : dp(p.slice(0, im + 1), eps).slice(0, -1).concat(dp(p.slice(im), eps));
}
const out = { playas: [], monumentos: [], faros: [], cami: [] };
const KEY = { 'Playas': 'playas', 'Monumentos y lugares de interés': 'monumentos', 'Faros': 'faros', 'Camí de Cavalls': 'cami' };
for (const f of x.matchAll(/<Folder>\s*<name>([\s\S]*?)<\/name>([\s\S]*?)<\/Folder>/g)) {
  const key = KEY[clean(f[1])]; if (!key) { console.log('skip folder', f[1]); continue; }
  const parks = [], items = [];
  for (const pm of f[2].matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)) {
    const b = pm[1], n = clean((b.match(/<name>([\s\S]*?)<\/name>/) || [])[1]);
    const desc = clean((b.match(/<description>([\s\S]*?)<\/description>/) || [])[1]);
    const img = (desc.match(/<img src="([^"]+)"/) || [])[1] || '';
    const web = (desc.match(/https?:\/\/(?:www\.)?descobreixmenorca\.com[^\s<"]*/) || [])[0] || '';
    const coords = (b.match(/<coordinates>([\s\S]*?)<\/coordinates>/) || [])[1];
    if (!coords) continue;
    const pts = coords.trim().split(/\s+/).map(c => { const [lo, la] = c.split(',').map(Number); return [la, lo]; });
    if (key === 'cami') {
      const len = pts.slice(1).reduce((s, p, i) => s + km(pts[i], p), 0);
      out.cami.push({ n: n.replace(/^Etapa\s*(\d+)\.\s*/, 'Etapa $1 · '), km: Math.round(len * 10) / 10, l: dp(pts, 0.00012).map(p => [r5(p[0]), r5(p[1])]) });
    } else if (/^parking/i.test(n)) parks.push(pts[0]);
    else items.push({ n, lat: r5(pts[0][0]), lon: r5(pts[0][1]), ...(img && { img }), ...(web && { web }) });
  }
  for (const it of items) {
    let best = null, bd = 1.5;
    for (const p of parks) { const d = km([it.lat, it.lon], p); if (d < bd) { bd = d; best = p; } }
    if (best && bd > 0.05) it.park = [r5(best[0]), r5(best[1])];
  }
  if (key !== 'cami') out[key] = items;
  console.log(key, key === 'cami' ? out.cami.length : items.length, 'parkings', parks.length);
}
// Si la descarga ha salido mal (mapa privado, página de error…), no se toca nada
if (out.playas.length < 10 || out.monumentos.length < 10) { console.log('::error::El KML no trae las carpetas esperadas: no se actualiza'); process.exit(1); }
const js = '// Localizaciones del mapa público de Menorca (Google My Maps del autor), convertidas con scripts/lugares.mjs\n'
  + 'window.LUGARES = ' + JSON.stringify(out).replace(/\},\{/g, '},\n{') + ';\n';
// Google cambia los enlaces de las fotos en cada descarga: si solo cambia el enlace, se deja el archivo como está.
// Pero si un punto gana o pierde su foto, sí se guarda (antes se ignoraba y las fotos nuevas no llegaban a la app).
const sinFotos = s => s.replace(/"img":"[^"]*"/g, '"img":1');
const antes = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
if (sinFotos(antes) === sinFotos(js)) console.log('sin cambios en los puntos');
else { fs.writeFileSync(outPath, js); console.log('lugares actualizados'); }
console.log('bytes', js.length, 'cami pts', out.cami.reduce((s, c) => s + c.l.length, 0));
