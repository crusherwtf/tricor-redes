// Captions de Tricor. Tono cercano, de tú, frases cortas, sin jerga oficial y sin promesas.
// Estructura: gancho (≤45) → contexto → pregunta para comentar → pedir guardar → CTA →
// aviso fijo → 5 hashtags. En oficial/trampa/psico/ingles/orto/dato NUNCA va la respuesta.
import { rngConSemilla, elegir } from './util.mjs';

export const CTA = 'Practica gratis en tricor.es (enlace en el perfil)';
export const AVISO = 'App independiente. No es oficial ni está avalada por la Guardia Civil.';
const MAX_GANCHO = 45;

const POZO_HASHTAGS = ['#guardiacivil', '#oposiciones', '#oposicionesguardiacivil', '#opositor', '#opositores',
  '#guardiacivilespaña', '#testoposiciones', '#psicotecnicos', '#ortografia', '#estudiar'];
// Hashtags que casan con el tipo de pieza: van siempre; el resto rota por fecha.
const FIJOS = {
  psico: ['#psicotecnicos'], orto: ['#ortografia'], ingles: ['#oposicionesguardiacivil'],
  oficial: ['#testoposiciones'], trampa: ['#testoposiciones'], dato: ['#estudiar'], carrusel: ['#estudiar'],
};

function hashtags(tipo, rng) {
  const elegidos = ['#guardiacivil', ...(FIJOS[tipo] ?? [])].filter((h, i, a) => a.indexOf(h) === i);
  const sueltos = tipo === 'psico' ? [] : ['#psicotecnicos'];
  if (tipo !== 'orto') sueltos.push('#ortografia');
  const resto = POZO_HASHTAGS.filter(h => !elegidos.includes(h) && !sueltos.includes(h)).sort(() => rng() - 0.5);
  return [...elegidos, ...resto].slice(0, 5).join(' ');
}

// Cada variante es { gancho, contexto, comenta, guarda }.
const VARIANTES = {
  oficial: d => [
    { gancho: `Pregunta real del examen de ${d.anio}.`, contexto: `Es de ${d.tema}. Tienes 6 segundos en el vídeo.`, comenta: '¿A, B, C o D? Te leo en comentarios.', guarda: 'Guárdala y vuelve a ella antes del examen.' },
    { gancho: 'Esto ya lo preguntaron.', contexto: `Cayó en el examen de ${d.anio}, en ${d.tema}. A ver si la habrías acertado.`, comenta: 'Dime tu letra sin mirar nada.', guarda: 'Guarda el vídeo para repasar luego.' },
    { gancho: '¿La habrías acertado?', contexto: `Pregunta del examen de ${d.anio}. Tema: ${d.tema}.`, comenta: '¿A, B, C o D? Cuéntamelo abajo.', guarda: 'Guárdala por si te toca repasarla.' },
    { gancho: `Cayó en el examen de ${d.anio}.`, contexto: `${d.tema}. Piénsalo rápido, que la cuenta atrás no espera.`, comenta: 'Escribe tu respuesta en comentarios.', guarda: 'Guárdala y compárate con tus apuntes.' },
  ],
  trampa: d => [
    { gancho: 'Esta tiene trampa.', contexto: `Una pregunta de ${d.tema} con trampa en el enunciado. Lee despacio.`, comenta: '¿A, B, C o D? Te leo.', guarda: 'Guárdala para no caer en la trampa.' },
    { gancho: 'Lee bien el enunciado.', contexto: `Pregunta del examen de ${d.anio}. El truco está en cómo la formulan.`, comenta: 'Dime tu letra y por qué.', guarda: 'Guárdala para no caer otra vez.' },
    { gancho: 'Ojo con esta pregunta.', contexto: `Es de ${d.tema}, del examen de ${d.anio}. Una palabra lo cambia todo.`, comenta: '¿Qué letra marcarías?', guarda: 'Guarda el vídeo y repásala mañana.' },
  ],
  psico: d => [
    { gancho: 'Psicotécnico del día.', contexto: `Hoy toca: ${d.tipoEj}. Tienes 9 segundos.`, comenta: '¿A, B, C o D? Te leo.', guarda: 'Guárdalo para practicar con calma.' },
    { gancho: '¿Lo sacas a tiempo?', contexto: `${d.tipoEj}. Cronometra tus 9 segundos.`, comenta: 'Escribe tu letra en comentarios.', guarda: 'Guárdalo y vuelve a intentarlo mañana.' },
    { gancho: 'Tienes 9 segundos.', contexto: `Un ejercicio de ${d.tipoEj.toLowerCase()}.`, comenta: '¿Cuál es tu respuesta?', guarda: 'Guárdalo para tu rutina de psicotécnicos.' },
  ],
  ingles: d => [
    { gancho: 'English time.', contexto: `Pregunta de inglés del examen de ${d.anio}.`, comenta: '¿A, B, C o D? Te leo.', guarda: 'Guárdala para repasar inglés.' },
    { gancho: 'Inglés de examen.', contexto: `Cayó en el examen de ${d.anio}. Seis segundos, a ver qué tal.`, comenta: 'Dime tu letra en comentarios.', guarda: 'Guárdala y practica un poco cada día.' },
    { gancho: '¿Te acuerdas de tu inglés?', contexto: `Pregunta real del examen de ${d.anio}.`, comenta: '¿Qué opción marcarías?', guarda: 'Guárdala para repasarla luego.' },
  ],
  orto: d => [
    { gancho: '¿Dónde está la falta?', contexto: `Ortografía: ${d.categoria}. Una sola falta, cuatro sospechosos.`, comenta: 'Dime qué palabra marcarías.', guarda: 'Guárdalo para repasar ortografía.' },
    { gancho: 'Una falta escondida.', contexto: `Hoy toca ${d.categoria}. Mira la frase con calma.`, comenta: '¿La ves? Cuéntamelo abajo.', guarda: 'Guárdalo para repasar reglas.' },
    { gancho: '¿Sabes verla?', contexto: `Frase con falta de ${d.categoria}.`, comenta: 'Escribe la palabra en comentarios.', guarda: 'Guárdalo y reta a un compañero de estudio.' },
  ],
  dato: d => [
    { gancho: '¿Lo sabías?', contexto: `${d.tema}: ${d.titulo}.`, comenta: '¿Lo sabías o te ha pillado? Dímelo abajo.', guarda: 'Guárdalo para tus repasos.' },
    { gancho: 'Dato clave para el examen.', contexto: `${d.tema}. Un apunte de los que conviene tener claro.`, comenta: '¿Te lo sabías? Te leo.', guarda: 'Guárdalo y repásalo antes del examen.' },
    { gancho: 'Un dato que conviene saber.', contexto: `Hoy: ${d.titulo}.`, comenta: '¿Lo tenías controlado?', guarda: 'Guárdalo por si lo necesitas luego.' },
  ],
  carrusel: d => [
    { gancho: `${d.corto}: 5 datos clave.`, contexto: `Desliza y repásalos: ${d.tema}.`, comenta: '¿Cuántos te sabías? Dímelo abajo.', guarda: 'Guárdalo y repásalo antes del examen.' },
    { gancho: `${d.corto}: 5 datos clave.`, contexto: `Cinco apuntes de ${d.tema} para tener a mano.`, comenta: '¿Cuál se te olvida más?', guarda: 'Guarda el carrusel para tus repasos.' },
    { gancho: 'Cinco datos para repasar.', contexto: `${d.tema}. Desliza con calma.`, comenta: 'Cuéntame cuántos acertabas.', guarda: 'Guárdalo para el próximo repaso.' },
  ],
};

export function montarCaption(tipo, datosCaption, fecha) {
  const rng = rngConSemilla(`${fecha}-${tipo}`);
  const d = { anio: '', tema: '', corto: '', titulo: '', tipoEj: '', categoria: '', ...datosCaption };
  const lista = (VARIANTES[tipo] ?? (() => { throw new Error(`Sin copys para «${tipo}»`); }))(d);
  // Variante con semilla de fecha; si el gancho no cabe, se prueba la siguiente.
  const inicio = Math.floor(rng() * lista.length);
  let v = lista[inicio];
  for (let k = 0; k < lista.length; k++) {
    const c = lista[(inicio + k) % lista.length];
    if (c.gancho.length <= MAX_GANCHO) { v = c; break; }
  }
  // Un tema vacío deja huecos feos («Es de .»): se quita esa frase.
  const contexto = v.contexto.replace(/\s*(Es de|Tema:|Pregunta de) ?\.(?=\s|$)/g, '').replace(/\s{2,}/g, ' ').replace(/^[:\s]+/, '').trim();
  return [v.gancho, contexto, `${v.comenta} ${v.guarda}`, CTA, AVISO, hashtags(tipo, rng)]
    .filter(Boolean).join('\n\n');
}
