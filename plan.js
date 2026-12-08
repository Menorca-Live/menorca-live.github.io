// Planificador: ¿llego al amanecer / atardecer / golden hour? Dirección del sol y alternativas
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, hm = A.hm, map = A.map, AS = window.ASTRO, MIRA = window.MIRADORES, PUEBLOS = window.PUEBLOS;
const MARGEN = 10; // minutos para aparcar y colocarse
const RAPIDOS = ['Ciutadella', 'Es Mercadal', 'Maó'];

function evento(p, modo) {
  const ahora = new Date();
  let h = AS.horasSol(ahora, p.lat, p.lon), dia = 0;
  if ((modo === 'atardecer' ? h.atardecer : h.amanecer) < ahora) { const m = new Date(); m.setDate(m.getDate() + 1); h = AS.horasSol(m, p.lat, p.lon); dia = 1; }
  return modo === 'atardecer'
    ? { dia, sol: h.atardecer, objetivo: h.goldenPm, gIni: h.goldenPm, gFin: h.atardecer, extra: [t('Hora azul hasta'), h.anochecer], rumbo: h.rumboPone }
    : { dia, sol: h.amanecer, objetivo: h.amanecer, gIni: h.amanecer, gFin: h.goldenAmFin, extra: [t('Primera luz (alba)'), h.alba], rumbo: h.rumboSale };
}
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
const distKm = (a, b) => { const x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180), y = b.lat - a.lat; return Math.sqrt(x * x + y * y) * 111.2; };
const andar = m => m < 40 ? 0 : Math.max(1, Math.round(m * 1.3 / 75));
const puntoCard = r => A.CARD[Math.round(r / 45) % 8];

/* --- desde dónde salgo --- */
let origen = null;
try { origen = JSON.parse(localStorage.getItem('origen') || 'null'); } catch {}
if (!origen) origen = { ...PUEBLOS[0] };
const guardarOrigen = () => { try { localStorage.setItem('origen', JSON.stringify(origen)); } catch {} };
function usarGPS() {
  return new Promise(ok => {
    if (!navigator.geolocation) { A.toast(t('Este móvil no da la ubicación')); return ok(false); }
    navigator.geolocation.getCurrentPosition(pos => {
      const p = { nombre: t('Mi ubicación'), lat: pos.coords.latitude, lon: pos.coords.longitude, gps: true };
      if (distKm(p, { lat: 39.95, lon: 4.08 }) > 30) { A.toast(t('Estás fuera de Menorca: elige un pueblo de salida'), 3500); return ok(false); }
      origen = p; guardarOrigen(); ok(true);
    }, () => { A.toast(t('No se ha podido usar la ubicación; elige un pueblo'), 3500); ok(false); }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 120000 });
  });
}

/* --- rutas (OSRM con datos de OpenStreetMap) --- */
const OSRM = 'https://router.project-osrm.org', cache = new Map();
async function ruta(o, d) {
  const k = `${o.lat.toFixed(4)},${o.lon.toFixed(4)}>${d.lat.toFixed(4)},${d.lon.toFixed(4)}`;
  if (cache.has(k)) return cache.get(k);
  let r;
  try {
    const j = await fetch(`${OSRM}/route/v1/driving/${o.lon},${o.lat};${d.lon},${d.lat}?overview=simplified&geometries=geojson`).then(x => x.json());
    const rt = j.routes[0];
    r = { coche: rt.duration / 60, km: rt.distance / 1000, pie: andar(j.waypoints[1].distance), pieM: j.waypoints[1].distance, linea: rt.geometry.coordinates.map(([x, y]) => [y, x]) };
  } catch { const km = distKm(o, d) * 1.4; r = { coche: km / 50 * 60, km, pie: 0, pieM: 0, linea: null, aprox: true }; }
  cache.set(k, r); return r;
}
// Si el sitio tiene aparcamiento conocido, el coche va al parking y el resto es a pie
async function rutaA(o, p) {
  if (!p.park) return ruta(o, p);
  const pk = { lat: p.park[0], lon: p.park[1] }, r = await ruta(o, pk), m = distKm(pk, p) * 1000;
  return { ...r, pie: Math.max(r.pie, andar(m)), pieM: Math.max(r.pieM, m), park: pk };
}
async function tabla(o, destinos) {
  try {
    const q = [o, ...destinos].map(p => `${p.lon},${p.lat}`).join(';');
    const j = await fetch(`${OSRM}/table/v1/driving/${q}?sources=0&annotations=duration,distance`).then(x => x.json());
    return destinos.map((d, i) => ({ coche: j.durations[0][i + 1] / 60, km: j.distances[0][i + 1] / 1000, pie: andar(j.destinations[i + 1].distance) }));
  } catch { return destinos.map(d => { const km = distKm(o, d) * 1.4; return { coche: km / 50 * 60, km, pie: 0, aprox: true }; }); }
}

/* --- capa del mapa: origen, destino, ruta y dirección del sol --- */
const capa = L.layerGroup().addTo(map);
const icoO = L.divIcon({ className: '', iconSize: [18, 18], html: '<div style="width:18px;height:18px;border-radius:50%;background:#2f7dd1;border:3px solid #fff;box-shadow:0 0 0 6px #2f7dd155"></div>' });
const icoD = L.divIcon({ className: '', iconSize: [22, 22], html: '<div style="width:22px;height:22px;border-radius:50%;background:#ff7a59;border:4px solid #fff;box-shadow:0 2px 8px #0006"></div>' });
const icoSol = txt => L.divIcon({ className: '', iconSize: [0, 0], html: `<div class="solTag"><i></i>${txt}</div>` });
function dibujarSol(p, ev, modo) {
  // Línea desde el mirador hacia donde sale/se pone el sol, y abanico de la golden hour
  const fin = AS.destino(p.lat, p.lon, ev.rumbo, 9);
  const rG = AS.solPos(modo === 'atardecer' ? ev.gIni : ev.gFin, p.lat, p.lon).rumbo;
  L.polygon([[p.lat, p.lon], AS.destino(p.lat, p.lon, Math.min(ev.rumbo, rG), 9), AS.destino(p.lat, p.lon, (ev.rumbo + rG) / 2, 9.4), AS.destino(p.lat, p.lon, Math.max(ev.rumbo, rG), 9)], { color: '#ffb547', weight: 0, fillOpacity: .22, interactive: false }).addTo(capa);
  L.polyline([[p.lat, p.lon], fin], { color: '#ffb547', weight: 3, dashArray: '8 7', interactive: false }).addTo(capa);
  L.marker(fin, { icon: icoSol(`${hm(ev.sol)} · ${Math.round(ev.rumbo)}° ${puntoCard(ev.rumbo)}`), interactive: false }).addTo(capa);
}
window.limpiarPlan = () => capa.clearLayers();

/* --- el panel --- */
let modoPlan = null, token = 0;
const slug = s => s.toLowerCase().normalize('NFD').replace(/^(playa|platja|faro|far) de /, '').replace(/[^a-z]/g, '');
const tagsDe = p => p.tags || [...new Set([slug(p.nombre), slug(PUEBLOS.slice().sort((a, b) => distKm(p, a) - distKm(p, b))[0].nombre), 'menorca'])];

window.planear = async function (p) {
  modoPlan = p.mira === 'ambos' ? (modoPlan || A.S.modo) : p.mira;
  const yo = ++token, box = $('#zonaInfo');
  A.pararVideos(box);
  $('#sheet').classList.remove('min');
  const ev = evento(p, modoPlan), dia = ev.dia ? t('mañana') : t('hoy'), n = A.wx ? A.notaEn(A.wx.hourly, ev.sol) : null;
  const rapidos = RAPIDOS.map(nm => PUEBLOS.find(x => x.nombre === nm));
  box.innerHTML = `<div class="plan">
    <button class="back" id="pBack">← ${t('Volver')}</button>
    <h2>${esc(p.nombre)}</h2><p class="note" style="margin:4px 0 0">${esc(t(p.nota || ''))}</p>
    ${p.mira === 'ambos' ? `<div class="seg" style="margin:12px 0 0"><button data-pm="atardecer" class="${modoPlan === 'atardecer' ? 'on' : ''}">${t('Atardecer')}</button><button data-pm="amanecer" class="${modoPlan === 'amanecer' ? 'on' : ''}">${t('Amanecer')}</button></div>` : ''}
    <div class="when">
      <div><span>${modoPlan === 'atardecer' ? t('Puesta de sol') : t('Salida del sol')} ${dia}</span><b>${hm(ev.sol)}</b></div>
      <div><span>Golden hour</span><b>${hm(ev.gIni)}–${hm(ev.gFin)}</b></div>
      <div><span>${t('Dirección del sol')}</span><b>${Math.round(ev.rumbo)}° ${puntoCard(ev.rumbo)}</b></div>
      <div><span>${t('Previsión del cielo')}</span><b style="color:${n == null ? 'inherit' : A.colNota(n)}">${n == null ? '–' : n + '/100'}</b></div>
    </div>
    <p class="note">${ev.extra[0]}: ${hm(ev.extra[1])}. ${modoPlan === 'atardecer' ? t('La línea naranja del mapa marca por dónde se pone el sol.') : t('La línea naranja del mapa marca por dónde sale el sol.')}</p>
    <div class="sec"><h3>${t('Salgo desde')}</h3></div>
    <div class="desde">${rapidos.map(x => `<button data-o="${PUEBLOS.indexOf(x)}" class="${!origen.gps && origen.nombre === x.nombre ? 'on' : ''}">${esc(x.nombre)}</button>`).join('')}<button data-o="gps" class="${origen.gps ? 'on' : ''}">${ICO('navigation')} ${t('Aquí')}</button>
      <select id="pFrom" aria-label="${t('Otro pueblo')}"><option value="">${t('Otro pueblo')}…</option>${PUEBLOS.map((x, i) => RAPIDOS.includes(x.nombre) ? '' : `<option value="${i}" ${!origen.gps && origen.nombre === x.nombre ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></div>
    <div id="pRuta"><p class="note">${t('Calculando la ruta…')}</p></div>
    <div class="sec"><h3>${t('Últimas fotos en Instagram')}</h3></div>
    <div class="igs">${tagsDe(p).map(x => `<a href="https://www.instagram.com/explore/tags/${encodeURIComponent(x)}/" target="_blank" rel="noopener">#${esc(x)}</a>`).join('')}</div>
    <p class="note">${t('Se abre Instagram con las publicaciones más recientes de ese hashtag.')}</p>
    <div class="sec"><h3>${t('Otras opciones')}</h3><small id="pAltHint"></small></div>
    <div class="list" id="pAlt"><p class="note">${t('Buscando alternativas…')}</p></div>
  </div>`;
  $('#pBack').onclick = () => { capa.clearLayers(); A.pintarZona(); };
  box.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { modoPlan = b.dataset.pm; planear(p); });
  box.querySelectorAll('[data-o]').forEach(b => b.onclick = async () => {
    if (b.dataset.o === 'gps') { if (!(await usarGPS())) return; } else { origen = { ...PUEBLOS[+b.dataset.o] }; guardarOrigen(); }
    planear(p);
  });
  $('#pFrom').onchange = e => { if (e.target.value === '') return; origen = { ...PUEBLOS[+e.target.value] }; guardarOrigen(); planear(p); };

  capa.clearLayers();
  dibujarSol(p, ev, modoPlan);
  L.marker([p.lat, p.lon], { icon: icoD }).addTo(capa);

  const r = await rutaA(origen, p); if (yo !== token) return;
  const dest = r.park || p;
  const salida = new Date(ev.objetivo - (r.coche + r.pie + MARGEN) * 60000), llegada = new Date(Date.now() + (r.coche + r.pie) * 60000);
  const tarde = salida < new Date(), llegaSol = llegada < ev.sol;
  L.marker([origen.lat, origen.lon], { icon: icoO }).addTo(capa);
  if (r.linea) L.polyline(r.linea, { color: '#2f9bd1', weight: 5, opacity: .9 }).addTo(capa);
  if (r.park) L.polyline([[r.park.lat, r.park.lon], [p.lat, p.lon]], { color: '#fff', weight: 3, dashArray: '2 7', interactive: false }).addTo(capa);
  map.fitBounds(L.latLngBounds([[origen.lat, origen.lon], [p.lat, p.lon], AS.destino(p.lat, p.lon, ev.rumbo, 4)]), { paddingTopLeft: [30, 70], paddingBottomRight: [30, Math.round(innerHeight * .55)], maxZoom: 14 });
  $('#pRuta').innerHTML = `
    <div class="big ${tarde ? 'late' : ''}">${tarde
      ? (llegaSol ? `<span>${t('Para la golden hour ya no llegas')}</span><b>${t('Si sales ya, llegas a las')} ${hm(llegada)}</b><span>${modoPlan === 'atardecer' ? t('El sol se pone a las') : t('El sol sale a las')} ${hm(ev.sol)}: ${t('lo verás por los pelos.')}</span>`
                  : `<span>${t('No llegas a tiempo')}</span><b>${t('Llegarías a las')} ${hm(llegada)}</b><span>${t('Mira abajo las opciones más cercanas.')}</span>`)
      : `<span>${t('Para llegar a la golden hour')} ${dia}</span><b>${t('Sal antes de las')} ${hm(salida)}</b><span>${t('Llegas a las')} ${hm(new Date(ev.objetivo - MARGEN * 60000))}, ${MARGEN} min ${t('de margen')}.</span>`}</div>
    <div class="trip"><span>${ICO('car')} ${fmtMin(r.coche)} · ${r.km.toFixed(1)} km</span>${r.pie ? `<span>${ICO('person-standing')} ${fmtMin(r.pie)} ${t('andando')} (~${Math.round(r.pieM * 1.3)} m)</span>` : `<span>${ICO('person-standing')} ${t('Se llega casi en coche')}</span>`}<span>${t('Desde')} ${esc(origen.nombre)}</span></div>
    <p class="note">${r.aprox ? t('Sin conexión con el servicio de rutas: tiempo estimado en línea recta.') : r.park ? t('Tiempo en coche sin tráfico hasta el aparcamiento, y desde allí a pie.') : t('Tiempo en coche sin tráfico (OpenStreetMap). El tramo a pie va desde la carretera más cercana.')}</p>
    <a class="btn alt" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${origen.lat},${origen.lon}&destination=${dest.lat},${dest.lon}&travelmode=driving">${t('Cómo llegar (Google Maps)')}</a>`;

  const cands = MIRA.filter(m => m !== p && (m.mira === modoPlan || m.mira === 'ambos'));
  const tb = await tabla(origen, cands); if (yo !== token) return;
  const alts = cands.map((m, i) => { const e = evento(m, modoPlan), mins = tb[i].coche + tb[i].pie; return { m, e, mins, sal: new Date(e.objetivo - (mins + MARGEN) * 60000), lleg: new Date(Date.now() + mins * 60000), ...tb[i] }; })
    .map(a => ({ ...a, golden: a.sal >= new Date(), sol: a.lleg < a.e.sol }))
    .sort((a, b) => (b.golden - a.golden) || (b.sol - a.sol) || (a.mins - b.mins)).slice(0, 5);
  $('#pAltHint').textContent = `${t('desde')} ${origen.nombre}`;
  $('#pAlt').innerHTML = alts.map(a => `<div class="row" data-plan="${MIRA.indexOf(a.m)}" style="cursor:pointer"><span class="dot" style="background:${a.golden ? '#2a9a5c' : a.sol ? '#e8a33b' : '#d0533f'}"></span><div><b>${esc(a.m.nombre)}</b><span>${ICO('car')} ${fmtMin(a.coche)}${a.pie ? ` + ${ICO('person-standing')} ${fmtMin(a.pie)}` : ''}</span></div><div class="r">${a.golden ? `<span class="ok">${t('Sal a las')} ${hm(a.sal)}</span>` : a.sol ? `<span>${t('Llegas')} ${hm(a.lleg)}</span>` : `<span class="bad">${t('No llegas')}</span>`}<br><span style="color:var(--soft)">${t('Sol')} ${hm(a.e.sol)}</span></div></div>`).join('');
};
}
