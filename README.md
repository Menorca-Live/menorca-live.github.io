# Menorca live

App web instalable (PWA) para saber dónde ir en Menorca: webcams en directo por zonas, atardeceres y amaneceres con nota por mirador, dirección del sol, tiempo de viaje en coche y a pie, luna y Vía Láctea, viento, olas y radar de lluvia, avisos de AEMET, planificador de viaje y 6 idiomas.

- Contenido (cámaras, miradores, playas, fotos): `data.js`
- Textos e idiomas: `i18n.js`
- Avisos AEMET: `scripts/avisos.mjs`, que ejecuta cada 30 min `.github/workflows/avisos.yml`
- Probar en local: `node serve.js` y abrir http://localhost:5173

## App para Android (APK)

**Descargar:** https://github.com/Menorca-Live/menorca-live.github.io/releases/latest/download/menorca-live.apk

La APK se crea sola en GitHub (`.github/workflows/apk.yml`, con Bubblewrap) cada vez que cambian `android/`, el manifiesto o los iconos, o a mano desde *Actions → APK Android → Run workflow*. Es la web dentro de una app (Trusted Web Activity): los cambios de la web salen en la app sin volver a instalarla. El `.aab` de cada versión sirve para subirla a Google Play.

Necesita dos secretos en *Settings → Secrets and variables → Actions*: `ANDROID_KEYSTORE_B64` (la clave de firma en base64) y `ANDROID_KS_PASS` (su contraseña). **Guarda una copia de la clave**: sin ella no se pueden publicar actualizaciones de la app.

## Galería de Instagram

Las últimas fotos con #menorcalive (`instagram.json`) las trae `scripts/instagram.mjs` cada hora si existen los secretos `IG_TOKEN` e `IG_USER_ID` (API de Instagram, cuenta profesional).

La agenda de Planes (`agenda.js`) lee `agenda.json`, que el flujo **Agenda** (`scripts/agenda.mjs`) prepara dos veces al día con los actos de los próximos 31 días de ocioenmenorca.com (solo nombre, fecha, lugar, pueblo y tipo, más el enlace a la ficha original). Tenimpla y las webs de los ayuntamientos no se leen de forma automática porque su robots.txt no lo permite.

La previsión (`tiempo.js`) se guarda una hora en el móvil. Si Open-Meteo no responde, la app usa `tiempo.json`, una copia que el flujo **Tiempo** (`scripts/tiempo.mjs`) prepara cada 3 horas desde Open-Meteo o, si falla, desde MET Noruega (sin olas: MET no cubre el Mediterráneo).

El mismo flujo genera `widget.json`: los próximos amaneceres y atardeceres con la mejor nota y el mejor mirador, calculados igual que en la app (`medias()` y `nota()` están en `tiempo.js`). Lo usa el widget del sol de Android (`android/widget/`), que los flujos **APK Android** y **APK Android Beta** añaden al proyecto de Bubblewrap.

Los vídeos de la galería se copian a `ig/` (los 12 más recientes, reducidos a 720 px con ffmpeg).

Los puntos del mapa (`lugares.js`) salen del mapa público de Google My Maps: el flujo **Mapa** (`.github/workflows/lugares.yml`) lo descarga cada día a las 5:23 UTC y ejecuta `scripts/lugares.mjs`. Solo se leen las carpetas *Playas*, *Monumentos y lugares de interés*, *Faros* y *Camí de Cavalls*; los puntos que empiezan por «Parking» se usan como aparcamiento del sitio más cercano. Para actualizar al momento: Actions → Mapa → Run workflow.

Datos: Open-Meteo, AEMET (vía Meteoalarm), RainViewer, OSRM/OpenStreetMap, Esri, Windy, SunsetWx. Webcams: Avista Baleares y Visiona · ConectaBalear.

## Servicios del mapa

En el panel de capas, el grupo **Servicios** (farmacias, supermercados, salud, policía, transporte, lavanderías y tiendas) lee `servicios-datos.js`, que sale de OpenStreetMap (ODbL). No lo actualiza ningún bot: para ponerlo al día, `node scripts/servicios.mjs` y revisa el resultado antes de publicar.

## Comprobaciones automáticas

En cada subida a `main` y en cada pull request, el flujo **Comprobar** (`.github/workflows/comprobar.yml`) ejecuta `scripts/comprobar.mjs`: sintaxis de los scripts, JSON válidos, los 6 idiomas de cada fila de `i18n.js`, que existan los archivos de la carcasa de `sw.js` y que no se haya subido la firma del APK. En local: `node scripts/comprobar.mjs`.

Dependabot (`.github/dependabot.yml`) revisa cada mes las versiones de las acciones de GitHub.
