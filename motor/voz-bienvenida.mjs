// Locución de la pieza de bienvenida. Uso: node motor/voz-bienvenida.mjs <nombre> (usa TRICOR_VOZ_ID).
import { writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { locutar } from './voz.mjs';
import { RAIZ } from './util.mjs';

const TROZOS = [
  '¡Hola! Soy Trico.',
  'Y esto es Tricor: la oposición a Guardia Civil, en tu móvil y en tu ordenador.',
  'Más de catorce mil preguntas de test, los exámenes oficiales de los últimos años, psicotécnicos, ortografía e inglés.',
  'Y aquí, cada día, una nueva.',
  'Tu plaza, más cerca.',
];
const nombre = process.argv[2] || 'voz';
const destino = path.join(RAIZ, 'public', 'bienvenida', nombre);
mkdirSync(destino, { recursive: true });
const tomas = await locutar(TROZOS, destino);
if (!tomas) { console.error('Sin voz.'); process.exit(1); }
const voz = tomas.map((t, i) => ({ src: `bienvenida/${nombre}/voz-${i}.mp3`, dur: Number(t.dur.toFixed(3)) }));
writeFileSync(path.join(destino, 'props.json'), JSON.stringify({ voz, musica: null }, null, 2));
console.log(JSON.stringify(voz));
