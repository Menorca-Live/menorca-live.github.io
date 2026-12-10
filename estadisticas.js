// Estadísticas de visitas con GoatCounter (goatcounter.com): sin cookies y sin guardar la IP.
// Solo cuenta una visita al abrir la app (página, navegador, tamaño de pantalla, país y web de origen).
// No cuenta en localhost ni abriendo el archivo en local (lo hace el propio script de GoatCounter).
//
// CÓMO ACTIVARLO: pon en CODIGO el nombre de la cuenta de goatcounter.com (lo que va delante de .goatcounter.com)
// y añade https://CODIGO.goatcounter.com a connect-src en la CSP de index.html. Vacío = no se carga nada.
{
const CODIGO = 'menorcalive';   // panel: https://menorcalive.goatcounter.com
const SCRIPT = 'https://gc.zgo.at/count.v5.js';   // versión fija; si se cambia, hay que recalcular INTEGRIDAD
const INTEGRIDAD = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';

if (CODIGO) {
  const s = document.createElement('script');
  s.async = true;
  s.src = SCRIPT;
  s.integrity = INTEGRIDAD;
  s.crossOrigin = 'anonymous';
  s.dataset.goatcounter = `https://${CODIGO}.goatcounter.com/count`;
  // La ruta se cuenta sin parámetros (?compartido=…, ?v=…) para no partir las visitas
  s.dataset.goatcounterSettings = JSON.stringify({ path: location.pathname, no_events: true });
  document.head.appendChild(s);
}
}
