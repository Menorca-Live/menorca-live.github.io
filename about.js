// Acerca de: versión, novedades, privacidad y créditos.
// AL PUBLICAR UNA VERSIÓN NUEVA: sube VERSION y añade una entrada arriba en NOVEDADES.
{
const A = window.APP, t = A.t, LANG = window.LANG;
const VERSION = '1.1.0', FECHA = '2026-12-08';
const tx = v => typeof v === 'string' ? v : (v[LANG] || v[LANG === 'ca' ? 'es' : 'en'] || v.es);
const NOVEDADES = [
  { v: '1.1.0', f: '2026-12-08', es: ['Pestaña Planes: snorkel, paddle surf, kayak, caballo, parapente y más, según la previsión de cada día.', 'Planes para cuando hace mal tiempo: museos, catas y excursiones al abrigo del viento.', 'Acerca de, novedades y privacidad.', 'El mapa de Windy solo se carga si lo pides.'],
    en: ['Plans tab: snorkelling, paddleboarding, kayaking, horse riding, paragliding and more, based on each day\'s forecast.', 'Bad-weather plans: museums, tastings and outings sheltered from the wind.', 'About, what\'s new and privacy.', 'The Windy map only loads when you ask for it.'] },
  { v: '1.0.0', f: '2026-12-08', es: ['Primera versión: webcams por zonas, nota del atardecer y el amanecer, viento y olas, avisos AEMET, radar de lluvia, planificador de viaje, galería #menorcalive y APK para Android.'],
    en: ['First release: webcams by area, sunset and sunrise rating, wind and waves, AEMET warnings, rain radar, trip planner, #menorcalive gallery and Android APK.'] },
];
const PRIV = {
  es: `<p>Menorca live no usa cookies propias, no tiene publicidad, no tiene cuentas de usuario y no mide visitas. Por eso no te pedimos aceptar cookies.</p>
  <h4>Qué se guarda en tu móvil</h4>
  <ul><li>El idioma, tu pueblo de salida y las fechas de tu viaje, para recordarlos la próxima vez.</li><li>Las fotos que añades con «+ Foto»: se quedan en tu móvil, no se suben a ningún sitio.</li></ul>
  <p>Se guarda en el almacenamiento del navegador (no son cookies) y lo puedes borrar desde los ajustes del navegador o de la app.</p>
  <h4>Tu ubicación</h4>
  <p>Solo se usa si tocas «Mi ubicación», para calcular cuánto tardas. Las coordenadas se envían al servicio de rutas (OSRM) para hacer el cálculo y no se guardan en ningún servidor nuestro.</p>
  <h4>Servicios externos</h4>
  <p>Para funcionar, la app carga datos de otros servicios. Al hacerlo, tu navegador les envía tu dirección IP, como en cualquier web:</p>
  <ul><li>Tiempo y mar: Open-Meteo. Avisos: AEMET vía Meteoalarm. Radar: RainViewer.</li><li>Mapa: Esri y OpenStreetMap. Rutas: OSRM.</li><li>Webcams: Avista Baleares y Visiona · ConectaBalear.</li><li>Tipografías: Google Fonts. Librerías: cdnjs (Cloudflare).</li><li>Fotos de #menorcalive: Instagram.</li><li>La web está alojada en GitHub Pages.</li><li>El mapa de Windy solo se carga si lo pides, y Windy puede usar sus propias cookies.</li></ul>
  <h4>Avisos de cielos espectaculares</h4>
  <p>Si los activas, el navegador te pide permiso para las notificaciones. Las calcula tu propio móvil; no guardamos ningún dato tuyo.</p>`,
  en: `<p>Menorca live uses no cookies of its own, has no ads, no user accounts and no visitor tracking. That's why you're not asked to accept cookies.</p>
  <h4>What is stored on your phone</h4>
  <ul><li>Your language, home town and trip dates, so they're remembered next time.</li><li>Photos you add with "+ Photo": they stay on your phone and are not uploaded.</li></ul>
  <p>This uses the browser's storage (not cookies), and you can clear it in your browser or app settings.</p>
  <h4>Your location</h4>
  <p>Only used if you tap "My location", to work out travel time. The coordinates are sent to the routing service (OSRM) for the calculation and are not stored on any server of ours.</p>
  <h4>External services</h4>
  <p>The app loads data from other services. As with any website, your browser sends them your IP address:</p>
  <ul><li>Weather and sea: Open-Meteo. Warnings: AEMET via Meteoalarm. Radar: RainViewer.</li><li>Map: Esri and OpenStreetMap. Routes: OSRM.</li><li>Webcams: Avista Baleares and Visiona · ConectaBalear.</li><li>Fonts: Google Fonts. Libraries: cdnjs (Cloudflare).</li><li>#menorcalive photos: Instagram.</li><li>The site is hosted on GitHub Pages.</li><li>The Windy map only loads if you ask, and Windy may use its own cookies.</li></ul>
  <h4>Spectacular sky alerts</h4>
  <p>If you turn them on, your browser asks for notification permission. They are worked out on your own phone; we store no data about you.</p>`,
};
const fecha = f => new Date(f + 'T12:00').toLocaleDateString(LANG, { day: 'numeric', month: 'long', year: 'numeric' });

function abrir() {
  const html = `<div class="about">
    <div class="ver"><svg viewBox="0 0 1000 680"><use href="#isla"/></svg><div><b>Menorca live</b>${t('Versión')} ${VERSION} · ${fecha(FECHA)}</div></div>
    <p>${t('Webcams en directo, nota del atardecer y viento para saber dónde ir hoy en Menorca.')}</p>
    <h3>${t('Novedades')}</h3>
    ${NOVEDADES.map(n => `<h4>${n.v} · ${fecha(n.f)}</h4><ul>${tx(n).map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}
    <h3>${t('Privacidad y cookies')}</h3>
    ${tx(PRIV)}
    <p><a href="privacidad.html" target="_blank" rel="noopener">privacidad.html ↗</a></p>
    <h3>${t('Contacto')}</h3>
    <p>Instagram: <a href="https://www.instagram.com/menorcalive/" target="_blank" rel="noopener">@menorcalive</a></p>
    <p style="opacity:.7;font-size:13px">${t('Los datos del tiempo son previsiones: antes de meterte en el mar o en la montaña, mira los avisos oficiales.')}</p>
  </div>`;
  A.abrirModal(t('Acerca de'), html);
}
document.getElementById('info').onclick = abrir;
document.getElementById('info').setAttribute('aria-label', t('Acerca de'));
window.VERSION_APP = VERSION;
}
