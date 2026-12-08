// Galería: fotos seleccionadas (data.js, con permiso del autor) y últimas publicaciones con #menorcalive (instagram.json)
{
const A = window.APP, $ = A.$, esc = A.esc, t = A.t;
const TAG = 'https://www.instagram.com/explore/tags/menorcalive/';
let modo = 'sel', ultimas = null;

const vacio = (titulo, texto) => `<div class="galVacio"><b>${titulo}</b>${texto}<br><br><a class="btn igBtn" style="display:inline-flex" href="${TAG}" target="_blank" rel="noopener">${t('Ver')} #menorcalive ↗</a></div>`;

function seleccionadas() {
  const fotos = A.todasFotos().filter(f => f.id[0] === 'd');
  if (!fotos.length) return vacio(t('Muy pronto, las mejores fotos'), t('Aquí saldrán las fotos elegidas de #menorcalive, con el nombre de su autor.'));
  return `<div class="gal">${fotos.slice().reverse().map(f => `<button data-foto="${esc(f.id)}"><img src="${esc(f.src)}" alt="${esc(f.titulo)}" loading="lazy"><small>${A.autorDe(f) ? '@' + esc(A.autorDe(f)) : esc(f.titulo)}</small></button>`).join('')}</div>`;
}

async function cargarUltimas() {
  if (ultimas) return ultimas;
  try { ultimas = await fetch('instagram.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null); } catch { ultimas = null; }
  return ultimas;
}
async function ultimasHtml() {
  const j = await cargarUltimas(), items = (j && j.items) || [];
  if (!items.length) return vacio(t('Últimas etiquetadas'), t('Abre Instagram para ver las publicaciones más recientes con #menorcalive.'));
  return `<div class="gal">${items.map(p => `<a href="${esc(p.permalink)}" target="_blank" rel="noopener"><img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()">${p.video ? '<span class="vid">▶</span>' : ''}</a>`).join('')}</div>
    <p class="note">${t('Actualizado')}: ${new Date(j.actualizado).toLocaleString(LANG, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${t('Toca una foto para verla en Instagram.')}</p>`;
}

window.pintarGaleria = async function () {
  const box = $('#galeria');
  document.querySelectorAll('#galSeg button').forEach(b => b.classList.toggle('on', b.dataset.g === modo));
  if (modo === 'sel') { box.innerHTML = seleccionadas(); return; }
  box.innerHTML = `<p class="note">${t('Cargando…')}</p>`;
  const h = await ultimasHtml(); if (modo === 'ult') box.innerHTML = h;
};
$('#galSeg').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { modo = b.dataset.g; pintarGaleria(); } });
}
