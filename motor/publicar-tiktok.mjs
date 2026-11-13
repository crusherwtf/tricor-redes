// Publica en TikTok (vía Buffer, GraphQL) la misma pieza que sale en Instagram.
//
//   node motor/publicar-tiktok.mjs cola/2026-11-16-oficial
//   REDES_ENSAYO=1 node motor/publicar-tiktok.mjs cola/...   → valida y cuenta qué haría, sin llamar a Buffer
//
// La cuenta de Buffer es COMPARTIDA con BluCop y también tiene el canal de TikTok de BluCop,
// así que el canal de Tricor se elige SIEMPRE con TRICOR_BUFFER_CHANNEL_ID: sin esa variable no
// se autodetecta nada y se sale con 0. Un fallo de TikTok nunca debe tumbar Instagram.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { env, kvLeer, kvGuardar, subirPublico, pausa } from './util.mjs';

const BUFFER = 'https://api.buffer.com';
const ENSAYO = !!process.env.REDES_ENSAYO;
const claveBuffer = env('BUFFER_API_KEY');
const canalId = env('TRICOR_BUFFER_CHANNEL_ID');

if (!process.argv[2]) { console.error('Uso: node motor/publicar-tiktok.mjs cola/<carpeta>'); process.exit(1); }
const carpeta = path.resolve(process.argv[2]);
const nombre = path.basename(carpeta);
if (!existsSync(path.join(carpeta, 'meta.json'))) { console.error(`No existe ${path.join(carpeta, 'meta.json')}`); process.exit(1); }
const meta = JSON.parse(readFileSync(path.join(carpeta, 'meta.json'), 'utf8'));

if (!['reel', 'carrusel'].includes(meta.formato)) {
  console.log(`TikTok: el formato «${meta.formato}» no se publica allí. Nada que hacer.`);
  process.exit(0);
}
if (!ENSAYO) {
  if (!canalId) { console.log('TikTok sin configurar (falta TRICOR_BUFFER_CHANNEL_ID); no se publica. Instagram no se ve afectado.'); process.exit(0); }
  if (!claveBuffer) { console.log('TikTok: falta BUFFER_API_KEY; no se publica. Instagram no se ve afectado.'); process.exit(0); }
}

// ── Candado propio: una carpeta, una vez ───────────────────────────────────
const registro = ENSAYO ? { publicaciones: [] } : ((await kvLeer('tiktok_registro')) ?? { publicaciones: [] });
if (registro.publicaciones.some(p => p.carpeta === nombre)) {
  console.log(`TikTok: ${nombre} ya está publicado. Nada que hacer.`);
  process.exit(0);
}

// ── Texto ──────────────────────────────────────────────────────────────────
// Se quita «(enlace en el perfil)»: en TikTok el enlace no siempre está. Máx. 5 hashtags.
let caption = String(meta.caption ?? '').replace(/\s*\(enlace en el perfil\)/gi, '').slice(0, 2200);
{ let n = 0; caption = caption.replace(/#[\p{L}\p{N}_]+/gu, h => (++n <= 5 ? h : '')).replace(/[ \t]+$/gm, ''); }
// Las fotos llevan título aparte (máx. 90): la primera línea del caption, que es el gancho.
const titulo = (caption.split('\n').find(l => l.trim()) ?? 'Tricor').slice(0, 90);

// ── Validación de la pieza ─────────────────────────────────────────────────
function sondaVideo(fichero) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,r_frame_rate:format=duration', '-of', 'json', fichero], { encoding: 'utf8' });
  if (r.status !== 0) return null; // sin ffprobe: se confía en el render
  try {
    const j = JSON.parse(r.stdout);
    const [n, d] = j.streams[0].r_frame_rate.split('/').map(Number);
    return { ancho: j.streams[0].width, alto: j.streams[0].height, fps: n / (d || 1), dur: Number(j.format.duration) };
  } catch { return null; }
}

function validar() {
  if (meta.formato === 'reel') {
    const fichero = path.join(carpeta, meta.video ?? '');
    if (!meta.video || !existsSync(fichero)) throw new Error(`No existe el vídeo ${meta.video ?? '(sin nombre)'}`);
    const v = sondaVideo(fichero);
    if (v && (v.dur < 3 || v.dur > 600 || v.fps < 23 || v.fps > 60 || Math.min(v.ancho, v.alto) < 360)) {
      throw new Error(`El vídeo no cumple los límites de TikTok: ${JSON.stringify(v)}`);
    }
    console.log(`TikTok · vídeo ${meta.video}${v ? ` (${v.ancho}x${v.alto}, ${v.fps} fps, ${v.dur.toFixed(1)} s)` : ''}`);
    return;
  }
  const fotos = meta.laminas ?? [];
  if (!fotos.length || fotos.length > 10) throw new Error(`TikTok (vía Buffer) admite de 1 a 10 fotos; hay ${fotos.length}`);
  for (const f of fotos) {
    if (!/\.(jpe?g|webp)$/i.test(f)) throw new Error(`TikTok solo admite JPG/WebP en fotos: ${f}`);
    if (!existsSync(path.join(carpeta, f))) throw new Error(`Falta ${f}`);
    if (statSync(path.join(carpeta, f)).size > 20 * 1024 * 1024) throw new Error(`${f} pasa de 20 MB`);
  }
  console.log(`TikTok · ${fotos.length} foto(s)`);
}

// ── Buffer (GraphQL) ───────────────────────────────────────────────────────
async function gql(query, variables = {}) {
  const res = await fetch(BUFFER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${claveBuffer}` },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`Buffer ${res.status}: ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}

async function publicarBuffer() {
  const assets = meta.formato === 'reel'
    ? [{ video: { url: await subirPublico(carpeta, meta.video), metadata: Number.isFinite(meta.portada_ms) ? { thumbnailOffset: meta.portada_ms } : {} } }]
    : await Promise.all(meta.laminas.map(async f => ({ image: { url: await subirPublico(carpeta, f) } })));
  const input = {
    text: caption, channelId: canalId, schedulingType: 'automatic', mode: 'shareNow',
    needsApproval: false, assets, source: 'tricor-redes',
    ...(meta.formato === 'reel' ? {} : { metadata: { tiktok: { title: titulo } } }),
  };
  const { createPost } = await gql(`mutation($i: CreatePostInput!) { createPost(input: $i) {
    ... on PostActionSuccess { post { id status } }
    ... on MutationError { message } } }`, { i: input });
  if (!createPost?.post) throw new Error(`Buffer rechazó ${nombre}: ${createPost?.message ?? JSON.stringify(createPost)}`);
  const id = createPost.post.id;
  // El plan Free da 3.000 peticiones cada 30 días: se pregunta cada 30 s (20 veces como mucho).
  for (let i = 0; i < 20; i++) {
    await pausa(30000);
    const { post } = await gql('query($p: PostId!) { post(input: { id: $p }) { status externalLink error { message } } }', { p: id });
    if (post.status === 'sent') return { url: post.externalLink ?? null, buffer_id: id };
    if (post.status === 'error') throw new Error(`TikTok (vía Buffer) rechazó ${nombre}: ${post.error?.message ?? 'sin detalle'}`);
  }
  throw new Error(`Buffer: el post ${id} sigue sin publicarse tras 10 min (mirar en buffer.com)`);
}

async function anotar(entrada) {
  const fresco = (await kvLeer('tiktok_registro')) ?? { publicaciones: [] };
  fresco.publicaciones = [{ carpeta: nombre, tipo: meta.tipo, formato: meta.formato, via: 'buffer', ...entrada, cuando: new Date().toISOString() },
    ...fresco.publicaciones].slice(0, 400);
  await kvGuardar('tiktok_registro', fresco);
}

// ── Envío ──────────────────────────────────────────────────────────────────
try { validar(); } catch (e) { console.error(`Carpeta no válida: ${e.message}`); process.exit(1); }
if (ENSAYO) {
  console.log(`ENSAYO ✓ TikTok vía Buffer (${meta.formato}). Canal TRICOR_BUFFER_CHANNEL_ID: ${canalId ? 'configurado' : 'NO configurado (saldría con 0 sin publicar)'}. BUFFER_API_KEY: ${claveBuffer ? 'disponible' : 'NO disponible'}.`);
  console.log(`── título ──\n${titulo}\n── texto ──\n${caption}`);
  console.log('No se llama a Buffer ni se sube nada.');
  process.exit(0);
}
const r = await publicarBuffer();
await anotar(r);
console.log(`TIKTOK ✓ ${nombre} (buffer)${r.url ? ` → ${r.url}` : ''}`);
