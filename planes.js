// Planes: qué hacer cada día según la previsión (viento, olas, lluvia, temperatura del aire y del agua)
//
// CÓMO AÑADIR COSAS
// - Una actividad nueva: copia un bloque de ACTIVIDADES y cambia los números.
//     ideal / vale: límites para "Ideal" y para "Se puede". Si no cumple "vale", sale como "Hoy no".
//     viento (km/h, media de 10 a 18 h): [mínimo, máximo] · rachas (km/h, máximo) · ola (metros, máximo) · lluvia (% probabilidad máxima)
//     temp: [mín, máx] del aire · agua: temperatura mínima del mar
//     busca: lo que se busca en Google Maps para encontrar empresas · donde: 'costa' = la costa resguardada del viento
//     meses: [desde, hasta] en que suelen abrir las empresas (1 = enero)
// - Un plan para el mal tiempo: añade una línea a MAL_TIEMPO.
//     tipo 'techo' = bajo techo (vale con lluvia) · tipo 'abrigo' = al aire libre pero resguardado del viento
// - Los textos pueden ser solo en español ('Texto') o en varios idiomas ({ es: '…', en: '…' }).
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t, LANG = window.LANG, PLAYAS = window.PLAYAS;

window.ACTIVIDADES = [
  { id: 'snorkel', ico: '🤿', n: { es: 'Snorkel', en: 'Snorkelling', ca: 'Snorkel', de: 'Schnorcheln', it: 'Snorkeling', fr: 'Snorkeling' },
    d: { es: 'Agua clara en las calas resguardadas.', en: 'Clear water in the sheltered coves.', ca: 'Aigua clara a les cales arrecerades.', de: 'Klares Wasser in geschützten Buchten.', it: 'Acqua limpida nelle cale riparate.', fr: 'Eau claire dans les criques abritées.' },
    ideal: { viento: [0, 18], ola: .4, lluvia: 30, temp: [20, 40], agua: 21 }, vale: { viento: [0, 25], ola: .7, lluvia: 50, temp: [16, 40], agua: 17 },
    busca: 'snorkel', donde: 'costa', meses: [5, 10] },
  { id: 'paddle', ico: '🏄', n: { es: 'Paddle surf', en: 'Paddleboarding', ca: 'Paddle surf', de: 'Stand-up-Paddling', it: 'Paddle surf', fr: 'Paddle' },
    d: { es: 'Necesita mar plano y poco viento.', en: 'Needs flat water and little wind.', ca: 'Necessita mar plana i poc vent.', de: 'Braucht flaches Wasser und wenig Wind.', it: 'Serve mare piatto e poco vento.', fr: 'Il faut une mer plate et peu de vent.' },
    ideal: { viento: [0, 12], ola: .3, lluvia: 30, temp: [18, 40] }, vale: { viento: [0, 18], ola: .5, lluvia: 50, temp: [14, 40] },
    busca: 'alquiler paddle surf', donde: 'costa', meses: [5, 10] },
  { id: 'kayak', ico: '🛶', n: { es: 'Kayak', en: 'Kayaking', ca: 'Caiac', de: 'Kajak', it: 'Kayak', fr: 'Kayak' },
    d: { es: 'Llega a calas que solo se ven desde el mar.', en: 'Reach coves you can only see from the sea.', ca: 'Arriba a cales que només es veuen des de la mar.', de: 'Buchten, die man nur vom Meer aus sieht.', it: 'Arriva a cale che si vedono solo dal mare.', fr: 'Des criques visibles seulement depuis la mer.' },
    ideal: { viento: [0, 15], ola: .5, lluvia: 30, temp: [16, 40] }, vale: { viento: [0, 22], ola: .8, lluvia: 50, temp: [12, 40] },
    busca: 'kayak', donde: 'costa', meses: [4, 10] },
  { id: 'buceo', ico: '🐠', n: { es: 'Buceo', en: 'Scuba diving', ca: 'Busseig', de: 'Tauchen', it: 'Immersioni', fr: 'Plongée' },
    d: { es: 'Con neopreno vale casi todo el año si el mar deja.', en: 'With a wetsuit it works most of the year if the sea allows.', ca: 'Amb neoprè val gairebé tot l\'any si la mar ho permet.', de: 'Mit Neopren fast ganzjährig, wenn das Meer mitspielt.', it: 'Con la muta va bene quasi tutto l\'anno se il mare lo permette.', fr: 'Avec une combinaison, presque toute l\'année si la mer le permet.' },
    ideal: { viento: [0, 25], ola: .8, lluvia: 60 }, vale: { viento: [0, 32], ola: 1.2, lluvia: 80 },
    busca: 'centro de buceo', donde: 'costa', meses: [4, 11] },
  { id: 'barco', ico: '⛵', n: { es: 'Excursión en barco', en: 'Boat trip', ca: 'Excursió en barca', de: 'Bootsausflug', it: 'Gita in barca', fr: 'Sortie en bateau' },
    d: { es: 'Vuelta a las calas o alquiler de barca sin titulación.', en: 'Cove tours or license-free boat hire.', ca: 'Volta a les cales o lloguer de barca sense títol.', de: 'Buchtentouren oder führerscheinfreie Boote.', it: 'Giro delle cale o barca senza patente.', fr: 'Tour des criques ou bateau sans permis.' },
    ideal: { viento: [0, 20], ola: .6, lluvia: 30, temp: [18, 40] }, vale: { viento: [0, 28], ola: 1, lluvia: 50, temp: [14, 40] },
    busca: 'excursiones en barco', donde: 'costa', meses: [5, 10] },
  { id: 'vela', ico: '🌬️', n: { es: 'Windsurf y vela', en: 'Windsurfing & sailing', ca: 'Windsurf i vela', de: 'Windsurfen & Segeln', it: 'Windsurf e vela', fr: 'Planche à voile et voile' },
    d: { es: 'La bahía de Fornells: agua tranquila y viento constante.', en: 'Fornells bay: calm water and steady wind.', ca: 'La badia de Fornells: aigua tranquil·la i vent constant.', de: 'Bucht von Fornells: ruhiges Wasser, konstanter Wind.', it: 'Baia di Fornells: acqua calma e vento costante.', fr: 'Baie de Fornells : eau calme et vent régulier.' },
    ideal: { viento: [15, 32], lluvia: 40, temp: [16, 40] }, vale: { viento: [10, 40], lluvia: 60, temp: [12, 40] },
    busca: 'windsurf Fornells', donde: { es: 'Bahía de Fornells', en: 'Fornells bay', ca: 'Badia de Fornells', de: 'Bucht von Fornells', it: 'Baia di Fornells', fr: 'Baie de Fornells' }, meses: [4, 10] },
  { id: 'caballo', ico: '🐎', n: { es: 'Ruta a caballo', en: 'Horse riding', ca: 'Ruta a cavall', de: 'Ausritt', it: 'Passeggiata a cavallo', fr: 'Balade à cheval' },
    d: { es: 'Por el Camí de Cavalls, con caballo menorquín.', en: 'Along the Camí de Cavalls on a Menorcan horse.', ca: 'Pel Camí de Cavalls, amb cavall menorquí.', de: 'Auf dem Camí de Cavalls mit Menorca-Pferden.', it: 'Sul Camí de Cavalls con cavallo minorchino.', fr: 'Sur le Camí de Cavalls, avec un cheval minorquin.' },
    ideal: { viento: [0, 35], lluvia: 30, temp: [10, 29] }, vale: { viento: [0, 45], lluvia: 50, temp: [6, 33] },
    busca: 'rutas a caballo', donde: { es: 'Sobre todo en la zona de Ciutadella', en: 'Mostly around Ciutadella', ca: 'Sobretot a la zona de Ciutadella', de: 'Vor allem bei Ciutadella', it: 'Soprattutto nella zona di Ciutadella', fr: 'Surtout autour de Ciutadella' } },
  { id: 'parapente', ico: '🪂', n: { es: 'Parapente', en: 'Paragliding', ca: 'Parapent', de: 'Gleitschirmfliegen', it: 'Parapendio', fr: 'Parapente' },
    d: { es: 'Vuelos biplaza con pilotos locales. Confírmalo antes: depende mucho del viento.', en: 'Tandem flights with local pilots. Check first: it depends a lot on the wind.', ca: 'Vols biplaça amb pilots locals. Confirma-ho abans: depèn molt del vent.', de: 'Tandemflüge mit lokalen Piloten. Vorher fragen: stark windabhängig.', it: 'Voli biposto con piloti locali. Chiedi prima: dipende molto dal vento.', fr: 'Vols biplace avec des pilotes locaux. Vérifie avant : ça dépend beaucoup du vent.' },
    ideal: { viento: [8, 20], rachas: 30, lluvia: 10, temp: [8, 34] }, vale: { viento: [5, 25], rachas: 38, lluvia: 25, temp: [5, 36] },
    busca: 'parapente', donde: { es: 'Despegues en el centro, como Monte Toro', en: 'Take-offs inland, such as Monte Toro', ca: 'Enlairaments al centre, com Monte Toro', de: 'Startplätze im Inland, z. B. Monte Toro', it: 'Decolli nell\'entroterra, come Monte Toro', fr: 'Décollages à l\'intérieur, comme le Monte Toro' } },
  { id: 'cami', ico: '🥾', n: { es: 'Caminar el Camí de Cavalls', en: 'Hike the Camí de Cavalls', ca: 'Caminar el Camí de Cavalls', de: 'Wandern auf dem Camí de Cavalls', it: 'Camminare sul Camí de Cavalls', fr: 'Randonnée sur le Camí de Cavalls' },
    d: { es: 'Elige un tramo de la costa resguardada. Las etapas están en el mapa.', en: 'Pick a stretch on the sheltered coast. The stages are on the map.', ca: 'Tria un tram de la costa arrecerada. Les etapes són al mapa.', de: 'Wähle einen Abschnitt an der geschützten Küste. Die Etappen sind auf der Karte.', it: 'Scegli un tratto della costa riparata. Le tappe sono sulla mappa.', fr: 'Choisis un tronçon sur la côte abritée. Les étapes sont sur la carte.' },
    ideal: { viento: [0, 40], lluvia: 30, temp: [8, 27] }, vale: { viento: [0, 55], lluvia: 50, temp: [4, 31] },
    donde: 'costa' },
  { id: 'bici', ico: '🚴', n: { es: 'Bici', en: 'Cycling', ca: 'Bici', de: 'Radfahren', it: 'Bici', fr: 'Vélo' },
    d: { es: 'Carreteras tranquilas entre pueblos y caminos rurales.', en: 'Quiet roads between villages and country lanes.', ca: 'Carreteres tranquil·les entre pobles i camins rurals.', de: 'Ruhige Straßen und Feldwege.', it: 'Strade tranquille tra paesi e sentieri di campagna.', fr: 'Routes calmes entre villages et chemins ruraux.' },
    ideal: { viento: [0, 25], lluvia: 20, temp: [10, 28] }, vale: { viento: [0, 35], lluvia: 40, temp: [6, 32] },
    busca: 'alquiler bicicletas' },
  { id: 'talaiots', ico: '🗿', n: { es: 'Poblados talayóticos', en: 'Talayotic sites', ca: 'Poblats talaiòtics', de: 'Talayotische Stätten', it: 'Villaggi talaiotici', fr: 'Sites talayotiques' },
    d: { es: 'Navetas, taulas y talayots: con nubes la luz es mejor.', en: 'Navetas, taulas and talayots: clouds give better light.', ca: 'Navetes, taules i talaiots: amb núvols la llum és millor.', de: 'Navetas, Taulas und Talayots: Wolken geben besseres Licht.', it: 'Navetas, taulas e talaiots: con le nuvole la luce è migliore.', fr: 'Navetas, taulas et talayots : avec des nuages la lumière est meilleure.' },
    ideal: { viento: [0, 50], lluvia: 40, temp: [6, 30] }, vale: { viento: [0, 65], lluvia: 60, temp: [3, 34] },
    busca: 'yacimiento talayótico', boton: 'Ver dónde están' },
];

window.MAL_TIEMPO = [
  { tipo: 'techo', n: 'Museu de Menorca', z: 'Maó', d: { es: 'Prehistoria, romanos e historia de la isla en un antiguo convento.', en: 'Prehistory, Romans and island history in an old convent.' } },
  { tipo: 'techo', n: 'Museu Municipal de Ciutadella', z: 'Ciutadella', d: { es: 'En el Bastió de sa Font, un baluarte de la muralla sobre el puerto.', en: 'In the Bastió de sa Font, a bastion of the old walls above the port.' } },
  { tipo: 'techo', n: 'Destilería Xoriguer', z: 'Maó', d: { es: 'El gin de Menorca: alambiques y cata en el puerto.', en: 'Menorcan gin: stills and tasting on the harbour.' } },
  { tipo: 'techo', n: 'Quesería DO Mahón-Menorca', z: { es: 'Varias', en: 'Several' }, q: 'quesería visitas Menorca', d: { es: 'Visita a una granja y cata de queso de Mahón.', en: 'Farm visit and Mahón cheese tasting.' } },
  { tipo: 'techo', n: { es: 'Bodega de vino de Menorca', en: 'Menorcan winery' }, z: { es: 'Varias', en: 'Several' }, q: 'bodega visitas Menorca', d: { es: 'Visita y cata de vinos de la isla.', en: 'Tour and tasting of island wines.' } },
  { tipo: 'techo', n: 'Mercat des Claustre', z: 'Maó', q: 'Claustre del Carme Maó', d: { es: 'Mercado en el claustro del Carmen, con vistas al puerto.', en: 'Market in the Carmen cloister, overlooking the port.' } },
  { tipo: 'techo', n: 'Fort Marlborough', z: 'Es Castell', d: { es: 'Fuerte excavado en la roca, con galerías. En invierno abre menos días.', en: 'Fort carved into the rock, with tunnels. Fewer opening days in winter.' } },
  { tipo: 'abrigo', n: { es: 'Casco antiguo de Ciutadella', en: 'Ciutadella old town' }, z: 'Ciutadella', q: 'Catedral de Ciutadella', d: { es: 'Catedral, palacios y los porches de Ses Voltes para resguardarte.', en: 'Cathedral, palaces and the Ses Voltes arcades for shelter.' } },
  { tipo: 'abrigo', n: 'Fortalesa de La Mola', z: 'Maó', d: { es: 'Fortaleza del s. XIX con túneles, en la boca del puerto.', en: '19th-century fortress with tunnels at the harbour mouth.' } },
  { tipo: 'abrigo', n: "Barranc d'Algendar", z: 'Ferreries', d: { es: 'Barranco verde y profundo, resguardado del viento.', en: 'Deep green gorge, sheltered from the wind.' } },
  { tipo: 'abrigo', n: "Lithica, Pedreres de s'Hostal", z: 'Ciutadella', d: { es: 'Antiguas canteras con jardines, al abrigo del viento.', en: 'Old quarries turned into gardens, out of the wind.' } },
  { tipo: 'abrigo', n: 'Naveta des Tudons', z: 'Ciutadella', d: { es: 'El monumento talayótico más famoso. Visita corta.', en: 'The best-known Talayotic monument. A short visit.' } },
  { tipo: 'abrigo', n: "Torre d'en Galmés", z: 'Alaior', d: { es: 'Uno de los poblados talayóticos más grandes.', en: 'One of the largest Talayotic villages.' } },
  { tipo: 'abrigo', n: 'Monte Toro', z: 'Es Mercadal', d: { es: 'El punto más alto: cuando escampa se ve toda la isla.', en: 'The highest point: when it clears you see the whole island.' } },
];

/* ---------- utilidades ---------- */
const FALL = { ca: 'es', de: 'en', it: 'en', fr: 'en', en: 'es' };
const tx = v => v == null ? '' : typeof v === 'string' ? v : (v[LANG] || v[FALL[LANG]] || v.es || v.en || '');
const gmaps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const ABRE = { N: 0, E: 90, S: 180, W: 270 }, ZONA = { N: 'norte', S: 'sur', E: 'este', W: 'oeste' };
const dif = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const media = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
let dia = 0;

// Condiciones de un día (horas de 10 a 18)
function condiciones(i) {
  const w = A.wx; if (!w) return null;
  const dd = w.daily, f = dd.time[i]; if (!f) return null;
  const horas = (h, k) => h.time.map((x, j) => x.startsWith(f) && +x.slice(11, 13) >= 10 && +x.slice(11, 13) <= 18 ? h[k][j] : null).filter(x => x != null);
  const m = A.mar && A.mar.hourly;
  const olas = m ? horas(m, 'wave_height') : [], agua = m ? horas(m, 'sea_surface_temperature') : [];
  const c = {
    fecha: f, code: dd.weather_code[i], lluvia: dd.precipitation_probability_max[i] ?? 0,
    viento: Math.round(media(horas(w.hourly, 'wind_speed_10m')) ?? dd.wind_speed_10m_max[i]), rachas: Math.round(Math.max(...horas(w.hourly, 'wind_gusts_10m'), 0)),
    dir: dd.wind_direction_10m_dominant[i], temp: Math.round(dd.temperature_2m_max[i]),
    ola: olas.length ? Math.max(...olas) : null, agua: agua.length ? Math.round(media(agua)) : null,
  };
  c.llueve = c.lluvia >= 60 || (c.code >= 61 && c.code <= 67) || c.code >= 80;
  c.ventoso = c.viento >= 35 || c.rachas >= 60 || (c.ola ?? 0) >= 1.5;
  c.mejor = ['S', 'E', 'N', 'W'].sort((a, b) => dif(c.dir, ABRE[b]) - dif(c.dir, ABRE[a]))[0];
  c.calma = c.viento < 12;
  return c;
}

// ¿Se puede hacer? → [nivel 2 ideal | 1 se puede | 0 hoy no, motivo]
function valora(a, c) {
  const falla = lim => {
    const r = [];
    if (lim.viento && c.viento > lim.viento[1]) r.push(t('Demasiado viento ({v} km/h)', { v: c.viento }));
    if (lim.viento && c.viento < lim.viento[0]) r.push(t('Falta viento ({v} km/h)', { v: c.viento }));
    if (lim.rachas && c.rachas > lim.rachas) r.push(t('Rachas de {v} km/h', { v: c.rachas }));
    if (lim.ola != null && c.ola != null && c.ola > lim.ola) r.push(t('Olas de {o} m', { o: c.ola.toFixed(1) }));
    if (lim.lluvia != null && c.lluvia > lim.lluvia) r.push(t('Lluvia probable ({p}%)', { p: c.lluvia }));
    if (lim.temp && c.temp < lim.temp[0]) r.push(t('Hace fresco ({g}°)', { g: c.temp }));
    if (lim.temp && c.temp > lim.temp[1]) r.push(t('Mucho calor ({g}°)', { g: c.temp }));
    if (lim.agua && c.agua != null && c.agua < lim.agua) r.push(t('Agua a {g}°: con neopreno', { g: c.agua }));
    return r;
  };
  const i = falla(a.ideal); if (!i.length) return [2, ''];
  const v = falla(a.vale); return v.length ? [0, v[0]] : [1, i[0]];
}

function resumen(c) {
  const viento = `${A.viento(c.dir, c.viento)}`, mar = c.ola != null ? ` · ${t('olas')} ${c.ola.toFixed(1)} m` : '', agua = c.agua != null ? ` · ${t('agua')} ${c.agua}°` : '';
  const [ico, tit] = c.llueve ? ['🌧️', t('Día de lluvia: planes bajo techo')] : c.ventoso ? ['💨', t('Día de viento: busca abrigo')] : c.calma && (c.ola ?? 0) < .5 ? ['🌊', t('Mar en calma: día de agua')] : [c.code <= 1 ? '☀️' : c.code === 2 ? '🌤️' : '⛅', t('Buen día para salir')];
  return `<div class="plHoy"><span class="plIco">${ico}</span><div><b>${tit}</b><span>${A.WMO(c.code)} · ${c.temp}° · ${viento}${mar}${agua} · ${t('lluvia')} ${c.lluvia}%</span></div></div>`;
}

function dondeTxt(a, c) {
  if (a.donde !== 'costa') return tx(a.donde);
  if (c.calma) return t('Toda la isla: hoy no hay viento');
  const zona = ZONA[c.mejor];
  const playas = PLAYAS.filter(p => dif(c.dir, ABRE[p.abierta]) >= 110).sort((x, y) => (y.zona === zona) - (x.zona === zona)).slice(0, 3).map(p => p.nombre);
  return `<button class="plZona" data-zona="${zona}">${t('Costa ' + zona)} ↗</button>${playas.length ? ' · ' + esc(playas.join(', ')) : ''}`;
}

function tarjeta(a, c, [nivel, motivo]) {
  const mes = new Date(c.fecha + 'T12:00').getMonth() + 1;
  const fuera = a.meses && (mes < a.meses[0] || mes > a.meses[1]);
  const etq = ['<em class="no">' + t('Hoy no') + '</em>', '<em class="meh">' + t('Se puede') + '</em>', '<em class="si">' + t('Ideal') + '</em>'][nivel];
  const donde = dondeTxt(a, c);
  return `<div class="plAct n${nivel}">
    <div class="plCab"><span class="plIco">${a.ico}</span><div><b>${esc(tx(a.n))}</b><span>${esc(tx(a.d))}</span></div>${etq}</div>
    ${motivo ? `<p class="plMot">${esc(motivo)}</p>` : ''}
    ${nivel && donde ? `<p class="plDonde">📍 ${donde}</p>` : ''}
    ${nivel && fuera ? `<p class="plMot">${t('Fuera de temporada: llama antes, muchas empresas cierran.')}</p>` : ''}
    ${nivel && a.busca ? `<a class="plLink" href="${gmaps(a.busca + ' Menorca')}" target="_blank" rel="noopener">${t(a.boton || 'Buscar empresas')} ↗</a>` : ''}
  </div>`;
}

function filaMal(p) {
  const n = tx(p.n);
  return `<a class="row plMal" href="${gmaps(p.q || n + ' Menorca')}" target="_blank" rel="noopener"><span class="plIco">${p.tipo === 'techo' ? '🏛️' : '🌳'}</span><div><b>${esc(n)}</b><span>${esc(tx(p.d))}</span></div><div class="r">${esc(tx(p.z))}<br><small>${t('Horario')} ↗</small></div></a>`;
}

window.pintarPlanes = function () {
  const box = $('#planes'); const c0 = condiciones(0);
  if (!c0) { box.innerHTML = `<p class="note">${t('Cargando…')}</p>`; return; }
  const dias = A.wx.daily.time;
  $('#plDias').innerHTML = dias.map((f, i) => { const c = condiciones(i); return `<button class="day ${i === dia ? 'on' : ''}" data-pd="${i}"><b>${A.nomDia(f, i)}</b><span class="sc">${c.llueve ? '🌧️' : c.ventoso ? '💨' : c.calma && (c.ola ?? 0) < .5 ? '🌊' : c.code <= 1 ? '☀️' : c.code === 2 ? '🌤️' : '⛅'}</span><small>${c.temp}°<br>${c.viento} km/h</small></button>`; }).join('');
  const c = condiciones(dia);
  const acts = ACTIVIDADES.map(a => [a, valora(a, c)]).sort((x, y) => y[1][0] - x[1][0]);
  const si = acts.filter(x => x[1][0] > 0), no = acts.filter(x => x[1][0] === 0);
  const malPrimero = c.llueve || c.ventoso || si.length < 3;
  const techo = MAL_TIEMPO.filter(p => p.tipo === 'techo'), abrigo = MAL_TIEMPO.filter(p => p.tipo === 'abrigo');
  const bloqueMal = `<div class="sec" id="plMal"><h3>${t('Si hace mal tiempo')}</h3><small>${t('Toca para ver horario')}</small></div>
    <h4 class="plSub">🏛️ ${t('Bajo techo')}</h4><div class="list">${techo.map(filaMal).join('')}</div>
    <h4 class="plSub">🌳 ${t('Excursiones al abrigo del viento')}</h4><div class="list">${(c.llueve ? abrigo.slice().reverse() : abrigo).map(filaMal).join('')}</div>`;
  const bloqueSi = `<div class="sec"><h3>${t('Actividades')}</h3><small>${t('Según la previsión')}</small></div>
    <div class="list">${si.map(([a, v]) => tarjeta(a, c, v)).join('') || `<p class="note">${t('Hoy el tiempo no acompaña para actividades al aire libre.')}</p>`}</div>
    ${no.length ? `<details class="plNo"><summary>${t('Hoy no conviene')} (${no.length})</summary><div class="list">${no.map(([a, v]) => tarjeta(a, c, v)).join('')}</div></details>` : ''}`;
  box.innerHTML = resumen(c) + (malPrimero ? bloqueMal + bloqueSi : bloqueSi + bloqueMal) +
    `<p class="note">${t('Las notas usan la media de viento de 10 a 18 h, las olas máximas y la probabilidad de lluvia. Los horarios cambian según la temporada: compruébalos antes de ir.')}</p>`;
};

$('#plDias').addEventListener('click', e => { const b = e.target.closest('[data-pd]'); if (b) { dia = +b.dataset.pd; pintarPlanes(); } });
$('#planes').addEventListener('click', e => { const b = e.target.closest('[data-zona]'); if (b) A.elegirZona(b.dataset.zona); });
}
