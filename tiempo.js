// Previsión del tiempo: direcciones de Open-Meteo y cómo se piden.
//  1) Si se ha pedido hace menos de una hora, se usa la que está guardada en el móvil (no se hace ninguna petición).
//  2) Si no, se pide a Open-Meteo y se guarda.
//  3) Si Open-Meteo falla (sin conexión o límite diario), se usa tiempo.json: una copia que GitHub
//     prepara cada 3 horas (scripts/tiempo.mjs), sacada de Open-Meteo o, si falla, de MET Noruega (yr.no).
//  4) Si todo falla, la última guardada en el móvil, aunque sea antigua.
// Este archivo también lo usa scripts/tiempo.mjs, por eso no depende de nada más.
{
const OM = 'https://api.open-meteo.com/v1/forecast', MAR = 'https://marine-api.open-meteo.com/v1/marine', TZ = 'timezone=Europe%2FMadrid';
const BASE = [39.95, 4.08], base = `latitude=${BASE[0]}&longitude=${BASE[1]}&${TZ}`;
const COSTAS = { N: [40.09, 4.10], S: [39.86, 4.05], E: [39.90, 4.34], W: [39.99, 3.77] };
const ll = pts => `latitude=${pts.map(p => p[0]).join(',')}&longitude=${pts.map(p => p[1]).join(',')}`;
const DIR = {
  wx: `${OM}?${base}&forecast_days=7&hourly=temperature_2m,cloud_cover_low,cloud_cover_mid,cloud_cover_high,cloud_cover,visibility,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max,wind_direction_10m_dominant,precipitation_probability_max`,
  mar: `${MAR}?${base}&forecast_days=7&hourly=wave_height,sea_surface_temperature`,
  pts: mira => `${OM}?${ll(mira.map(m => [m.lat, m.lon]))}&${TZ}&forecast_days=3&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high,cloud_cover,visibility,relative_humidity_2m,precipitation_probability`,
  costas: `${MAR}?${ll(Object.values(COSTAS))}&hourly=wave_height&forecast_days=7&${TZ}`,
  viento: pts => `${OM}?${ll(pts)}&hourly=wind_speed_10m,wind_direction_10m&forecast_days=2&${TZ}`,
  olas: pts => `${MAR}?${ll(pts)}&hourly=wave_height,wave_direction&forecast_days=2&${TZ}`,
};
const VIGENCIA = 60; // minutos que vale la previsión guardada
let copia = null;
const leerCopia = () => copia || (copia = fetch('tiempo.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null));

// Una previsión guardada de ayer empieza ayer: se recorta para que el primer día sea siempre hoy
function recortar(j) {
  if (Array.isArray(j)) return j.map(recortar);
  const d = new Date(), p = x => String(x).padStart(2, '0'), hoy = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  for (const k of ['hourly', 'daily']) {
    const s = j && j[k]; if (!s || !Array.isArray(s.time)) continue;
    const i = s.time.findIndex(x => x >= hoy);
    if (i > 0) for (const c in s) if (Array.isArray(s[c])) s[c] = s[c].slice(i);
  }
  return j;
}
async function pedir(clave, url) {
  const k = 'tiempo:' + clave; let g = null;
  try { g = JSON.parse(localStorage.getItem(k)); } catch {}
  if (!g || !g.j) g = null;
  if (g && Date.now() - g.t < VIGENCIA * 60000) return recortar(g.j);
  const guardar = j => { try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), j })); } catch {} return recortar(j); };
  try {
    const r = await fetch(url), j = await r.json();
    if (!r.ok || !j || j.error) throw new Error(j && j.reason || r.status);
    return guardar(j);
  } catch (e) {
    // La copia también se guarda: así durante una hora no se vuelve a intentar
    const c = await leerCopia(), tc = c && c[clave] ? Date.parse(c.actualizado) : 0;
    if (tc && (!g || tc > g.t)) return guardar(c[clave]);
    if (g) return recortar(g.j);
    throw e;
  }
}
window.TIEMPO = { DIR, COSTAS, BASE, pedir };
}
