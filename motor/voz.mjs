// Locución con ElevenLabs. Si no hay clave, no hay cupo o falla algo, se devuelve null y el
// reel sale sin voz (las plantillas están pensadas para funcionar mudas). Sin edge-tts.
import { writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { env, duracionAudio } from './util.mjs';

export const VOZ_POR_DEFECTO = 'XWuTx9ClCtLoYjuLF6Fa'; // provisional: se cambiará por la voz propia de Tricor
export const MODELO = process.env.ELEVENLABS_MODELO || 'eleven_v3';
const MARGEN_CUPO = 1500; // caracteres que se dejan sin gastar en el mes

// ── Locución segura: la voz NUNCA lee referencias de normas ─────────────────
// Decisión del dueño: la voz leyó «Orden INT barra 859 barra 2023» en un reel y hubo que
// rehacerlo. La referencia sale ESCRITA en pantalla; la voz solo dice «esta orden», «esta ley»…
const NORMAS = [
  // [patrón del tipo de norma, sustituto]. El orden importa: lo más largo primero.
  [/Real\s+Decreto[\s-]+Legislativo/i, 'este real decreto legislativo', 'm'],
  [/Real\s+Decreto[\s-]+[Ll]ey/i, 'este real decreto ley', 'm'],
  [/Real\s+Decreto|R\.?\s?D\.?(?=\s*\d)/i, 'este real decreto', 'm'],
  [/Decreto[\s-]+[Ll]ey/i, 'este decreto ley', 'm'],
  [/Decreto/i, 'este decreto', 'm'],
  [/Ley\s+Org[aá]nica|L\.?\s?O\.?(?=\s*\d)/i, 'esta ley orgánica', 'f'],
  [/Ley/i, 'esta ley', 'f'],
  [/Orden(?:\s+Ministerial)?/i, 'esta orden', 'f'],
  [/Instrucci[oó]n/i, 'esta instrucción', 'f'],
  [/Resoluci[oó]n/i, 'esta resolución', 'f'],
  [/Circular/i, 'esta circular', 'f'],
  [/Reglamento\s*\((?:UE|CE)\)/i, 'este reglamento europeo', 'm'],
  [/Directiva(?:\s*\((?:UE|CE)\))?/i, 'esta directiva', 'f'],
];
const MESES = '(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';
export function vozSegura(texto) {
  let s = String(texto);
  for (const [tipo, sust, genero] of NORMAS) {
    // [artículo previo] + tipo + [siglas como INT, PCM, JUS] + número/año (o número suelto con año) + [, de 21 de julio]
    const re = new RegExp(
      `(\\b(?:del|de la|de el|al|a la|la|el|por la|por el|en la|en el|con la|con el)\\s+)?`
      + `(?:${tipo.source})\\s*(?:[A-ZÁÉÍÓÚ]{2,5}\\s*\\/\\s*)?\\d{1,5}(?:\\s*\\/\\s*\\d{2,4})`
      + `(?:\\s*,?\\s*de\\s+\\d{1,2}\\s+de\\s+${MESES})?`, 'gi');
    s = s.replace(re, (m, art) => {
      if (!art) return sust;
      const a = art.trim().toLowerCase();
      const prep = a.startsWith('de') ? 'de ' : a.startsWith('a') ? 'a ' : a.startsWith('por') ? 'por ' : a.startsWith('en') ? 'en ' : a.startsWith('con') ? 'con ' : '';
      return prep + sust;
    });
  }
  // Números romanos de anexos, títulos y capítulos: el TTS lee «Anexo I» como «anexo y».
  const ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
  const CARD = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  const ORD = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo', 'undécimo', 'duodécimo'];
  s = s.replace(/\b(Anexo|Título|Capítulo|Libro)\s+(XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\b/g,
    (m, pal, r) => `${pal} ${(pal === 'Anexo' ? CARD : ORD)[ROM[r]]}`);
  // Red de seguridad: cualquier «número/número» que quede (BOE, siglas raras) se calla.
  s = s.replace(/\b[A-ZÁÉÍÓÚ]{0,5}\s*\d{1,5}\s*\/\s*\d{2,4}\b/g, 'esta norma');
  return s.replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Caracteres que quedan este mes (null si no se pudo saber).
async function cupoRestante(clave) {
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
      headers: { 'xi-api-key': clave }, signal: AbortSignal.timeout(20000),
    });
    const s = await res.json();
    if (Number.isFinite(s.character_limit)) return s.character_limit - s.character_count - MARGEN_CUPO;
  } catch { /* sin datos: se intenta igual */ }
  return null;
}

// Una sola toma para toda la locución (como una locutora en cabina) y corte por frases con las
// marcas de tiempo por carácter que devuelve ElevenLabs: cada trozo conserva su entonación.
// Devuelve [{ruta, dur}] (una por trozo, en orden) o null.
export async function locutar(trozos, carpetaSalida) {
  const clave = env('ELEVENLABS_API_KEY');
  if (!clave) { console.error('Aviso: sin ELEVENLABS_API_KEY; el reel sale sin voz.'); return null; }
  const limpios = trozos.map(t => vozSegura(t ?? '').replace(/\s+/g, ' ').trim());
  if (!limpios.length || limpios.some(t => !t)) return null;
  // Cada trozo cierra con puntuación para que haya pausa donde va el corte.
  const partes = limpios.map(t => (/[.?!…:;]$/.test(t) ? t : `${t}.`));
  const texto = partes.join(' ');

  const quedan = await cupoRestante(clave);
  if (quedan !== null && quedan < texto.length) {
    console.error(`Aviso: cupo de ElevenLabs insuficiente (quedan ${quedan}); el reel sale sin voz.`);
    return null;
  }

  const vozId = env('TRICOR_VOZ_ID') || VOZ_POR_DEFECTO;
  let datos;
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${vozId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': clave, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: texto, model_id: MODELO, language_code: 'es',
        voice_settings: { stability: 0.5, similarity_boost: 0.8, use_speaker_boost: true, speed: 1.05 },
      }),
      signal: AbortSignal.timeout(90000),
    });
    if (!res.ok) { console.error(`Aviso: ElevenLabs respondió ${res.status}; el reel sale sin voz.`); return null; }
    datos = await res.json();
  } catch (e) { console.error(`Aviso: ElevenLabs falló (${e.message}); el reel sale sin voz.`); return null; }

  const al = datos?.alignment;
  if (!datos?.audio_base64 || !al?.character_start_times_seconds?.length) {
    console.error('Aviso: ElevenLabs no devolvió alineación; el reel sale sin voz.');
    return null;
  }

  mkdirSync(carpetaSalida, { recursive: true });
  const toma = path.join(carpetaSalida, 'voz-toma.mp3');
  writeFileSync(toma, Buffer.from(datos.audio_base64, 'base64'));
  const total = duracionAudio(toma);
  const ini = al.character_start_times_seconds, fin = al.character_end_times_seconds;
  // Posición de cada trozo dentro del texto (la alineación va carácter a carácter).
  const rangos = []; let pos = 0;
  for (const p of partes) { rangos.push([pos, pos + p.length - 1]); pos += p.length + 1; }
  const n = Math.min(ini.length, texto.length);
  const t0 = k => ini[Math.min(k, n - 1)], t1 = k => fin[Math.min(k, n - 1)];
  // Corte entre trozos: casi toda la pausa se queda al final del anterior y el siguiente
  // arranca como mucho 0,12 s antes de hablar.
  const cortes = rangos.map(([a, b], i) => {
    const desde = i === 0 ? 0 : Math.max(t1(rangos[i - 1][1]) + 0.6 * (t0(a) - t1(rangos[i - 1][1])), t0(a) - 0.12);
    const hasta = i === rangos.length - 1 ? total : Math.min(t1(b) + 0.6 * (t0(rangos[i + 1][0]) - t1(b)), t1(b) + 0.35);
    return [Math.max(0, desde), Math.max(desde + 0.2, hasta)];
  });

  const salida = [];
  for (let i = 0; i < partes.length; i++) {
    const [d, h] = cortes[i];
    const ruta = path.join(carpetaSalida, `voz-${i}.mp3`);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', d.toFixed(3), '-t', (h - d).toFixed(3), '-i', toma,
      '-af', `afade=t=in:d=0.015,afade=t=out:st=${Math.max(0, h - d - 0.04).toFixed(3)}:d=0.04`,
      '-c:a', 'libmp3lame', '-q:a', '2', ruta], { encoding: 'utf8' });
    const dur = existsSync(ruta) ? duracionAudio(ruta) : 0;
    if (dur < 0.2) {
      rmSync(toma, { force: true });
      salida.forEach(s => rmSync(s.ruta, { force: true }));
      console.error('Aviso: no pude cortar la locución; el reel sale sin voz.');
      return null;
    }
    salida.push({ ruta, dur });
  }
  rmSync(toma, { force: true });
  return salida;
}
