// Descarga los avisos de AEMET (vía Meteoalarm) para Menorca y los guarda en avisos.json.
// Lo ejecuta GitHub Actions cada 30 minutos (.github/workflows/avisos.yml).
import { writeFileSync } from 'node:fs';

const res = await fetch('https://feeds.meteoalarm.org/api/v1/warnings/feeds-spain');
if (!res.ok) throw new Error('Meteoalarm ' + res.status);
const j = await res.json();
const ahora = Date.now(), porId = new Map();

for (const w of j.warnings || []) {
  for (const i of w.alert.info || []) {
    const zonas = (i.area || []).filter(a => /Menorca/i.test(a.areaDesc));
    if (!zonas.length || new Date(i.expires).getTime() < ahora) continue;
    const p = Object.fromEntries((i.parameter || []).map(x => [x.valueName, x.value]));
    const nivel = (p.awareness_level || '').split(';')[1]?.trim();          // green | yellow | orange | red
    if (!nivel || nivel === 'green') continue;
    const tipo = (p.awareness_type || '').split(';')[1]?.trim() || '';
    const id = w.alert.identifier + '|' + tipo;
    const a = porId.get(id) || { nivel, tipo, inicio: i.onset, fin: i.expires, zona: zonas.map(z => z.areaDesc).join(', '), textos: {} };
    a.textos[(i.language || 'es').slice(0, 2)] = { titulo: i.headline || i.event, texto: i.description || '' };
    porId.set(id, a);
  }
}
const orden = { red: 0, orange: 1, yellow: 2 };
const avisos = [...porId.values()].sort((a, b) => orden[a.nivel] - orden[b.nivel] || a.inicio.localeCompare(b.inicio));
writeFileSync('avisos.json', JSON.stringify({ actualizado: new Date().toISOString(), fuente: 'AEMET · Meteoalarm', avisos }, null, 1));
console.log(`${avisos.length} avisos activos para Menorca`);
