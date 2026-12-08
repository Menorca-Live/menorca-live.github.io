// Capas de tu mapa: playas, monumentos, faros y Camí de Cavalls (datos en lugares.js)
{
const A = window.APP, map = A.map, esc = A.esc, t = A.t, LG = window.LUGARES;
if (LG) {
  const punto = (col, r) => ({ radius: r, color: '#fff', weight: 2, fillColor: col, fillOpacity: 1 });
  const icoFaro = L.divIcon({ className: '', iconSize: [26, 26], iconAnchor: [13, 13], html: '<div class="faro"><svg viewBox="0 0 24 24" fill="#fff"><path d="M10 3h4l1 4h-6zM9 8h6l1.5 13h-9z"/></svg></div>' });

  function ficha(p, tipo) {
    const d = document.createElement('div'); d.className = 'ficha';
    d.innerHTML = `${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
      <small>${esc(t(tipo))}</small><b>${esc(p.n)}</b>
      ${p.park ? `<span>🅿️ ${t('Aparcamiento cerca')}</span>` : ''}
      <button class="btn" data-ir>${t('Cómo llegar y ver el sol')}</button>
      ${p.web ? `<a href="${esc(p.web)}" target="_blank" rel="noopener">${t('Más información')} ↗</a>` : ''}`;
    d.querySelector('[data-ir]').onclick = () => { map.closePopup(); window.planear && planear({ nombre: p.n, lat: p.lat, lon: p.lon, mira: 'ambos', park: p.park }); };
    return d;
  }
  const capa = (lista, tipo, mk) => {
    const g = L.layerGroup();
    lista.forEach(p => mk(p).bindPopup(() => ficha(p, tipo), { maxWidth: 240, minWidth: 200 }).addTo(g));
    return g;
  };
  const playas = capa(LG.playas, 'Playa', p => L.circleMarker([p.lat, p.lon], punto('#3fd8cb', 6)));
  const monus = capa(LG.monumentos, 'Monumento', p => L.circleMarker([p.lat, p.lon], punto('#b8875a', 5)));
  const faros = capa(LG.faros, 'Faro', p => L.marker([p.lat, p.lon], { icon: icoFaro, title: p.n }));
  const cami = L.layerGroup();
  LG.cami.forEach((e, i) => {
    const l = L.polyline(e.l, { color: i % 2 ? '#ffd166' : '#ff9f43', weight: 4, opacity: .9 })
      .bindPopup(`<div class="ficha"><small>Camí de Cavalls</small><b>${esc(e.n)}</b><span>🥾 ${e.km} km · ~${Math.round(e.km / 4 * 2) / 2} h ${t('andando')}</span></div>`, { maxWidth: 240 });
    l.on('mouseover', () => l.setStyle({ weight: 7 })).on('mouseout', () => l.setStyle({ weight: 4 }));
    l.addTo(cami);
  });
  playas.addTo(map); faros.addTo(map);
  const ctl = A.capasCtl;
  ctl.addOverlay(playas, `<span class="lyr" style="background:#3fd8cb"></span>${t('Playas')}`);
  ctl.addOverlay(monus, `<span class="lyr" style="background:#b8875a"></span>${t('Monumentos')}`);
  ctl.addOverlay(faros, `<span class="lyr" style="background:#ff7a59"></span>${t('Faros')}`);
  ctl.addOverlay(cami, `<span class="lyr" style="background:#ff9f43"></span>Camí de Cavalls`);
}
}
