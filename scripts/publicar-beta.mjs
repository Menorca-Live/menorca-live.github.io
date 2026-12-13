// Publica la app en la BETA de pruebas: https://menorca-live.github.io/beta/ (repositorio Menorca-Live/beta).
// Uso (desde la carpeta del proyecto):  node scripts/publicar-beta.mjs
//
// Copia el código tal como está en la carpeta (también lo que aún no tiene commit) y lo sube al repositorio beta.
// No toca la web final. El código es el mismo: entorno.js detecta que está en /beta/ y lee los datos de la web final.
// Cambios solo en la copia de la beta:
//   · manifest.json con nombre «Menorca live Beta», iconos con la franja BETA (media/beta/) e id propio;
//   · index.html con <meta name="robots" content="noindex"> (que no salga en Google) y el icono de Apple beta;
//   · lugares.js se lee de la web final.
// No se copian: flujos y scripts de GitHub, Android, datos de los bots (tiempo, avisos, agenda, Instagram), docs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';

const REPO = 'https://github.com/Menorca-Live/beta.git';
const sh = (c, o = {}) => execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...o }).trim();

// 1. Antes de nada, las comprobaciones de siempre
if (spawnSync(process.execPath, ['scripts/comprobar.mjs'], { stdio: 'inherit' }).status !== 0) { console.error('Hay errores: no se publica la beta.'); process.exit(1); }

// 2. Archivos de la app
const FUERA = /^(\.github|scripts|android|android-beta|\.well-known|ig|firma-android|node_modules)\/|^(tiempo|avisos|agenda|instagram|widget)\.json$|^[A-Z]+\.md$|^serve\.js$|^\.gitignore$|\.keystore$|\.jks$/i;
const archivos = sh('git ls-files -co --exclude-standard').split('\n').filter(f => f && !FUERA.test(f) && fs.existsSync(f));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'menorca-beta-'));
for (const f of archivos) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.copyFileSync(f, path.join(dir, f)); }

// 3. lugares.js: la beta lee el de la web final (los enlaces de las fotos caducan y allí los renueva el bot). Aquí va una copia por si se prueba en local
sh('git fetch -q origin');
fs.writeFileSync(path.join(dir, 'lugares.js'), sh('git show origin/main:lugares.js', { maxBuffer: 64 << 20 }) + '\n');

// 4. manifest de la beta
const man = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
Object.assign(man, {
  id: '/beta/', name: 'Menorca live Beta', short_name: 'ML Beta',
  description: 'Versión de pruebas de Menorca live',
  icons: [
    { src: 'media/beta/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'media/beta/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'media/beta/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
});
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(man, null, 2) + '\n');

// 5. index.html de la beta
let html = fs.readFileSync('index.html', 'utf8');
const cambia = (a, b) => { if (!html.includes(a)) throw new Error('No encuentro en index.html: ' + a); html = html.replace(a, b); };
cambia('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">');
cambia('href="media/apple-touch-icon.png"', 'href="media/beta/apple-touch-icon.png"');
cambia('<title>Menorca en directo</title>', '<title>Menorca live Beta</title>');
cambia('<script src="lugares.js"></script>', '<script src="/lugares.js"></script>');
// Lo que se prueba solo en la beta se añade aquí (con cambia(...)) y se quita cuando pasa a la final.
fs.writeFileSync(path.join(dir, 'index.html'), html);
const sw = fs.readFileSync('sw.js', 'utf8'), sw2 = sw.replace("'lugares.js'", "'/lugares.js'");
if (sw === sw2) throw new Error('No encuentro lugares.js en el SHELL de sw.js');
fs.writeFileSync(path.join(dir, 'sw.js'), sw2);
fs.writeFileSync(path.join(dir, 'README.md'), '# Menorca live · Beta\n\nVersión de pruebas de https://menorca-live.github.io, publicada en https://menorca-live.github.io/beta/.\n\nNo se edita aquí: se publica desde el repositorio principal con `node scripts/publicar-beta.mjs`.\n');

// Con «--probar <carpeta>» solo se prepara la copia, sin subir nada
const iP = process.argv.indexOf('--probar');
if (iP > 0) { fs.cpSync(dir, process.argv[iP + 1], { recursive: true }); fs.rmSync(dir, { recursive: true, force: true }); console.log('Copia de prueba en ' + process.argv[iP + 1]); process.exit(0); }

// 6. Subir (se sustituye todo: la beta no guarda historial propio)
const commit = sh('git rev-parse --short HEAD'), cambios = sh('git status --porcelain').split('\n').filter(Boolean).length;
const msg = `Beta desde ${commit}${cambios ? ` + ${cambios} archivos sin commit` : ''} (${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC)`;
const g = c => sh(c, { cwd: dir });
g('git init -q -b main');
g('git config user.name "beta-bot"'); g('git config user.email "beta-bot@users.noreply.github.com"');
g('git add -A'); g(`git commit -q -m "${msg}"`);
execSync(`git push -q -f ${REPO} main`, { cwd: dir, stdio: 'inherit' });
fs.rmSync(dir, { recursive: true, force: true });
console.log(`Beta publicada: ${msg}\nhttps://menorca-live.github.io/beta/ (GitHub Pages tarda 1–2 minutos)`);
