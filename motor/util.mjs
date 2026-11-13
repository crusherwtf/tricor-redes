// Utilidades compartidas del motor de redes de Tricor.
// Independiente del motor de BluCop: todo va contra el esquema `tricor` de Supabase.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const PROYECTO_SUPABASE = 'dtmuscsxwtexybqkoxhd';
export const URL_SUPABASE = `https://${PROYECTO_SUPABASE}.supabase.co`;
export const BUCKET = 'tricor-redes';
export const ESQUEMA = 'tricor';

export const pausa = ms => new Promise(r => setTimeout(r, ms));
export const sinEstado = () => !!process.env.REDES_SIN_ESTADO;

// ── Variables de entorno (con respaldo en ~/.zshenv) ───────────────────────
// Nunca se imprime el valor de una clave.
export function env(nombre) {
  if (process.env[nombre]) return process.env[nombre];
  try {
    const linea = readFileSync(path.join(process.env.HOME ?? '', '.zshenv'), 'utf8')
      .split('\n').find(l => new RegExp(`^\\s*(export\\s+)?${nombre}=`).test(l));
    // slice y no split('='): las claves JWT pueden llevar '=' de relleno al final.
    if (linea) return linea.slice(linea.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
  } catch { /* sin fichero */ }
  return null;
}

export async function claveServicio() {
  const k = env('SUPABASE_SERVICE_KEY');
  if (!k) throw new Error('Falta SUPABASE_SERVICE_KEY (entorno o ~/.zshenv)');
  return k;
}

// ── PostgREST sobre el esquema tricor ──────────────────────────────────────
// `ruta` empieza por el nombre de la tabla: 'preguntas?activa=eq.true&select=id'.
// Devuelve el JSON; con `crudo: true`, la Response entera (para leer cabeceras).
export async function rest(ruta, { metodo = 'GET', cuerpo, cabeceras = {}, crudo = false } = {}) {
  const k = await claveServicio();
  const h = { apikey: k, Authorization: `Bearer ${k}`, ...cabeceras };
  if (metodo === 'GET') h['Accept-Profile'] = ESQUEMA; else h['Content-Profile'] = ESQUEMA;
  if (cuerpo !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(`${URL_SUPABASE}/rest/v1/${ruta}`, {
    method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  if (crudo) return res;
  if (!res.ok) throw new Error(`rest ${metodo} ${ruta.split('?')[0]} ${res.status}: ${await res.text()}`);
  const texto = await res.text();
  return texto ? JSON.parse(texto) : null;
}

// Total de filas que cumplen los filtros: 'preguntas?activa=eq.true&...'.
export async function contar(tablaConFiltros) {
  const sep = tablaConFiltros.includes('?') ? '&' : '?';
  const res = await rest(`${tablaConFiltros}${sep}select=id`, {
    crudo: true, cabeceras: { Prefer: 'count=exact', Range: '0-0' },
  });
  if (!res.ok) throw new Error(`contar ${tablaConFiltros.split('?')[0]} ${res.status}: ${await res.text()}`);
  const total = Number((res.headers.get('content-range') ?? '').split('/')[1]);
  return Number.isFinite(total) ? total : 0;
}

function barajar(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

// Una ventana de ~n filas desde un desplazamiento al azar (no hay función SQL de aleatorios).
// Las filas salen barajadas. `total` permite saber cuántas cumplen el filtro en la base.
export async function ventanaAleatoria(tabla, filtros, select = '*', n = 80, { total } = {}) {
  const t = total ?? await contar(`${tabla}?${filtros}`);
  if (!t) return { filas: [], total: 0 };
  const desde = Math.floor(Math.random() * Math.max(1, t - n + 1));
  const filas = await rest(`${tabla}?${filtros}&select=${encodeURIComponent(select)}&order=id&limit=${n}&offset=${desde}`);
  return { filas: barajar(filas ?? []), total: t };
}

// ── Estado en la base de datos (tabla tricor.redes_kv) ─────────────────────
// REDES_SIN_ESTADO=1: ni se lee ni se escribe (pruebas del banco sin tocar nada).
export async function kvLeer(clave) {
  if (sinEstado()) return null;
  const res = await rest(`redes_kv?clave=eq.${encodeURIComponent(clave)}&select=valor`, { crudo: true });
  if (!res.ok) {
    const texto = await res.text();
    // La tabla puede no existir todavía (pendiente de aprobación): se sigue sin estado.
    if (res.status === 404 || /PGRST205|PGRST106|does not exist/.test(texto)) {
      console.error(`Aviso: tricor.redes_kv no existe todavía; sigo sin estado (${clave}).`);
      return null;
    }
    throw new Error(`kvLeer ${res.status}: ${texto}`);
  }
  const filas = await res.json();
  return filas[0]?.valor ?? null;
}

export async function kvGuardar(clave, valor) {
  if (sinEstado()) return;
  const res = await rest('redes_kv?on_conflict=clave', {
    metodo: 'POST', crudo: true,
    cabeceras: { Prefer: 'resolution=merge-duplicates' },
    cuerpo: { clave, valor, actualizado: new Date().toISOString() },
  });
  if (!res.ok) throw new Error(`kvGuardar ${res.status}: ${await res.text()}`);
}

export const TIPOS_USADAS = ['oficial', 'trampa', 'psico', 'orto', 'dato', 'ingles', 'carrusel'];

export async function leerEstado() {
  const remoto = await kvLeer('estado');
  const usadas = Object.fromEntries(TIPOS_USADAS.map(t => [t, []]));
  return { ...(remoto ?? {}), usadas: { ...usadas, ...(remoto?.usadas ?? {}) } };
}

export async function guardarEstado(estado) {
  await kvGuardar('estado', estado);
}

// ── Token de Meta ──────────────────────────────────────────────────────────
// Orden: base de datos → fichero local → variable de entorno TRICOR_IG_TOKEN.
const FICHERO_TOKEN = path.join(process.env.HOME ?? '/tmp', '.tricor-ig-token.json');

export async function leerToken() {
  try {
    const remoto = await kvLeer('token');
    if (remoto?.token) return remoto.token;
  } catch { /* sin red o sin clave: probamos local */ }
  if (existsSync(FICHERO_TOKEN)) {
    try { const t = JSON.parse(readFileSync(FICHERO_TOKEN, 'utf8')).token; if (t) return t; } catch { /* sigue */ }
  }
  return env('TRICOR_IG_TOKEN');
}

export async function guardarToken(token, caducaEnS) {
  const valor = { token, refrescado: new Date().toISOString(), caduca_en_s: caducaEnS ?? null };
  await kvGuardar('token', valor);
  try { writeFileSync(FICHERO_TOKEN, JSON.stringify(valor, null, 2), { mode: 0o600 }); } catch { /* CI sin escritura */ }
}

// ── Registros de publicaciones (candado de «una al día») ───────────────────
// clave: 'registro' (Instagram) o 'tiktok_registro'.
export async function leerRegistro(clave = 'registro') {
  return (await kvLeer(clave)) ?? { publicaciones: [] };
}

export async function anotarPublicacion(entrada, clave = 'registro') {
  const reg = await leerRegistro(clave);
  reg.publicaciones = [{ ...entrada, cuando: new Date().toISOString() }, ...reg.publicaciones].slice(0, 400);
  await kvGuardar(clave, reg);
}

export async function yaPublicadoHoy(tipoRegistro = 'registro') {
  const { publicaciones } = await leerRegistro(tipoRegistro);
  const hoy = hoyMadrid();
  return publicaciones.some(p => String(p.carpeta ?? '').startsWith(hoy));
}

// ── Fechas (hora de Madrid) ────────────────────────────────────────────────
export function hoyMadrid() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date());
}

// 0 = domingo … 6 = sábado
export function diaSemanaMadrid() {
  const d = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', weekday: 'short' }).format(new Date());
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(d);
}

// ── Storage público (Instagram y Buffer leen los medios por URL) ───────────
// `carpeta` es la ruta de la carpeta de cola; en el bucket queda como <nombre>/<fichero>.
export async function subirPublico(carpeta, fichero) {
  const k = await claveServicio();
  const destino = `${path.basename(carpeta)}/${fichero}`;
  const tipo = fichero.endsWith('.mp4') ? 'video/mp4' : fichero.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const res = await fetch(`${URL_SUPABASE}/storage/v1/object/${BUCKET}/${destino}`, {
    method: 'POST',
    headers: { apikey: k, Authorization: `Bearer ${k}`, 'Content-Type': tipo, 'x-upsert': 'true' },
    body: readFileSync(path.join(carpeta, fichero)),
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${await res.text()}`);
  return `${URL_SUPABASE}/storage/v1/object/public/${BUCKET}/${destino}`;
}

// ── Procesos externos ──────────────────────────────────────────────────────
export function ejecutar(cmd, args = [], opciones = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opciones });
  if (r.error) throw new Error(`No pude ejecutar ${cmd}: ${r.error.message}`);
  if (r.status !== 0) {
    const cola = `${r.stderr ?? ''}${r.stdout ?? ''}`.trim().split('\n').slice(-12).join('\n');
    throw new Error(`${cmd} ${args.slice(0, 3).join(' ')}… salió con ${r.status}${cola ? `:\n${cola}` : ''}`);
  }
  return r.stdout ?? '';
}

export function duracionAudio(ruta) {
  try {
    return parseFloat(ejecutar('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta])) || 0;
  } catch { return 0; }
}

// ── Aleatorio con semilla (fecha) ──────────────────────────────────────────
export function rngConSemilla(semilla) {
  let h = 2166136261;
  for (const c of String(semilla)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => {
    h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5;
    return ((h >>> 0) % 100000) / 100000;
  };
}
export const elegir = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
