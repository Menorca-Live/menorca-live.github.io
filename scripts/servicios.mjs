// Servicios y tiendas de Menorca (OpenStreetMap, licencia ODbL) -> servicios-datos.js. Se lanza a mano para ponerlos al día:
//   node scripts/servicios.mjs                 descarga de Overpass y escribe servicios-datos.js
//   node scripts/servicios.mjs a.json b.json   usa respuestas de Overpass ya descargadas
import fs from 'node:fs';
const ZONA = '(39.78,3.76,40.12,4.36)';
const CONSULTA = `[out:json][timeout:120];
(nwr["shop"~"^(supermarket|convenience|wholesale|sports|outdoor|bicycle|fishing|doityourself|hardware|furniture|electronics|computer|laundry|dry_cleaning)$"]${ZONA};
nwr["amenity"~"^(pharmacy|hospital|clinic|doctors|police|bus_station|ferry_terminal)$"]${ZONA};
nwr["aeroway"="terminal"]${ZONA};
nwr["highway"="bus_stop"]["name"]${ZONA};);
out center tags;`;
const UA = 'menorca-live.github.io (github.com/Menorca-Live/menorca-live.github.io)';
async function bajar() {
  for (const h of ['overpass-api.de', 'overpass.private.coffee']) {
    try {
      const r = await fetch(`https://${h}/api/interpreter`, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(CONSULTA) });
      const j = JSON.parse(await r.text()); if (r.ok && Array.isArray(j.elements) && j.elements.length) return j;
    } catch (e) { console.log(h, e.message); }
  }
  throw new Error('Overpass no responde: prueba más tarde');
}
const datos = process.argv.length > 2 ? process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))) : [await bajar()];
const TIPO = {
  supermarket: 'super', convenience: 'super', wholesale: 'super', sports: 'deporte', outdoor: 'deporte', fishing: 'deporte', bicycle: 'deporte',
  doityourself: 'casa', hardware: 'casa', furniture: 'casa', electronics: 'electro', computer: 'electro', laundry: 'lava', dry_cleaning: 'lava',
  pharmacy: 'farmacia', hospital: 'hospital', clinic: 'medico', doctors: 'medico', police: 'policia', bus_station: 'bus', ferry_terminal: 'aero', terminal: 'aero', bus_stop: 'bus',
};
// Mal clasificados en OSM, repetidos, antiguos o que no sirven a quien visita la isla (reconocimientos de conducir, fisioterapia…)
const FUERA = /^(My Bird|Thermomix|Souvenirs Punta Prima|Tangerina|Bazar Chino.*|Alvic Center Menorca|Carniceria Es Castell|Centre de Reconeixement.*|En Bones Mans.*|Illa del Rei|Moll de Llevant|Policia Municipal|Estació d'autobusos de Maó)$/i;
const NOMBRE = { 'binipreu': 'Binipreu', 'allorens': 'Allorens', "cala'n bosch": "Supermercat Cala'n Bosch", 'ALDI': 'Aldi', 'INTECAT': 'Intecat', 'Cife': 'Cife Supermercats', 'Supermarket CiFe': 'Cife Supermercats', 'Cife Supermarket': 'Cife Supermercats', 'Base:': 'Base', 'fil de ferro': 'Fil de Ferro', 'bricopins': 'Bricopins', 'Ikea': 'IKEA', 'San Crispin': 'San Crispín',
  'Hospital de Maó': 'Hospital Mateu Orfila', 'Clinica Juaneda Mahon': 'Clínica Juaneda Maó', "Terminal de l'Aeroport Menorca": 'Aeropuerto de Menorca', 'Estació Marítima Maó Cos Nou': 'Puerto de Maó (Cos Nou)', 'Ciutadella': 'Puerto de Ciutadella (Son Blanc)', 'Estació Autobusos': 'Estación de autobuses de Maó', "Estació d'autobusos de Ciutadella de Menorca": 'Estación de autobuses de Ciutadella', 'Centre Assistencial des Migjorn Gran': 'Centre de Salut des Migjorn Gran', "Arenal d'en Castell": "Juaneda Arenal d'en Castell", 'Son Parc': 'Juaneda Son Parc', 'Unidad Sanitaria Básica': 'Centre de Salut des Castell' };
const policia = n => /guardia civil/i.test(n) ? 'Guardia Civil' : /nacional/i.test(n) ? 'Policía Nacional' : 'Policía Local';
const SIN_NOMBRE = { farmacia: 'Farmacia', lava: 'Lavandería' };
const km = (a, b) => Math.hypot((b.lon - a.lon) * 85.3, (b.lat - a.lat) * 111.2);
const r5 = n => Math.round(n * 1e5) / 1e5, out = [], vistos = new Set();
for (const e of datos.flatMap(j => j.elements)) {
  const id = e.type + e.id; if (vistos.has(id)) continue; vistos.add(id);
  const t = e.tags || {}, c = e.center || e; let k = TIPO[t.highway === 'bus_stop' ? 'bus_stop' : t.aeroway || t.amenity || t.shop]; if (!k || c.lat == null) continue;
  let n = (t.name || '').trim(); if (FUERA.test(n)) continue;
  if (k === 'policia') { n = policia(n); if (n === 'Guardia Civil') k = 'gc'; }
  n = NOMBRE[n] || n || SIN_NOMBRE[k]; if (!n) continue;
  const p = { n, k, lat: r5(c.lat), lon: r5(c.lon) };
  if (t.amenity === 'bus_station' || k === 'aero') p.top = 1;
  if (t.amenity === 'ferry_terminal') p.barco = 1;   // en «Aeropuerto y puertos»: barco o avión
  if (t['addr:street'] && k !== 'bus') p.d = t['addr:street'] + (t['addr:housenumber'] ? ', ' + t['addr:housenumber'] : '');
  if (/\d:\d\d|24\/7/.test(t.opening_hours || '') && !t.opening_hours.includes('"') && k !== 'aero') p.h = t.opening_hours;
  const tel = (t.phone || t['contact:phone'] || '').split(';')[0].trim(); if (/^\+?[\d ]{9,}$/.test(tel)) p.t = tel.replace(/^\+34 ?/, '');
  const web = t.website || t['contact:website'] || ''; if (/^https?:\/\//.test(web) && k !== 'bus') p.w = web;
  // El mismo sitio puede estar como punto y como edificio. En las paradas, los dos sentidos se quedan en una.
  const cerca = k === 'policia' || k === 'gc' ? 2.2 : k === 'bus' ? .12 : .08, i = out.findIndex(o => o.k === p.k && o.n.toLowerCase() === p.n.toLowerCase() && km(o, p) < cerca);
  if (i < 0) out.push(p); else out[i] = { ...out[i], ...(k === 'policia' || k === 'gc' ? p : { ...p, ...out[i] }) };
}
if (out.length < 250) throw new Error('Solo salen ' + out.length + ' sitios: no se guarda');
out.sort((a, b) => a.k.localeCompare(b.k) || a.n.localeCompare(b.n));
fs.writeFileSync('servicios-datos.js', `// Servicios y tiendas de Menorca © colaboradores de OpenStreetMap (ODbL). Se genera con scripts/servicios.mjs: no se edita a mano.\nwindow.SERVICIOS = ${JSON.stringify(out).replace(/\},\{/g, '},\n{')};\n`);
const n = {}; out.forEach(o => n[o.k] = (n[o.k] || 0) + 1); console.log(out.length, n);
