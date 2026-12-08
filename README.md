# Menorca live

App web instalable (PWA) para saber dónde ir en Menorca: webcams en directo por zonas, atardeceres y amaneceres con nota por mirador, dirección del sol, tiempo de viaje en coche y a pie, luna y Vía Láctea, viento, olas y radar de lluvia, avisos de AEMET, planificador de viaje y 6 idiomas.

- Contenido (cámaras, miradores, playas, fotos): `data.js`
- Textos e idiomas: `i18n.js`
- Avisos AEMET: `scripts/avisos.mjs`, que ejecuta cada 30 min `.github/workflows/avisos.yml`
- Probar en local: `node serve.js` y abrir http://localhost:5173

Datos: Open-Meteo, AEMET (vía Meteoalarm), RainViewer, OSRM/OpenStreetMap, Esri, Windy, SunsetWx. Webcams: Avista Baleares y Visiona · ConectaBalear.
