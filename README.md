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

Datos: Open-Meteo, AEMET (vía Meteoalarm), RainViewer, OSRM/OpenStreetMap, Esri, Windy, SunsetWx. Webcams: Avista Baleares y Visiona · ConectaBalear.
