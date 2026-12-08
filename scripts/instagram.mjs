// Últimas publicaciones con #menorcalive -> instagram.json
// Usa la API oficial de Instagram (Hashtag Search). Necesita dos secretos en GitHub:
//   IG_TOKEN    token de acceso de larga duración (cuenta profesional de Instagram vinculada a una página de Facebook)
//   IG_USER_ID  id de esa cuenta de Instagram
// Sin secretos no hace nada (la app enseña entonces el enlace al hashtag).
import fs from 'fs';
const { IG_TOKEN, IG_USER_ID } = process.env;
const TAG = 'menorcalive', API = 'https://graph.facebook.com/v21.0';
if (!IG_TOKEN || !IG_USER_ID) { console.log('Sin IG_TOKEN / IG_USER_ID: no se actualiza'); process.exit(0); }

const get = async (path, params) => {
  const u = new URL(API + path);
  Object.entries({ ...params, access_token: IG_TOKEN }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u); const j = await r.json();
  if (!r.ok || j.error) throw new Error(JSON.stringify(j.error || j));
  return j;
};

const { data: [tag] = [] } = await get('/ig_hashtag_search', { user_id: IG_USER_ID, q: TAG });
if (!tag) throw new Error('Hashtag no encontrado');
const fields = 'id,media_type,media_url,permalink,timestamp,children{media_type,media_url}';
const { data = [] } = await get(`/${tag.id}/recent_media`, { user_id: IG_USER_ID, fields, limit: 50 });

const items = data.map(m => {
  const hijo = m.children?.data?.find(c => c.media_type === 'IMAGE') || m.children?.data?.[0];
  const img = m.media_type === 'CAROUSEL_ALBUM' ? hijo?.media_url : m.media_url;
  return img && /^https:/.test(img) && { permalink: m.permalink, img, video: m.media_type === 'VIDEO' || hijo?.media_type === 'VIDEO', fecha: m.timestamp };
}).filter(Boolean).slice(0, 30);

fs.writeFileSync('instagram.json', JSON.stringify({ actualizado: new Date().toISOString(), hashtag: TAG, items }, null, 1));
console.log('instagram.json:', items.length, 'publicaciones');
