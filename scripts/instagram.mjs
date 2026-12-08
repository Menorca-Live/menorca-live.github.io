// Galería desde Instagram -> instagram.json + fotos copiadas en ig/
//   propias:     las publicaciones de @menorca.live (incluidas las colaboraciones)
//   etiquetadas: publicaciones públicas en las que han etiquetado a @menorca.live (y tú has aceptado la etiqueta)
// Necesita dos secretos en GitHub:
//   IG_TOKEN    token de larga duración (de "API setup with Instagram login" o de Facebook Login)
//   IG_USER_ID  id de la cuenta de Instagram
// Sin secretos no hace nada (la app enseña entonces el enlace a Instagram).
// Las fotos se descargan a ig/ para que la app no dependa de enlaces de Instagram que caducan.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
const { IG_TOKEN, IG_USER_ID } = process.env;
if (!IG_TOKEN || !IG_USER_ID) { console.log('Sin IG_TOKEN / IG_USER_ID: no se actualiza'); process.exit(0); }

// Token de Instagram Login (empieza por IG) -> graph.instagram.com · de Facebook Login (EAA…) -> graph.facebook.com
const API = process.env.IG_API || (IG_TOKEN.startsWith('IG') ? 'https://graph.instagram.com/v23.0' : 'https://graph.facebook.com/v23.0');
const MAX = 30, DIR = 'ig';

const get = async (p, params = {}) => {
  const u = new URL(API + p);
  Object.entries({ ...params, access_token: IG_TOKEN }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error((j.error && (j.error.message || JSON.stringify(j.error))) || r.status);
  return j;
};

// Los tokens de Instagram Login caducan a los 60 días si no se renuevan: se renueva en cada pasada
if (IG_TOKEN.startsWith('IG') && !process.env.IG_API) {
  try {
    const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${IG_TOKEN}`).then(x => x.json());
    if (r.expires_in) console.log('Token renovado: caduca en', Math.round(r.expires_in / 86400), 'días');
    if (r.access_token && r.access_token !== IG_TOKEN) console.log('::warning::Instagram ha dado un token nuevo; si la galería deja de actualizarse, pon el nuevo en el secreto IG_TOKEN.');
  } catch (e) { console.log('No se pudo renovar el token:', e.message); }
}

// Crédito: "📷 @autor" (o la primera @mención) en el texto de tus publicaciones
const creditoDe = txt => { const m = (txt || '').match(/📷\s*@([\w.]+)/) || (txt || '').match(/(?:^|\s)@([\w.]+)/); return m ? m[1] : null; };
const imagen = m => {
  const hijo = m.children?.data?.find(c => c.media_type === 'IMAGE') || m.children?.data?.[0];
  if (m.media_type === 'CAROUSEL_ALBUM') return hijo?.media_type === 'VIDEO' ? hijo.thumbnail_url : hijo?.media_url;
  return m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url;
};
const esVideo = m => m.media_type === 'VIDEO' || m.children?.data?.[0]?.media_type === 'VIDEO';
const video = m => m.media_type === 'VIDEO' ? m.media_url : m.children?.data?.find(c => c.media_type === 'VIDEO')?.media_url;
// Vídeos: se copian los más recientes para que se reproduzcan solos en la galería (con un tope para no llenar el repositorio)
const MAX_VIDEOS = 12, MAX_MB = 20;

async function lista(edge, fields, autor) {
  try {
    const { data = [] } = await get(`/${IG_USER_ID}/${edge}`, { fields, limit: MAX });
    return data.map(m => ({ id: m.id, permalink: m.permalink, url: imagen(m), vurl: esVideo(m) ? video(m) : null, video: esVideo(m), fecha: m.timestamp, autor: autor(m), texto: (m.caption || '').slice(0, 140) }))
      .filter(x => x.url && /^https?:\/\//.test(x.url) && x.permalink);
  } catch (e) { console.log(`::warning::No se pudo leer ${edge}: ${e.message}`); return null; }
}
const F = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username';
const propias = await lista('media', F + ',children{media_type,media_url,thumbnail_url}', m => creditoDe(m.caption));
const etiquetadas = await lista('tags', F, m => m.username || null);
if (!propias && !etiquetadas) { console.log('::error::No se ha podido leer nada de Instagram. Revisa IG_TOKEN e IG_USER_ID.'); process.exit(1); }

// Copia local de las fotos (y borra las que ya no salen)
fs.mkdirSync(DIR, { recursive: true });
const usadas = new Set();
let videos = 0;
async function copiarVideo(x) {
  const f = `${DIR}/${x.id}.mp4`;
  if (fs.existsSync(f)) { usadas.add(path.basename(f)); return f; }
  try {
    const r = await fetch(x.vurl); if (!r.ok) { console.log(`vídeo ${x.id}: no se pudo descargar (${r.status})`); return null; }
    const b = Buffer.from(await r.arrayBuffer()); if (b.length > 200 * 1048576) return null;
    // Se reduce a 720 px con ffmpeg (si está instalado): pesa varias veces menos y en el móvil se ve igual
    const tmp = f + '.orig'; fs.writeFileSync(tmp, b);
    try {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-vf', "scale='min(720,iw)':-2", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', f]);
      fs.unlinkSync(tmp);
      console.log(`vídeo ${x.id}: ${(b.length / 1048576).toFixed(1)} MB -> ${(fs.statSync(f).size / 1048576).toFixed(1)} MB`);
    } catch { fs.renameSync(tmp, f); }
    // Si aun así es muy grande, no se guarda: sale la portada con ▶
    if (fs.statSync(f).size > MAX_MB * 1048576) { fs.unlinkSync(f); return null; }
    usadas.add(path.basename(f)); return f;
  } catch (e) { console.log(`vídeo ${x.id}: ${e.message}`); return null; }
}
async function copiar(x) {
  const f = `${DIR}/${x.id}.jpg`; usadas.add(path.basename(f));
  if (!fs.existsSync(f)) {
    const r = await fetch(x.url); if (!r.ok) return null;
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  if (x.video && !x.vurl) console.log(`vídeo ${x.id}: Instagram no da el enlace del vídeo (suele pasar si lleva música con derechos)`);
  const mp4 = x.vurl && videos++ < MAX_VIDEOS ? await copiarVideo(x) : null;
  const { url, vurl, id, ...resto } = x; return { ...resto, img: f, ...(mp4 && { mp4 }) };
}
// De una en una y de la más nueva a la más antigua, para que el tope de vídeos se quede con los últimos
const prep = async l => { if (!l) return []; const out = []; for (const x of l) { const c = await copiar(x); if (c) out.push(c); } return out; };
const salida = { actualizado: new Date().toISOString(), propias: await prep(propias), etiquetadas: await prep(etiquetadas) };
// Si una de las dos listas ha fallado, se conserva la anterior (y sus fotos)
try {
  const ant = JSON.parse(fs.readFileSync('instagram.json', 'utf8'));
  if (!propias) salida.propias = ant.propias || [];
  if (!etiquetadas) salida.etiquetadas = ant.etiquetadas || [];
  [...salida.propias, ...salida.etiquetadas].forEach(x => [x.img, x.mp4].forEach(f => f && usadas.add(path.basename(f))));
} catch {}
for (const f of fs.readdirSync(DIR)) if (!usadas.has(f)) fs.unlinkSync(path.join(DIR, f));
const antes = fs.existsSync('instagram.json') ? fs.readFileSync('instagram.json', 'utf8') : '';
const nuevo = JSON.stringify(salida, null, 1);
// No reescribir solo por la hora: así no hay un commit cada hora
const sinHora = s => s.replace(/"actualizado": "[^"]*"/, '');
if (sinHora(antes) !== sinHora(nuevo)) fs.writeFileSync('instagram.json', nuevo);
console.log('instagram.json:', salida.propias.length, 'propias,', salida.etiquetadas.length, 'etiquetadas');
