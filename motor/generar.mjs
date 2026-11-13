// Genera la pieza del día: elige contenido, locuta (si toca), escribe props.json, renderiza
// con Remotion y deja todo en cola/AAAA-MM-DD-<tipo>/.
//
//   node motor/generar.mjs [tipo]     tipo ∈ oficial|trampa|psico|orto|dato|ingles|carrusel
//
// Por stdout sale SOLO la ruta de la carpeta; los logs van por stderr.
// Variables: REDES_SOLO_PROPS=1 (sin voz ni render), REDES_CON_VOZ=1 (por defecto no hay voz), REDES_NO_GUARDAR_ESTADO=1, REDES_SIN_ESTADO=1.
import { writeFileSync, mkdirSync, existsSync, rmSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, hoyMadrid, diaSemanaMadrid, leerEstado, guardarEstado, ejecutar } from './util.mjs';
import { elegirContenido, TIPOS } from './banco.mjs';
import { montarCaption } from './copys.mjs';
import { locutar } from './voz.mjs';

const log = (...a) => console.error(...a);

// domingo … sábado
const TIPO_POR_DIA = ['ingles', 'oficial', 'dato', 'psico', 'orto', 'trampa', 'carrusel'];
const COMPOSICION = { oficial: 'Quiz', trampa: 'Quiz', psico: 'Quiz', ingles: 'Quiz', orto: 'Orto', dato: 'Dato', carrusel: 'Carrusel' };
const PORTADA_MS = { Quiz: 3200, Orto: 2600, Dato: 2400 };
const CON_VOZ = new Set(['oficial', 'trampa']);
const LAMINAS_CARRUSEL = 7; // portada + 5 datos + cierre

const tipo = process.argv[2] || TIPO_POR_DIA[diaSemanaMadrid()];
if (!TIPOS.includes(tipo)) { log(`Tipo desconocido «${tipo}». Válidos: ${TIPOS.join(', ')}`); process.exit(1); }
const soloProps = !!process.env.REDES_SOLO_PROPS;
const fecha = hoyMadrid();
const composicion = COMPOSICION[tipo];

const carpeta = path.join(RAIZ, 'cola', `${fecha}-${tipo}`);
rmSync(carpeta, { recursive: true, force: true });
mkdirSync(carpeta, { recursive: true });

log(`── Tricor · ${fecha} · ${tipo} (${composicion}) ──`);
const estado = await leerEstado();
const { props, ids, datosCaption } = await elegirContenido(tipo, estado);

// ── Voz (solo oficial y trampa) ────────────────────────────────────────────
const dirDia = path.join(RAIZ, 'public', '_dia');
if (!soloProps && composicion !== 'Carrusel') {
  rmSync(dirDia, { recursive: true, force: true }); // fuera restos de otros días
}
// Decisión del dueño (13-nov-2026): las piezas salen SIN voz. La locución queda disponible
// solo si se pide expresamente con REDES_CON_VOZ=1.
if (!soloProps && CON_VOZ.has(tipo) && process.env.REDES_CON_VOZ === '1' && !process.env.REDES_SIN_VOZ) {
  const letra = 'ABCD'[props.correcta];
  const trozos = [props.enunciado, `La correcta es la ${letra}. ${props.opciones[props.correcta]}`];
  const tomas = await locutar(trozos, path.join(carpeta, 'voz'));
  if (tomas) {
    mkdirSync(dirDia, { recursive: true });
    const [p, r] = tomas.map((t, i) => {
      const nombre = `${fecha}-${tipo}-${i === 0 ? 'pregunta' : 'respuesta'}.mp3`;
      copyFileSync(t.ruta, path.join(dirDia, nombre));
      return { src: `_dia/${nombre}`, dur: Number(t.dur.toFixed(3)) };
    });
    props.voz = { pregunta: p, respuesta: r };
    log(`Voz lista (${p.dur.toFixed(1)} s + ${r.dur.toFixed(1)} s).`);
  } else {
    props.voz = null;
  }
}

// ── Música ─────────────────────────────────────────────────────────────────
if ('musica' in props) props.musica = existsSync(path.join(RAIZ, 'public', 'audio', 'base.mp3')) ? 'audio/base.mp3' : null;

// ── props, caption y meta ──────────────────────────────────────────────────
const fichProps = path.join(carpeta, 'props.json');
writeFileSync(fichProps, JSON.stringify(props, null, 2));
const caption = montarCaption(tipo, datosCaption, fecha);
writeFileSync(path.join(carpeta, 'caption.txt'), caption + '\n');

const meta = { fecha, tipo, formato: composicion === 'Carrusel' ? 'carrusel' : 'reel', composicion };
if (meta.formato === 'reel') { meta.video = 'reel.mp4'; meta.portada_ms = PORTADA_MS[composicion]; }
else meta.laminas = Array.from({ length: LAMINAS_CARRUSEL }, (_, i) => `l${i + 1}.jpg`);
meta.caption = caption;
meta.ids = ids;
const escribirMeta = () => writeFileSync(path.join(carpeta, 'meta.json'), JSON.stringify(meta, null, 2));

if (soloProps) {
  escribirMeta();
  log('REDES_SOLO_PROPS: props.json, caption.txt y meta.json escritos; sin render ni estado.');
  console.log(carpeta);
  process.exit(0);
}

// ── Render ─────────────────────────────────────────────────────────────────
// Remotion escribe su progreso por stdout/stderr: todo va a stderr para no ensuciar la salida.
const verRender = { cwd: RAIZ, stdio: ['ignore', process.stderr, process.stderr] };
if (meta.formato === 'reel') {
  log(`Renderizando ${composicion}…`);
  ejecutar('npx', ['remotion', 'render', 'src/index.ts', composicion, path.join(carpeta, 'reel.mp4'),
    `--props=${fichProps}`, '--log=error'], verRender);
} else {
  for (let l = 0; l < LAMINAS_CARRUSEL; l++) {
    const fich = path.join(carpeta, `props-lamina-${l}.json`);
    writeFileSync(fich, JSON.stringify({ ...props, lamina: l }, null, 2));
    log(`Renderizando lámina ${l + 1}/${LAMINAS_CARRUSEL}…`);
    ejecutar('npx', ['remotion', 'still', 'src/index.ts', 'Carrusel', path.join(carpeta, `l${l + 1}.jpg`),
      `--props=${fich}`, '--image-format=jpeg', '--jpeg-quality=92', '--log=error'], verRender);
  }
}
escribirMeta();

// Los mp3 sueltos de la carpeta ya no hacen falta (Remotion los leyó de public/_dia).
rmSync(path.join(carpeta, 'voz'), { recursive: true, force: true });

if (!process.env.REDES_NO_GUARDAR_ESTADO) {
  await guardarEstado(estado);
} else log('REDES_NO_GUARDAR_ESTADO: el estado no se guarda.');

log(`Listo: ${carpeta}`);
console.log(carpeta);
