// Publica en Instagram (Graph API con Instagram Login) la carpeta de cola indicada.
//
//   node motor/publicar.mjs cola/2026-11-16-oficial
//   REDES_ENSAYO=1 node motor/publicar.mjs cola/...   → valida y cuenta qué haría, sin llamar a Meta
//
// Sin token: sale con código 2 (la pieza queda preparada, sin publicar).
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { env, leerToken, anotarPublicacion, subirPublico, pausa } from './util.mjs';

const GRAPH = process.env.META_GRAPH_BASE ?? 'https://graph.instagram.com/v23.0';
const ENSAYO = !!process.env.REDES_ENSAYO;

if (!process.argv[2]) { console.error('Uso: node motor/publicar.mjs cola/<carpeta>'); process.exit(1); }
const carpeta = path.resolve(process.argv[2]);
const nombre = path.basename(carpeta);
if (!existsSync(path.join(carpeta, 'meta.json'))) { console.error(`No existe ${path.join(carpeta, 'meta.json')}`); process.exit(1); }
const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));

// ── Validación de la carpeta ───────────────────────────────────────────────
function ficherosDe(m) {
  if (m.formato === 'reel') return [m.video];
  if (m.formato === 'carrusel') return m.laminas ?? [];
  if (m.formato === 'imagen') return (m.laminas ?? []).slice(0, 1);
  throw new Error(`Formato desconocido: ${m.formato}`);
}
function validar() {
  const ficheros = ficherosDe(meta);
  if (!ficheros.length || ficheros.some(f => !f)) throw new Error('meta.json sin vídeo ni láminas');
  for (const f of ficheros) {
    const p = path.join(carpeta, f);
    if (!existsSync(p) || statSync(p).size < 1000) throw new Error(`Falta o está vacío: ${f}`);
  }
  if (meta.formato === 'carrusel' && (ficheros.length < 2 || ficheros.length > 10)) {
    throw new Error(`Un carrusel de Instagram admite de 2 a 10 imágenes; hay ${ficheros.length}`);
  }
  if (!meta.caption || meta.caption.length > 2200) throw new Error('Caption vacío o de más de 2200 caracteres');
  return ficheros;
}
let ficheros;
try { ficheros = validar(); } catch (e) { console.error(`Carpeta no válida: ${e.message}`); process.exit(1); }

const token = await leerToken();
if (ENSAYO) {
  console.log(`ENSAYO ✓ ${nombre}: ${meta.formato} con ${ficheros.length} fichero(s) (${ficheros.join(', ')}).`);
  console.log(`  Subiría a ${'tricor-redes'}/${nombre}/ y crearía el contenedor ${meta.formato === 'reel' ? 'REELS' : meta.formato === 'carrusel' ? 'CAROUSEL' : 'imagen'} en Instagram.`);
  console.log(`  Token de Meta: ${token ? 'disponible' : 'NO disponible (saldría con código 2)'}. Caption: ${meta.caption.length} caracteres. No se llama a Meta ni se sube nada.`);
  process.exit(0);
}
if (!token) {
  console.error(`SIN_TOKEN: la pieza ${nombre} queda PREPARADA (no publicada).`);
  process.exit(2);
}

// ── Graph API ──────────────────────────────────────────────────────────────
async function graph(ruta, params) {
  const res = await fetch(`${GRAPH}/${ruta}`, { method: 'POST', body: new URLSearchParams({ ...params, access_token: token }) });
  const json = await res.json();
  if (json.error) throw new Error(`Graph ${ruta}: ${JSON.stringify(json.error)}`);
  return json;
}

// Meta procesa TODOS los contenedores en segundo plano: publicar antes de tiempo devuelve
// 9007/2207027 «Media ID is not available». Se espera a FINISHED siempre.
async function esperarContenedor(id, { minutos = 6, etiqueta = 'contenedor' } = {}) {
  for (let i = 0; i < minutos * 12; i++) {
    const res = await fetch(`${GRAPH}/${id}?fields=status_code&access_token=${token}`);
    const json = await res.json();
    if (json.error) throw new Error(`Estado del ${etiqueta} ${id}: ${JSON.stringify(json.error)}`);
    const estado = json.status_code;
    if (estado === 'FINISHED' || estado === 'PUBLISHED') return;
    if (estado === 'ERROR' || estado === 'EXPIRED') throw new Error(`El ${etiqueta} ${id} terminó en ${estado}`);
    await pausa(5000);
    if (!estado) return; // la API no informa del estado: margen corto y adelante
  }
  throw new Error(`Timeout esperando a que Meta procese el ${etiqueta} ${id}`);
}

// Aunque el contenedor diga FINISHED, media_publish puede seguir contestando «no está listo».
async function publicar(creationId) {
  for (let intento = 1; ; intento++) {
    try {
      return await graph(`${igUser}/media_publish`, { creation_id: creationId });
    } catch (e) {
      const noListo = /2207027|"code":9007|Media ID is not available/.test(String(e.message));
      if (!noListo || intento >= 6) throw e;
      console.error(`media_publish: aún no está listo (intento ${intento}/6), reintento en 15 s…`);
      await pausa(15000);
    }
  }
}

let igUser = env('TRICOR_IG_USER_ID');
if (!igUser) {
  const res = await fetch(`${GRAPH}/me?fields=user_id,username&access_token=${token}`);
  const yo = await res.json();
  igUser = yo.user_id ?? yo.id;
  if (!igUser) throw new Error(`No pude autodetectar el IG user id: ${JSON.stringify(yo.error ?? yo)}`);
}

let creacion;
if (meta.formato === 'carrusel') {
  const urls = [];
  for (const f of ficheros) urls.push(await subirPublico(carpeta, f));
  const hijos = [];
  for (const u of urls) {
    const h = await graph(`${igUser}/media`, { image_url: u, is_carousel_item: 'true' });
    await esperarContenedor(h.id, { minutos: 2, etiqueta: 'lámina' });
    hijos.push(h.id);
  }
  creacion = await graph(`${igUser}/media`, { media_type: 'CAROUSEL', children: hijos.join(','), caption: meta.caption });
  await esperarContenedor(creacion.id, { minutos: 3, etiqueta: 'carrusel' });
} else if (meta.formato === 'imagen') {
  const url = await subirPublico(carpeta, ficheros[0]);
  creacion = await graph(`${igUser}/media`, { image_url: url, caption: meta.caption });
  await esperarContenedor(creacion.id, { minutos: 2, etiqueta: 'imagen' });
} else {
  const url = await subirPublico(carpeta, meta.video);
  // share_to_feed: el reel también sale en la cuadrícula. thumb_offset: la portada es el
  // fotograma de meta.portada_ms (con la pregunta ya en pantalla), no el primero.
  const params = { media_type: 'REELS', video_url: url, caption: meta.caption, share_to_feed: 'true' };
  if (Number.isFinite(meta.portada_ms)) params.thumb_offset = String(meta.portada_ms);
  creacion = await graph(`${igUser}/media`, params);
  await esperarContenedor(creacion.id, { etiqueta: 'reel' });
}

const publicado = await publicar(creacion.id);
await anotarPublicacion({ carpeta: nombre, tipo: meta.tipo, formato: meta.formato, via: 'instagram', media_id: publicado.id });
console.log(`PUBLICADO ✓ ${nombre} → media ${publicado.id}`);
