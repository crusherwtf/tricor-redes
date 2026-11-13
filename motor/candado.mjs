// Candado de «una publicación al día» (hora de Madrid), compartido por todas las máquinas
// porque el registro vive en Supabase.
//   node motor/candado.mjs  → sale 0 si hoy ya hay publicación (nada que hacer), 1 si hay vía libre
import { yaPublicadoHoy, hoyMadrid } from './util.mjs';

try {
  if (await yaPublicadoHoy('registro')) {
    console.log(`Ya hay publicación registrada hoy (${hoyMadrid()}). Nada que hacer.`);
    process.exit(0);
  }
  process.exit(1);
} catch (e) {
  // Si no se puede consultar el registro, mejor seguir: el peor caso es un duplicado, no un día en blanco.
  console.error(`Aviso: no pude leer el registro (${e.message}). Sigo adelante.`);
  process.exit(1);
}
