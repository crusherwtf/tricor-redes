// Selección de contenido para cada tipo de pieza, contra el esquema `tricor` (solo lectura).
// Cada función devuelve { props, ids, datosCaption } y cumple los límites de CONTRATO.md.
// Regla: nunca se trunca texto con «…»; lo que no cabe se descarta y se busca otro.
// Lo ya usado vive en estado.usadas[tipo]; si el banco se agota, esa lista se reinicia.
import { rest, contar, ventanaAleatoria, rngConSemilla, elegir, hoyMadrid } from './util.mjs';

const INTENTOS = 6;
const VENTANA = 80;
const TEMAS_EXCLUIDOS = [3, 12, 13, 14, 15]; // temario en revisión
const BASE_OFICIAL = 'activa=eq.true&es_reserva=eq.false&origen=eq.oficial&examen=like.*-A';

// ── Utilidades ─────────────────────────────────────────────────────────────
let _temas;
async function temas() {
  if (!_temas) {
    const filas = await rest('temas?select=id,numero,corto&limit=100');
    _temas = new Map(filas.map(t => [t.id, t]));
  }
  return _temas;
}
async function nombreTema(id) {
  const t = (await temas()).get(id);
  return t ? { texto: `Tema ${t.numero} · ${t.corto}`, corto: t.corto, numero: t.numero } : { texto: '', corto: '', numero: null };
}

const rngDia = tipo => rngConSemilla(`${hoyMadrid()}-${tipo}`);
const cabe = (s, max, min = 0) => typeof s === 'string' && s.trim().length >= min && s.trim().length <= max;
const limpio = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const marcar = (estado, tipo, ids) => { estado.usadas[tipo] = [...(estado.usadas[tipo] ?? []), ...ids]; };

// Busca una fila que pase `valida` y no esté usada: hasta INTENTOS ventanas aleatorias; si no
// hay nada y había usadas, reinicia la lista y repite. Si sigue sin haber, error con números.
async function buscar({ estado, tipo, tabla, filtros, select, valida }) {
  const total = await contar(`${tabla}?${filtros}`);
  let vistas = 0, pasan = 0;
  for (let ronda = 0; ronda < 2; ronda++) {
    const usadas = new Set(estado.usadas[tipo] ?? []);
    for (let i = 0; i < INTENTOS; i++) {
      const { filas } = await ventanaAleatoria(tabla, filtros, select, VENTANA, { total });
      vistas += filas.length;
      const buenas = filas.filter(f => valida(f));
      pasan += buenas.length;
      const libre = buenas.find(f => !usadas.has(f.id));
      if (libre) return libre;
    }
    if (!usadas.size) break;
    console.error(`Aviso: el banco «${tipo}» parece agotado; reinicio su lista de usadas.`);
    estado.usadas[tipo] = [];
  }
  throw new Error(`Sin contenido para «${tipo}»: ${total} filas en la base, ${vistas} vistas, ${pasan} pasan los límites.`);
}

function opcionesValidas(o, max) {
  return Array.isArray(o) && o.length === 4 && o.every(x => cabe(String(x ?? ''), max, 1));
}

// ── Preguntas de examen (oficial, trampa, inglés) ──────────────────────────
const esTrampa = e => /\b(INCORRECTAS?|NO|FALSAS?)\b/.test(e) || /\bexcepto\b/i.test(e);

const GANCHOS_OFICIAL = a => [`Cayó en el examen de ${a}.`, `Pregunta real de ${a}.`, 'Esto ya lo preguntaron.', '¿La habrías acertado?'];

function preguntaValida(f, { trampa }) {
  if (!cabe(f.enunciado, 190, 40) || !opcionesValidas(f.opciones, 95)) return false;
  if (!(f.correcta >= 0 && f.correcta <= 3)) return false;
  if (limpio(f.explicacion).length > 170) return false;
  if (/pregunta anterior|anteriores? pregunta/i.test(f.enunciado)) return false;
  return trampa ? esTrampa(f.enunciado) : true;
}

async function pregunta(tipo, estado) {
  const trampa = tipo === 'trampa';
  const ingles = tipo === 'ingles';
  let filtros = `${BASE_OFICIAL}&parte=eq.${ingles ? 'ingles' : 'conocimientos'}`;
  if (trampa) {
    const o = '(enunciado.like.*INCORRECTA*,enunciado.like.*FALSA*,enunciado.like.*NO*,enunciado.ilike.*excepto*)';
    filtros += `&or=${encodeURIComponent(o)}`;
  }
  const f = await buscar({
    estado, tipo, tabla: 'preguntas', filtros,
    select: 'id,tema_id,enunciado,opciones,correcta,explicacion,examen',
    valida: x => preguntaValida(x, { trampa }),
  });
  const anio = String(f.examen).slice(0, 4);
  const rng = rngDia(tipo);
  const tema = ingles ? { texto: '', corto: '', numero: null } : await nombreTema(f.tema_id);

  let ganchos;
  if (ingles) ganchos = ['English time.', 'Inglés de examen.'];
  else if (trampa) ganchos = /INCORRECTA/.test(f.enunciado)
    ? ['Ojo: piden la INCORRECTA.', 'Esta tiene trampa.', 'Lee bien el enunciado.']
    : ['Esta tiene trampa.', 'Lee bien el enunciado.'];
  else ganchos = GANCHOS_OFICIAL(anio);

  const props = {
    modo: tipo,
    etiqueta: ingles ? `Inglés · Examen oficial ${anio}` : `Examen oficial · ${anio}`,
    gancho: elegir(ganchos, rng),
    tema: tema.texto,
    enunciado: limpio(f.enunciado),
    opciones: f.opciones.map(limpio),
    correcta: f.correcta,
    explicacion: limpio(f.explicacion),
    segundos: 6,
    voz: null,
    musica: null,
  };
  marcar(estado, tipo, [f.id]);
  return { props, ids: [f.id], datosCaption: { tipo, anio, tema: tema.texto, corto: tema.corto, trampa } };
}

// ── Psicotécnicos ──────────────────────────────────────────────────────────
const TIPOS_PSICO = ['Series numéricas', 'Analogías', 'Series de letras', 'Sinónimos', 'Antónimos',
  'Operaciones encadenadas', 'Series de días y meses', 'Porcentajes y descuentos'];
const GANCHOS_PSICO = ['Tienes 9 segundos.', 'Psicotécnico del día.', '¿Lo sacas a tiempo?'];

async function psico(estado) {
  const rng = rngDia('psico');
  const semana = Math.floor(Date.now() / 86400000 / 7);
  let ultimo;
  for (let k = 0; k < TIPOS_PSICO.length; k++) {
    const tipoEj = TIPOS_PSICO[(semana + k) % TIPOS_PSICO.length];
    const filtros = `figura=is.null&opciones_figura=is.null&activa=eq.true&tipo=eq.${encodeURIComponent(tipoEj)}`;
    try {
      const f = await buscar({
        estado, tipo: 'psico', tabla: 'psico_ejercicios', filtros,
        select: 'id,aptitud,enunciado,opciones,correcta,explicacion,tipo,nivel',
        valida: x => cabe(x.enunciado, 150, 10) && opcionesValidas(x.opciones, 40)
          && x.correcta >= 0 && x.correcta <= 3 && limpio(x.explicacion).length <= 170,
      });
      const props = {
        modo: 'psico',
        etiqueta: `Psicotécnico · ${tipoEj}`,
        gancho: elegir(GANCHOS_PSICO, rng),
        tema: '',
        enunciado: limpio(f.enunciado),
        opciones: f.opciones.map(x => limpio(String(x))),
        correcta: f.correcta,
        explicacion: limpio(f.explicacion),
        segundos: 9,
        voz: null,
        musica: null,
      };
      marcar(estado, 'psico', [f.id]);
      return { props, ids: [f.id], datosCaption: { tipo: 'psico', tipoEj, aptitud: f.aptitud } };
    } catch (e) { ultimo = e; console.error(`Aviso: ${e.message} Pruebo otro tipo de psicotécnico.`); }
  }
  throw ultimo;
}

// ── Ortografía ─────────────────────────────────────────────────────────────
const CATEGORIAS_ORTO = {
  b_v: 'B y V', g_j: 'G y J', h: 'La hache', ll_y: 'LL e Y', s_x_c_z: 'S, X, C y Z',
  acentuacion: 'Acentuación', tilde_diacritica: 'Tilde diacrítica', mayusculas: 'Mayúsculas',
  puntuacion: 'Puntuación', porque: 'Porqué, porque, por qué', sino: 'Sino y si no',
  haber_a_ver: 'Haber y a ver', leismo_laismo: 'Leísmo y laísmo', concordancia: 'Concordancia',
  verbos_irregulares: 'Verbos irregulares', plurales_numerales: 'Plurales y numerales',
  quesmo_dequeismo: 'Queísmo y dequeísmo',
};
const categoriaLegible = c => CATEGORIAS_ORTO[c] ?? (c ? c.replace(/_/g, ' ').replace(/^./, m => m.toUpperCase()) : 'Reglas');

async function orto(estado) {
  const f = await buscar({
    estado, tipo: 'orto', tabla: 'ortografia_items', filtros: 'activa=eq.true',
    select: 'id,frase,faltas,correctas,categoria,regla,explicacion,marcables',
    valida: x => {
      if (!Array.isArray(x.faltas) || x.faltas.length !== 1) return false;
      if (!Array.isArray(x.marcables) || x.marcables.length !== 4 || !x.marcables.includes(x.faltas[0])) return false;
      if (!x.marcables.every(m => typeof m === 'string' && x.frase.includes(m))) return false;
      const correcta = x.correctas?.[x.faltas[0]];
      return cabe(x.frase, 90, 10) && cabe(correcta, 60, 1) && cabe(x.regla, 110, 5);
    },
  });
  const falta = f.faltas[0];
  const props = {
    etiqueta: `Ortografía · ${categoriaLegible(f.categoria)}`,
    frase: limpio(f.frase),
    marcables: f.marcables,
    falta,
    correcta: f.correctas[falta],
    regla: limpio(f.regla),
    segundos: 7,
    musica: null,
  };
  marcar(estado, 'orto', [f.id]);
  return { props, ids: [f.id], datosCaption: { tipo: 'orto', categoria: categoriaLegible(f.categoria) } };
}

// ── Datos clave (reel) y carrusel ──────────────────────────────────────────
const normaliza = s => limpio(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').trim();

// El campo `dato` a veces solo repite la referencia («Art. 17 LO 11/2007.») o la respuesta.
function remate(d) {
  const t = limpio(d.dato);
  if (!t || t.length > 130) return '';
  if (t.length <= 70 && /^(arts?\.|art[ií]culos?|disp\.|disposici[oó]n)\s[^,;:]*$/i.test(t)) return '';
  const n = normaliza(t), r = normaliza(d.respuesta);
  if (n === r || (n.includes(r) && n.length <= r.length + 25)) return '';
  return t;
}

function fuenteDe(d) {
  const art = limpio(d.articulo), norma = limpio(d.norma);
  if (art && norma) return /^(art|disp)/i.test(art) ? `${art} ${norma}` : `Art. ${art} ${norma}`;
  return norma || '';
}

const datoValido = d => cabe(d.titulo, 40, 3) && cabe(d.pregunta, 150, 10) && cabe(d.respuesta, 90, 1);
const FILTRO_DATOS = `tema_id=not.in.(${TEMAS_EXCLUIDOS.join(',')})`;
const SELECT_DATOS = 'id,tema_id,titulo,dato,pregunta,respuesta,norma,articulo';

async function dato(estado) {
  const f = await buscar({ estado, tipo: 'dato', tabla: 'datos_clave', filtros: FILTRO_DATOS, select: SELECT_DATOS, valida: datoValido });
  const tema = await nombreTema(f.tema_id);
  const props = {
    tema: tema.texto,
    titulo: limpio(f.titulo),
    pregunta: limpio(f.pregunta),
    respuesta: limpio(f.respuesta),
    dato: remate(f),
    fuente: fuenteDe(f),
    musica: null,
  };
  marcar(estado, 'dato', [f.id]);
  return { props, ids: [f.id], datosCaption: { tipo: 'dato', tema: tema.texto, corto: tema.corto, titulo: props.titulo } };
}

async function todosLosDatos() {
  const filas = [];
  for (let off = 0; ; off += 1000) {
    const r = await rest(`datos_clave?${FILTRO_DATOS}&select=${SELECT_DATOS}&order=id&limit=1000&offset=${off}`);
    filas.push(...r);
    if (r.length < 1000) break;
  }
  return filas.filter(datoValido);
}

async function carrusel(estado) {
  const todos = await todosLosDatos();
  const elegirTema = () => {
    const usadas = new Set(estado.usadas.carrusel ?? []);
    const porTema = new Map();
    for (const d of todos) if (!usadas.has(d.id)) porTema.set(d.tema_id, [...(porTema.get(d.tema_id) ?? []), d]);
    const candidatos = [...porTema.entries()].filter(([, v]) => v.length >= 5);
    if (!candidatos.length) return null;
    const max = Math.max(...candidatos.map(([, v]) => v.length));
    const top = candidatos.filter(([, v]) => v.length === max);
    return top[Math.floor(Math.random() * top.length)];
  };
  let elegido = elegirTema();
  if (!elegido && (estado.usadas.carrusel ?? []).length) {
    console.error('Aviso: el banco «carrusel» parece agotado; reinicio su lista de usadas.');
    estado.usadas.carrusel = [];
    elegido = elegirTema();
  }
  if (!elegido) {
    const cuenta = {};
    todos.forEach(d => { cuenta[d.tema_id] = (cuenta[d.tema_id] ?? 0) + 1; });
    throw new Error(`Sin contenido para «carrusel»: ninguna tema tiene 5 datos válidos (válidos por tema: ${JSON.stringify(cuenta)}).`);
  }
  const [temaId, lista] = elegido;
  const cinco = [...lista].sort(() => Math.random() - 0.5).slice(0, 5);
  const tema = await nombreTema(temaId);
  const props = {
    lamina: 0,
    tema: tema.texto,
    titular: `${tema.corto}: 5 datos clave`,
    datos: cinco.map(d => ({ titulo: limpio(d.titulo), pregunta: limpio(d.pregunta), respuesta: limpio(d.respuesta), fuente: fuenteDe(d) })),
  };
  const ids = cinco.map(d => d.id);
  marcar(estado, 'carrusel', ids);
  return { props, ids, datosCaption: { tipo: 'carrusel', tema: tema.texto, corto: tema.corto } };
}

// ── API ────────────────────────────────────────────────────────────────────
export const TIPOS = ['oficial', 'trampa', 'psico', 'orto', 'dato', 'ingles', 'carrusel'];

export async function elegirContenido(tipo, estado) {
  estado.usadas ??= {};
  switch (tipo) {
    case 'oficial': case 'trampa': case 'ingles': return pregunta(tipo, estado);
    case 'psico': return psico(estado);
    case 'orto': return orto(estado);
    case 'dato': return dato(estado);
    case 'carrusel': return carrusel(estado);
    default: throw new Error(`Tipo desconocido: ${tipo}`);
  }
}

export const oficial = estado => pregunta('oficial', estado);
export const trampa = estado => pregunta('trampa', estado);
export const ingles = estado => pregunta('ingles', estado);
export { psico, orto, dato, carrusel };
