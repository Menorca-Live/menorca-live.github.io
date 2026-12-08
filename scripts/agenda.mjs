// Agenda de Menorca -> agenda.json (la usa el mini calendario de Planes)
// Fuente: ocioenmenorca.com (permite la lectura automática en su robots.txt y recoge
// también los actos de los ayuntamientos). De cada acto solo se guardan los datos básicos:
// nombre, fecha, hora, lugar, pueblo y tipo, y el enlace a la ficha original.
import fs from 'node:fs';

const BASE = 'https://ocioenmenorca.com';
const UA = 'menorca-live.github.io (github.com/Menorca-Live/menorca-live.github.io)';
const DIAS = 31;              // cuántos días hacia delante se guardan
const PAGINAS = 3, POR_PAG = 50;
const espera = ms => new Promise(r => setTimeout(r, ms));

const PUEBLOS = [
  ['Maó', /\bma[oó]\b|mah[oó]n|llucma[cç]anes/i, [39.8885, 4.2650]],
  ['Ciutadella', /ciutadella|cala en bosch|cala'n bosch|son xoriguer/i, [40.0012, 3.8410]],
  ['Alaior', /alaior|son bou|cala en porter|cala'n porter/i, [39.9300, 4.1400]],
  ['Es Castell', /es castell|villacarlos/i, [39.8770, 4.2900]],
  ['Sant Lluís', /sant llu[ií]s|san luis|binib[eè]quer|punta prima/i, [39.8500, 4.2580]],
  ['Es Mercadal', /mercadal|monte toro|monte? toro/i, [39.9900, 4.0930]],
  ['Fornells', /fornells/i, [40.0560, 4.1320]],
  ['Ferreries', /ferreries|ferrer[ií]as/i, [39.9830, 4.0110]],
  ['Es Migjorn Gran', /migjorn/i, [39.9450, 4.0500]],
  ['Sant Climent', /sant climent/i, [39.8700, 4.2200]],
  ['Arenal d\'en Castell', /arenal d.en castell/i, [40.0170, 4.1800]],
];
// Tipo de acto según palabras clave (primera coincidencia)
const TIPOS = [
  ['tradición', 'church', /bel[eé]n|belenes|pessebre|sibil|cant de la|missa|iglesia|esglési/i],
  ['mercado', 'shopping-basket', /mercat|mercado|fira\b|feria|mostra/i],
  ['infantil', 'baby', /infantil|nens|niñ[oa]s|contes|cuentos|familia|titelles|títeres|pap[aá] noel|pare noel|paje|patge|embajadora|reyes magos|majestades/i],
  ['música', 'music', /concierto|concert|m[uú]sica|musical|banda|coral|coro\b|dj\b|jazz|orquesta|orquestra|vermut/i],
  ['teatro', 'drama', /teatre|teatro|danza|dansa|mon[oò]leg|mon[oó]logo|esc[eè]nic|espect[aá]cul/i],
  ['cine', 'film', /cine\b|cinema|pel[·.]?l[ií]cula|proyecci[oó]n|projecci[oó]/i],
  ['deporte', 'trophy', /cursa|carrera|trail|marat[oó]|torneo|torneig|campeonato|regata|gimnasia|bike|btt/i],
  ['exposición', 'palette', /exposici|exposició|muestra de arte|pintura|fotograf/i],
  ['charla', 'book-open', /charla|xerrada|confer[eè]ncia|presentaci[oó]n del libro|presentació|lectura|tertulia|club de lectura|recital/i],
  ['taller', 'hammer', /taller|workshop|curso|curs\b/i],
  ['fiesta', 'party-popper', /festa|fiesta|fiestas|carnaval|nochevieja|cap d.any|reyes|reis|cabalgata|cavalcada|nadal|navidad/i],
  ['gastronomía', 'utensils', /gastron|degustaci|tast|cata\b|cena|sopar|ruta de tapas/i],
];

const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
const limite = new Date(hoy.getTime() + DIAS * 864e5);
const dia = d => d.toISOString().slice(0, 10);
const limpiar = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

async function pedir(url, json) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (r.ok) return json ? r.json() : r.text();
      if (r.status === 404 || r.status === 400) return null;
    } catch {}
    await espera(2000 * (i + 1));
  }
  return null;
}

// Lo ya leído otros días no se vuelve a pedir (solo si la ficha ha cambiado)
let ant = {};
const CACHE = 'scripts/agenda-leidos.json';
try { ant = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch {}

const lista = [];
for (let p = 1; p <= PAGINAS; p++) {
  const l = await pedir(`${BASE}/wp-json/wp/v2/mec-events?per_page=${POR_PAG}&page=${p}&_fields=id,link,modified,title`, true);
  if (!Array.isArray(l) || !l.length) break;
  lista.push(...l);
  if (l.length < POR_PAG) break;
}
if (!lista.length) { console.log('::error::No se ha podido leer la agenda.'); process.exit(1); }

function evento(html) {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    const todos = [].concat(j['@graph'] || j);
    const e = todos.find(x => x && x['@type'] === 'Event' && x.startDate);
    if (e) return e;
  }
  return null;
}

const leidos = {};
let nuevos = 0;
for (const it of lista) {
  const prev = ant[it.id];
  if (prev && prev.mod === it.modified) { leidos[it.id] = prev; continue; }
  // Fichas antiguas que ya habían pasado: no hace falta volver a leerlas
  if (prev && prev.fin && prev.fin < dia(hoy)) { leidos[it.id] = prev; continue; }
  await espera(400);
  const html = await pedir(it.link);
  nuevos++;
  const e = html && evento(html);
  if (!e) { leidos[it.id] = { mod: it.modified, fin: '0000' }; continue; }
  const texto = [e.name, e.description, e.location?.name, e.location?.address?.addressLocality, e.organizer?.name, it.link].map(limpiar).join(' · ');
  // El pueblo se busca primero en el lugar, luego en el título y por último en el resto del texto
  const pueblo = [limpiar(e.location?.name) + ' ' + limpiar(e.location?.address?.addressLocality), limpiar(e.name), texto]
    .reduce((p, s) => p || PUEBLOS.find(([, re]) => re.test(s)), null);
  const tipo = TIPOS.find(([, , re]) => re.test(e.name)) || TIPOS.find(([, , re]) => re.test(texto));
  const lugar = limpiar(e.location?.name);
  const ini = String(e.startDate), fin = String(e.endDate || e.startDate);
  leidos[it.id] = {
    mod: it.modified,
    n: limpiar(e.name),
    ini: ini.slice(0, 10), fin: fin.slice(0, 10),
    h: /T(\d\d:\d\d)/.exec(ini)?.[1] !== '00:00' ? /T(\d\d:\d\d)/.exec(ini)?.[1] : undefined,
    lugar: lugar && !/^menorca$/i.test(lugar) ? lugar : undefined,
    pueblo: pueblo?.[0], ll: pueblo?.[2],
    tipo: tipo?.[0] || 'otros', ico: tipo?.[1] || 'calendar-days',
    url: it.link,
  };
}

// Próximos actos: los que acaban hoy o después y empiezan antes del límite
const hoyS = dia(hoy), limS = dia(limite);
const vistos = new Set();
const actos = Object.values(leidos)
  .filter(a => a.n && a.fin >= hoyS && a.ini <= limS)
  .filter(a => { const k = (a.ini + a.n).toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; })
  .sort((a, b) => (a.ini + (a.h || '99')).localeCompare(b.ini + (b.h || '99')))
  .map(({ mod, ...a }) => a);

fs.writeFileSync('agenda.json', JSON.stringify({ actualizado: new Date().toISOString(), fuente: 'ocioenmenorca.com', actos }));
fs.writeFileSync(CACHE, JSON.stringify(leidos));
console.log(`agenda: ${actos.length} actos próximos (${nuevos} fichas leídas hoy, ${lista.length} en la lista)`);
