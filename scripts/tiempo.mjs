// Copia de respaldo de la previsión -> tiempo.json (la usa la app si no puede hablar con Open-Meteo).
// Primero Open-Meteo; si falla, MET Noruega (api.met.no, el servicio de yr.no), convertido al mismo formato.
// Se ejecuta cada 3 horas desde .github/workflows/tiempo.yml con TZ=Europe/Madrid.
import fs from 'fs';
import vm from 'vm';
// Coordenadas y direcciones: las mismas que usa la app
const window = {}, ctx = vm.createContext({ window });
for (const f of ['data.js', 'astro.js', 'tiempo.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
const { DIR, BASE } = window.TIEMPO, MIRA = window.MIRADORES, ASTRO = window.ASTRO;

const json = async url => {
  const r = await fetch(url, { headers: { 'User-Agent': 'menorca-live.github.io (github.com/Menorca-Live/menorca-live.github.io)' } });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || j.error) throw new Error((j && (j.reason || j.error)) || r.status);
  return j;
};

async function openMeteo() {
  const [wx, mar, pts, costas] = await Promise.all([json(DIR.wx), json(DIR.mar), json(DIR.pts(MIRA)), json(DIR.costas)]);
  return { fuente: 'Open-Meteo', wx, mar, pts, costas };
}

/* ---------- MET Noruega ---------- */
const p2 = x => String(x).padStart(2, '0');
const local = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:00`;
// Pasa una serie (horaria al principio y cada 6 h después) a una serie hora a hora, repitiendo el último valor
function horaria(serie, campos) {
  const out = { time: [] }; Object.keys(campos).forEach(k => out[k] = []);
  for (let n = 0; n < serie.length; n++) {
    const a = new Date(serie[n].time), b = serie[n + 1] ? new Date(serie[n + 1].time) : new Date(a.getTime() + 3600e3);
    for (let t = a.getTime(); t < b.getTime(); t += 3600e3) {
      out.time.push(local(new Date(t)));
      for (const [k, f] of Object.entries(campos)) out[k].push(f(serie[n].data));
    }
  }
  return out;
}
const kmh = ms => ms == null ? null : Math.round(ms * 36) / 10;
const CODIGO = s => !s ? 3 : /thunder/.test(s) ? 95 : /snow|sleet/.test(s) ? 71 : /heavyrainshowers/.test(s) ? 81 : /rainshowers/.test(s) ? 80 : /heavyrain/.test(s) ? 65 : /lightrain/.test(s) ? 61 : /rain/.test(s) ? 63 : /fog/.test(s) ? 45 : /^cloudy/.test(s) ? 3 : /partlycloudy/.test(s) ? 2 : /fair/.test(s) ? 1 : 0;
const sig = d => d.next_1_hours || d.next_6_hours || {};

async function met() {
  const lf = await json(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${BASE[0]}&lon=${BASE[1]}`);
  const h = horaria(lf.properties.timeseries, {
    temperature_2m: d => d.instant.details.air_temperature,
    cloud_cover: d => d.instant.details.cloud_area_fraction,
    cloud_cover_low: d => d.instant.details.cloud_area_fraction_low,
    cloud_cover_mid: d => d.instant.details.cloud_area_fraction_medium,
    cloud_cover_high: d => d.instant.details.cloud_area_fraction_high,
    wind_speed_10m: d => kmh(d.instant.details.wind_speed),
    wind_direction_10m: d => d.instant.details.wind_from_direction,
    wind_gusts_10m: d => kmh(d.instant.details.wind_speed_of_gust ?? d.instant.details.wind_speed * 1.4),
    precipitation_probability: d => Math.round(sig(d).details?.probability_of_precipitation ?? 0),
    _cod: d => CODIGO(sig(d).summary?.symbol_code),
  });
  const dias = [...new Set(h.time.map(x => x.slice(0, 10)))].slice(0, 7);
  const daily = { time: dias, sunrise: [], sunset: [], temperature_2m_max: [], temperature_2m_min: [], weather_code: [], wind_speed_10m_max: [], wind_direction_10m_dominant: [], precipitation_probability_max: [] };
  for (const f of dias) {
    const ix = h.time.map((x, i) => x.startsWith(f) ? i : -1).filter(i => i >= 0), dia = ix.filter(i => +h.time[i].slice(11, 13) >= 9 && +h.time[i].slice(11, 13) <= 21);
    const v = k => ix.map(i => h[k][i]).filter(x => x != null);
    const s = ASTRO.horasSol(new Date(f + 'T12:00'), BASE[0], BASE[1]);
    const hhmm = d => `${f}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
    let x = 0, y = 0; ix.forEach(i => { const r = h.wind_direction_10m[i] * Math.PI / 180, w = h.wind_speed_10m[i] || 0; x += Math.sin(r) * w; y += Math.cos(r) * w; });
    daily.sunrise.push(hhmm(s.amanecer)); daily.sunset.push(hhmm(s.atardecer));
    daily.temperature_2m_max.push(Math.max(...v('temperature_2m'))); daily.temperature_2m_min.push(Math.min(...v('temperature_2m')));
    daily.weather_code.push(Math.max(...(dia.length ? dia : ix).map(i => h._cod[i])));
    daily.wind_speed_10m_max.push(Math.max(...v('wind_speed_10m'))); daily.wind_direction_10m_dominant.push(Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360));
    daily.precipitation_probability_max.push(Math.max(...v('precipitation_probability')));
  }
  delete h._cod;
  const wx = { hourly: h, daily };
  // Nubes de los miradores: MET da un punto por petición; se usa la de la isla para todos
  const nubes = { time: h.time.slice(0, 72) }; ['cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'precipitation_probability'].forEach(k => nubes[k] = h[k].slice(0, 72));
  const pts = MIRA.map(() => ({ hourly: nubes }));
  // MET no tiene previsión de olas en el Mediterráneo: sin olas en este caso
  return { fuente: 'MET Norway', wx, pts };
}

let datos;
try { if (process.env.FORZAR_MET) throw new Error('forzado'); datos = await openMeteo(); }
catch (e) {
  console.log('Open-Meteo no disponible:', e.message, '-> MET Noruega');
  try { datos = await met(); } catch (e2) { console.log('::error::Tampoco MET Noruega:', e2.message, '- se deja la copia anterior'); process.exit(1); }
}
fs.writeFileSync('tiempo.json', JSON.stringify({ actualizado: new Date().toISOString(), ...datos }));
console.log('tiempo.json de', datos.fuente, '·', Math.round(fs.statSync('tiempo.json').size / 1024), 'KB');

/* ---------- widget de Android -> widget.json ----------
   Próximos amaneceres y atardeceres (4 días) con la mejor nota y el mejor mirador, con el mismo cálculo que la app.
   El widget elige él mismo el siguiente de cada tipo, así sigue bien aunque el bot tarde horas en volver a pasar.
   Más allá de la previsión de los miradores (3 días) va la hora sin nota. */
const eventos = [];
for (let dia = 0; dia < 4; dia++) for (const modo of ['amanecer', 'atardecer']) {
  const f = new Date(); f.setDate(f.getDate() + dia); f.setHours(12, 0, 0, 0);
  let mejor = null;
  MIRA.forEach((m, i) => {
    const hh = datos.pts[i]?.hourly; if (!hh || (m.mira !== modo && m.mira !== 'ambos')) return;
    const s = ASTRO.horasSol(f, m.lat, m.lon), ev = modo === 'atardecer' ? s.atardecer : s.amanecer;
    const n = window.TIEMPO.nota(hh, hh.time.indexOf(local(new Date(ev.getTime() + 30 * 60000))));
    if (n != null && (!mejor || n > mejor.nota)) mejor = { nota: n, sitio: m.nombre, ev };
  });
  const s = ASTRO.horasSol(f, BASE[0], BASE[1]), ev = mejor ? mejor.ev : modo === 'atardecer' ? s.atardecer : s.amanecer;
  eventos.push({ tipo: modo, t: ev.getTime(), hora: `${p2(ev.getHours())}:${p2(ev.getMinutes())}`, nota: mejor ? mejor.nota : null, sitio: mejor ? mejor.sitio : null });
}
eventos.sort((a, b) => a.t - b.t);
fs.writeFileSync('widget.json', JSON.stringify({ actualizado: new Date().toISOString(), fuente: datos.fuente, eventos }, null, 1) + '\n');
console.log('widget.json:', eventos.slice(0, 2).map(e => `${e.tipo} ${e.hora} ${e.nota ?? '–'} ${e.sitio ?? ''}`).join(' · '));
