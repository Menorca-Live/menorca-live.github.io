# Seguridad · Security

## Avisar de un fallo de seguridad

Si encuentras un fallo de seguridad en Menorca live, **no abras una incidencia pública**. Avísanos de forma privada:

- Desde GitHub: pestaña **Security → Report a vulnerability** de este repositorio.
- O por correo: menorcalive@gmail.com

Cuéntanos qué has encontrado y cómo reproducirlo. Te responderemos lo antes posible.

## Reporting a vulnerability

If you find a security issue in Menorca live, **please don't open a public issue**. Report it privately:

- On GitHub: **Security → Report a vulnerability** in this repository.
- Or by email: menorcalive@gmail.com

Tell us what you found and how to reproduce it. We'll reply as soon as we can.

## Qué hay · What's in place

- Web estática en GitHub Pages: HTTPS obligatorio y HSTS. Sin servidor propio, sin cuentas de usuario y sin cookies.
- Content Security Policy en `index.html`, sin código en línea.
- Librerías externas con versión fija y comprobación de integridad (SRI).
- Secretos solo en GitHub Secrets; escaneo de secretos y protección al subir activados.
- Dependabot (alertas, parches de seguridad y versiones de las acciones) y CodeQL.
- Comprobación automática en cada subida (`scripts/comprobar.mjs`).
