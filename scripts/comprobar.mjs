// Comprobaciones rápidas antes de publicar (las ejecuta el flujo "Comprobar" en cada subida; en local: node scripts/comprobar.mjs)
//   1. Ningún .js / .mjs tiene errores de sintaxis.
//   2. Los .json se pueden leer.
//   3. Cada fila de i18n.js tiene los 6 idiomas y ninguno está vacío.
//   4. Los archivos de la "carcasa" de sw.js (SHELL) existen.
//   5. No se ha subido nada de la firma del APK (firma-android/, *.keystore, *.jks).
// Avisos que no paran la comprobación: filas repetidas en i18n.js y textos t('…') sin traducir.
import fs from 'node:fs';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const errores = [], avisos = [];
const raiz = fs.readdirSync('.');

// 1. Sintaxis
const js = [...raiz.filter(f => f.endsWith('.js')), ...fs.readdirSync('scripts').filter(f => f.endsWith('.mjs')).map(f => 'scripts/' + f)];
for (const f of js) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) errores.push(`${f}: error de sintaxis\n${r.stderr.trim().split('\n').slice(0, 5).join('\n')}`);
}

// 2. JSON
const json = [...raiz.filter(f => f.endsWith('.json')), 'android/twa-manifest.json', 'scripts/agenda-leidos.json'].filter(f => fs.existsSync(f));
for (const f of json) { try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { errores.push(`${f}: JSON no válido (${e.message})`); } }

// 3. Traducciones
const i18n = fs.readFileSync('i18n.js', 'utf8');
const ini = i18n.indexOf('const R = ['), fin = i18n.indexOf('\n];', ini);
let filas = [];
if (ini < 0 || fin < 0) errores.push('i18n.js: no encuentro la lista R');
else {
  try { filas = vm.runInNewContext(i18n.slice(ini + 10, fin + 2)); } catch (e) { errores.push(`i18n.js: no se puede leer la lista (${e.message})`); }
  const vistas = new Set();
  filas.forEach((f, i) => {
    if (!Array.isArray(f) || f.length !== 6) errores.push(`i18n.js: la fila ${i + 1} («${String(f?.[0]).slice(0, 50)}») tiene ${f?.length} idiomas, deben ser 6`);
    else if (f.some(x => typeof x !== 'string' || !x.trim())) errores.push(`i18n.js: la fila «${f[0].slice(0, 50)}» tiene un idioma vacío`);
    if (vistas.has(f?.[0])) avisos.push(`i18n.js: fila repetida «${String(f[0]).slice(0, 50)}»`);
    vistas.add(f?.[0]);
  });
  // Textos fijos t('…') sin fila (solo los literales; los que se montan con variables no se pueden comprobar)
  const claves = new Set(filas.map(f => f?.[0]));
  for (const f of raiz.filter(f => f.endsWith('.js') && f !== 'i18n.js' && f !== 'lugares.js')) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/\bt\('((?:[^'\\]|\\.)+)'\)/g)) {
      const k = m[1].replace(/\\'/g, "'");
      if (!claves.has(k)) avisos.push(`${f}: sin traducir «${k.slice(0, 60)}»`);
    }
  }
}

// 4. Carcasa del service worker
const sw = fs.readFileSync('sw.js', 'utf8').match(/SHELL\s*=\s*\[([^\]]*)\]/);
if (!sw) errores.push('sw.js: no encuentro SHELL');
else for (const f of sw[1].match(/'([^']+)'/g).map(x => x.slice(1, -1))) {
  if (f !== './' && !fs.existsSync(f)) errores.push(`sw.js: SHELL incluye «${f}», que no existe`);
}

// 4b. CSP: nada de código en línea (onclick="…", onerror="…", <script> sin src), porque la CSP de index.html lo bloquea
for (const f of [...raiz.filter(f => f.endsWith('.js') && f !== 'lugares.js'), 'index.html']) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\son(click|error|load|change|input|submit|focus|blur|key\w+|mouse\w+)=["\\]/g)) errores.push(`${f}: atributo on${m[1]}="…" en el HTML; la CSP lo bloquea (usa addEventListener)`);
  if (f.endsWith('.html') && /<script(?![^>]*\bsrc=)[^>]*>/i.test(src)) errores.push(`${f}: <script> en línea; la CSP lo bloquea (pásalo a un .js)`);
}
if (!/http-equiv="Content-Security-Policy"/.test(fs.readFileSync('index.html', 'utf8'))) errores.push('index.html: falta la CSP');

// 5. Firma del APK
const subidos = spawnSync('git', ['ls-files'], { encoding: 'utf8' }).stdout.split('\n');
const peligro = subidos.filter(f => /^firma-android\/|\.keystore$|\.jks$/i.test(f));
if (peligro.length) errores.push(`Archivos de firma en el repositorio: ${peligro.join(', ')}`);

console.log(`Comprobados: ${js.length} scripts, ${json.length} JSON, ${filas.length} textos traducidos.`);
avisos.forEach(a => console.log('::warning::' + a));
errores.forEach(e => console.log('::error::' + e.replace(/\n/g, '%0A')));
if (errores.length) { console.log(`\n${errores.length} error(es).`); process.exit(1); }
console.log('Todo correcto.');
