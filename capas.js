// Capas del mapa con un panel propio para encender y apagar cada una:
// webcams, miradores, playas, monumentos, talayots, faros, Camí de Cavalls (datos en lugares.js) y las que añadan otros módulos.
{
const A = window.APP, map = A.map, esc = A.esc, t = A.t, $ = A.$, LG = window.LUGARES;
const punto = (col, r) => ({ radius: r, color: '#fff', weight: 2, fillColor: col, fillOpacity: 1 });
const icoFaro = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: '<div class="faro"><svg viewBox="0 0 24 24" fill="#fff"><path d="M10 3h4l1 4h-6zM9 8h6l1.5 13h-9z"/></svg></div>' });
const TALAYOT = /talai|naveta|necr[oó]p|hipog|taula|megal|sepulcr|poblad|santuari|asentamiento|hip[oó]stila|castell[àa]s|comerma|calescoves|treb[aà]l[uú]ger/i;

// Ficha de un punto con la brújula del sol. "modo" es el momento que se ve en el mapa (atardecer o amanecer).
function ficha(p, tipo, modo) {
  const d = document.createElement('div'); d.className = 'ficha';
  d.innerHTML = `${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
    <small>${esc(t(tipo))}</small><b>${esc(p.n)}</b>
    ${p.park ? `<span>${ICO('circle-parking')} ${t('Aparcamiento cerca')}</span>` : ''}
    ${window.solDesde ? solDesde({ lat: p.lat, lon: p.lon }, modo) : ''}
    <span class="otraVez">${modo === 'atardecer' ? t('Vuelve a tocar el punto para ver el amanecer') : t('Vuelve a tocar el punto para ver el atardecer')}</span>
    <button class="btn" data-ir>${t('Cómo llegar y ver el sol')}</button>
    ${p.web ? `<a href="${esc(p.web)}" target="_blank" rel="noopener">${t('Más información')} ↗</a>` : ''}`;
  d.querySelector('[data-ir]').onclick = () => { map.closePopup(); window.planear && planear({ nombre: p.n, lat: p.lat, lon: p.lon, mira: 'ambos', park: p.park, modo }); };
  // Los botones de amanecer/atardecer de la ficha cambian lo que se ve sin cerrarla
  d.querySelectorAll('[data-pm]').forEach(b => b.onclick = e => { L.DomEvent.stop(e); verFicha(p, tipo, b.dataset.pm); });
  return d;
}
let pop = null;
function verFicha(p, tipo, modo) {
  window.fijarSol && fijarSol(p, modo);
  if (pop && pop.isOpen() && pop._fichaDe === p) pop.setContent(ficha(p, tipo, modo));
  else { pop = L.popup({ maxWidth: 280, minWidth: 262, autoPanPaddingBottomRight: [20, 170] }).setLatLng([p.lat, p.lon]).setContent(ficha(p, tipo, modo)); pop._fichaDe = p; pop.openOn(map); }
  window.solEnMapa && solEnMapa(p, modo);
}
map.on('popupclose', e => { if (e.popup === pop && window.quitarSolMapa) quitarSolMapa(); });
// Un toque: atardecer. Otro toque en el mismo punto: amanecer.
const capa = (lista, tipo, mk) => { const g = L.layerGroup(); lista.forEach(p => mk(p).on('click', e => { L.DomEvent.stop(e); verFicha(p, tipo, window.alternarSol ? alternarSol(p) : 'atardecer'); }).addTo(g)); return g; };

/* ---------- registro de capas y panel ---------- */
const REG = [];
let guard = {};
try { guard = JSON.parse(localStorage.getItem('capas') || '{}'); } catch {}
const btn = document.createElement('button'); btn.dataset.f = 'capas'; btn.className = 'capasBtn';
btn.innerHTML = ICO('layers'); btn.title = t('Capas'); btn.setAttribute('aria-label', t('Capas'));
const panel = document.createElement('div'); panel.id = 'panelCapas';
function pintarPanel() {
  const sat = A.capasCtl.sat();
  panel.innerHTML = `<b>${t('Qué ver en el mapa')}</b><div class="seg pcFondo"><button data-fondo="1" class="${sat ? 'on' : ''}">${t('Satélite')}</button><button data-fondo="0" class="${sat ? '' : 'on'}">${t('Mapa')}</button></div>` + REG.map((c, i) => `<label class="pc${c.on ? ' on' : ''}"><input type="checkbox" data-c="${i}" ${c.on ? 'checked' : ''}><span class="pcIco" style="background:${c.col}">${ICO(c.ico)}</span><span class="pcTxt">${c.nombre}${c.nota ? `<small>${c.nota}</small>` : ''}</span><i class="sw"></i></label>`).join('');
}
function poner(c, on) {
  c.on = on; if (on) c.capa.addTo(map); else map.removeLayer(c.capa);
  guard[c.id] = on; try { localStorage.setItem('capas', JSON.stringify(guard)); } catch {}
}
panel.addEventListener('click', e => { const f = e.target.closest('[data-fondo]'); if (f) { A.capasCtl.fondo(f.dataset.fondo === '1'); try { localStorage.setItem('fondo', f.dataset.fondo); } catch {} pintarPanel(); } });
if (localStorage.getItem('fondo') === '0') A.capasCtl.fondo(false);
panel.addEventListener('change', e => { const i = e.target.dataset.c; if (i != null) { poner(REG[i], e.target.checked); pintarPanel(); } });
L.DomEvent.disableClickPropagation(panel); L.DomEvent.disableScrollPropagation(panel);
const abrir = v => { panel.classList.toggle('on', v); btn.classList.toggle('on', v); try { localStorage.setItem('capas-panel', v ? '1' : '0'); } catch {} };
btn.onclick = e => { e.stopPropagation(); abrir(!panel.classList.contains('on')); };
map.on('click', () => abrir(false));

// API para que otros módulos añadan sus capas: CAPAS.add({ id, nombre, ico, col, capa, on, nota, arriba })
window.CAPAS = {
  add(c) {
    c.on = guard[c.id] ?? (c.on !== false);
    if (c.on) c.capa.addTo(map); else map.removeLayer(c.capa);
    c.arriba ? REG.unshift(c) : REG.push(c); pintarPanel(); return c;
  },
  nota(id, txt) { const c = REG.find(x => x.id === id); if (c) { c.nota = txt; pintarPanel(); } },
};

const montar = () => {
  const col = document.getElementById('capas'); if (!col) return setTimeout(montar, 100);
  col.append(btn); $('#v-mapa').append(panel);
};
setTimeout(montar, 0);

CAPAS.add({ id: 'cams', nombre: t('Webcams'), ico: 'video', col: '#2f7dd1', capa: A.capaCams });
CAPAS.add({ id: 'sol', nombre: t('Miradores del sol'), ico: 'sunset', col: '#ff7a59', capa: A.capaSol });

/* ---------- previsión: nota del próximo amanecer y atardecer en cada mirador ---------- */
const capaPrev = L.layerGroup();
function proximo(m, modo) {
  const ahora = new Date();
  for (const dia of [0, 1, 2]) {
    const f = new Date(); f.setDate(f.getDate() + dia);
    const h = window.ASTRO.horasSol(f, m.lat, m.lon), ev = modo === 'atardecer' ? h.atardecer : h.amanecer;
    if (ev > ahora) return { ev, dia };
  }
  return null;
}
function pintarPrev() {
  capaPrev.clearLayers(); const pts = A.S.puntos; if (!pts) return;
  (window.MIRADORES || []).forEach((m, i) => {
    const modos = m.mira === 'ambos' ? ['amanecer', 'atardecer'] : [m.mira];
    const datos = modos.map(modo => { const p = proximo(m, modo), n = p && pts[i] ? A.notaEn(pts[i].hourly, p.ev) : null; return n == null ? null : { modo, n, ...p }; }).filter(Boolean);
    if (!datos.length) return;
    const dia = d => d.dia === 0 ? t('hoy') : d.dia === 1 ? t('mañana') : d.ev.toLocaleDateString(document.documentElement.lang || 'es', { weekday: 'long' });
    const txt = m.nombre + ' · ' + datos.map(d => `${d.modo === 'atardecer' ? t('Atardecer') : t('Amanecer')} ${dia(d)} ${A.hm(d.ev)}: ${d.n}/100 (${A.etiqueta(d.n)})`).join(' · ');
    const html = `<div class="prevSol">${datos.map(d => `<span style="background:${A.colNota(d.n)}">${ICO(d.modo === 'atardecer' ? 'sunset' : 'sunrise')}${d.n}</span>`).join('')}</div>`;
    L.marker([m.lat, m.lon], { icon: L.divIcon({ className: '', iconSize: [0, 0], iconAnchor: [0, 0], html }), title: txt, alt: txt })
      .on('click', e => { L.DomEvent.stop(e); window.planear && planear({ ...m, modo: alternarSol(m, datos[0].modo) }); }).addTo(capaPrev);
  });
}
CAPAS.add({ id: 'prev', nombre: t('Previsión del sol'), ico: 'sun', col: '#ff9a3c', capa: capaPrev, nota: t('Nota del próximo amanecer y atardecer en cada mirador') });
document.addEventListener('tiempo-listo', pintarPrev); pintarPrev();
if (LG) {
  const talay = LG.monumentos.filter(m => TALAYOT.test(m.n)), monus = LG.monumentos.filter(m => !TALAYOT.test(m.n));
  CAPAS.add({ id: 'playas', nombre: t('Calas y playas'), ico: 'tree-palm', col: '#3fd8cb', capa: capa(LG.playas, 'Playa', p => L.circleMarker([p.lat, p.lon], punto('#3fd8cb', 6))) });
  CAPAS.add({ id: 'monus', nombre: t('Monumentos'), ico: 'castle', col: '#b8875a', capa: capa(monus, 'Monumento', p => L.circleMarker([p.lat, p.lon], punto('#b8875a', 5))) });
  CAPAS.add({ id: 'talay', nombre: t('Talayots'), ico: 'stone', col: '#8d6e63', capa: capa(talay, 'Talayot', p => L.circleMarker([p.lat, p.lon], punto('#7a5a48', 5))) });
  CAPAS.add({ id: 'faros', nombre: t('Faros'), ico: 'lighthouse', col: '#ff7a59', capa: capa(LG.faros, 'Faro', p => L.marker([p.lat, p.lon], { icon: icoFaro, title: p.n })) });
  const cami = L.layerGroup();
  LG.cami.forEach((e, i) => {
    const l = L.polyline(e.l, { color: i % 2 ? '#ffd166' : '#ff9f43', weight: 4, opacity: .9 })
      .bindPopup(`<div class="ficha"><small>Camí de Cavalls</small><b>${esc(e.n)}</b><span>${ICO('footprints')} ${e.km} km · ~${Math.round(e.km / 4 * 2) / 2} h ${t('andando')}</span></div>`, { maxWidth: 240 });
    l.on('mouseover', () => l.setStyle({ weight: 7 })).on('mouseout', () => l.setStyle({ weight: 4 }));
    l.addTo(cami);
  });
  CAPAS.add({ id: 'cami', nombre: 'Camí de Cavalls', ico: 'footprints', col: '#ff9f43', capa: cami });
}
CAPAS.add({ id: 'fotos', nombre: t('Fotos'), ico: 'image', col: '#8134af', capa: A.capaFotos });
}
